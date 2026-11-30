import type {
  AttendantId,
  FeedbackType,
  IntentRoute,
  LLMProviderId,
} from '../value-objects/market-scope';
import type { Citation } from '../value-objects/citation';

export type MessageRole = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  readonly id: string;
  readonly role: MessageRole;
  readonly content: string;
  readonly createdAt: Date;
  readonly route?: IntentRoute;
  readonly attendant?: AttendantId;
  readonly citations?: readonly Citation[];
}

export interface ConversationThread {
  readonly threadId: string;
  readonly sessionId: string;
  readonly messages: readonly ChatMessage[];
  readonly createdAt: Date;
  readonly lastActiveAt: Date;
  readonly feedback?: FeedbackType;
}

export interface StageTimings {
  readonly memoryMs: number;
  readonly orchestratorMs: number;
  readonly ragRetrievalMs: number;
  readonly llmGenerationMs: number;
  readonly orchestratorReviewMs?: number;
  readonly totalMs: number;
}

export interface OrchestratorReviewStatus {
  readonly enabled: boolean;
  readonly approved: boolean;
  readonly notes: string;
}

export interface ChatReply {
  readonly requestId: string;
  readonly sessionId: string;
  readonly threadId: string;
  readonly message: string;
  readonly route: IntentRoute;
  readonly attendant: AttendantId;
  readonly citations: readonly Citation[];
  readonly providerUsed: LLMProviderId;
  readonly modelUsed: string;
  readonly durationMs: number;
  readonly timings?: StageTimings;
  readonly disclaimer: string;
  readonly orchestratorReasoning?: string;
  readonly reviewStatus?: OrchestratorReviewStatus;
  readonly isLiveLLM?: boolean;
}
