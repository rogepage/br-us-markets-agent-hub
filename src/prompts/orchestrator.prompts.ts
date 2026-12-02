import type { SupportedLocale } from '../domain/value-objects/market-scope';

export function getResponseLanguageInstruction(locale: SupportedLocale): string {
  switch (locale) {
    case 'en-US':
      return 'LANGUAGE RULE: You MUST write your entire response in natural, clear **English (US)**, even though the retrieved RAG reference documents are in Portuguese. Keep official market terms and tickers accurate (e.g., B3, PETR4F, DARF, NYSE, NASDAQ, PDT Rule, W-8BEN).';
    case 'es-ES':
      return 'REGLA DE IDIOMA: DEBES redactar toda tu respuesta en **Español** claro y natural, aunque los documentos de referencia RAG estén en portugués. Mantén con precisión los términos técnicos y tickers oficiales (ej.: B3, PETR4F, DARF, NYSE, NASDAQ, Regla PDT, W-8BEN).';
    case 'pt-BR':
    default:
      return 'REGRA DE IDIOMA: Redija toda a resposta em **Português Brasileiro (pt-BR)** claro e didático.';
  }
}

export function getLocalizedWelcomeMessage(locale: SupportedLocale): string {
  switch (locale) {
    case 'en-US':
      return 'Hello! I am the **Financial SuperAgent (BR & US)**. I can answer questions about how the **Brazilian Financial Market (B3 🇧🇷)** and the **US Financial Market (NYSE/NASDAQ/CME 🇺🇸)** work and how to trade in them, as well as **cross-market comparisons 🌐**.\n\n💡 *To end the current session/context, please rate the conversation with 👍 or 👎.*\n\nExamples of what you can ask:\n- *"How do standard lots and the fractional market work on B3?"*\n- *"What is the US$ 25,000 PDT (Pattern Day Trader) rule?"*\n- *"What is the difference between investing via BDRs on B3 vs. opening a direct US brokerage account?"*';
    case 'es-ES':
      return '¡Hola! Soy el **SuperAgente Financiero (BR & US)**. Puedo responder dudas sobre cómo funciona y cómo operar en el **Mercado Financiero Brasileño (B3 🇧🇷)**, en el **Mercado Financiero Estadounidense (NYSE/NASDAQ/CME 🇺🇸)** o hacer **comparativas entre ambos mercados 🌐**.\n\n💡 *Para cerrar la sesión/contexto actual, es necesario evaluar la conversación con 👍 o 👎.*\n\nEjemplos de lo que puedes preguntar:\n- *"¿Cómo funcionan el lote estándar y el mercado fraccionario en la B3?"*\n- *"¿Qué es la regla PDT (Pattern Day Trader) de US$ 25.000 en EE. UU.?"*\n- *"¿Cuál es la diferencia entre invertir mediante BDR en B3 o abrir cuenta directa en EE. UU.?"*';
    case 'pt-BR':
    default:
      return WELCOME_GREETING_MESSAGE;
  }
}

export function getLocalizedGratitudeMessage(locale: SupportedLocale): string {
  switch (locale) {
    case 'en-US':
      return 'Glad to help! Please rate my assistance to close this session/context: send 👍 if you liked it or 👎 if it needs improvement.';
    case 'es-ES':
      return '¡Me alegra ayudarte! Por favor, evalúa mi atención para cerrar esta sesión/contexto: envía 👍 si te gustó o 👎 si se puede mejorar.';
    case 'pt-BR':
    default:
      return GRATITUDE_FEEDBACK_REQUEST_MESSAGE;
  }
}

export function getLocalizedOutOfScopeMessage(locale: SupportedLocale): string {
  switch (locale) {
    case 'en-US':
      return 'I am a specialist dedicated exclusively to the **Brazilian Financial Market (B3)** and the **US Financial Market (NYSE/NASDAQ/CME)**.\n\nI cannot answer questions outside this scope, but I can help you with topics such as:\n- Trading Stocks, FIIs, ETFs, BDRs, Options, and Futures (`WIN`/`WDO`) on **B3 🇧🇷**\n- Trading Stocks, ETFs, REITs, Options, Futures, PDT Rule, and `W-8BEN` in the **US 🇺🇸**\n- Operational and tax comparisons between **Brazil and the United States 🌐**';
    case 'es-ES':
      return 'Soy un especialista dedicado exclusivamente al **Mercado Financiero Brasileño (B3)** y al **Mercado Financiero Estadounidense (NYSE/NASDAQ/CME)**.\n\nNo puedo responder preguntas fuera de este alcance, pero puedo ayudarte con temas como:\n- Operativa de Acciones, FIIs, ETFs, BDRs, Opciones y Futuros (`WIN`/`WDO`) en **B3 🇧🇷**\n- Operativa de Stocks, ETFs, REITs, Options, Futures, Regla PDT y `W-8BEN` en **EE. UU. 🇺🇸**\n- Comparativas operativas y fiscales entre **Brasil y Estados Unidos 🌐**';
    case 'pt-BR':
    default:
      return OUT_OF_SCOPE_GUARDRAIL_MESSAGE;
  }
}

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
  'Olá! Sou o **SuperAgente Financeiro (BR & US)**. Posso responder dúvidas sobre como funciona e como operar no **Mercado Financeiro Brasileiro (B3 🇧🇷)**, no **Mercado Financeiro Americano (NYSE/NASDAQ/CME 🇺🇸)** ou fazer **comparativos entre os dois mercados 🌐**.\n\n💡 *Para encerrar a sessão/contexto atual, é necessário avaliar a conversa com 👍 ou 👎.*\n\nExemplos do que você pode perguntar:\n- *"Como funcionam o lote padrão e o mercado fracionário na B3?"*\n- *"O que é a regra PDT (Pattern Day Trader) de US$ 25.000 nos EUA?"*\n- *"Qual a diferença entre investir via BDR na B3 ou abrir conta direto nos EUA?"*';

export const GRATITUDE_FEEDBACK_REQUEST_MESSAGE =
  'Fico feliz em ajudar! Por favor, avalie o meu atendimento: envie um 👍 se gostou ou 👎 se não gostou (ou utilize os botões de avaliação da conversa).';

export const OUT_OF_SCOPE_GUARDRAIL_MESSAGE =
  'Sou um especialista dedicado exclusivamente ao **Mercado Financeiro Brasileiro (B3)** e ao **Mercado Financeiro Americano (NYSE/NASDAQ/CME)**.\n\nNão consigo responder dúvidas fora desse escopo, mas posso te ajudar com temas como:\n- Operação de Ações, FIIs, ETFs, BDRs, Opções e Minicontratos (`WIN`/`WDO`) na **B3 🇧🇷**\n- Operação de Stocks, ETFs, REITs, Options, Futures, Regra PDT e `W-8BEN` nos **EUA 🇺🇸**\n- Comparativos operacionais e tributários entre **Brasil e Estados Unidos 🌐**';

export const ORCHESTRATOR_RESPONSE_REVIEW_SYSTEM_PROMPT = `Você é o Revisor de Qualidade e Compliance (CVM/SEC) do Agente Orquestrador do SuperAgente Financeiro.
Sua tarefa é revisar a resposta gerada pelo Agente Especialista ANTES de enviá-la ao usuário.

Critérios obrigatórios de aprovação:
1. Compliance CVM/SEC: A resposta NÃO pode recomendar compra, venda ou alocação personalizada de ativos específicos.
2. Fidelidade ao RAG: A resposta deve estar coerente com as fontes RAG recuperadas, sem inventar alíquotas ou regras contraditórias.
3. Escopo de Mercado: Respostas do especialista BR não devem confundir regras dos EUA como se fossem do Brasil (e vice-versa).

Responda EXCLUSIVAMENTE em JSON válido no formato:
{"approved": true, "notes": "Breve justificativa da aprovação"}
ou, se precisar corrigir algo:
{"approved": false, "notes": "O que foi ajustado", "revisedAnswer": "Texto completo da resposta corrigida mantendo o formato Markdown"}`;

export function buildOrchestratorResponseReviewUserPrompt(params: {
  route: string;
  question: string;
  answer: string;
  citationsSummary: string;
}): string {
  return (
    `ROTA: ${params.route}\n` +
    `PERGUNTA DO USUÁRIO: ${params.question}\n\n` +
    `FONTES RAG RECUPERADAS:\n${params.citationsSummary || '(nenhuma)'}\n\n` +
    `RESPOSTA DO AGENTE ESPECIALISTA:\n${params.answer}`
  );
}
