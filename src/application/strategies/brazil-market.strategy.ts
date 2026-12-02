import type { KnowledgeRetrieverPort } from '../../domain/ports/outbound/knowledge-retriever.port';
import type { LLMProviderStrategyFactoryPort } from '../../domain/ports/outbound/llm-provider.port';
import type {
  AttendantId,
  IntentRoute,
  MarketScope,
} from '../../domain/value-objects/market-scope';
import {
  buildBrazilMarketUserPrompt,
  buildBrazilSpecialistSystemPrompt,
} from '../../prompts';
import {
  buildContextualRagQuery,
  formatKnowledgeContextForPrompt,
  type MarketSpecialistExecutionInput,
  type MarketSpecialistExecutionOutput,
  type MarketSpecialistStrategy,
  toCitations,
} from './market-specialist.strategy';

export class BrazilMarketStrategy implements MarketSpecialistStrategy {
  public readonly route: IntentRoute = 'BR_MARKET';
  public readonly attendantId: AttendantId = 'BR_MARKET_AGENT';
  public readonly allowedMarkets: readonly MarketScope[] = ['BR', 'SHARED'];

  constructor(
    private readonly retriever: KnowledgeRetrieverPort,
    private readonly llmFactory: LLMProviderStrategyFactoryPort
  ) {}

  public async execute(
    input: MarketSpecialistExecutionInput
  ): Promise<MarketSpecialistExecutionOutput> {
    const contextualQuery = buildContextualRagQuery(
      input.question,
      input.history
    );
    const ragStart = performance.now();
    const chunks = await this.retriever.retrieve({
      queryText: contextualQuery,
      allowedMarkets: this.allowedMarkets,
      topK: 3,
      minScore: 0.12,
      providerConfig: input.context.providerConfig,
    });
    const ragRetrievalMs = Math.max(1, Math.round(performance.now() - ragStart));

    const citations = toCitations(chunks);
    const ragContext = formatKnowledgeContextForPrompt(chunks);

    const llmProvider = this.llmFactory.resolve(input.context.providerConfig);
    const userPrompt = buildBrazilMarketUserPrompt({
      ragContext,
      question: input.question,
    });

    const llmStart = performance.now();
    const llmResponse = await llmProvider.generateText({
      systemPrompt: buildBrazilSpecialistSystemPrompt(input.context.locale),
      userPrompt,
      history: input.history,
      providerConfig: input.context.providerConfig,
    });
    const llmGenerationMs = Math.max(1, Math.round(performance.now() - llmStart));

    return {
      answer: llmResponse.content,
      attendant: this.attendantId,
      citations,
      providerUsed: llmResponse.providerUsed,
      modelUsed: llmResponse.modelUsed,
      isLiveLLM: llmResponse.isLiveLLM,
      ragRetrievalMs,
      llmGenerationMs,
    };
  }
}
