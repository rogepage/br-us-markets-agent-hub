import type { ChatMessage, ConversationThread } from '../../entities/conversation-thread';
import type { FeedbackType } from '../../value-objects/market-scope';

export interface ConversationMemoryPort {
  getActiveThread(
    sessionId: string,
    now: Date,
    ttlMinutes: number
  ): Promise<ConversationThread | null>;

  getLastThreadForFeedback(sessionId: string): Promise<ConversationThread | null>;

  appendMessages(
    sessionId: string,
    threadId: string | null,
    newMessages: readonly ChatMessage[],
    now: Date
  ): Promise<ConversationThread>;

  recordFeedbackAndClearMemory(
    sessionId: string,
    threadId: string,
    feedback: FeedbackType
  ): Promise<void>;

  clearActiveMemory(sessionId: string): Promise<void>;
}
