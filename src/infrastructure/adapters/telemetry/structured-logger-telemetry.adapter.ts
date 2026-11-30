import fs from 'fs';
import path from 'path';
import type {
  FeedbackMetricsSummary,
  FeedbackTelemetryEvent,
  TelemetryEvent,
  TelemetryPort,
} from '../../../domain/ports/outbound/telemetry.port';

export class StructuredLoggerTelemetryAdapter implements TelemetryPort {
  private readonly events: TelemetryEvent[] = [];
  private readonly feedbacks: FeedbackTelemetryEvent[] = [];
  private readonly feedbackFilePath: string | null;

  constructor(customFeedbackFilePath?: string) {
    if (customFeedbackFilePath) {
      this.feedbackFilePath = customFeedbackFilePath;
    } else if (process.env.NODE_ENV === 'test') {
      this.feedbackFilePath = null;
    } else {
      this.feedbackFilePath = path.join(process.cwd(), 'logs', 'feedbacks.jsonl');
    }

    this.loadExistingFeedbacksFromDisk();
  }

  private resolveWritableFeedbackPath(): string | null {
    if (!this.feedbackFilePath) {
      return null;
    }
    try {
      const dir = path.dirname(this.feedbackFilePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      return this.feedbackFilePath;
    } catch {
      // Fallback para ambientes Serverless read-only (ex.: Vercel /tmp)
      return path.join('/tmp', 'superagente-feedbacks.jsonl');
    }
  }

  private loadExistingFeedbacksFromDisk(): void {
    const targetPath = this.feedbackFilePath;
    if (!targetPath) return;

    const candidates = [
      targetPath,
      path.join('/tmp', 'superagente-feedbacks.jsonl'),
    ];

    for (const file of candidates) {
      try {
        if (!fs.existsSync(file)) continue;
        const lines = fs
          .readFileSync(file, 'utf-8')
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);

        for (const line of lines) {
          const parsed = JSON.parse(line) as FeedbackTelemetryEvent & {
            timestamp: string;
          };
          this.feedbacks.push({
            ...parsed,
            timestamp: new Date(parsed.timestamp),
          });
        }
        break;
      } catch {
        // Ignora linhas/arquivos inválidos na inicialização
      }
    }
  }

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

  public async logFeedback(event: FeedbackTelemetryEvent): Promise<void> {
    this.feedbacks.push(event);

    const payload = {
      event: 'superagente.chat.feedback',
      requestId: event.requestId,
      sessionId: event.sessionId,
      threadId: event.threadId,
      messageId: event.messageId,
      feedback: event.feedback,
      route: event.route,
      attendant: event.attendant,
      provider: event.provider,
      model: event.model,
      questionSnippet: event.questionSnippet,
      timestamp: event.timestamp.toISOString(),
    };

    if (process.env.NODE_ENV !== 'test') {
      console.info(JSON.stringify(payload));
    }

    const writablePath = this.resolveWritableFeedbackPath();
    if (writablePath) {
      try {
        fs.appendFileSync(writablePath, `${JSON.stringify(payload)}\n`, 'utf-8');
      } catch {
        // Não interrompe o fluxo de resposta caso o sistema de arquivos esteja bloqueado
      }
    }
  }

  public async getFeedbackMetrics(): Promise<FeedbackMetricsSummary> {
    let positivo = 0;
    let negativo = 0;
    const byAttendant: Record<string, { positivo: number; negativo: number }> = {};
    const byRoute: Record<string, { positivo: number; negativo: number }> = {};

    for (const item of this.feedbacks) {
      if (item.feedback === 'positivo') {
        positivo += 1;
      } else {
        negativo += 1;
      }

      const attKey = item.attendant ?? 'UNKNOWN';
      if (!byAttendant[attKey]) {
        byAttendant[attKey] = { positivo: 0, negativo: 0 };
      }
      byAttendant[attKey][item.feedback] += 1;

      const routeKey = item.route ?? 'UNKNOWN';
      if (!byRoute[routeKey]) {
        byRoute[routeKey] = { positivo: 0, negativo: 0 };
      }
      byRoute[routeKey][item.feedback] += 1;
    }

    const total = this.feedbacks.length;
    const satisfactionRatePercent =
      total > 0 ? Number(((positivo / total) * 100).toFixed(1)) : 0;

    return {
      total,
      positivo,
      negativo,
      satisfactionRatePercent,
      byAttendant,
      byRoute,
      recent: [...this.feedbacks].reverse().slice(0, 20),
    };
  }

  public getRecordedEvents(): readonly TelemetryEvent[] {
    return this.events;
  }
}
