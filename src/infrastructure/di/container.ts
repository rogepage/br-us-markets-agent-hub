import { MarketOrchestratorService } from '../../application/orchestrator/market-orchestrator.service';
import { BrazilMarketStrategy } from '../../application/strategies/brazil-market.strategy';
import { CrossMarketStrategy } from '../../application/strategies/cross-market.strategy';
import type { MarketSpecialistStrategy } from '../../application/strategies/market-specialist.strategy';
import { USMarketStrategy } from '../../application/strategies/us-market.strategy';
import { ProcessChatMessageUseCase } from '../../application/use-cases/process-chat-message.use-case';
import { SubmitFeedbackUseCase } from '../../application/use-cases/submit-feedback.use-case';
import type { KnowledgeItem } from '../../domain/entities/knowledge-item';
import type { ChatOrchestrationUseCasePort } from '../../domain/ports/inbound/chat-orchestration-use-case.port';
import type { FeedbackUseCasePort } from '../../domain/ports/inbound/feedback-use-case.port';
import type { ClockPort } from '../../domain/ports/outbound/clock.port';
import type { ConversationMemoryPort } from '../../domain/ports/outbound/conversation-memory.port';
import type { EmbeddingProviderPort } from '../../domain/ports/outbound/embedding-provider.port';
import type { KnowledgeRetrieverPort } from '../../domain/ports/outbound/knowledge-retriever.port';
import type { LLMProviderStrategyFactoryPort } from '../../domain/ports/outbound/llm-provider.port';
import type { RateLimiterPort } from '../../domain/ports/outbound/rate-limiter.port';
import type { TelemetryPort } from '../../domain/ports/outbound/telemetry.port';
import { SystemClockAdapter } from '../adapters/clock/system-clock.adapter';
import { GeminiEmbeddingAdapter } from '../adapters/llm/gemini-embedding.adapter';
import { LLMProviderStrategyFactory } from '../adapters/llm/llm-provider-strategy.factory';
import { InMemoryConversationMemoryAdapter } from '../adapters/memory/in-memory-conversation.adapter';
import { loadKnowledgeItemsFromDisk } from '../adapters/rag/file-knowledge-loader';
import { HybridInMemoryRetrieverAdapter } from '../adapters/rag/hybrid-in-memory-retriever.adapter';
import { InMemorySlidingWindowRateLimiterAdapter } from '../adapters/security/in-memory-rate-limiter.adapter';
import { StructuredLoggerTelemetryAdapter } from '../adapters/telemetry/structured-logger-telemetry.adapter';

export interface SuperAgenteContainer {
  readonly clockPort: ClockPort;
  readonly telemetryPort: TelemetryPort;
  readonly memoryPort: ConversationMemoryPort;
  readonly rateLimiterPort: RateLimiterPort;
  readonly embeddingProviderPort: EmbeddingProviderPort;
  readonly knowledgeRetrieverPort: KnowledgeRetrieverPort;
  readonly llmStrategyFactory: LLMProviderStrategyFactoryPort;
  readonly marketOrchestrator: MarketOrchestratorService;
  readonly marketStrategies: readonly MarketSpecialistStrategy[];
  readonly chatUseCase: ChatOrchestrationUseCasePort;
  readonly feedbackUseCase: FeedbackUseCasePort;
}

export interface CreateContainerOverrides {
  readonly clockPort?: ClockPort;
  readonly telemetryPort?: TelemetryPort;
  readonly memoryPort?: ConversationMemoryPort;
  readonly rateLimiterPort?: RateLimiterPort;
  readonly embeddingProviderPort?: EmbeddingProviderPort;
  readonly knowledgeRetrieverPort?: KnowledgeRetrieverPort;
  readonly llmStrategyFactory?: LLMProviderStrategyFactoryPort;
  readonly knowledgeItems?: readonly KnowledgeItem[];
  readonly sessionTtlMinutes?: number;
  readonly enableResponseReview?: boolean;
}

/**
 * Composition Root (Dependency Injection Container).
 * Instancia e injeta todas as dependências via construtor,
 * sem qualquer estado global de usuário/requisição.
 */
export function createSuperAgenteContainer(
  overrides: CreateContainerOverrides = {}
): SuperAgenteContainer {
  const clockPort = overrides.clockPort ?? new SystemClockAdapter();
  const telemetryPort =
    overrides.telemetryPort ?? new StructuredLoggerTelemetryAdapter();
  const memoryPort =
    overrides.memoryPort ?? new InMemoryConversationMemoryAdapter();
  const rateLimitMax = Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 20;
  const rateLimiterPort =
    overrides.rateLimiterPort ??
    new InMemorySlidingWindowRateLimiterAdapter(clockPort, rateLimitMax, 60_000);
  const embeddingProviderPort =
    overrides.embeddingProviderPort ?? new GeminiEmbeddingAdapter();

  const knowledgeItems =
    overrides.knowledgeItems ?? loadKnowledgeItemsFromDisk();
  const knowledgeRetrieverPort =
    overrides.knowledgeRetrieverPort ??
    new HybridInMemoryRetrieverAdapter(knowledgeItems, embeddingProviderPort);

  const llmStrategyFactory =
    overrides.llmStrategyFactory ?? new LLMProviderStrategyFactory();

  const marketOrchestrator = new MarketOrchestratorService(llmStrategyFactory);

  const brazilStrategy = new BrazilMarketStrategy(
    knowledgeRetrieverPort,
    llmStrategyFactory
  );
  const usStrategy = new USMarketStrategy(
    knowledgeRetrieverPort,
    llmStrategyFactory
  );
  const crossStrategy = new CrossMarketStrategy(
    knowledgeRetrieverPort,
    llmStrategyFactory
  );

  const marketStrategies: readonly MarketSpecialistStrategy[] = [
    brazilStrategy,
    usStrategy,
    crossStrategy,
  ];

  const feedbackUseCase = new SubmitFeedbackUseCase(memoryPort, telemetryPort);
  const sessionTtlMinutes =
    overrides.sessionTtlMinutes ??
    (Number(process.env.SESSION_TTL_MINUTES) || 15);
  const enableResponseReview =
    overrides.enableResponseReview ??
    process.env.ENABLE_RESPONSE_REVIEW === 'true';

  const chatUseCase = new ProcessChatMessageUseCase(
    marketOrchestrator,
    marketStrategies,
    memoryPort,
    feedbackUseCase,
    telemetryPort,
    clockPort,
    sessionTtlMinutes,
    enableResponseReview
  );

  return Object.freeze({
    clockPort,
    telemetryPort,
    memoryPort,
    rateLimiterPort,
    embeddingProviderPort,
    knowledgeRetrieverPort,
    llmStrategyFactory,
    marketOrchestrator,
    marketStrategies,
    chatUseCase,
    feedbackUseCase,
  });
}

let singletonContainer: SuperAgenteContainer | null = null;

export function getAppContainer(): SuperAgenteContainer {
  if (!singletonContainer) {
    singletonContainer = createSuperAgenteContainer();
  }
  return singletonContainer;
}
