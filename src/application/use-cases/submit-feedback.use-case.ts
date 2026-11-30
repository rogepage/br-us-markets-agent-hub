import { InvalidInputError } from '../../domain/errors/domain-errors';
import type {
  FeedbackUseCasePort,
  SubmitFeedbackInput,
  SubmitFeedbackResult,
} from '../../domain/ports/inbound/feedback-use-case.port';
import type { ConversationMemoryPort } from '../../domain/ports/outbound/conversation-memory.port';
import type { TelemetryPort } from '../../domain/ports/outbound/telemetry.port';
import { getFeedbackType } from '../../domain/value-objects/text-normalizer';

export class SubmitFeedbackUseCase implements FeedbackUseCasePort {
  constructor(
    private readonly memoryPort: ConversationMemoryPort,
    private readonly telemetryPort: TelemetryPort
  ) {}

  public async execute(input: SubmitFeedbackInput): Promise<SubmitFeedbackResult> {
    if (!input.context.sessionId) {
      throw new InvalidInputError('O identificador de sessão (sessionId) é obrigatório.');
    }

    const feedbackType = getFeedbackType(input.feedbackTextOrEmoji ?? '');
    if (!feedbackType) {
      throw new InvalidInputError(
        'Avaliação inválida. Envie 👍 (positivo) ou 👎 (negativo).'
      );
    }

    const lastThread = await this.memoryPort.getLastThreadForFeedback(
      input.context.sessionId
    );

    // Mesmo após um cold start Serverless (onde lastThread pode não estar na RAM),
    // se o cliente enviou metadados da mensagem/thread, registramos o feedback normalmente.
    const resolvedThreadId =
      lastThread?.threadId ??
      input.threadId ??
      (input.messageId ? `thr_${input.context.sessionId}` : undefined);

    if (!resolvedThreadId) {
      return {
        requestId: input.context.requestId,
        accepted: false,
        feedbackType,
        replyMessage: 'Não há conversa ativa para associar o feedback.',
      };
    }

    if (lastThread) {
      await this.memoryPort.recordFeedbackAndClearMemory(
        input.context.sessionId,
        lastThread.threadId,
        feedbackType
      );
    } else {
      await this.memoryPort.clearActiveMemory(input.context.sessionId);
    }

    const lastAssistantMsg = lastThread
      ? [...lastThread.messages].reverse().find((m) => m.role === 'assistant')
      : undefined;
    const lastUserMsg = lastThread
      ? [...lastThread.messages].reverse().find((m) => m.role === 'user')
      : undefined;

    await this.telemetryPort.logFeedback({
      requestId: input.context.requestId,
      sessionId: input.context.sessionId,
      threadId: resolvedThreadId,
      messageId: input.messageId ?? lastAssistantMsg?.id,
      feedback: feedbackType,
      route: input.route ?? lastAssistantMsg?.route,
      attendant: input.attendant ?? lastAssistantMsg?.attendant,
      provider: input.provider ?? input.context.providerConfig.provider,
      model: input.model ?? input.context.providerConfig.model,
      questionSnippet: (input.questionSnippet ?? lastUserMsg?.content)?.slice(0, 140),
      timestamp: input.context.timestamp,
    });

    return {
      requestId: input.context.requestId,
      accepted: true,
      feedbackType,
      threadId: resolvedThreadId,
      messageId: input.messageId ?? lastAssistantMsg?.id,
      replyMessage:
        feedbackType === 'positivo'
          ? 'Obrigado pelo 👍! Sua avaliação positiva foi registrada.'
          : 'Obrigado pelo 👎! Sua avaliação foi registrada para melhorarmos as respostas.',
    };
  }
}
