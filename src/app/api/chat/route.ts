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

const ClientHistoryItemSchema = z.object({
  id: z.string(),
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string(),
  createdAt: z.string().optional(),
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
});

const ChatRequestSchema = z.object({
  sessionId: z.string().min(1, 'sessionId é obrigatório'),
  message: z.string().min(1, 'message é obrigatório').max(4000),
  locale: z.enum(['pt-BR', 'en-US', 'es-ES']).optional().default('pt-BR'),
  forcedMarket: z.enum(['AUTO', 'BR', 'US', 'CROSS']).optional().default('AUTO'),
  enableResponseReview: z.boolean().optional(),
  clientHistory: z.array(ClientHistoryItemSchema).max(12).optional(),
  providerConfig: z
    .object({
      provider: z
        .enum(['gemini', 'openai', 'anthropic', 'groq', 'openrouter'])
        .optional()
        .default('gemini'),
      model: z.string().optional(),
      apiKey: z.string().optional(),
      temperature: z.number().min(0).max(1).optional(),
    })
    .optional(),
});

export async function POST(req: NextRequest): Promise<NextResponse> {
  const incomingRequestId = req.headers.get('x-request-id') ?? undefined;

  try {
    const rawBody = await req.json();
    const parsed = ChatRequestSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          requestId: incomingRequestId ?? `req_err_${Date.now()}`,
          error: {
            code: 'INVALID_REQUEST_PAYLOAD',
            message: parsed.error.issues.map((i) => i.message).join('; '),
          },
        },
        { status: 400 }
      );
    }

    const {
      sessionId,
      message,
      locale,
      forcedMarket,
      enableResponseReview,
      clientHistory,
      providerConfig,
    } = parsed.data;
    const context = createRequestContext({
      requestId: incomingRequestId,
      sessionId,
      locale,
      providerConfig,
    });

    const normalizedClientHistory = clientHistory?.map((item) => ({
      id: item.id,
      role: item.role,
      content: item.content,
      createdAt: item.createdAt ? new Date(item.createdAt) : context.timestamp,
      route: item.route,
      attendant: item.attendant,
    }));

    const container = getAppContainer();
    const clientIp = getClientIp(req);
    const rateCheck = await container.rateLimiterPort.consume(`chat:${clientIp}`);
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
            'X-RateLimit-Limit': String(rateCheck.limit),
            'X-RateLimit-Remaining': '0',
          },
        }
      );
    }

    const reply = await container.chatUseCase.execute({
      context,
      messageText: message,
      forcedMarket,
      enableResponseReview,
      clientHistory: normalizedClientHistory,
    });

    return NextResponse.json(reply, {
      status: 200,
      headers: {
        'X-Request-ID': reply.requestId,
        'X-RateLimit-Limit': String(rateCheck.limit),
        'X-RateLimit-Remaining': String(rateCheck.remaining),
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

    const fallbackMsg =
      error instanceof Error ? error.message : 'Erro interno inesperado';
    return NextResponse.json(
      {
        requestId: incomingRequestId ?? `req_err_${Date.now()}`,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: fallbackMsg,
        },
      },
      { status: 500 }
    );
  }
}
