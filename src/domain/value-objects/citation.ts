import type { MarketScope } from './market-scope';

export interface Citation {
  readonly id: string;
  readonly title: string;
  readonly market: MarketScope;
  readonly topic: string;
  readonly sourceFile: string;
  readonly score: number;
  readonly snippet: string;
}
