# Tasks: SuperAgente RAG Multi-Agente para Mercados Financeiros (Brasil & EUA)

**Input**: Design documents from `/specs/001-financial-markets-rag/`  
**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api-contracts.md](contracts/api-contracts.md)

---

## Phase 1: Setup & Project Scaffolding (Vercel Next.js 15 + TypeScript + Vitest + Docker)

**Purpose**: Inicialização do projeto TypeScript/Next.js 15 configurado para a Vercel, ambiente Docker multi-stage e suíte de testes Vitest.

- [x] T001 Criar `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `.env.example`, `.gitignore`, `.dockerignore`, `Dockerfile`, `docker-compose.yml` e `Makefile` na raiz do projeto
- [x] T002 [P] Criar a estrutura de diretórios hexagonais (`src/domain`, `src/application`, `src/infrastructure`, `src/app`, `data/br_market`, `data/us_market`, `data/shared`, `tests/unit`, `tests/integration`)

---

## Phase 2: Foundational — Hexagonal Domain Layer (Entities, Value Objects & Ports)

**Purpose**: Núcleo de domínio 100% puro, sem dependências externas, definindo todas as entidades, Value Objects e contratos (Ports).

- [x] T003 [P] Implementar Value Objects e Enums em `src/domain/value-objects/market-scope.ts`, `src/domain/value-objects/citation.ts` e `src/domain/value-objects/request-context.ts` (incluindo `maskApiKey` e `RequestContext` imutável sem estado global)
- [x] T004 [P] Implementar `src/domain/value-objects/text-normalizer.ts` evoluindo as funções de `app/utils.py` do `cross-service-superagente` (remoção de acentos, remoção de tons de pele de emojis `👍`/`👎`, detecção de feedback, agradecimentos e expiração de thread)
- [x] T005 [P] Implementar entidades de domínio em `src/domain/entities/knowledge-item.ts` e `src/domain/entities/conversation-thread.ts` + erros tipados em `src/domain/errors/domain-errors.ts`
- [x] T006 [P] Definir todas as Outbound Ports em `src/domain/ports/outbound/` (`llm-provider.port.ts`, `embedding-provider.port.ts`, `knowledge-retriever.port.ts`, `conversation-memory.port.ts`, `clock.port.ts`, `telemetry.port.ts`)
- [x] T007 [P] Definir todas as Inbound Ports em `src/domain/ports/inbound/` (`chat-orchestration-use-case.port.ts`, `feedback-use-case.port.ts`)

---

## Phase 3: Knowledge Base RAG & Hybrid Retriever Adapter (Mercados BR & US)

**Purpose**: Base de dados inicial rica sobre o Mercado Brasileiro (B3) e Americano (NYSE/NASDAQ/CME) + motor de busca RAG híbrido (Semântico + Léxico BM25).

- [x] T008 [P] Criar base RAG do Mercado Brasileiro em `data/br_market/estrutura_e_funcionamento_b3.json`, `data/br_market/como_operar_acoes_fiis_etfs_b3.json` e `data/br_market/derivativos_renda_fixa_e_tributacao_br.json`
- [x] T009 [P] Criar base RAG do Mercado Americano em `data/us_market/estrutura_nyse_nasdaq_sec_finra.json`, `data/us_market/como_operar_stocks_etfs_reits_pdt_us.json` e `data/us_market/options_futures_e_tributacao_w8ben_us.json`
- [x] T010 [P] Criar base RAG Compartilhada/Comparativa em `data/shared/comparativo_e_conceitos_operacionais_br_us.json`
- [x] T011 Implementar `src/infrastructure/adapters/rag/file-knowledge-loader.ts` e `src/infrastructure/adapters/rag/hybrid-in-memory-retriever.adapter.ts` implementando `KnowledgeRetrieverPort` com isolamento estrito por `MarketScope` (`BR`, `US`, `SHARED`)

---

## Phase 4: User Story 1, 2 & 3 — Orquestrador e Estratégias de Agentes por Mercado (Priority: P1/P2) 🎯 MVP

**Goal**: Orquestrador Multi-Agente roteando para Agente Especialista Brasil (`BrazilMarketStrategy`), Agente Especialista EUA (`USMarketStrategy`) e Agente Comparativo (`CrossMarketStrategy`).

- [x] T012 Implementar `src/application/orchestrator/market-orchestrator.service.ts` para classificação de intenção (`BR_MARKET`, `US_MARKET`, `CROSS_MARKET`, `GREETING_OR_FEEDBACK`, `OUT_OF_SCOPE`)
- [x] T013 [P] [US1] Implementar `src/application/strategies/brazil-market.strategy.ts` (`MarketSpecialistStrategy` focado em B3, CVM, Tesouro Direto, FIIs, Ações, WIN/WDO e IR/DARF)
- [x] T014 [P] [US2] Implementar `src/application/strategies/us-market.strategy.ts` (`MarketSpecialistStrategy` focado em NYSE, NASDAQ, CME, SEC/FINRA, Stocks, ETFs, Options, PDT Rule, T+1 e W-8BEN)
- [x] T015 [P] [US3] Implementar `src/application/strategies/cross-market.strategy.ts` consultando os especialistas `BR` e `US` em paralelo para perguntas comparativas
- [x] T016 Implementar os casos de uso `src/application/use-cases/process-chat-message.use-case.ts` e `src/application/use-cases/submit-feedback.use-case.ts`

---

## Phase 5: User Story 4 & 5 — Multi-Provider LLM Strategy (Gemini Free Default + BYOK), Memória & DI Container (Priority: P2/P3)

**Goal**: Suporte nativo à API gratuita do Gemini como padrão e troca dinâmica via Strategy Pattern para OpenAI, Anthropic, Groq e OpenRouter, mais container de Injeção de Dependência.

- [x] T017 [US4] Implementar `src/infrastructure/adapters/llm/llm-provider-strategy.factory.ts`, `src/infrastructure/adapters/llm/vercel-ai-sdk-llm.adapter.ts` e `src/infrastructure/adapters/llm/gemini-embedding.adapter.ts`
- [x] T018 [P] [US5] Implementar `src/infrastructure/adapters/memory/in-memory-conversation.adapter.ts`, `src/infrastructure/adapters/clock/system-clock.adapter.ts` e `src/infrastructure/adapters/telemetry/structured-logger-telemetry.adapter.ts`
- [x] T019 Implementar o Composition Root (Dependency Injection Container) em `src/infrastructure/di/container.ts`

---

## Phase 6: Driving Adapters — API Routes & Interface Web Interativa para Vercel

**Goal**: Endpoints HTTP (`/api/chat`, `/api/feedback`, `/api/knowledge`) e interface web moderna com seletor de mercado, citações RAG, feedback `👍`/`👎` e configuração BYOK de provedores de IA.

- [x] T020 [P] Implementar os Route Handlers em `src/app/api/chat/route.ts`, `src/app/api/feedback/route.ts` e `src/app/api/knowledge/route.ts`
- [x] T021 Implementar a interface web completa em `src/app/layout.tsx`, `src/app/globals.css` e `src/app/page.tsx`

---

## Phase 7: Automated Tests & Quality Gates Validation

**Purpose**: Garantir 100% de cobertura dos requisitos da Constituição (isolamento hexagonal, roteamento BR/US/Cross, RAG sem vazamento de escopo, Strategy BYOK, ciclo de feedback e concorrência sem estado global).

- [x] T022 [P] Criar testes unitários de normalização e emojis em `tests/unit/text-normalizer.test.ts`
- [x] T023 [P] Criar testes unitários do motor RAG e isolamento de mercado (`BR` vs `US`) em `tests/unit/hybrid-retriever.test.ts`
- [x] T024 [P] Criar testes unitários do Orquestrador em `tests/unit/market-orchestrator.test.ts`
- [x] T025 [P] Criar testes de integração dos casos de uso, Strategy BYOK, memória TTL, feedback e concorrência em `tests/integration/chat-orchestration-use-case.test.ts` e `tests/integration/llm-provider-strategy.test.ts`
- [x] T026 Executar `npm test`, `npm run typecheck` e `npm run build` validando todos os Quality Gates da Constituição
