import type {
  ChatMessage,
  ChatReply,
} from '../../entities/conversation-thread';
import type { ForcedMarketMode } from '../../value-objects/market-scope';
import type { RequestContext } from '../../value-objects/request-context';

export interface ChatOrchestrationInput {
  readonly context: RequestContext;
  readonly messageText: string;
  readonly forcedMarket?: ForcedMarketMode;
  readonly clientHistory?: readonly ChatMessage[];
  readonly enableResponseReview?: boolean;
}

export interface ChatOrchestrationUseCasePort {
  execute(input: ChatOrchestrationInput): Promise<ChatReply>;
}
