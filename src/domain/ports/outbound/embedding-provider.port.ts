import type { ProviderConfig } from '../../value-objects/request-context';

export interface EmbeddingProviderPort {
  embedText(text: string, providerConfig?: ProviderConfig): Promise<readonly number[] | null>;
}
