# Implementation Plan: SuperAgente RAG Multi-Agente para Mercados Financeiros (Brasil & EUA)

**Branch**: `001-financial-markets-rag` | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)  
**Input**: Feature specification from `/specs/001-financial-markets-rag/spec.md`

---

## Summary

Construir o **SuperAgente Financeiro (BR & US)**, uma plataforma conversacional RAG e Multi-Agente hospedada na **Vercel** que responde sobre como funciona e como operar no **Mercado Financeiro Brasileiro (B3)** e no **Mercado Financeiro Americano (NYSE/NASDAQ/CME)**.

O sistema evolui os conceitos do projeto base `cross-service-superagente-feat-alteracao-cargos` (roteamento de assistentes especialistas, base de conhecimento FAQ em JSON, ciclo de memória com expiração por inatividade e avaliação com emojis `👍`/`👎`), reestruturando-o integralmente em **TypeScript + Next.js 15 (App Router)** sob **Ports & Adapters (Hexagonal Architecture)**, **Strategy Pattern** e **Dependency Injection (Constructor Injection sem estado global)**. Utiliza a **API gratuita do Google Gemini** (`gemini-2.5-flash` + `text-embedding-004`) como padrão da PoC e permite configurar chaves de IA (**BYOK**) para OpenAI, Anthropic, Groq e OpenRouter em tempo de execução.

---

## Technical Context

**Language/Version**: TypeScript 5.7+ / Node.js 20+ (Next.js 15 App Router)  
**Primary Dependencies**: `next`, `react`, `ai` (Vercel AI SDK v4), `@ai-sdk/google`, `@ai-sdk/openai`, `@ai-sdk/anthropic`, `zod`  
**Storage**: Base RAG em arquivos estruturados (`data/br_market/`, `data/us_market/`, `data/shared/`) indexados pelo `HybridInMemoryRetrieverAdapter` (Vetor + BM25 em memória, zero-cost na Vercel) + Memória conversacional via `InMemoryConversationMemoryAdapter` (intercambiável via Port com Redis/Firestore)  
**Testing**: `vitest` (suíte completa de testes unitários, contratos de Ports & Adapters, roteamento BR/US/Cross, Strategy BYOK e isolamento de concorrência)  
**Target Platform**: Vercel (Serverless Functions + Edge-ready Web UI)  
**Project Type**: Full-Stack Web Service & Multi-Agent RAG Application  
**Performance Goals**: Recuperação RAG local `< 15ms`, classificação e resposta completa `< 2.5s` p95 com `gemini-2.5-flash`  
**Constraints**: Zero estado global mutável; isolamento estrito entre `src/domain` + `src/application` e `src/infrastructure`; custo zero de infraestrutura para a PoC na Vercel  
**Scale/Scope**: Base modular extensível pelo usuário (`BR`, `US`, `SHARED`), 3 estratégias de agentes de mercado, 5 provedores de IA via Strategy Pattern e UI interativa completa.

---

## Constitution Check

*GATE: Validado antes da Fase 0 e revalidado após o design da Fase 1.*

| Princípio da Constituição | Status | Evidência no Plano |
| :--- | :---: | :--- |
| **I. Arquitetura Hexagonal (Ports & Adapters)** | ✅ PASS | `src/domain/` e `src/application/` dependem apenas de interfaces TypeScript puras (`LLMProviderPort`, `KnowledgeRetrieverPort`, `ConversationMemoryPort`, `TelemetryPort`, `ClockPort`). |
| **II. Strategy Pattern & Dependency Injection (Zero Estado Global)** | ✅ PASS | `MarketSpecialistStrategy` (BR, US, Cross), `LLMProviderStrategyFactory` (Gemini, OpenAI, Anthropic, Groq, OpenRouter) e `container.ts` (Composition Root) com `RequestContext` imutável. |
| **III. Orquestração Multi-Agente por Mercado (Brasil & EUA)** | ✅ PASS | `MarketOrchestratorService` classifica e delega para `BrazilMarketStrategy`, `USMarketStrategy` ou `CrossMarketStrategy`. |
| **IV. Governança de RAG e Fidelidade à Base** | ✅ PASS | Filtros estritos por `MarketScope` (`BR`, `US`, `SHARED`), retorno obrigatório de `citations[]` e `attendant`, e disclaimer CVM/SEC. |
| **V. Estratégia Multi-Provider (Gemini Free Default + BYOK)** | ✅ PASS | `GeminiProviderStrategy` como default gratuito + injeção dinâmica por requisição de chaves BYOK com mascaramento seguro (`maskApiKey`). |
| **VI. Observabilidade, Memória e Feedback Loop** | ✅ PASS | Preserva normalização de texto/emojis (`👍`/`👎` com remoção de tom de pele), expiração de thread por TTL e telemetria estruturada. |
| **VII. Testes, Contratos e Determinismo** | ✅ PASS | Testes automatizados em Vitest usando `FixedClockAdapter` e adapters de teste sem dependência de rede externa. |

---

## Project Structure

### Documentation (this feature)

```text
specs/001-financial-markets-rag/
├── spec.md              # Especificação funcional completa
├── plan.md              # Este plano técnico
├── research.md          # Decisões arquiteturais e comparativo com o projeto legado
├── data-model.md        # Entidades, Value Objects, Ports e Strategies
├── quickstart.md        # Guia de execução local e deploy na Vercel
├── checklists/
│   └── requirements.md  # Checklist de qualidade validado
├── contracts/
│   └── api-contracts.md # Contratos HTTP (/api/chat, /api/feedback, /api/knowledge) e schema RAG
└── tasks.md             # Lista de tarefas ordenadas para implementação
```

### Source Code (repository root)

```text
/Users/roger/Desktop/docker/superagente/
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── next.config.ts
├── .env.example
├── data/                                                  # BASE DE DADOS RAG (Brasil, EUA e Compartilhada)
│   ├── br_market/
│   │   ├── estrutura_e_funcionamento_b3.json
│   │   ├── como_operar_acoes_fiis_etfs_b3.json
│   │   └── derivativos_renda_fixa_e_tributacao_br.json
│   ├── us_market/
│   │   ├── estrutura_nyse_nasdaq_sec_finra.json
│   │   ├── como_operar_stocks_etfs_reits_pdt_us.json
│   │   └── options_futures_e_tributacao_w8ben_us.json
│   └── shared/
│       └── comparativo_e_conceitos_operacionais_br_us.json
├── src/
│   ├── domain/                                            # CAMADA DE DOMÍNIO (100% Pura)
│   │   ├── entities/
│   │   │   ├── knowledge-item.ts
│   │   │   └── conversation-thread.ts
│   │   ├── value-objects/
│   │   │   ├── market-scope.ts
│   │   │   ├── request-context.ts
│   │   │   ├── citation.ts
│   │   │   └── text-normalizer.ts                         # Evolução pura do utils.py (acentos, emojis 👍/👎, agradecimentos)
│   │   ├── errors/
│   │   │   └── domain-errors.ts
│   │   └── ports/
│   │       ├── inbound/
│   │       │   ├── chat-orchestration-use-case.port.ts
│   │       │   └── feedback-use-case.port.ts
│   │       └── outbound/
│   │           ├── llm-provider.port.ts
│   │           ├── embedding-provider.port.ts
│   │           ├── knowledge-retriever.port.ts
│   │           ├── conversation-memory.port.ts
│   │           ├── clock.port.ts
│   │           └── telemetry.port.ts
│   ├── application/                                       # CAMADA DE APLICAÇÃO (Orquestração & Strategies)
│   │   ├── orchestrator/
│   │   │   └── market-orchestrator.service.ts             # Classifica intenção (BR, US, CROSS, FEEDBACK, OUT_OF_SCOPE)
│   │   ├── strategies/
│   │   │   ├── market-specialist.strategy.ts              # Interface Strategy + prompts base
│   │   │   ├── brazil-market.strategy.ts                  # Agente Especialista Mercado Brasileiro (B3)
│   │   │   ├── us-market.strategy.ts                      # Agente Especialista Mercado Americano (NYSE/NASDAQ)
│   │   │   └── cross-market.strategy.ts                   # Agente Comparativo Brasil vs. EUA
│   │   └── use-cases/
│   │       ├── process-chat-message.use-case.ts
│   │       └── submit-feedback.use-case.ts
│   ├── infrastructure/                                    # CAMADA DE INFRAESTRUTURA (Adapters & DI)
│   │   ├── adapters/
│   │   │   ├── llm/
│   │   │   │   ├── llm-provider-strategy.factory.ts       # Strategy Factory (Gemini Default + BYOK OpenAI/Anthropic/Groq/OpenRouter)
│   │   │   │   ├── vercel-ai-sdk-llm.adapter.ts           # Adapter multi-provider com fallback determinístico grounded no RAG
│   │   │   │   └── gemini-embedding.adapter.ts            # Adapter text-embedding-004
│   │   │   ├── rag/
│   │   │   │   ├── file-knowledge-loader.ts               # Carrega JSONs/MDs de data/br_market, data/us_market, data/shared
│   │   │   │   └── hybrid-in-memory-retriever.adapter.ts  # Busca Híbrida (Cosine Similarity + BM25 Lexical Ranking)
│   │   │   ├── memory/
│   │   │   │   └── in-memory-conversation.adapter.ts      # Memória por sessionId com expiração TTL (15 min) e feedback
│   │   │   ├── clock/
│   │   │   │   └── system-clock.adapter.ts
│   │   │   └── telemetry/
│   │   │       └── structured-logger-telemetry.adapter.ts
│   │   └── di/
│   │       └── container.ts                               # Composition Root (Dependency Injection Container)
│   └── app/                                               # DRIVING ADAPTERS (Next.js App Router na Vercel)
│       ├── layout.tsx
│       ├── page.tsx                                       # UI Completa: Chat BR/US, Citações RAG, Seletor de Agente e Modal BYOK
│       ├── globals.css
│       └── api/
│           ├── chat/route.ts
│           ├── feedback/route.ts
│           └── knowledge/route.ts
└── tests/
    ├── unit/
    │   ├── text-normalizer.test.ts                        # Testes de emojis com tom de pele, acentos e agradecimentos
    │   ├── market-orchestrator.test.ts                    # Testes de roteamento BR vs US vs CROSS vs OUT_OF_SCOPE
    │   └── hybrid-retriever.test.ts                       # Testes de isolamento RAG (BR não vaza para US e vice-versa)
    └── integration/
        ├── chat-orchestration-use-case.test.ts            # Fluxo completo Multi-Agente, Memória TTL, Feedback e Concorrência
        └── llm-provider-strategy.test.ts                  # Testes do Strategy Pattern (Gemini Default + BYOK Multi-Provider)
```

**Structure Decision**: Arquitetura Hexagonal monolítica modular em Next.js 15 + TypeScript (`src/domain`, `src/application`, `src/infrastructure`, `src/app`), otimizada para deploy direto na Vercel sem necessidade de múltiplos repositórios ou infraestrutura externa obrigatória na PoC.
