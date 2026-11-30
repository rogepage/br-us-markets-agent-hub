import type { KnowledgeItem } from '../../entities/knowledge-item';
import type { MarketScope } from '../../value-objects/market-scope';
import type { ProviderConfig } from '../../value-objects/request-context';

export interface RetrieveKnowledgeQuery {
  readonly queryText: string;
  readonly allowedMarkets: readonly MarketScope[];
  readonly topK?: number;
  readonly minScore?: number;
  readonly providerConfig?: ProviderConfig;
}

export interface RetrievedKnowledgeChunk {
  readonly item: KnowledgeItem;
  readonly score: number;
}

export interface KnowledgeCatalogStats {
  readonly totalItems: number;
  readonly byMarket: Record<MarketScope, number>;
  readonly topics: readonly string[];
}

export interface KnowledgeRetrieverPort {
  retrieve(query: RetrieveKnowledgeQuery): Promise<readonly RetrievedKnowledgeChunk[]>;
  listAllItems(market?: MarketScope): Promise<readonly KnowledgeItem[]>;
  getStats(): Promise<KnowledgeCatalogStats>;
}
