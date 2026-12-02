import type { ChatMessage, ChatReply } from '../../domain/entities/conversation-thread';
import { InvalidInputError } from '../../domain/errors/domain-errors';
import type {
  ChatOrchestrationInput,
  ChatOrchestrationUseCasePort,
} from '../../domain/ports/inbound/chat-orchestration-use-case.port';
import type { FeedbackUseCasePort } from '../../domain/ports/inbound/feedback-use-case.port';
import type { ClockPort } from '../../domain/ports/outbound/clock.port';
import type { ConversationMemoryPort } from '../../domain/ports/outbound/conversation-memory.port';
import type { TelemetryPort } from '../../domain/ports/outbound/telemetry.port';
import {
  EDUCATIONAL_DISCLAIMERS,
  type IntentRoute,
} from '../../domain/value-objects/market-scope';
import { DEFAULT_PROVIDER_MODELS } from '../../domain/value-objects/request-context';
import {
  isFeedbackEmoji,
  isGratitudeMessage,
  isThreadExpired,
} from '../../domain/value-objects/text-normalizer';
import {
  getLocalizedGratitudeMessage,
  getLocalizedOutOfScopeMessage,
  getLocalizedWelcomeMessage,
} from '../../prompts';
import type { MarketOrchestratorService } from '../orchestrator/market-orchestrator.service';
import type { MarketSpecialistStrategy } from '../strategies/market-specialist.strategy';

export class ProcessChatMessageUseCase implements ChatOrchestrationUseCasePort {
  private readonly strategyByRoute: ReadonlyMap<IntentRoute, MarketSpecialistStrategy>;

  constructor(
    private readonly orchestrator: MarketOrchestratorService,
    strategies: readonly MarketSpecialistStrategy[],
    private readonly memoryPort: ConversationMemoryPort,
    private readonly feedbackUseCase: FeedbackUseCasePort,
    private readonly telemetryPort: TelemetryPort,
    private readonly clockPort: ClockPort,
    private readonly sessionTtlMinutes = 15,
    private readonly defaultEnableResponseReview = false
  ) {
    const map = new Map<IntentRoute, MarketSpecialistStrategy>();
    for (const strategy of strategies) {
      map.set(strategy.route, strategy);
    }
    this.strategyByRoute = map;
  }

  public async execute(input: ChatOrchestrationInput): Promise<ChatReply> {
    const totalStartPerf = performance.now();
    const trimmedMessage = input.messageText?.trim() ?? '';

    if (!trimmedMessage) {
      throw new InvalidInputError('A mensagem não pode estar vazia.');
    }
    if (!input.context.sessionId) {
      throw new InvalidInputError('O identificador de sessão (sessionId) é obrigatório.');
    }

    const now = this.clockPort.now();

    // 1. Caso a mensagem seja diretamente um emoji de avaliação (👍 ou 👎, com ou sem tom de pele)
    if (isFeedbackEmoji(trimmedMessage)) {
      const feedbackResult = await this.feedbackUseCase.execute({
        context: input.context,
        feedbackTextOrEmoji: trimmedMessage,
      });

      const durationMs = Math.max(1, Math.round(performance.now() - totalStartPerf));
      const modelUsed =
        input.context.providerConfig.model ??
        DEFAULT_PROVIDER_MODELS[input.context.providerConfig.provider];

      await this.telemetryPort.logInteraction({
        requestId: input.context.requestId,
        sessionId: input.context.sessionId,
        route: 'GREETING_OR_FEEDBACK',
        attendant: 'SYSTEM_FEEDBACK_HANDLER',
        provider: input.context.providerConfig.provider,
        model: modelUsed,
        citationIds: [],
        durationMs,
        timestamp: now,
      });

      return {
        requestId: input.context.requestId,
        sessionId: input.context.sessionId,
        threadId: feedbackResult.threadId ?? `thr_${input.context.sessionId}`,
        message: feedbackResult.replyMessage,
        route: 'GREETING_OR_FEEDBACK',
        attendant: 'SYSTEM_FEEDBACK_HANDLER',
        citations: [],
        providerUsed: input.context.providerConfig.provider,
        modelUsed,
        durationMs,
        timings: {
          memoryMs: 0,
          orchestratorMs: 0,
          ragRetrievalMs: 0,
          llmGenerationMs: 0,
          totalMs: durationMs,
        },
        disclaimer: EDUCATIONAL_DISCLAIMERS[input.context.locale],
      };
    }

    // 2. Carrega thread ativa (ou cria/hidrata se não existir ou estiver expirada pelo TTL)
    const memoryStartPerf = performance.now();
    let activeThread = await this.memoryPort.getActiveThread(
      input.context.sessionId,
      now,
      this.sessionTtlMinutes
    );

    if (
      !activeThread &&
      input.clientHistory &&
      input.clientHistory.length > 0
    ) {
      const lastClientMsg = input.clientHistory[input.clientHistory.length - 1];
      const lastClientDate =
        lastClientMsg.createdAt instanceof Date
          ? lastClientMsg.createdAt
          : new Date(lastClientMsg.createdAt);

      if (
        !Number.isNaN(lastClientDate.getTime()) &&
        !isThreadExpired(lastClientDate, now, this.sessionTtlMinutes)
      ) {
        activeThread = await this.memoryPort.appendMessages(
          input.context.sessionId,
          null,
          input.clientHistory,
          now
        );
      }
    }
    const memoryMs = Math.max(1, Math.round(performance.now() - memoryStartPerf));

    const history: readonly ChatMessage[] = activeThread ? activeThread.messages : [];

    // 3. Orquestrador classifica a intenção
    const orchestratorStartPerf = performance.now();
    const classification = await this.orchestrator.classify({
      messageText: trimmedMessage,
      history,
      providerConfig: input.context.providerConfig,
      forcedMarket: input.forcedMarket,
    });
    const orchestratorMs = Math.max(
      1,
      Math.round(performance.now() - orchestratorStartPerf)
    );

    const defaultModel =
      input.context.providerConfig.model ??
      DEFAULT_PROVIDER_MODELS[input.context.providerConfig.provider];

    // 4. Tratamento de saudações e agradecimentos (evoluindo o comportamento do cross-service)
    if (classification.route === 'GREETING_OR_FEEDBACK') {
      const replyText = isGratitudeMessage(trimmedMessage)
        ? getLocalizedGratitudeMessage(input.context.locale)
        : getLocalizedWelcomeMessage(input.context.locale);

      const updatedThread = await this.memoryPort.appendMessages(
        input.context.sessionId,
        activeThread?.threadId ?? null,
        [
          {
            id: `msg_u_${Date.now()}`,
            role: 'user',
            content: trimmedMessage,
            createdAt: now,
          },
          {
            id: `msg_a_${Date.now()}`,
            role: 'assistant',
            content: replyText,
            createdAt: now,
            route: 'GREETING_OR_FEEDBACK',
            attendant: 'SYSTEM_FEEDBACK_HANDLER',
            citations: [],
          },
        ],
        now
      );

      const durationMs = Math.max(1, Math.round(performance.now() - totalStartPerf));
      return {
        requestId: input.context.requestId,
        sessionId: input.context.sessionId,
        threadId: updatedThread.threadId,
        message: replyText,
        route: 'GREETING_OR_FEEDBACK',
        attendant: 'SYSTEM_FEEDBACK_HANDLER',
        citations: [],
        providerUsed: input.context.providerConfig.provider,
        modelUsed: defaultModel,
        durationMs,
        timings: {
          memoryMs,
          orchestratorMs,
          ragRetrievalMs: 0,
          llmGenerationMs: 0,
          totalMs: durationMs,
        },
        disclaimer: EDUCATIONAL_DISCLAIMERS[input.context.locale],
        orchestratorReasoning: classification.reasoning,
        isLiveLLM: false,
      };
    }

    // 5. Tratamento de perguntas fora de escopo (Guardrail)
    if (classification.route === 'OUT_OF_SCOPE') {
      const outOfScopeMsg = getLocalizedOutOfScopeMessage(input.context.locale);

      const updatedThread = await this.memoryPort.appendMessages(
        input.context.sessionId,
        activeThread?.threadId ?? null,
        [
          {
            id: `msg_u_${Date.now()}`,
            role: 'user',
            content: trimmedMessage,
            createdAt: now,
          },
          {
            id: `msg_a_${Date.now()}`,
            role: 'assistant',
            content: outOfScopeMsg,
            createdAt: now,
            route: 'OUT_OF_SCOPE',
            attendant: 'GUARDRAIL_OUT_OF_SCOPE',
            citations: [],
          },
        ],
        now
      );

      const durationMs = Math.max(1, Math.round(performance.now() - totalStartPerf));
      await this.telemetryPort.logInteraction({
        requestId: input.context.requestId,
        sessionId: input.context.sessionId,
        route: 'OUT_OF_SCOPE',
        attendant: 'GUARDRAIL_OUT_OF_SCOPE',
        provider: input.context.providerConfig.provider,
        model: defaultModel,
        citationIds: [],
        durationMs,
        timestamp: now,
      });

      return {
        requestId: input.context.requestId,
        sessionId: input.context.sessionId,
        threadId: updatedThread.threadId,
        message: outOfScopeMsg,
        route: 'OUT_OF_SCOPE',
        attendant: 'GUARDRAIL_OUT_OF_SCOPE',
        citations: [],
        providerUsed: input.context.providerConfig.provider,
        modelUsed: defaultModel,
        durationMs,
        timings: {
          memoryMs,
          orchestratorMs,
          ragRetrievalMs: 0,
          llmGenerationMs: 0,
          totalMs: durationMs,
        },
        disclaimer: EDUCATIONAL_DISCLAIMERS[input.context.locale],
        orchestratorReasoning: classification.reasoning,
        isLiveLLM: false,
      };
    }

    // 6. Seleção da Strategy especialista do mercado (BR_MARKET, US_MARKET ou CROSS_MARKET)
    const strategy = this.strategyByRoute.get(classification.route);
    if (!strategy) {
      throw new Error(`Nenhuma estratégia registrada para a rota: ${classification.route}`);
    }

    const executionOutput = await strategy.execute({
      context: input.context,
      question: trimmedMessage,
      history,
    });

    const reviewEnabled =
      input.enableResponseReview ?? this.defaultEnableResponseReview;
    let finalAnswer = executionOutput.answer;
    let orchestratorReviewMs = 0;
    let reviewStatus: ChatReply['reviewStatus'] = {
      enabled: false,
      approved: true,
      notes: 'Verificação de saída desativada (modo rápido).',
    };

    if (reviewEnabled) {
      const reviewStartPerf = performance.now();
      const reviewResult = await this.orchestrator.reviewResponse({
        route: classification.route,
        question: trimmedMessage,
        answer: executionOutput.answer,
        citations: executionOutput.citations,
        providerConfig: input.context.providerConfig,
      });
      orchestratorReviewMs = Math.max(
        1,
        Math.round(performance.now() - reviewStartPerf)
      );

      if (!reviewResult.approved && reviewResult.revisedAnswer) {
        finalAnswer = reviewResult.revisedAnswer;
      }

      reviewStatus = {
        enabled: true,
        approved: reviewResult.approved,
        notes: reviewResult.notes,
      };
    }

    const saveMemoryStart = performance.now();
    const updatedThread = await this.memoryPort.appendMessages(
      input.context.sessionId,
      activeThread?.threadId ?? null,
      [
        {
          id: `msg_u_${Date.now()}`,
          role: 'user',
          content: trimmedMessage,
          createdAt: now,
        },
        {
          id: `msg_a_${Date.now()}`,
          role: 'assistant',
          content: finalAnswer,
          createdAt: now,
          route: classification.route,
          attendant: executionOutput.attendant,
          citations: executionOutput.citations,
        },
      ],
      now
    );
    const saveMemoryMs = Math.round(performance.now() - saveMemoryStart);

    const durationMs = Math.max(1, Math.round(performance.now() - totalStartPerf));

    await this.telemetryPort.logInteraction({
      requestId: input.context.requestId,
      sessionId: input.context.sessionId,
      route: classification.route,
      attendant: executionOutput.attendant,
      provider: executionOutput.providerUsed,
      model: executionOutput.modelUsed,
      citationIds: executionOutput.citations.map((c) => c.id),
      durationMs,
      timestamp: now,
    });

    return {
      requestId: input.context.requestId,
      sessionId: input.context.sessionId,
      threadId: updatedThread.threadId,
      message: finalAnswer,
      route: classification.route,
      attendant: executionOutput.attendant,
      citations: executionOutput.citations,
      providerUsed: executionOutput.providerUsed,
      modelUsed: executionOutput.modelUsed,
      durationMs,
      timings: {
        memoryMs: memoryMs + saveMemoryMs,
        orchestratorMs,
        ragRetrievalMs: executionOutput.ragRetrievalMs,
        llmGenerationMs: executionOutput.llmGenerationMs,
        orchestratorReviewMs,
        totalMs: durationMs,
      },
      disclaimer: EDUCATIONAL_DISCLAIMERS[input.context.locale],
      orchestratorReasoning: classification.reasoning,
      reviewStatus,
      isLiveLLM: executionOutput.isLiveLLM ?? false,
    };
  }
}
