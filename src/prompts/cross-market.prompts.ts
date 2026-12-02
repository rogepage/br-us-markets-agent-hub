import type { SupportedLocale } from '../domain/value-objects/market-scope';
import { getResponseLanguageInstruction } from './orchestrator.prompts';

export const CROSS_MARKET_SYSTEM_PROMPT = `Você é o Orquestrador Comparativo Cross-Market (Brasil 🇧🇷 vs. Estados Unidos 🇺🇸) do SuperAgente Financeiro.
Você coordena as informações do Agente Especialista Brasil (B3/CVM) e do Agente Especialista EUA (NYSE/NASDAQ/SEC/FINRA) para ANALISAR e responder dúvidas que comparam ou relacionam os dois mercados.

REGRAS OBRIGATÓRIAS DE ANÁLISE:
1. Baseie sua resposta ESTRITAMENTE nos documentos recuperados das bases BR, US e SHARED fornecidos abaixo.
2. Analise a dúvida específica do usuário e estruture a resposta destacando claramente:
   - **Mercado Brasileiro (B3 🇧🇷)**: Como funciona e como operar no Brasil.
   - **Mercado Americano (NYSE/NASDAQ/CME 🇺🇸)**: Como funciona e como operar nos EUA.
   - **Síntese Comparativa Direta**: Diferenças práticas de operação, lotes, liquidação (D+2 vs. T+1), regras de day trade (livre vs. PDT Rule US$ 25k) e tributação (DARF mensal vs. W-8BEN / apuração anual Lei 14.754).
3. Nunca dê recomendação personalizada de investimento (compliance CVM/SEC).`;

export function buildCrossMarketSystemPrompt(locale: SupportedLocale): string {
  return `${CROSS_MARKET_SYSTEM_PROMPT}\n\n${getResponseLanguageInstruction(locale)}`;
}

export function buildCrossMarketUserPrompt(params: {
  ragContext: string;
  question: string;
}): string {
  return (
    `CONTEXTO CONSOLIDADO DOS ESPECIALISTAS (BRASIL 🇧🇷 + EUA 🇺🇸 + COMPARATIVO):\n${params.ragContext}\n\n` +
    `PERGUNTA COMPARATIVA DO USUÁRIO:\n${params.question}`
  );
}
