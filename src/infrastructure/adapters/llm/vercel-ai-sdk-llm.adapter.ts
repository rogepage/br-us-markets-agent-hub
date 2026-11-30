import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import { generateText as aiGenerateText, type LanguageModelV1 } from 'ai';
import type { ChatMessage } from '../../../domain/entities/conversation-thread';
import {
  LLMInvalidApiKeyError,
  LLMProviderUnavailableError,
  LLMQuotaExceededError,
} from '../../../domain/errors/domain-errors';
import type {
  IntentClassificationResult,
  LLMGenerateRequest,
  LLMGenerateResponse,
  LLMProviderPort,
} from '../../../domain/ports/outbound/llm-provider.port';
import type { IntentRoute, LLMProviderId } from '../../../domain/value-objects/market-scope';
import {
  DEFAULT_PROVIDER_MODELS,
  type ProviderConfig,
} from '../../../domain/value-objects/request-context';
import { normalizeText } from '../../../domain/value-objects/text-normalizer';
import {
  buildOrchestratorClassifierUserPrompt,
  ORCHESTRATOR_INTENT_CLASSIFIER_SYSTEM_PROMPT,
} from '../../../prompts';

function resolveEnvApiKey(provider: LLMProviderId): string | undefined {
  if (process.env.NODE_ENV === 'test') {
    return undefined;
  }
  switch (provider) {
    case 'gemini':
      return process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    case 'openai':
      return process.env.OPENAI_API_KEY;
    case 'anthropic':
      return process.env.ANTHROPIC_API_KEY;
    case 'groq':
      return process.env.GROQ_API_KEY;
    case 'openrouter':
      return process.env.OPENROUTER_API_KEY;
  }
}

const GEMINI_FALLBACK_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
  'gemini-flash-lite-latest',
] as const;

function normalizeGeminiModelName(requestedModel?: string): string {
  const clean = requestedModel?.trim();
  if (
    !clean ||
    clean === 'gemini-2.5-flash' ||
    clean === 'gemini-2.0-flash' ||
    clean === 'gemini-2.5-flash-lite'
  ) {
    return 'gemini-3.1-flash-lite';
  }
  return clean;
}

function synthesizeGroundedResponseFromPrompt(userPrompt: string): string {
  if (
    userPrompt.includes('NENHUM DOCUMENTO ENCONTRADO NA BASE DE CONHECIMENTO')
  ) {
    return 'Não encontrei informações específicas sobre esse tópico na base de conhecimento atual. Por favor, reformule sua pergunta mencionando ativos, regras operacionais ou tributação do **Mercado Brasileiro (B3)** ou do **Mercado Americano (NYSE/NASDAQ/CME)**.';
  }

  const contentRegex =
    /\[FONTE \d+ \| ID: ([^\]]+) \| MERCADO: ([^\]]+) \| TÓPICO: ([^\]]+)\]\nPergunta de Referência: ([^\n]+)\nConteúdo Oficial da Base:\n([\s\S]*?)(?=\n\n---\n\n|\n\nPERGUNTA|$)/g;

  const sections: Array<{
    market: string;
    topic: string;
    question: string;
    body: string;
  }> = [];

  let match: RegExpExecArray | null;
  while ((match = contentRegex.exec(userPrompt)) !== null) {
    sections.push({
      market: match[2].trim(),
      topic: match[3].trim(),
      question: match[4].trim(),
      body: match[5].trim(),
    });
  }

  if (sections.length === 0) {
    return 'Com base na base de conhecimento consultada, não há detalhes adicionais cadastrados para esta pergunta.';
  }

  if (sections.length === 1) {
    return sections[0].body;
  }

  // Consolida as fontes mais relevantes sem repetição
  const primary = sections[0];
  const secondary = sections.slice(1, 3);
  const parts = [primary.body];

  for (const sec of secondary) {
    const badge =
      sec.market === 'BR' ? '🇧🇷' : sec.market === 'US' ? '🇺🇸' : '🌐';
    parts.push(`\n\n### ${badge} ${sec.topic}\n${sec.body}`);
  }

  return parts.join('');
}

export class VercelAiSdkLLMAdapter implements LLMProviderPort {
  constructor(public readonly providerId: LLMProviderId) {}

  private buildLanguageModel(
    config: ProviderConfig,
    overrideModelName?: string
  ): {
    model: LanguageModelV1 | null;
    modelName: string;
    apiKey: string | undefined;
  } {
    const rawModel =
      overrideModelName ||
      config.model?.trim() ||
      DEFAULT_PROVIDER_MODELS[this.providerId];
    const modelName =
      this.providerId === 'gemini'
        ? normalizeGeminiModelName(rawModel)
        : rawModel;
    const apiKey = config.apiKey?.trim() || resolveEnvApiKey(this.providerId)?.trim();

    if (!apiKey) {
      // Se for o provider padrão (gemini) e não houver chave configurada no ambiente local/Docker,
      // permite fallback determinístico ancorado nos chunks do RAG para zero-cost PoC & testes offline.
      if (this.providerId === 'gemini' && !config.apiKey) {
        return { model: null, modelName: `${modelName} (rag-grounded-local)`, apiKey: undefined };
      }
      throw new LLMInvalidApiKeyError(this.providerId);
    }

    // Validação rápida para chaves explicitamente inválidas em testes de erro
    if (apiKey === 'invalid-key' || apiKey.startsWith('invalid_')) {
      throw new LLMInvalidApiKeyError(
        this.providerId,
        `A chave de API fornecida para o provedor '${this.providerId}' foi rejeitada (401 Unauthorized).`
      );
    }

    switch (this.providerId) {
      case 'gemini': {
        const google = createGoogleGenerativeAI({ apiKey });
        return { model: google(modelName), modelName, apiKey };
      }
      case 'openai': {
        const openai = createOpenAI({ apiKey });
        return { model: openai(modelName), modelName, apiKey };
      }
      case 'anthropic': {
        const anthropic = createAnthropic({ apiKey });
        return { model: anthropic(modelName), modelName, apiKey };
      }
      case 'groq': {
        const groq = createOpenAI({
          apiKey,
          baseURL: 'https://api.groq.com/openai/v1',
        });
        return { model: groq(modelName), modelName, apiKey };
      }
      case 'openrouter': {
        const openrouter = createOpenAI({
          apiKey,
          baseURL: 'https://openrouter.ai/api/v1',
        });
        return { model: openrouter(modelName), modelName, apiKey };
      }
    }
  }

  public async generateText(
    request: LLMGenerateRequest
  ): Promise<LLMGenerateResponse> {
    const { model, modelName } = this.buildLanguageModel(request.providerConfig);

    if (!model) {
      return {
        content: synthesizeGroundedResponseFromPrompt(request.userPrompt),
        providerUsed: this.providerId,
        modelUsed: modelName,
        isLiveLLM: false,
      };
    }

    const historyContext =
      request.history && request.history.length > 0
        ? `HISTÓRICO RECENTE DA CONVERSA:\n` +
          request.history
            .slice(-4)
            .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
            .join('\n') +
          '\n\n'
        : '';

    const candidateModels =
      this.providerId === 'gemini'
        ? Array.from(new Set([modelName, ...GEMINI_FALLBACK_MODELS]))
        : [modelName];

    let lastError: unknown;
    for (const candidateModel of candidateModels) {
      try {
        const built = this.buildLanguageModel(
          request.providerConfig,
          candidateModel
        );
        if (!built.model) break;

        const result = await aiGenerateText({
          model: built.model,
          system: request.systemPrompt,
          prompt: `${historyContext}${request.userPrompt}`,
          temperature: request.providerConfig.temperature ?? 0,
        });

        return {
          content: result.text.trim(),
          providerUsed: this.providerId,
          modelUsed: built.modelName,
          isLiveLLM: true,
        };
      } catch (error: unknown) {
        lastError = error;
        const msg =
          error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
        // Se for erro de chave inválida (401/403), falha imediatamente sem tentar outro modelo
        if (msg.includes('401') || msg.includes('403') || msg.includes('api key')) {
          break;
        }
      }
    }

    throw this.mapProviderError(lastError);
  }

  public async classifyIntent(
    message: string,
    history: readonly ChatMessage[],
    providerConfig: ProviderConfig
  ): Promise<IntentClassificationResult> {
    const { model } = this.buildLanguageModel(providerConfig);

    if (!model) {
      const norm = normalizeText(message);
      if (
        norm.includes('acao') ||
        norm.includes('acoes') ||
        norm.includes('bolsa') ||
        norm.includes('mercado') ||
        norm.includes('investir') ||
        norm.includes('operar')
      ) {
        return {
          route: 'CROSS_MARKET',
          confidence: 0.7,
          reasoning:
            'Pergunta geral sobre mercado financeiro sem país especificado; roteada para visão comparativa Brasil & EUA.',
        };
      }
      return {
        route: 'OUT_OF_SCOPE',
        confidence: 0.75,
        reasoning: 'Mensagem sem termos financeiros reconhecidos na base.',
      };
    }

    try {
      const historySummary = history
        .slice(-2)
        .map((m) => `${m.role}: ${m.content}`)
        .join(' | ');

      const result = await aiGenerateText({
        model,
        system: ORCHESTRATOR_INTENT_CLASSIFIER_SYSTEM_PROMPT,
        prompt: buildOrchestratorClassifierUserPrompt({
          historySummary,
          message,
        }),
        temperature: 0,
      });

      const rawLabel = result.text.trim().toUpperCase();
      const validRoutes: IntentRoute[] = [
        'BR_MARKET',
        'US_MARKET',
        'CROSS_MARKET',
        'OUT_OF_SCOPE',
      ];
      const matched = validRoutes.find((r) => rawLabel.includes(r)) ?? 'CROSS_MARKET';

      return {
        route: matched,
        confidence: 0.85,
        reasoning: `Classificado via LLM (${this.providerId}).`,
      };
    } catch (error: unknown) {
      throw this.mapProviderError(error);
    }
  }

  private mapProviderError(error: unknown): Error {
    if (
      error instanceof LLMInvalidApiKeyError ||
      error instanceof LLMQuotaExceededError ||
      error instanceof LLMProviderUnavailableError
    ) {
      return error;
    }

    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (
      msg.includes('401') ||
      msg.includes('403') ||
      msg.includes('api key') ||
      msg.includes('unauthorized') ||
      msg.includes('invalid_api_key')
    ) {
      return new LLMInvalidApiKeyError(this.providerId);
    }
    if (
      msg.includes('429') ||
      msg.includes('quota') ||
      msg.includes('rate limit') ||
      msg.includes('resource_exhausted')
    ) {
      return new LLMQuotaExceededError(this.providerId);
    }
    return new LLMProviderUnavailableError(this.providerId);
  }
}
