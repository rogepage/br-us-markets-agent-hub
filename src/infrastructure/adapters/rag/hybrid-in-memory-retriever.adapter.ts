import type { KnowledgeItem } from '../../../domain/entities/knowledge-item';
import type { EmbeddingProviderPort } from '../../../domain/ports/outbound/embedding-provider.port';
import type {
  KnowledgeCatalogStats,
  KnowledgeRetrieverPort,
  RetrievedKnowledgeChunk,
  RetrieveKnowledgeQuery,
} from '../../../domain/ports/outbound/knowledge-retriever.port';
import type { MarketScope } from '../../../domain/value-objects/market-scope';
import {
  normalizeText,
  tokenizeForSearch,
} from '../../../domain/value-objects/text-normalizer';

interface IndexedDocument {
  readonly item: KnowledgeItem;
  readonly normalizedQuestion: string;
  readonly normalizedVariations: readonly string[];
  readonly normalizedTags: readonly string[];
  readonly questionTokens: ReadonlySet<string>;
  readonly allTokens: readonly string[];
  readonly tokenFreq: ReadonlyMap<string, number>;
  embedding?: readonly number[];
}

function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length || a.length === 0) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

export class HybridInMemoryRetrieverAdapter implements KnowledgeRetrieverPort {
  private readonly indexedDocs: IndexedDocument[];
  private readonly docFreq: Map<string, number>;
  private readonly avgDocLength: number;
  private readonly embeddingProvider?: EmbeddingProviderPort;

  constructor(
    items: readonly KnowledgeItem[],
    embeddingProvider?: EmbeddingProviderPort
  ) {
    this.embeddingProvider = embeddingProvider;
    this.docFreq = new Map<string, number>();

    let totalTokens = 0;
    this.indexedDocs = items.map((item) => {
      const normalizedQuestion = normalizeText(item.question);
      const normalizedVariations = item.variations.map(normalizeText);
      const normalizedTags = item.tags.map(normalizeText);

      const questionAndVariationsText = [
        item.topic,
        item.question,
        ...item.variations,
        ...item.tags,
      ].join(' ');

      const fullText = `${questionAndVariationsText} ${item.answer}`;
      const questionTokens = new Set(tokenizeForSearch(questionAndVariationsText));
      const allTokens = tokenizeForSearch(fullText);
      totalTokens += allTokens.length;

      const tokenFreq = new Map<string, number>();
      for (const token of allTokens) {
        tokenFreq.set(token, (tokenFreq.get(token) ?? 0) + 1);
      }

      for (const uniqueToken of new Set(allTokens)) {
        this.docFreq.set(uniqueToken, (this.docFreq.get(uniqueToken) ?? 0) + 1);
      }

      return {
        item,
        normalizedQuestion,
        normalizedVariations,
        normalizedTags,
        questionTokens,
        allTokens,
        tokenFreq,
        embedding: item.embedding,
      };
    });

    this.avgDocLength =
      this.indexedDocs.length > 0 ? totalTokens / this.indexedDocs.length : 1;
  }

  private computeLexicalScore(queryText: string, doc: IndexedDocument): number {
    const normalizedQuery = normalizeText(queryText);
    const queryTokens = tokenizeForSearch(queryText);
    if (queryTokens.length === 0) {
      return 0;
    }

    // 1. Exact or substring match boost on question, variations, or tags
    let phraseBoost = 0;
    if (
      doc.normalizedQuestion.includes(normalizedQuery) ||
      normalizedQuery.includes(doc.normalizedQuestion)
    ) {
      phraseBoost += 0.45;
    }
    for (const variation of doc.normalizedVariations) {
      if (variation.includes(normalizedQuery) || normalizedQuery.includes(variation)) {
        phraseBoost += 0.4;
        break;
      }
    }

    let tagMatches = 0;
    for (const tag of doc.normalizedTags) {
      if (normalizedQuery.includes(tag)) {
        tagMatches += 1;
      }
    }
    if (tagMatches > 0) {
      phraseBoost += Math.min(0.35, tagMatches * 0.12);
    }

    // 2. BM25 + Question/Title token overlap
    const k1 = 1.5;
    const b = 0.75;
    const N = Math.max(1, this.indexedDocs.length);
    let bm25Raw = 0;
    let matchedInQuestion = 0;

    for (const qToken of queryTokens) {
      if (doc.questionTokens.has(qToken)) {
        matchedInQuestion += 1;
      }

      // Also check prefix/stem match for Portuguese plurals (e.g. "acao" vs "acoes", "opcao" vs "opcoes")
      let tf = doc.tokenFreq.get(qToken) ?? 0;
      if (tf === 0 && qToken.length >= 4) {
        const prefix = qToken.slice(0, 4);
        for (const [docToken, freq] of doc.tokenFreq.entries()) {
          if (docToken.startsWith(prefix)) {
            tf += freq * 0.7;
          }
        }
      }

      if (tf > 0) {
        const df = this.docFreq.get(qToken) ?? 1;
        const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
        const docLen = Math.max(1, doc.allTokens.length);
        const numerator = tf * (k1 + 1);
        const denominator = tf + k1 * (1 - b + b * (docLen / this.avgDocLength));
        bm25Raw += idf * (numerator / denominator);
      }
    }

    const questionCoverage = matchedInQuestion / queryTokens.length;
    const normalizedBm25 = Math.min(1, bm25Raw / (queryTokens.length * 2.2));

    const combined =
      normalizedBm25 * 0.5 + questionCoverage * 0.35 + Math.min(0.5, phraseBoost);

    return Math.min(0.99, Number(combined.toFixed(4)));
  }

  public async retrieve(
    query: RetrieveKnowledgeQuery
  ): Promise<readonly RetrievedKnowledgeChunk[]> {
    const allowedSet = new Set<MarketScope>(query.allowedMarkets);
    const candidateDocs = this.indexedDocs.filter((d) =>
      allowedSet.has(d.item.market)
    );

    const topK = query.topK ?? 3;
    const minScore = query.minScore ?? 0.12;

    let queryEmbedding: readonly number[] | null = null;
    if (this.embeddingProvider && candidateDocs.some((d) => d.embedding)) {
      try {
        queryEmbedding = await this.embeddingProvider.embedText(
          query.queryText,
          query.providerConfig
        );
      } catch {
        queryEmbedding = null;
      }
    }

    const scored: RetrievedKnowledgeChunk[] = [];

    for (const doc of candidateDocs) {
      const lexicalScore = this.computeLexicalScore(query.queryText, doc);
      let finalScore = lexicalScore;

      if (queryEmbedding && doc.embedding) {
        const semanticScore = Math.max(0, cosineSimilarity(queryEmbedding, doc.embedding));
        finalScore = Number((lexicalScore * 0.55 + semanticScore * 0.45).toFixed(4));
      }

      if (finalScore >= minScore) {
        scored.push({
          item: doc.item,
          score: finalScore,
        });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
  }

  public async listAllItems(market?: MarketScope): Promise<readonly KnowledgeItem[]> {
    if (!market) {
      return this.indexedDocs.map((d) => d.item);
    }
    return this.indexedDocs
      .filter((d) => d.item.market === market)
      .map((d) => d.item);
  }

  public async getStats(): Promise<KnowledgeCatalogStats> {
    const byMarket: Record<MarketScope, number> = {
      BR: 0,
      US: 0,
      SHARED: 0,
    };
    const topicsSet = new Set<string>();

    for (const doc of this.indexedDocs) {
      byMarket[doc.item.market] = (byMarket[doc.item.market] ?? 0) + 1;
      topicsSet.add(doc.item.topic);
    }

    return {
      totalItems: this.indexedDocs.length,
      byMarket,
      topics: Array.from(topicsSet),
    };
  }
}
