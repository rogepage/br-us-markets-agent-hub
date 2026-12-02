import type { LLMProviderId, SupportedLocale } from './market-scope';

export interface ProviderConfig {
  readonly provider: LLMProviderId;
  readonly model?: string;
  readonly apiKey?: string;
  readonly temperature?: number;
}

export interface RequestContext {
  readonly requestId: string;
  readonly sessionId: string;
  readonly userId?: string;
  readonly locale: SupportedLocale;
  readonly providerConfig: ProviderConfig;
  readonly timestamp: Date;
}

export const DEFAULT_PROVIDER_MODELS: Record<LLMProviderId, string> = {
  gemini: 'gemini-3.1-flash-lite',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-haiku-latest',
  groq: 'llama-3.3-70b-versatile',
  openrouter: 'google/gemini-2.0-flash-001',
};

export function maskApiKey(apiKey?: string): string {
  if (!apiKey || apiKey.trim().length === 0) {
    return '(env-default)';
  }
  const clean = apiKey.trim();
  if (clean.length <= 8) {
    return '****';
  }
  return `${clean.slice(0, 4)}****${clean.slice(-2)}`;
}

export function createRequestContext(params: {
  requestId?: string;
  sessionId: string;
  userId?: string;
  locale?: SupportedLocale;
  providerConfig?: Partial<ProviderConfig>;
  timestamp?: Date;
}): RequestContext {
  const provider: LLMProviderId = params.providerConfig?.provider ?? 'gemini';
  const model =
    params.providerConfig?.model?.trim() || DEFAULT_PROVIDER_MODELS[provider];

  return Object.freeze({
    requestId:
      params.requestId?.trim() ||
      `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    sessionId: params.sessionId.trim(),
    userId: params.userId?.trim(),
    locale: params.locale ?? 'pt-BR',
    providerConfig: Object.freeze({
      provider,
      model,
      apiKey: params.providerConfig?.apiKey?.trim() || undefined,
      temperature: params.providerConfig?.temperature ?? 0,
    }),
    timestamp: params.timestamp ?? new Date(),
  });
}
