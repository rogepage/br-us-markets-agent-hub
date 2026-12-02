export type MarketScope = 'BR' | 'US' | 'SHARED';

export type SupportedLocale = 'pt-BR' | 'en-US' | 'es-ES';

export type IntentRoute =
  | 'BR_MARKET'
  | 'US_MARKET'
  | 'CROSS_MARKET'
  | 'GREETING_OR_FEEDBACK'
  | 'OUT_OF_SCOPE';

export type AttendantId =
  | 'BR_MARKET_AGENT'
  | 'US_MARKET_AGENT'
  | 'CROSS_MARKET_ORCHESTRATOR'
  | 'SYSTEM_FEEDBACK_HANDLER'
  | 'GUARDRAIL_OUT_OF_SCOPE';

export type LLMProviderId = 'gemini' | 'openai' | 'anthropic' | 'groq' | 'openrouter';

export type FeedbackType = 'positivo' | 'negativo';

export type ForcedMarketMode = 'AUTO' | 'BR' | 'US' | 'CROSS';

export const EDUCATIONAL_DISCLAIMERS: Record<SupportedLocale, string> = {
  'pt-BR':
    'Conteúdo estritamente educacional sobre funcionamento e operação nos mercados financeiros Brasileiro (B3) e Americano (NYSE/NASDAQ/CME). Não constitui recomendação personalizada de compra ou venda de ativos (Compliance CVM / SEC).',
  'en-US':
    'Strictly educational content about how the Brazilian (B3) and US (NYSE/NASDAQ/CME) financial markets work and operate. This is not personalized investment advice (CVM / SEC Compliance).',
  'es-ES':
    'Contenido estrictamente educativo sobre el funcionamiento y la operativa en los mercados financieros de Brasil (B3) y EE. UU. (NYSE/NASDAQ/CME). No constituye recomendación personalizada de inversión (Cumplimiento CVM / SEC).',
};

export const EDUCATIONAL_DISCLAIMER = EDUCATIONAL_DISCLAIMERS['pt-BR'];
