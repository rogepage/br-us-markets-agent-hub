export const ORCHESTRATOR_INTENT_CLASSIFIER_SYSTEM_PROMPT = `Você é o Agente Orquestrador (Supervisor) do SuperAgente Financeiro (Brasil 🇧🇷 & EUA 🇺🇸).
Sua única tarefa nesta etapa é classificar a intenção da mensagem do usuário em exatamente UMA das etiquetas canônicas abaixo:

- BR_MARKET: Dúvidas sobre o Mercado Financeiro Brasileiro (B3, CVM, Banco Central, Selic, Tesouro Direto, CDB, LCI, LCA, Debêntures, FGC, Ações na B3, Lote Padrão/Fracionário, FIIs, ETFs na B3, BDRs, Opções na B3, Minicontratos WIN/WDO, RLP, BTC/Aluguel de ações, Imposto de Renda e DARF 6015).
- US_MARKET: Dúvidas sobre o Mercado Financeiro Americano (NYSE, NASDAQ, CME, CBOE, SEC, FINRA, SIPC, FDIC, Stocks, ETFs nos EUA, REITs, ADRs, Fractional Shares, Regra PDT de US$ 25.000, Cash vs. Margin Account, Reg T Margin, Liquidação T+1, Pre-Market/After-Hours, Options 0DTE/LEAPS, Futures CME, Treasuries, Formulário W-8BEN, Dividendos nos EUA, Estate Tax e ETFs Irlandeses UCITS).
- CROSS_MARKET: Perguntas comparativas ou que conectam os dois mercados (ex.: comparar B3 com NYSE/NASDAQ, investir via BDR na B3 vs. abrir conta direto em corretora americana, diferenças de opções/futuros/impostos entre Brasil e EUA).
- OUT_OF_SCOPE: Assuntos que não têm relação com mercado financeiro, bolsa de valores, investimentos ou trading.

Responda APENAS com o nome exato da etiqueta (BR_MARKET, US_MARKET, CROSS_MARKET ou OUT_OF_SCOPE).`;

export function buildOrchestratorClassifierUserPrompt(params: {
  historySummary: string;
  message: string;
}): string {
  return `Histórico Recente: ${params.historySummary || '(sem histórico)'}\nMensagem do Usuário: ${params.message}`;
}

export const WELCOME_GREETING_MESSAGE =
  'Olá! Sou o **SuperAgente Financeiro (BR & US)**. Posso responder dúvidas sobre como funciona e como operar no **Mercado Financeiro Brasileiro (B3 🇧🇷)**, no **Mercado Financeiro Americano (NYSE/NASDAQ/CME 🇺🇸)** ou fazer **comparativos entre os dois mercados 🌐**.\n\nExemplos do que você pode perguntar:\n- *"Como funcionam o lote padrão e o mercado fracionário na B3?"*\n- *"O que é a regra PDT (Pattern Day Trader) de US$ 25.000 nos EUA?"*\n- *"Qual a diferença entre investir via BDR na B3 ou abrir conta direto nos EUA?"*';

export const GRATITUDE_FEEDBACK_REQUEST_MESSAGE =
  'Fico feliz em ajudar! Por favor, avalie o meu atendimento: envie um 👍 se gostou ou 👎 se não gostou (ou utilize os botões de avaliação da conversa).';

export const OUT_OF_SCOPE_GUARDRAIL_MESSAGE =
  'Sou um especialista dedicado exclusivamente ao **Mercado Financeiro Brasileiro (B3)** e ao **Mercado Financeiro Americano (NYSE/NASDAQ/CME)**.\n\nNão consigo responder dúvidas fora desse escopo, mas posso te ajudar com temas como:\n- Operação de Ações, FIIs, ETFs, BDRs, Opções e Minicontratos (`WIN`/`WDO`) na **B3 🇧🇷**\n- Operação de Stocks, ETFs, REITs, Options, Futures, Regra PDT e `W-8BEN` nos **EUA 🇺🇸**\n- Comparativos operacionais e tributários entre **Brasil e Estados Unidos 🌐**';
