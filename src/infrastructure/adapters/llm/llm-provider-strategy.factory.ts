import type {
  LLMProviderPort,
  LLMProviderStrategyFactoryPort,
} from '../../../domain/ports/outbound/llm-provider.port';
import type { LLMProviderId } from '../../../domain/value-objects/market-scope';
import type { ProviderConfig } from '../../../domain/value-objects/request-context';
import { VercelAiSdkLLMAdapter } from './vercel-ai-sdk-llm.adapter';

/**
 * Strategy Factory para resolução dinâmica de provedores de LLM em runtime.
 * Padrão da PoC: Google Gemini Free Tier ('gemini').
 * Suporta BYOK (Bring Your Own Key) para OpenAI, Anthropic, Groq e OpenRouter.
 */
export class LLMProviderStrategyFactory implements LLMProviderStrategyFactoryPort {
  private readonly strategies: ReadonlyMap<LLMProviderId, LLMProviderPort>;
  private readonly defaultProviderId: LLMProviderId;

  constructor(
    customStrategies?: ReadonlyMap<LLMProviderId, LLMProviderPort>,
    defaultProviderId: LLMProviderId = 'gemini'
  ) {
    this.defaultProviderId = defaultProviderId;
    if (customStrategies) {
      this.strategies = customStrategies;
      return;
    }

    const map = new Map<LLMProviderId, LLMProviderPort>([
      ['gemini', new VercelAiSdkLLMAdapter('gemini')],
      ['openai', new VercelAiSdkLLMAdapter('openai')],
      ['anthropic', new VercelAiSdkLLMAdapter('anthropic')],
      ['groq', new VercelAiSdkLLMAdapter('groq')],
      ['openrouter', new VercelAiSdkLLMAdapter('openrouter')],
    ]);
    this.strategies = map;
  }

  public resolve(config: ProviderConfig): LLMProviderPort {
    const providerId = config?.provider ?? this.defaultProviderId;
    const strategy = this.strategies.get(providerId);
    if (!strategy) {
      const fallback = this.strategies.get(this.defaultProviderId);
      if (!fallback) {
        throw new Error(`Provedor de IA não suportado: ${providerId}`);
      }
      return fallback;
    }
    return strategy;
  }
}
