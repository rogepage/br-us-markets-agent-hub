import { describe, expect, it } from 'vitest';
import { loadKnowledgeItemsFromDisk } from '../../src/infrastructure/adapters/rag/file-knowledge-loader';
import { HybridInMemoryRetrieverAdapter } from '../../src/infrastructure/adapters/rag/hybrid-in-memory-retriever.adapter';

describe('HybridInMemoryRetrieverAdapter & Market Scope Isolation', () => {
  const items = loadKnowledgeItemsFromDisk();
  const retriever = new HybridInMemoryRetrieverAdapter(items);

  it('loads BR, US, and SHARED items from both data/ and rag/ directories', async () => {
    const stats = await retriever.getStats();
    expect(stats.totalItems).toBe(41);
    expect(stats.byMarket.BR).toBe(19);
    expect(stats.byMarket.US).toBe(15);
    expect(stats.byMarket.SHARED).toBe(7);
  });

  it('retrieves Markdown sections from rag/ directory with sourceFile pointing to rag/', async () => {
    const brMdResults = await retriever.retrieve({
      queryText: 'Como calcular Preço Médio e emitir o DARF 6015 na prática?',
      allowedMarkets: ['BR', 'SHARED'],
      topK: 3,
    });
    expect(brMdResults.some((r) => r.item.sourceFile.startsWith('rag/br_market/'))).toBe(
      true
    );

    const usMdResults = await retriever.retrieve({
      queryText: 'Como funcionam as Gregas Delta Theta Vega e IV Crush em Options nos EUA?',
      allowedMarkets: ['US', 'SHARED'],
      topK: 3,
    });
    expect(usMdResults.some((r) => r.item.sourceFile.startsWith('rag/us_market/'))).toBe(
      true
    );
  });

  it('retrieves newly added BR topics (BTC stock lending, RLP/Profit, Data Com/Data Ex)', async () => {
    const btcResults = await retriever.retrieve({
      queryText: 'Como funciona o aluguel de ações BTC doador e tomador na B3?',
      allowedMarkets: ['BR', 'SHARED'],
      topK: 2,
    });
    expect(btcResults[0].item.id).toBe('br_b3_aluguel_acoes_btc');

    const eventResults = await retriever.retrieve({
      queryText: 'O que é Data Com e Data Ex para receber dividendos na B3?',
      allowedMarkets: ['BR', 'SHARED'],
      topK: 2,
    });
    expect(eventResults[0].item.id).toBe('br_b3_eventos_corporativos_data_com_data_ex');
  });

  it('retrieves newly added US topics (Reg T Margin, FOMC/Payroll, Irish UCITS ETFs)', async () => {
    const regTResults = await retriever.retrieve({
      queryText: 'Como funciona Short Selling, Reg T Margin e Hard-to-Borrow nos EUA?',
      allowedMarkets: ['US', 'SHARED'],
      topK: 2,
    });
    expect(regTResults[0].item.id).toBe('us_short_selling_reg_t_margin_borrow');

    const ucitsResults = await retriever.retrieve({
      queryText: 'Qual a vantagem dos ETFs Irlandeses UCITS como VUAA e CSPX para evitar Estate Tax?',
      allowedMarkets: ['US', 'SHARED'],
      topK: 2,
    });
    expect(ucitsResults[0].item.id).toBe('us_etfs_dividendos_e_etfs_irlandeses_ucits');
  });

  it('retrieves only BR or SHARED documents when querying for Brazil Market (B3)', async () => {
    const results = await retriever.retrieve({
      queryText: 'Como funciona o lote padrão e mercado fracionário PETR4F na B3?',
      allowedMarkets: ['BR', 'SHARED'],
      topK: 3,
    });

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].item.id).toBe('br_b3_lote_padrao_fracionario');
    for (const chunk of results) {
      expect(['BR', 'SHARED']).toContain(chunk.item.market);
    }
  });

  it('retrieves only US or SHARED documents when querying for US Market (NYSE/NASDAQ)', async () => {
    const results = await retriever.retrieve({
      queryText: 'Como funciona a regra PDT Pattern Day Trader de 25000 dólares nos EUA?',
      allowedMarkets: ['US', 'SHARED'],
      topK: 3,
    });

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].item.id).toBe('us_pdt_rule_cash_vs_margin_orders');
    for (const chunk of results) {
      expect(['US', 'SHARED']).toContain(chunk.item.market);
    }
  });
});
