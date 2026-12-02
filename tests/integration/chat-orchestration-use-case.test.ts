import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { createRequestContext } from '../../src/domain/value-objects/request-context';
import { FixedClockAdapter } from '../../src/infrastructure/adapters/clock/system-clock.adapter';
import { StructuredLoggerTelemetryAdapter } from '../../src/infrastructure/adapters/telemetry/structured-logger-telemetry.adapter';
import { createSuperAgenteContainer } from '../../src/infrastructure/di/container';

describe('ChatOrchestrationUseCase — End-to-End Multi-Agent RAG, Memory TTL & Feedback', () => {
  it('routes BR questions to BR_MARKET_AGENT and returns BR citations', async () => {
    const clock = new FixedClockAdapter();
    const container = createSuperAgenteContainer({ clockPort: clock });

    const ctx = createRequestContext({
      sessionId: 'sess_br_test',
      timestamp: clock.now(),
    });

    const reply = await container.chatUseCase.execute({
      context: ctx,
      messageText: 'Como funcionam o lote padrão e o mercado fracionário na B3?',
    });

    expect(reply.route).toBe('BR_MARKET');
    expect(reply.attendant).toBe('BR_MARKET_AGENT');
    expect(reply.citations.length).toBeGreaterThan(0);
    expect(reply.citations[0].market).toBe('BR');
    expect(reply.message).toContain('Lote Padrão');
    expect(reply.timings).toBeDefined();
    expect(reply.timings?.totalMs).toBeGreaterThanOrEqual(1);
    expect(reply.timings?.ragRetrievalMs).toBeGreaterThanOrEqual(1);
    expect(reply.timings?.llmGenerationMs).toBeGreaterThanOrEqual(1);
  });

  it('routes US questions to US_MARKET_AGENT and returns US citations without BR leakage', async () => {
    const clock = new FixedClockAdapter();
    const container = createSuperAgenteContainer({ clockPort: clock });

    const ctx = createRequestContext({
      sessionId: 'sess_us_test',
      timestamp: clock.now(),
    });

    const reply = await container.chatUseCase.execute({
      context: ctx,
      messageText: 'Como funciona o formulário W-8BEN e a retenção de 30% nos dividendos nos EUA?',
    });

    expect(reply.route).toBe('US_MARKET');
    expect(reply.attendant).toBe('US_MARKET_AGENT');
    expect(reply.citations.length).toBeGreaterThan(0);
    for (const citation of reply.citations) {
      expect(['US', 'SHARED']).toContain(citation.market);
    }
    expect(reply.message).toContain('W-8BEN');
  });

  it('routes comparative questions to CROSS_MARKET_ORCHESTRATOR with sources from both markets', async () => {
    const clock = new FixedClockAdapter();
    const container = createSuperAgenteContainer({ clockPort: clock });

    const ctx = createRequestContext({
      sessionId: 'sess_cross_test',
      timestamp: clock.now(),
    });

    const reply = await container.chatUseCase.execute({
      context: ctx,
      messageText: 'Compare as diferenças entre operar na B3 no Brasil e operar na NYSE/NASDAQ nos EUA',
    });

    expect(reply.route).toBe('CROSS_MARKET');
    expect(reply.attendant).toBe('CROSS_MARKET_ORCHESTRATOR');
    expect(reply.citations.length).toBeGreaterThan(0);
  });

  it('handles thread TTL expiration and emoji feedback (👍🏽) clearing memory', async () => {
    const clock = new FixedClockAdapter(new Date('2026-11-30T15:00:00.000Z'));
    const container = createSuperAgenteContainer({
      clockPort: clock,
      sessionTtlMinutes: 15,
    });

    const ctx1 = createRequestContext({
      sessionId: 'sess_lifecycle',
      timestamp: clock.now(),
    });

    const firstReply = await container.chatUseCase.execute({
      context: ctx1,
      messageText: 'Como funciona o Tesouro Selic e o FGC no Brasil?',
    });

    // Envia feedback com modificador de tom de pele (👍🏽)
    const feedbackReply = await container.chatUseCase.execute({
      context: ctx1,
      messageText: '👍🏽',
    });

    expect(feedbackReply.attendant).toBe('SYSTEM_FEEDBACK_HANDLER');
    expect(feedbackReply.message).toContain('Sua avaliação positiva foi registrada');

    // Nova pergunta na mesma sessão deve criar um novo threadId pois a memória ativa foi encerrada
    clock.advanceMinutes(1);
    const secondReply = await container.chatUseCase.execute({
      context: createRequestContext({
        sessionId: 'sess_lifecycle',
        timestamp: clock.now(),
      }),
      messageText: 'Como operar opções nos EUA?',
    });

    expect(secondReply.threadId).not.toBe(firstReply.threadId);
    expect(secondReply.route).toBe('US_MARKET');
  });

  it('maintains strict concurrency isolation with zero global state leakage across simultaneous sessions', async () => {
    const container = createSuperAgenteContainer();

    const [brReply, usReply] = await Promise.all([
      container.chatUseCase.execute({
        context: createRequestContext({ sessionId: 'concurrent_br_user' }),
        messageText: 'Como emitir DARF 6015 para ações na B3?',
      }),
      container.chatUseCase.execute({
        context: createRequestContext({ sessionId: 'concurrent_us_user' }),
        messageText: 'O que é a regra PDT de 25 mil dólares na FINRA?',
      }),
    ]);

    expect(brReply.sessionId).toBe('concurrent_br_user');
    expect(brReply.route).toBe('BR_MARKET');
    expect(brReply.attendant).toBe('BR_MARKET_AGENT');

    expect(usReply.sessionId).toBe('concurrent_us_user');
    expect(usReply.route).toBe('US_MARKET');
    expect(usReply.attendant).toBe('US_MARKET_AGENT');
    expect(brReply.threadId).not.toBe(usReply.threadId);
  });

  it('preserves context and expands RAG query on short follow-up questions in multi-turn conversations', async () => {
    const clock = new FixedClockAdapter(new Date('2026-11-30T15:00:00.000Z'));
    const container = createSuperAgenteContainer({ clockPort: clock });

    const sessionId = 'sess_followup_br';
    // Turno 1: Pergunta explícita sobre FIIs na B3
    const turn1 = await container.chatUseCase.execute({
      context: createRequestContext({ sessionId, timestamp: clock.now() }),
      messageText: 'Como operar Fundos Imobiliários (FIIs) na B3?',
    });
    expect(turn1.route).toBe('BR_MARKET');
    expect(turn1.attendant).toBe('BR_MARKET_AGENT');

    // Turno 2: Pergunta curta de acompanhamento sem citar "B3" ou "Brasil"
    clock.advanceMinutes(1);
    const turn2 = await container.chatUseCase.execute({
      context: createRequestContext({ sessionId, timestamp: clock.now() }),
      messageText: 'E como funciona o imposto na venda?',
    });

    expect(turn2.route).toBe('BR_MARKET');
    expect(turn2.attendant).toBe('BR_MARKET_AGENT');
    expect(turn2.threadId).toBe(turn1.threadId);
    expect(turn2.citations.length).toBeGreaterThan(0);
    expect(turn2.citations.every((c) => c.market === 'BR' || c.market === 'SHARED')).toBe(
      true
    );
  });

  it('hydrates context across Vercel Serverless cold starts using clientHistory when within TTL', async () => {
    const now = new Date('2026-11-30T15:05:00.000Z');
    const clock = new FixedClockAdapter(now);
    // Novo container simulando uma nova instância Serverless após cold start (memória RAM vazia)
    const freshServerlessContainer = createSuperAgenteContainer({
      clockPort: clock,
      sessionTtlMinutes: 15,
    });

    const turn2AfterColdStart = await freshServerlessContainer.chatUseCase.execute({
      context: createRequestContext({
        sessionId: 'sess_serverless_us',
        timestamp: clock.now(),
      }),
      messageText: 'E como funciona o imposto sobre dividendos?',
      clientHistory: [
        {
          id: 'u_prev_1',
          role: 'user',
          content: 'Como operar Stocks e ETFs na NYSE e NASDAQ nos EUA?',
          createdAt: new Date('2026-11-30T15:02:00.000Z'),
        },
        {
          id: 'a_prev_1',
          role: 'assistant',
          content: 'Nos EUA o lote padrão é de 1 Share e há Fractional Shares.',
          createdAt: new Date('2026-11-30T15:02:02.000Z'),
          route: 'US_MARKET',
          attendant: 'US_MARKET_AGENT',
        },
      ],
    });

    expect(turn2AfterColdStart.route).toBe('US_MARKET');
    expect(turn2AfterColdStart.attendant).toBe('US_MARKET_AGENT');
    expect(turn2AfterColdStart.message).toContain('30%');
  });

  it('persists feedbacks to JSONL via TelemetryPort, survives cold starts, and aggregates metrics', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'superagente-fb-'));
    const jsonlPath = path.join(tmpDir, 'feedbacks.jsonl');

    try {
      const telemetry1 = new StructuredLoggerTelemetryAdapter(jsonlPath);
      const container1 = createSuperAgenteContainer({ telemetryPort: telemetry1 });

      // Simula feedback de resposta específica mesmo após cold start (memória RAM vazia)
      const fb1 = await container1.feedbackUseCase.execute({
        context: createRequestContext({ sessionId: 'sess_fb_cold_1' }),
        feedbackTextOrEmoji: '👍',
        messageId: 'req_br_1',
        threadId: 'thr_br_1',
        route: 'BR_MARKET',
        attendant: 'BR_MARKET_AGENT',
        questionSnippet: 'Como operar no mercado fracionário da B3?',
      });
      expect(fb1.accepted).toBe(true);
      expect(fb1.feedbackType).toBe('positivo');

      const fb2 = await container1.feedbackUseCase.execute({
        context: createRequestContext({ sessionId: 'sess_fb_cold_2' }),
        feedbackTextOrEmoji: '👎🏽',
        messageId: 'req_us_1',
        threadId: 'thr_us_1',
        route: 'US_MARKET',
        attendant: 'US_MARKET_AGENT',
        questionSnippet: 'Como funciona a regra PDT?',
      });
      expect(fb2.accepted).toBe(true);
      expect(fb2.feedbackType).toBe('negativo');

      // Cria uma nova instância do adapter simulando reinício do servidor / container
      const telemetryReloaded = new StructuredLoggerTelemetryAdapter(jsonlPath);
      const metrics = await telemetryReloaded.getFeedbackMetrics();

      expect(metrics.total).toBe(2);
      expect(metrics.positivo).toBe(1);
      expect(metrics.negativo).toBe(1);
      expect(metrics.satisfactionRatePercent).toBe(50);
      expect(metrics.byAttendant.BR_MARKET_AGENT.positivo).toBe(1);
      expect(metrics.byAttendant.US_MARKET_AGENT.negativo).toBe(1);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('toggles Orchestrator response review ON and OFF via configuration', async () => {
    const container = createSuperAgenteContainer({ enableResponseReview: false });

    // 1. Desativado por padrão (modo rápido)
    const fastReply = await container.chatUseCase.execute({
      context: createRequestContext({ sessionId: 'sess_review_off' }),
      messageText: 'Como funciona o lote fracionário na B3?',
    });
    expect(fastReply.reviewStatus?.enabled).toBe(false);
    expect(fastReply.timings?.orchestratorReviewMs).toBe(0);

    // 2. Ativado por requisição (enableResponseReview: true)
    const reviewedReply = await container.chatUseCase.execute({
      context: createRequestContext({ sessionId: 'sess_review_on' }),
      messageText: 'Como funciona a regra PDT na NYSE?',
      enableResponseReview: true,
    });
    expect(reviewedReply.reviewStatus?.enabled).toBe(true);
    expect(reviewedReply.reviewStatus?.approved).toBe(true);
    expect(reviewedReply.timings?.orchestratorReviewMs).toBeGreaterThanOrEqual(1);
  });

  it('supports multi-language responses and localized disclaimers/guardrails (pt-BR, en-US, es-ES)', async () => {
    const container = createSuperAgenteContainer();

    const enGreeting = await container.chatUseCase.execute({
      context: createRequestContext({ sessionId: 'sess_en', locale: 'en-US' }),
      messageText: 'Hello',
    });
    expect(enGreeting.message).toContain('Financial SuperAgent');
    expect(enGreeting.disclaimer).toContain('Strictly educational content');

    const esOutOfScope = await container.chatUseCase.execute({
      context: createRequestContext({ sessionId: 'sess_es', locale: 'es-ES' }),
      messageText: 'Quiero una receta de pastel de chocolate',
    });
    expect(esOutOfScope.route).toBe('OUT_OF_SCOPE');
    expect(esOutOfScope.disclaimer).toContain('Contenido estrictamente educativo');
  });
});
