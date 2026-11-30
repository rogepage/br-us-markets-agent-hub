import type {
  TelemetryEvent,
  TelemetryPort,
} from '../../../domain/ports/outbound/telemetry.port';

export class StructuredLoggerTelemetryAdapter implements TelemetryPort {
  private readonly events: TelemetryEvent[] = [];

  public async logInteraction(event: TelemetryEvent): Promise<void> {
    this.events.push(event);
    if (process.env.NODE_ENV !== 'test') {
      console.info(
        JSON.stringify({
          event: 'superagente.chat.interaction',
          requestId: event.requestId,
          sessionId: event.sessionId,
          route: event.route,
          attendant: event.attendant,
          provider: event.provider,
          model: event.model,
          citationIds: event.citationIds,
          durationMs: event.durationMs,
          timestamp: event.timestamp.toISOString(),
        })
      );
    }
  }

  public getRecordedEvents(): readonly TelemetryEvent[] {
    return this.events;
  }
}
