import type {
  AttendantId,
  FeedbackType,
  IntentRoute,
  LLMProviderId,
} from '../../value-objects/market-scope';
import type { RequestContext } from '../../value-objects/request-context';

export interface SubmitFeedbackInput {
  readonly context: RequestContext;
  readonly feedbackTextOrEmoji: string;
  readonly messageId?: string;
  readonly threadId?: string;
  readonly route?: IntentRoute;
  readonly attendant?: AttendantId;
  readonly provider?: LLMProviderId;
  readonly model?: string;
  readonly questionSnippet?: string;
}

export interface SubmitFeedbackResult {
  readonly requestId: string;
  readonly accepted: boolean;
  readonly feedbackType?: FeedbackType;
  readonly threadId?: string;
  readonly messageId?: string;
  readonly replyMessage: string;
}

export interface FeedbackUseCasePort {
  execute(input: SubmitFeedbackInput): Promise<SubmitFeedbackResult>;
}
