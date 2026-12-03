import type { LLMProviderId } from '../value-objects/market-scope';

export class DomainError extends Error {
  public readonly code: string;
  public readonly statusCode: number;

  constructor(code: string, message: string, statusCode = 400) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export class InvalidInputError extends DomainError {
  constructor(message: string) {
    super('INVALID_INPUT', message, 400);
    this.name = 'InvalidInputError';
  }
}

export class LLMInvalidApiKeyError extends DomainError {
  public readonly provider: LLMProviderId;

  constructor(provider: LLMProviderId, details?: string) {
    super(
      'LLM_INVALID_API_KEY',
      details ||
        `Chave de API ausente ou inválida para o provedor '${provider}'. Configure uma chave válida ou utilize o provedor padrão gratuito (Google Gemini).`,
      401
    );
    this.name = 'LLMInvalidApiKeyError';
    this.provider = provider;
  }
}

export class LLMQuotaExceededError extends DomainError {
  public readonly provider: LLMProviderId;

  constructor(provider: LLMProviderId) {
    super(
      'LLM_QUOTA_EXCEEDED',
      `Limite de requisições (Rate Limit / Quota) atingido no provedor '${provider}'. Aguarde alguns instantes ou configure uma chave alternativa nas configurações de IA.`,
      429
    );
    this.name = 'LLMQuotaExceededError';
    this.provider = provider;
  }
}

export class LLMProviderUnavailableError extends DomainError {
  public readonly provider: LLMProviderId;

  constructor(provider: LLMProviderId, details?: string) {
    super(
      'LLM_PROVIDER_UNAVAILABLE',
      details ||
        `O provedor de IA '${provider}' está temporariamente indisponível. Tente novamente em instantes.`,
      503
    );
    this.name = 'LLMProviderUnavailableError';
    this.provider = provider;
  }
}

export class RateLimitExceededError extends DomainError {
  public readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super(
      'RATE_LIMIT_EXCEEDED',
      `Muitas requisições em sequência. Por favor, aguarde ${retryAfterSeconds}s antes de enviar uma nova pergunta.`,
      429
    );
    this.name = 'RateLimitExceededError';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
