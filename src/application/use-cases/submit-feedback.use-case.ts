import { InvalidInputError } from '../../domain/errors/domain-errors';
import type {
  FeedbackUseCasePort,
  SubmitFeedbackInput,
  SubmitFeedbackResult,
} from '../../domain/ports/inbound/feedback-use-case.port';
import type { ConversationMemoryPort } from '../../domain/ports/outbound/conversation-memory.port';
import { getFeedbackType } from '../../domain/value-objects/text-normalizer';

export class SubmitFeedbackUseCase implements FeedbackUseCasePort {
  constructor(private readonly memoryPort: ConversationMemoryPort) {}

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

    if (!lastThread) {
      return {
        requestId: input.context.requestId,
        accepted: false,
        feedbackType,
        replyMessage: 'Não há conversa ativa para associar o feedback.',
      };
    }

    await this.memoryPort.recordFeedbackAndClearMemory(
      input.context.sessionId,
      lastThread.threadId,
      feedbackType
    );

    return {
      requestId: input.context.requestId,
      accepted: true,
      feedbackType,
      threadId: lastThread.threadId,
      replyMessage:
        'Agradecemos sua avaliação! O contexto da conversa atual foi encerrado para você iniciar uma nova consulta quando quiser.',
    };
  }
}
