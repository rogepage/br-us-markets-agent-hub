import type { KnowledgeRetrieverPort } from '../../domain/ports/outbound/knowledge-retriever.port';
import type { LLMProviderStrategyFactoryPort } from '../../domain/ports/outbound/llm-provider.port';
import type {
  AttendantId,
  IntentRoute,
  MarketScope,
} from '../../domain/value-objects/market-scope';
import {
  buildCrossMarketUserPrompt,
  CROSS_MARKET_SYSTEM_PROMPT,
} from '../../prompts';
import {
  buildContextualRagQuery,
  formatKnowledgeContextForPrompt,
  type MarketSpecialistExecutionInput,
  type MarketSpecialistExecutionOutput,
  type MarketSpecialistStrategy,
  toCitations,
} from './market-specialist.strategy';

export class CrossMarketStrategy implements MarketSpecialistStrategy {
  public readonly route: IntentRoute = 'CROSS_MARKET';
  public readonly attendantId: AttendantId = 'CROSS_MARKET_ORCHESTRATOR';
  public readonly allowedMarkets: readonly MarketScope[] = ['BR', 'US', 'SHARED'];

  constructor(
    private readonly retriever: KnowledgeRetrieverPort,
    private readonly llmFactory: LLMProviderStrategyFactoryPort
  ) {}

  public async execute(
    input: MarketSpecialistExecutionInput
  ): Promise<MarketSpecialistExecutionOutput> {
    const contextualQuery = buildContextualRagQuery(
      input.question,
      input.history
    );
    // Executa recuperação paralela nas três frentes (BR, US e SHARED)
    const [sharedChunks, brChunks, usChunks] = await Promise.all([
      this.retriever.retrieve({
        queryText: contextualQuery,
        allowedMarkets: ['SHARED'],
        topK: 2,
        minScore: 0.1,
        providerConfig: input.context.providerConfig,
      }),
      this.retriever.retrieve({
        queryText: contextualQuery,
        allowedMarkets: ['BR'],
        topK: 2,
        minScore: 0.1,
        providerConfig: input.context.providerConfig,
      }),
      this.retriever.retrieve({
        queryText: contextualQuery,
        allowedMarkets: ['US'],
        topK: 2,
        minScore: 0.1,
        providerConfig: input.context.providerConfig,
      }),
    ]);

    const mergedMap = new Map<string, (typeof sharedChunks)[number]>();
    for (const chunk of [...sharedChunks, ...brChunks, ...usChunks]) {
      const existing = mergedMap.get(chunk.item.id);
      if (!existing || chunk.score > existing.score) {
        mergedMap.set(chunk.item.id, chunk);
      }
    }

    const mergedChunks = Array.from(mergedMap.values()).sort(
      (a, b) => b.score - a.score
    );

    const citations = toCitations(mergedChunks);
    const ragContext = formatKnowledgeContextForPrompt(mergedChunks);

    const llmProvider = this.llmFactory.resolve(input.context.providerConfig);
    const userPrompt = buildCrossMarketUserPrompt({
      ragContext,
      question: input.question,
    });

    const llmResponse = await llmProvider.generateText({
      systemPrompt: CROSS_MARKET_SYSTEM_PROMPT,
      userPrompt,
      history: input.history,
      providerConfig: input.context.providerConfig,
    });

    return {
      answer: llmResponse.content,
      attendant: this.attendantId,
      citations,
      providerUsed: llmResponse.providerUsed,
      modelUsed: llmResponse.modelUsed,
      isLiveLLM: llmResponse.isLiveLLM,
    };
  }
}
