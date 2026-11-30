import type { MarketScope } from '../value-objects/market-scope';

export interface KnowledgeItem {
  readonly id: string;
  readonly market: MarketScope;
  readonly topic: string;
  readonly question: string;
  readonly variations: readonly string[];
  readonly answer: string;
  readonly tags: readonly string[];
  readonly sourceFile: string;
  readonly embedding?: readonly number[];
}

export interface RawFaqJsonItem {
  id: string;
  market?: MarketScope;
  topic?: string;
  pergunta?: string;
  question?: string;
  variações?: string[];
  variacoes?: string[];
  variations?: string[];
  resposta?: string;
  answer?: string;
  tags?: string[];
}
