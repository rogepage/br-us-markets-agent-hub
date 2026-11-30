import type { FeedbackType } from '../../value-objects/market-scope';
import type { RequestContext } from '../../value-objects/request-context';

export interface SubmitFeedbackInput {
  readonly context: RequestContext;
  readonly feedbackTextOrEmoji: string;
}

export interface SubmitFeedbackResult {
  readonly requestId: string;
  readonly accepted: boolean;
  readonly feedbackType?: FeedbackType;
  readonly threadId?: string;
  readonly replyMessage: string;
}

export interface FeedbackUseCasePort {
  execute(input: SubmitFeedbackInput): Promise<SubmitFeedbackResult>;
}
