import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { DomainError, RateLimitExceededError } from '../../../domain/errors/domain-errors';
import { createRequestContext } from '../../../domain/value-objects/request-context';
import { getAppContainer } from '../../../infrastructure/di/container';

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.headers.get('x-real-ip')?.trim() || 'unknown-ip';
}

const FeedbackRequestSchema = z.object({
  sessionId: z.string().min(1, 'sessionId é obrigatório'),
  feedback: z.string().min(1, 'feedback é obrigatório'),
  messageId: z.string().optional(),
  threadId: z.string().optional(),
  route: z
    .enum([
      'BR_MARKET',
      'US_MARKET',
      'CROSS_MARKET',
      'GREETING_OR_FEEDBACK',
      'OUT_OF_SCOPE',
    ])
    .optional(),
  attendant: z
    .enum([
      'BR_MARKET_AGENT',
      'US_MARKET_AGENT',
      'CROSS_MARKET_ORCHESTRATOR',
      'SYSTEM_FEEDBACK_HANDLER',
      'GUARDRAIL_OUT_OF_SCOPE',
    ])
    .optional(),
  provider: z
    .enum(['gemini', 'openai', 'anthropic', 'groq', 'openrouter'])
    .optional(),
  model: z.string().optional(),
  questionSnippet: z.string().optional(),
});

export async function GET(req: NextRequest): Promise<NextResponse> {
  const adminToken = process.env.ADMIN_METRICS_TOKEN?.trim();
  const authHeader = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();
  const queryToken = req.nextUrl.searchParams.get('token')?.trim();
  const providedToken = authHeader || queryToken;

  if (adminToken && providedToken !== adminToken) {
    return NextResponse.json(
      {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Token administrativo inválido ou ausente para consultar métricas detalhadas.',
        },
      },
      { status: 401 }
    );
  }

  const container = getAppContainer();
  const metrics = await container.telemetryPort.getFeedbackMetrics();

  // Sem ADMIN_METRICS_TOKEN configurado, oculta dados individuais (sessionId/questionSnippet) por privacidade
  if (!adminToken) {
    return NextResponse.json(
      {
        total: metrics.total,
        positivo: metrics.positivo,
        negativo: metrics.negativo,
        satisfactionRatePercent: metrics.satisfactionRatePercent,
        byAttendant: metrics.byAttendant,
        byRoute: metrics.byRoute,
      },
      { status: 200 }
    );
  }

  return NextResponse.json(metrics, { status: 200 });
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const incomingRequestId = req.headers.get('x-request-id') ?? undefined;

  try {
    const rawBody = await req.json();
    const parsed = FeedbackRequestSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          requestId: incomingRequestId ?? `req_err_${Date.now()}`,
          error: {
            code: 'INVALID_FEEDBACK_PAYLOAD',
            message: parsed.error.issues.map((i) => i.message).join('; '),
          },
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const context = createRequestContext({
      requestId: incomingRequestId,
      sessionId: data.sessionId,
      providerConfig: data.provider
        ? { provider: data.provider, model: data.model }
        : undefined,
    });

    const container = getAppContainer();
    const clientIp = getClientIp(req);
    const rateCheck = await container.rateLimiterPort.consume(
      `feedback:${clientIp}`,
      30,
      60_000
    );
    if (!rateCheck.allowed) {
      const rateErr = new RateLimitExceededError(rateCheck.retryAfterSeconds);
      return NextResponse.json(
        {
          requestId: context.requestId,
          error: {
            code: rateErr.code,
            message: rateErr.message,
          },
        },
        {
          status: 429,
          headers: {
            'Retry-After': String(rateCheck.retryAfterSeconds),
          },
        }
      );
    }

    const result = await container.feedbackUseCase.execute({
      context,
      feedbackTextOrEmoji: data.feedback,
      messageId: data.messageId,
      threadId: data.threadId,
      route: data.route,
      attendant: data.attendant,
      provider: data.provider,
      model: data.model,
      questionSnippet: data.questionSnippet,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        'X-Request-ID': result.requestId,
      },
    });
  } catch (error: unknown) {
    if (error instanceof DomainError) {
      return NextResponse.json(
        {
          requestId: incomingRequestId ?? `req_err_${Date.now()}`,
          error: {
            code: error.code,
            message: error.message,
          },
        },
        { status: error.statusCode }
      );
    }

    return NextResponse.json(
      {
        requestId: incomingRequestId ?? `req_err_${Date.now()}`,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Erro ao processar feedback.',
        },
      },
      { status: 500 }
    );
  }
}
