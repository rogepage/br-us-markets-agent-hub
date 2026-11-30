import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { DomainError } from '../../../domain/errors/domain-errors';
import { createRequestContext } from '../../../domain/value-objects/request-context';
import { getAppContainer } from '../../../infrastructure/di/container';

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

export async function GET(): Promise<NextResponse> {
  const container = getAppContainer();
  const metrics = await container.telemetryPort.getFeedbackMetrics();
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
