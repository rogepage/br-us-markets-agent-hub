# Phase 1 Canonical Data Model: SuperAgente Financeiro (BR & US)

**Feature**: `001-financial-markets-rag`  
**Date**: 2026-11-30

---

## 1. Enums & Value Objects (`src/domain/value-objects/`)

### `MarketScope`
Representa a fronteira de domínio de um documento da base RAG ou de um agente especialista:
- `'BR'` — Mercado Financeiro Brasileiro (B3, CVM, BCB, Tesouro Direto, Tributação Brasil)
- `'US'` — Mercado Financeiro Americano (NYSE, NASDAQ, CME, SEC, FINRA, IRS/W-8BEN)
- `'SHARED'` — Conceitos universais de mercado, tipos de análise, gestão de risco e comparativos diretos BR vs. US

### `IntentRoute`
Rota classificada pelo `MarketOrchestratorService`:
- `'BR_MARKET'`
- `'US_MARKET'`
- `'CROSS_MARKET'`
- `'GREETING_OR_FEEDBACK'`
- `'OUT_OF_SCOPE'`

### `AttendantId`
Identificador do agente responsável pela resposta (evolução do campo `attendant` de `ChatReply` no `cross-service`):
- `'BR_MARKET_AGENT'`
- `'US_MARKET_AGENT'`
- `'CROSS_MARKET_ORCHESTRATOR'`
- `'SYSTEM_FEEDBACK_HANDLER'`
- `'GUARDRAIL_OUT_OF_SCOPE'`

### `LLMProviderId`
Provedores suportados pelo `LLMProviderStrategy`:
- `'gemini'` (Default gratuito da PoC — `gemini-2.5-flash`)
- `'openai'` (`gpt-4o-mini`, `gpt-4o`)
- `'anthropic'` (`claude-3-5-haiku-latest`, `claude-3-7-sonnet-latest`)
- `'groq'` (`llama-3.3-70b-versatile`)
- `'openrouter'` (qualquer modelo compatível via OpenRouter)

### `ProviderConfig`
Configuração de IA associada ao `RequestContext` (suporte BYOK com mascaramento seguro):
```typescript
export interface ProviderConfig {
  readonly provider: LLMProviderId;
  readonly model?: string;
  readonly apiKey?: string; // Nunca exposto em logs; mascarado via maskApiKey()
  readonly temperature?: number;
}
```

### `RequestContext`
Substitui qualquer estado global mutável (`_current_user_id` / `_last_used_thread_id`):
```typescript
export interface RequestContext {
  readonly requestId: string;
  readonly sessionId: string;
  readonly userId?: string;
  readonly providerConfig: ProviderConfig;
  readonly timestamp: Date;
}
```

### `Citation`
Referência rastreável a um documento da base RAG utilizado na resposta:
```typescript
export interface Citation {
  readonly id: string;
  readonly title: string;
  readonly market: MarketScope;
  readonly topic: string;
  readonly sourceFile: string;
  readonly score: number;
  readonly snippet: string;
}
```

---

## 2. Domain Entities (`src/domain/entities/`)

### `KnowledgeItem` (Formato Canônico da Base RAG)
Evolução direta do formato JSON de `app/dados/` do `cross-service-superagente`:
```typescript
export interface KnowledgeItem {
  readonly id: string;
  readonly market: MarketScope;
  readonly topic: string;
  readonly question: string;
  readonly variations: readonly string[];
  readonly answer: string;
  readonly tags?: readonly string[];
  readonly sourceFile: string;
  readonly embedding?: readonly number[];
}
```

### `ChatMessage` & `ConversationThread`
```typescript
export type MessageRole = 'user' | 'assistant' | 'system';
export type FeedbackType = 'positivo' | 'negativo';

export interface ChatMessage {
  readonly id: string;
  readonly role: MessageRole;
  readonly content: string;
  readonly createdAt: Date;
  readonly route?: IntentRoute;
  readonly attendant?: AttendantId;
  readonly citations?: readonly Citation[];
}

export interface ConversationThread {
  readonly threadId: string;
  readonly sessionId: string;
  readonly messages: readonly ChatMessage[];
  readonly createdAt: Date;
  readonly lastActiveAt: Date;
  readonly feedback?: FeedbackType;
}
```

### `ChatReply` (Resultado do Caso de Uso)
```typescript
export interface ChatReply {
  readonly requestId: string;
  readonly sessionId: string;
  readonly threadId: string;
  readonly message: string;
  readonly route: IntentRoute;
  readonly attendant: AttendantId;
  readonly citations: readonly Citation[];
  readonly providerUsed: LLMProviderId;
  readonly modelUsed: string;
  readonly durationMs: number;
  readonly disclaimer?: string;
}
```

---

## 3. Ports — Contratos Hexagonais (`src/domain/ports/`)

### Inbound Ports (`src/domain/ports/inbound/`)

```typescript
export interface ChatOrchestrationInput {
  readonly context: RequestContext;
  readonly messageText: string;
  readonly forcedMarket?: 'AUTO' | 'BR' | 'US' | 'CROSS';
}

export interface ChatOrchestrationUseCasePort {
  execute(input: ChatOrchestrationInput): Promise<ChatReply>;
}

export interface SubmitFeedbackInput {
  readonly context: RequestContext;
  readonly feedbackTextOrEmoji: string; // Ex.: "👍", "👎🏽", "positivo", "negativo"
}

export interface SubmitFeedbackResult {
  readonly accepted: boolean;
  readonly feedbackType?: FeedbackType;
  readonly threadId?: string;
  readonly replyMessage: string;
}

export interface FeedbackUseCasePort {
  execute(input: SubmitFeedbackInput): Promise<SubmitFeedbackResult>;
}
```

### Outbound Ports (`src/domain/ports/outbound/`)

```typescript
export interface LLMGenerateRequest {
  readonly systemPrompt: string;
  readonly userPrompt: string;
  readonly history?: readonly ChatMessage[];
  readonly providerConfig: ProviderConfig;
}

export interface LLMGenerateResponse {
  readonly content: string;
  readonly providerUsed: LLMProviderId;
  readonly modelUsed: string;
}

export interface IntentClassificationResult {
  readonly route: IntentRoute;
  readonly confidence: number;
  readonly reasoning: string;
}

export interface LLMProviderPort {
  readonly providerId: LLMProviderId;
  generateText(request: LLMGenerateRequest): Promise<LLMGenerateResponse>;
  classifyIntent(
    message: string,
    history: readonly ChatMessage[],
    providerConfig: ProviderConfig
  ): Promise<IntentClassificationResult>;
}

export interface EmbeddingProviderPort {
  embedText(text: string, providerConfig?: ProviderConfig): Promise<readonly number[] | null>;
}

export interface RetrieveKnowledgeQuery {
  readonly queryText: string;
  readonly allowedMarkets: readonly MarketScope[];
  readonly topK?: number;
  readonly minScore?: number;
  readonly providerConfig?: ProviderConfig;
}

export interface RetrievedKnowledgeChunk {
  readonly item: KnowledgeItem;
  readonly score: number;
}

export interface KnowledgeRetrieverPort {
  retrieve(query: RetrieveKnowledgeQuery): Promise<readonly RetrievedKnowledgeChunk[]>;
  listAllItems(market?: MarketScope): Promise<readonly KnowledgeItem[]>;
}

export interface ConversationMemoryPort {
  getActiveThread(sessionId: string, now: Date, ttlMinutes: number): Promise<ConversationThread | null>;
  getLastThreadForFeedback(sessionId: string): Promise<ConversationThread | null>;
  appendMessages(
    sessionId: string,
    threadId: string,
    newMessages: readonly ChatMessage[],
    now: Date
  ): Promise<ConversationThread>;
  recordFeedbackAndClearMemory(
    sessionId: string,
    threadId: string,
    feedback: FeedbackType
  ): Promise<void>;
}

export interface ClockPort {
  now(): Date;
}

export interface TelemetryEvent {
  readonly requestId: string;
  readonly sessionId: string;
  readonly route: IntentRoute;
  readonly attendant: AttendantId;
  readonly provider: LLMProviderId;
  readonly model: string;
  readonly citationIds: readonly string[];
  readonly durationMs: number;
  readonly timestamp: Date;
}

export interface TelemetryPort {
  logInteraction(event: TelemetryEvent): Promise<void>;
}
```

---

## 4. Strategies (`src/application/strategies/`)

### `MarketSpecialistStrategy`
Contrato implementado por cada agente especialista de mercado:
```typescript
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
}

export interface MarketSpecialistStrategy {
  readonly route: IntentRoute;
  readonly attendantId: AttendantId;
  readonly allowedMarkets: readonly MarketScope[];
  execute(input: MarketSpecialistExecutionInput): Promise<MarketSpecialistExecutionOutput>;
}
```
- **`BrazilMarketStrategy`**: `route = 'BR_MARKET'`, `attendantId = 'BR_MARKET_AGENT'`, `allowedMarkets = ['BR', 'SHARED']`.
- **`USMarketStrategy`**: `route = 'US_MARKET'`, `attendantId = 'US_MARKET_AGENT'`, `allowedMarkets = ['US', 'SHARED']`.
- **`CrossMarketStrategy`**: `route = 'CROSS_MARKET'`, `attendantId = 'CROSS_MARKET_ORCHESTRATOR'`, consulta `BrazilMarketStrategy` e `USMarketStrategy` (ou recupera top-K de `BR` e top-K de `US` separadamente) e sintetiza a comparação.
