import type {
  AttendantId,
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

export interface TelemetryPort {
  logInteraction(event: TelemetryEvent): Promise<void>;
}
