import type {
  AttendantId,
  FeedbackType,
  IntentRoute,
  LLMProviderId,
} from '../../value-objects/market-scope';

export interface TelemetryEvent {
  readonly requestId: string;
  readonly sessionId: string;
  readonly route: IntentRoute;
  readonly attendant: AttendantId;
  readonly provider: LLMProviderId;
  readonly model: string;
  readonly citationIds: readonly string[];
  readonly durationMs: number;
  readonly timestamp: Date;
}

export interface FeedbackTelemetryEvent {
  readonly requestId: string;
  readonly sessionId: string;
  readonly threadId: string;
  readonly messageId?: string;
  readonly feedback: FeedbackType;
  readonly route?: IntentRoute;
  readonly attendant?: AttendantId;
  readonly provider?: LLMProviderId;
  readonly model?: string;
  readonly questionSnippet?: string;
  readonly timestamp: Date;
}

export interface FeedbackMetricsSummary {
  readonly total: number;
  readonly positivo: number;
  readonly negativo: number;
  readonly satisfactionRatePercent: number;
  readonly byAttendant: Record<string, { positivo: number; negativo: number }>;
  readonly byRoute: Record<string, { positivo: number; negativo: number }>;
  readonly recent: readonly FeedbackTelemetryEvent[];
}

export interface TelemetryPort {
  logInteraction(event: TelemetryEvent): Promise<void>;
  logFeedback(event: FeedbackTelemetryEvent): Promise<void>;
  getFeedbackMetrics(): Promise<FeedbackMetricsSummary>;
}
