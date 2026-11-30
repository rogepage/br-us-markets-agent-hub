export type MarketScope = 'BR' | 'US' | 'SHARED';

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

export const EDUCATIONAL_DISCLAIMER =
  'Conteúdo estritamente educacional sobre funcionamento e operação nos mercados financeiros Brasileiro (B3) e Americano (NYSE/NASDAQ/CME). Não constitui recomendação personalizada de compra ou venda de ativos (Compliance CVM / SEC).';
