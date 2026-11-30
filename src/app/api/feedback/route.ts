import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { DomainError } from '../../../domain/errors/domain-errors';
import { createRequestContext } from '../../../domain/value-objects/request-context';
import { getAppContainer } from '../../../infrastructure/di/container';

const FeedbackRequestSchema = z.object({
  sessionId: z.string().min(1, 'sessionId é obrigatório'),
  feedback: z.string().min(1, 'feedback é obrigatório'),
});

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

    const context = createRequestContext({
      requestId: incomingRequestId,
      sessionId: parsed.data.sessionId,
    });

    const container = getAppContainer();
    const result = await container.feedbackUseCase.execute({
      context,
      feedbackTextOrEmoji: parsed.data.feedback,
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
