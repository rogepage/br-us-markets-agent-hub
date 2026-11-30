import { describe, expect, it } from 'vitest';
import { LLMInvalidApiKeyError } from '../../src/domain/errors/domain-errors';
import {
  createRequestContext,
  maskApiKey,
} from '../../src/domain/value-objects/request-context';
import { LLMProviderStrategyFactory } from '../../src/infrastructure/adapters/llm/llm-provider-strategy.factory';
import { createSuperAgenteContainer } from '../../src/infrastructure/di/container';

describe('LLMProviderStrategyFactory — Multi-Provider & BYOK', () => {
  const factory = new LLMProviderStrategyFactory();

  it('resolves the default Gemini strategy when no custom provider is specified', () => {
    const strategy = factory.resolve({ provider: 'gemini' });
    expect(strategy.providerId).toBe('gemini');
  });

  it('dynamically resolves OpenAI, Anthropic, Groq, and OpenRouter strategies', () => {
    expect(factory.resolve({ provider: 'openai' }).providerId).toBe('openai');
    expect(factory.resolve({ provider: 'anthropic' }).providerId).toBe('anthropic');
    expect(factory.resolve({ provider: 'groq' }).providerId).toBe('groq');
    expect(factory.resolve({ provider: 'openrouter' }).providerId).toBe(
      'openrouter'
    );
  });

  it('masks BYOK API keys safely for observability', () => {
    expect(maskApiKey(undefined)).toBe('(env-default)');
    expect(maskApiKey('AIzaSyD91234567890xyz')).toBe('AIza****yz');
    expect(maskApiKey('sk-proj-9876543210abcdef')).toBe('sk-p****ef');
  });

  it('throws LLMInvalidApiKeyError when a non-default BYOK provider is selected without a valid API key', async () => {
    const container = createSuperAgenteContainer();
    const ctx = createRequestContext({
      sessionId: 'sess_byok_err',
      providerConfig: {
        provider: 'openai',
        model: 'gpt-4o-mini',
        apiKey: '',
      },
    });

    await expect(
      container.chatUseCase.execute({
        context: ctx,
        messageText: 'Como funciona a B3?',
      })
    ).rejects.toThrow(LLMInvalidApiKeyError);
  });
});
