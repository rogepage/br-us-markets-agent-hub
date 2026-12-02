# SuperAgente Financeiro (BR & US) — Multi-Agent RAG Hub

> 🌐 **Live Demo / Demonstração Online:** **https://br-us-markets-agent-hub.vercel.app/**

[🇧🇷 Versão em Português](#-versão-em-português) • [🇺🇸 English Version](#-english-version)

---

## 🇧🇷 Versão em Português

Plataforma conversacional inteligente baseada em **RAG (Retrieval-Augmented Generation)** e **Orquestração Multi-Agente**, especializada em explicar **como funciona e como operar** no **Mercado Financeiro Brasileiro (B3)** e no **Mercado Financeiro Americano (NYSE / NASDAQ / CME)**.

Projetada com **Ports & Adapters (Arquitetura Hexagonal)**, **Strategy Pattern** e **Dependency Injection (DI)** sem estado global, pronta para deploy serverless na **Vercel** e execução isolada em **Docker**.

### Principais Funcionalidades

- **Orquestrador Multi-Agente (`MarketOrchestratorService`)**:
  - Classifica automaticamente a intenção da pergunta em `BR_MARKET`, `US_MARKET`, `CROSS_MARKET`, `GREETING_OR_FEEDBACK` ou `OUT_OF_SCOPE` (*Guardrail* de escopo).
  - **Agente Especialista Brasil (`BrazilMarketStrategy`)**: B3, CVM, Banco Central, Tesouro Direto, Lote Padrão vs. Fracionário (`F`), FIIs, ETFs, BDRs, Minicontratos (`WIN`/`WDO`), RLP, Aluguel de Ações (`BTC`), Circuit Breaker, FGC e IR/DARF `6015`.
  - **Agente Especialista EUA (`USMarketStrategy`)**: NYSE, NASDAQ, CBOE, CME, SEC/FINRA/SIPC, Stocks, ETFs, REITs, ADRs, *Fractional Shares*, Regra **PDT** (US\$ 25.000), *Cash vs. Margin Account*, *Reg T*, liquidação `T+1`, *Pre-Market / After-Hours*, Options (`0DTE`, `LEAPS`, Gregas), FOMC/Payroll, `W-8BEN`, Lei `14.754/2023` e ETFs Irlandeses (`UCITS`).
  - **Orquestrador Comparativo (`CrossMarketStrategy`)**: Consulta as bases `BR`, `US` e `SHARED` em paralelo para responder perguntas comparativas (ex.: *BDR na B3 vs. Stock direto nos EUA*).
  - **Revisão de Saída Configurável (`enableResponseReview`)**: Chave `ON/OFF` na interface (e `ENABLE_RESPONSE_REVIEW` no servidor) para o Orquestrador auditar compliance CVM/SEC e fidelidade ao RAG antes de entregar a resposta.
- **RAG Híbrido Desacoplado (`data/` + `rag/`)**:
  - **41 fontes indexadas** (`19` Brasil, `15` EUA e `7` Compartilhadas/Comparativas) em arquivos `.json` e `.md` carregados pelo `HybridInMemoryRetrieverAdapter` (BM25 + suporte a Similaridade de Cosseno via `EmbeddingProviderPort`), com isolamento estrito por `MarketScope`.
  - Expansão contextual automática de queries (`buildContextualRagQuery`) para perguntas curtas de acompanhamento.
- **Multi-Provider de IA (Gemini Default + BYOK)**:
  - Usa o **Google Gemini** (`gemini-3.1-flash-lite` com fallback automático para `gemini-3-flash-preview` e `gemini-flash-lite-latest`) como padrão da PoC.
  - Suporte dinâmico **BYOK (*Bring Your Own Key*)** via `LLMProviderStrategyFactory` para **OpenAI**, **Anthropic**, **Groq** e **OpenRouter** em tempo de execução, com mascaramento seguro de chaves (`maskApiKey`).
- **Multi-Idioma (`pt-BR` 🇧🇷 | `en-US` 🇺🇸 | `es-ES` 🇪🇸)**:
  - Seletor de idioma na interface (`src/i18n/translations.ts`) e propagação de `locale` pelo `RequestContext` para prompts, saudações, guardrails e disclaimers.
- **Memória Serverless, Telemetria por Etapa & Feedback (`👍`/`👎`)**:
  - Hidratação de contexto (`clientHistory`) à prova de *cold start* na Vercel com expiração por TTL (`SESSION_TTL_MINUTES`, padrão `15` min).
  - Medição de tempo por etapa (`memoryMs`, `orchestratorMs`, `ragRetrievalMs`, `llmGenerationMs`, `orchestratorReviewMs`, `totalMs`) e indicador animado de processamento na UI.
  - Botões `👍` / `👎` por resposta com persistência em JSONL (`logs/feedbacks.jsonl` ou `/tmp/superagente-feedbacks.jsonl`) e endpoint de métricas `GET /api/feedback`.

### Arquitetura Hexagonal (Ports & Adapters)

```text
src/
├── domain/                  # Núcleo 100% puro (zero imports de Next.js, SDKs ou process.env)
│   ├── entities/            # KnowledgeItem, ConversationThread, ChatReply, StageTimings
│   ├── value-objects/       # MarketScope, SupportedLocale, RequestContext, Citation, TextNormalizer
│   ├── errors/              # DomainError, LLMInvalidApiKeyError, LLMQuotaExceededError
│   └── ports/               # Inbound (ChatOrchestrationUseCasePort, FeedbackUseCasePort)
│                            # Outbound (LLMProviderPort, KnowledgeRetrieverPort, ConversationMemoryPort, TelemetryPort, ClockPort)
├── application/             # Orquestração, Strategies de Mercado e Casos de Uso
├── infrastructure/          # Adapters concretos (Vercel AI SDK, Hybrid RAG, Memory, Telemetry JSONL) + DI Container
├── prompts/                 # Prompts isolados (Orquestrador, Brasil, EUA, Cross-Market)
├── i18n/                    # Dicionário de interface (pt-BR, en-US, es-ES)
└── app/                     # Next.js 15 App Router (UI Web + /api/chat, /api/feedback, /api/knowledge)
```

### Como Executar

#### Com Docker (Aplicação e Testes)
```bash
# 1. Configurar variáveis de ambiente
cp .env.example .env
# Preencha GEMINI_API_KEY no .env (opcional: funciona em modo RAG local sem chave)

# 2. Rodar os testes automatizados em container Docker isolado
make docker-test

# 3. Subir a aplicação em http://localhost:3000
make up

# 4. Verificar saúde e estatísticas da base RAG
make health
```

#### Localmente (Node.js 20+)
```bash
npm install
npm test            # Executa os 29 testes unitários e de integração (Vitest)
npm run typecheck   # Validação estrita TypeScript (tsc --noEmit)
npm run dev         # Servidor local em http://localhost:3000
```

### Endpoints da API
- `POST /api/chat` — Envia pergunta, idioma (`locale`), filtro de mercado (`forcedMarket`), revisão (`enableResponseReview`), histórico (`clientHistory`) e configuração BYOK (`providerConfig`).
- `POST /api/feedback` — Registra avaliação `👍`/`👎` vinculada à resposta/sessão e encerra o contexto ativo.
- `GET /api/feedback` — Retorna métricas consolidadas (`total`, `positivo`, `negativo`, `satisfactionRatePercent`, `byAttendant`, `byRoute`, `recent`).
- `GET /api/knowledge` — Retorna estatísticas da base RAG (`BR`, `US`, `SHARED`) e provedores suportados.

---

## 🇺🇸 English Version

An intelligent conversational platform powered by **RAG (Retrieval-Augmented Generation)** and **Multi-Agent Orchestration**, specialized in explaining **how the Brazilian (B3) and US (NYSE / NASDAQ / CME) financial markets work and how to trade in them**.

Built with **Ports & Adapters (Hexagonal Architecture)**, **Strategy Pattern**, and **Dependency Injection (DI)** with zero mutable global state, ready for serverless deployment on **Vercel** and containerized execution with **Docker**.

### Key Features

- **Multi-Agent Orchestrator (`MarketOrchestratorService`)**:
  - Automatically classifies user intent into `BR_MARKET`, `US_MARKET`, `CROSS_MARKET`, `GREETING_OR_FEEDBACK`, or `OUT_OF_SCOPE` (scope guardrail).
  - **Brazil Market Specialist (`BrazilMarketStrategy`)**: B3, CVM, Central Bank, Tesouro Direto, Standard vs. Fractional Lots (`F`), FIIs, ETFs, BDRs, Mini-Futures (`WIN`/`WDO`), RLP, BTC Stock Lending, Circuit Breaker, FGC, and DARF `6015` taxes.
  - **US Market Specialist (`USMarketStrategy`)**: NYSE, NASDAQ, CBOE, CME, SEC/FINRA/SIPC, Stocks, ETFs, REITs, ADRs, Fractional Shares, **PDT Rule** (US\$ 25,000), Cash vs. Margin Accounts, Reg T, `T+1` settlement, Pre-Market/After-Hours, Options (`0DTE`, `LEAPS`, Greeks), FOMC/Payroll, `W-8BEN`, and Irish `UCITS` ETFs.
  - **Cross-Market Orchestrator (`CrossMarketStrategy`)**: Queries `BR`, `US`, and `SHARED` knowledge bases in parallel to synthesize side-by-side comparisons (e.g., *BDRs on B3 vs. direct US brokerage accounts*).
  - **Toggleable Output Verification (`enableResponseReview`)**: `ON/OFF` switch in the UI (and `ENABLE_RESPONSE_REVIEW` env var) allowing the Orchestrator to audit CVM/SEC compliance and RAG grounding before replying.
- **Decoupled Hybrid RAG (`data/` + `rag/`)**:
  - **41 indexed knowledge items** (`19` Brazil, `15` US, `7` Shared/Comparative) across `.json` and `.md` files loaded by `HybridInMemoryRetrieverAdapter` (BM25 + optional Cosine Similarity via `EmbeddingProviderPort`), enforcing strict `MarketScope` isolation.
  - Contextual query expansion (`buildContextualRagQuery`) for short follow-up questions.
- **Multi-Provider AI Strategy (Gemini Default + BYOK)**:
  - Defaults to **Google Gemini** (`gemini-3.1-flash-lite` with automatic fallback to `gemini-3-flash-preview` and `gemini-flash-lite-latest`).
  - Runtime **BYOK (Bring Your Own Key)** switching via `LLMProviderStrategyFactory` for **OpenAI**, **Anthropic**, **Groq**, and **OpenRouter**, with safe key masking (`maskApiKey`).
- **Multi-Language (`pt-BR` 🇧🇷 | `en-US` 🇺🇸 | `es-ES` 🇪🇸)**:
  - Header language switcher (`src/i18n/translations.ts`) propagating `locale` via `RequestContext` to specialist prompts, greetings, guardrails, and compliance disclaimers.
- **Serverless Context, Per-Stage Timings & Feedback (`👍`/`👎`)**:
  - Cold-start resilient conversation hydration (`clientHistory`) with configurable TTL expiration (`SESSION_TTL_MINUTES`, default `15` min).
  - Per-stage latency telemetry (`memoryMs`, `orchestratorMs`, `ragRetrievalMs`, `llmGenerationMs`, `orchestratorReviewMs`, `totalMs`) and animated thinking/searching UI indicator.
  - Per-response `👍` / `👎` buttons persisted to JSONL (`logs/feedbacks.jsonl` or `/tmp/superagente-feedbacks.jsonl`) with aggregated analytics at `GET /api/feedback`.

### Running Locally & with Docker

```bash
# Docker: run the isolated test container
make docker-test

# Docker: start the application on http://localhost:3000
make up

# Local Node.js 20+: install, test (29 Vitest tests), typecheck, and run dev server
npm install
npm test
npm run typecheck
npm run dev
```

### API Endpoints
- `POST /api/chat` — Processes a chat message with `locale`, `forcedMarket`, `enableResponseReview`, `clientHistory`, and optional BYOK `providerConfig`.
- `POST /api/feedback` — Records `👍`/`👎` rating linked to the response/session and closes the active context.
- `GET /api/feedback` — Returns aggregated satisfaction metrics (`total`, `positivo`, `negativo`, `satisfactionRatePercent`, `byAttendant`, `byRoute`, `recent`).
- `GET /api/knowledge` — Returns RAG catalog statistics (`BR`, `US`, `SHARED`) and supported AI providers.
