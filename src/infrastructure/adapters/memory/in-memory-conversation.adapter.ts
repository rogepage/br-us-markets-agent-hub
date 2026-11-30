import type {
  ChatMessage,
  ConversationThread,
} from '../../../domain/entities/conversation-thread';
import type { ConversationMemoryPort } from '../../../domain/ports/outbound/conversation-memory.port';
import type { FeedbackType } from '../../../domain/value-objects/market-scope';
import { isThreadExpired } from '../../../domain/value-objects/text-normalizer';

/**
 * Evolução da lógica de `app/firestoredb.py` do projeto base (`cross-service-superagente`),
 * implementando o contrato `ConversationMemoryPort` sem estado global de usuário/thread.
 */
export class InMemoryConversationMemoryAdapter implements ConversationMemoryPort {
  private readonly activeThreadBySession = new Map<string, string>();
  private readonly threadsById = new Map<string, ConversationThread>();
  private readonly sessionThreadHistory = new Map<string, string[]>();

  public async getActiveThread(
    sessionId: string,
    now: Date,
    ttlMinutes: number
  ): Promise<ConversationThread | null> {
    const activeThreadId = this.activeThreadBySession.get(sessionId);
    if (!activeThreadId) {
      return null;
    }

    const thread = this.threadsById.get(activeThreadId);
    if (!thread) {
      this.activeThreadBySession.delete(sessionId);
      return null;
    }

    if (thread.feedback || isThreadExpired(thread.lastActiveAt, now, ttlMinutes)) {
      this.activeThreadBySession.delete(sessionId);
      return null;
    }

    return thread;
  }

  public async getLastThreadForFeedback(
    sessionId: string
  ): Promise<ConversationThread | null> {
    const activeThreadId = this.activeThreadBySession.get(sessionId);
    if (activeThreadId) {
      const active = this.threadsById.get(activeThreadId);
      if (active) {
        return active;
      }
    }

    const historyIds = this.sessionThreadHistory.get(sessionId) ?? [];
    for (let i = historyIds.length - 1; i >= 0; i--) {
      const thread = this.threadsById.get(historyIds[i]);
      if (thread && !thread.feedback) {
        return thread;
      }
    }

    return null;
  }

  public async appendMessages(
    sessionId: string,
    threadId: string | null,
    newMessages: readonly ChatMessage[],
    now: Date
  ): Promise<ConversationThread> {
    const existing = threadId ? this.threadsById.get(threadId) : undefined;

    if (existing) {
      const updated: ConversationThread = {
        ...existing,
        messages: [...existing.messages, ...newMessages],
        lastActiveAt: now,
      };
      this.threadsById.set(updated.threadId, updated);
      this.activeThreadBySession.set(sessionId, updated.threadId);
      return updated;
    }

    const newThreadId =
      threadId ?? `thr_${sessionId}_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`;
    const created: ConversationThread = {
      threadId: newThreadId,
      sessionId,
      messages: [...newMessages],
      createdAt: now,
      lastActiveAt: now,
    };

    this.threadsById.set(newThreadId, created);
    this.activeThreadBySession.set(sessionId, newThreadId);

    const list = this.sessionThreadHistory.get(sessionId) ?? [];
    list.push(newThreadId);
    this.sessionThreadHistory.set(sessionId, list);

    return created;
  }

  public async recordFeedbackAndClearMemory(
    sessionId: string,
    threadId: string,
    feedback: FeedbackType
  ): Promise<void> {
    const existing = this.threadsById.get(threadId);
    if (existing) {
      this.threadsById.set(threadId, {
        ...existing,
        feedback,
      });
    }
    this.activeThreadBySession.delete(sessionId);
  }

  public async clearActiveMemory(sessionId: string): Promise<void> {
    this.activeThreadBySession.delete(sessionId);
  }
}
