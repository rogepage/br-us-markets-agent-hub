import type { ChatMessage } from '../../entities/conversation-thread';
import type { IntentRoute, LLMProviderId } from '../../value-objects/market-scope';
import type { ProviderConfig } from '../../value-objects/request-context';

export interface LLMGenerateRequest {
  readonly systemPrompt: string;
  readonly userPrompt: string;
  readonly history?: readonly ChatMessage[];
  readonly providerConfig: ProviderConfig;
}

export interface LLMGenerateResponse {
  readonly content: string;
  readonly providerUsed: LLMProviderId;
  readonly modelUsed: string;
  readonly isLiveLLM?: boolean;
}

export interface IntentClassificationResult {
  readonly route: IntentRoute;
  readonly confidence: number;
  readonly reasoning: string;
}

export interface LLMProviderPort {
  readonly providerId: LLMProviderId;
  generateText(request: LLMGenerateRequest): Promise<LLMGenerateResponse>;
  classifyIntent(
    message: string,
    history: readonly ChatMessage[],
    providerConfig: ProviderConfig
  ): Promise<IntentClassificationResult>;
}

export interface LLMProviderStrategyFactoryPort {
  resolve(config: ProviderConfig): LLMProviderPort;
}
