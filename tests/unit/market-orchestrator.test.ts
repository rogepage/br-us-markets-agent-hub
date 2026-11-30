import { describe, expect, it } from 'vitest';
import { MarketOrchestratorService } from '../../src/application/orchestrator/market-orchestrator.service';
import { LLMProviderStrategyFactory } from '../../src/infrastructure/adapters/llm/llm-provider-strategy.factory';

describe('MarketOrchestratorService — Multi-Agent Routing', () => {
  const orchestrator = new MarketOrchestratorService(
    new LLMProviderStrategyFactory()
  );
  const defaultProviderConfig = { provider: 'gemini' as const };

  it('routes B3 / Brazilian market questions to BR_MARKET', async () => {
    const res = await orchestrator.classify({
      messageText: 'Como operar minicontratos WIN e WDO na B3 e pagar DARF?',
      history: [],
      providerConfig: defaultProviderConfig,
    });
    expect(res.route).toBe('BR_MARKET');
  });

  it('routes NYSE / NASDAQ / PDT / W-8BEN questions to US_MARKET', async () => {
    const res = await orchestrator.classify({
      messageText: 'O que é a regra PDT de 25 mil dólares e o formulário W-8BEN na NYSE?',
      history: [],
      providerConfig: defaultProviderConfig,
    });
    expect(res.route).toBe('US_MARKET');
  });

  it('routes comparative questions between Brazil and US to CROSS_MARKET', async () => {
    const res = await orchestrator.classify({
      messageText: 'Compare a diferença entre investir via BDR na B3 e comprar Stocks na NASDAQ',
      history: [],
      providerConfig: defaultProviderConfig,
    });
    expect(res.route).toBe('CROSS_MARKET');
  });

  it('routes feedback emojis and gratitude to GREETING_OR_FEEDBACK', async () => {
    const emojiRes = await orchestrator.classify({
      messageText: '👍🏽',
      history: [],
      providerConfig: defaultProviderConfig,
    });
    expect(emojiRes.route).toBe('GREETING_OR_FEEDBACK');

    const thanksRes = await orchestrator.classify({
      messageText: 'Muito obrigado',
      history: [],
      providerConfig: defaultProviderConfig,
    });
    expect(thanksRes.route).toBe('GREETING_OR_FEEDBACK');
  });

  it('routes non-financial topics to OUT_OF_SCOPE', async () => {
    const res = await orchestrator.classify({
      messageText: 'Me passe uma receita de bolo de chocolate',
      history: [],
      providerConfig: defaultProviderConfig,
    });
    expect(res.route).toBe('OUT_OF_SCOPE');
  });
});
