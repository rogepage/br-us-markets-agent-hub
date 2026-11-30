import type { ChatMessage } from '../../domain/entities/conversation-thread';
import type { RetrievedKnowledgeChunk } from '../../domain/ports/outbound/knowledge-retriever.port';
import type { Citation } from '../../domain/value-objects/citation';
import type {
  AttendantId,
  IntentRoute,
  LLMProviderId,
  MarketScope,
} from '../../domain/value-objects/market-scope';
import type { RequestContext } from '../../domain/value-objects/request-context';

export interface MarketSpecialistExecutionInput {
  readonly context: RequestContext;
  readonly question: string;
  readonly history: readonly ChatMessage[];
}

export interface MarketSpecialistExecutionOutput {
  readonly answer: string;
  readonly attendant: AttendantId;
  readonly citations: readonly Citation[];
  readonly providerUsed: LLMProviderId;
  readonly modelUsed: string;
  readonly isLiveLLM?: boolean;
  readonly ragRetrievalMs: number;
  readonly llmGenerationMs: number;
}

export interface MarketSpecialistStrategy {
  readonly route: IntentRoute;
  readonly attendantId: AttendantId;
  readonly allowedMarkets: readonly MarketScope[];
  execute(input: MarketSpecialistExecutionInput): Promise<MarketSpecialistExecutionOutput>;
}

import { tokenizeForSearch } from '../../domain/value-objects/text-normalizer';

export function toCitations(chunks: readonly RetrievedKnowledgeChunk[]): Citation[] {
  return chunks.map((chunk) => ({
    id: chunk.item.id,
    title: chunk.item.question,
    market: chunk.item.market,
    topic: chunk.item.topic,
    sourceFile: chunk.item.sourceFile,
    score: chunk.score,
    snippet:
      chunk.item.answer.length > 260
        ? `${chunk.item.answer.slice(0, 257)}...`
        : chunk.item.answer,
  }));
}

/**
 * Expande a query de busca RAG usando o contexto recente da conversa quando
 * a pergunta atual é elíptica (menos de 2 tokens de busca próprios, ex.: "Qual o valor?", "E lá?").
 * Quando a pergunta já contém 2+ tokens próprios (ex.: "E como funciona o imposto sobre dividendos?"),
 * o MarketOrchestratorService já herdou a rota do mercado (BR ou US) do histórico,
 * mantendo a busca focada nos termos novos sem poluir com as tags do turno anterior.
 */
export function buildContextualRagQuery(
  question: string,
  history: readonly ChatMessage[]
): string {
  const trimmed = question.trim();
  if (!history || history.length === 0) {
    return trimmed;
  }

  const currentSearchTokens = tokenizeForSearch(trimmed);
  if (currentSearchTokens.length >= 2) {
    return trimmed;
  }

  const lastUserMsg = [...history].reverse().find((m) => m.role === 'user');
  const lastAssistantMsg = [...history]
    .reverse()
    .find((m) => m.role === 'assistant');

  const previousTopics =
    lastAssistantMsg?.citations?.map((c) => c.topic).slice(0, 1).join(' ') ?? '';
  const previousQuestion = lastUserMsg?.content ?? '';
  const contextHint = previousTopics || previousQuestion;

  return [trimmed, contextHint]
    .map((s) => s.trim())
    .filter(Boolean)
    .join(' ');
}

export function formatKnowledgeContextForPrompt(
  chunks: readonly RetrievedKnowledgeChunk[]
): string {
  if (chunks.length === 0) {
    return 'NENHUM DOCUMENTO ENCONTRADO NA BASE DE CONHECIMENTO PARA ESTA CONSULTA.';
  }

  return chunks
    .map(
      (c, idx) =>
        `[FONTE ${idx + 1} | ID: ${c.item.id} | MERCADO: ${c.item.market} | TÓPICO: ${c.item.topic}]\n` +
        `Pergunta de Referência: ${c.item.question}\n` +
        `Conteúdo Oficial da Base:\n${c.item.answer}`
    )
    .join('\n\n---\n\n');
}
