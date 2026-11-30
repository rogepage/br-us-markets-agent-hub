<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan:
specs/001-financial-markets-rag/plan.md
<!-- SPECKIT END -->

# SuperAgente Financeiro (BR & US) — Diretrizes para Agentes de Engenharia

Você está trabalhando no projeto **SuperAgente Financeiro**, um sistema conversacional baseado em **RAG (Retrieval-Augmented Generation)** e **Orquestração Multi-Agente** especializado em ensinar e responder dúvidas sobre **como funciona e como operar no Mercado Financeiro Brasileiro (B3)** e no **Mercado Financeiro Americano (NYSE/NASDAQ/CME)**, hospedado na **Vercel**.

O projeto utiliza como referência funcional e evolutiva o sistema legado extraído em `cross-service-superagente-feat-alteracao-cargos/`, modernizando sua arquitetura para **Ports & Adapters (Hexagonal Architecture)**, **Strategy Pattern** e **Dependency Injection (DI)** sem estado global.

## 1. Documentos Obrigatórios de Leitura Inicial

Antes de planejar ou escrever código, leia:
1. **[Constituição do Projeto](.specify/memory/constitution.md)** — Princípios inegociáveis de Arquitetura Hexagonal (Ports & Adapters), Strategy Pattern, Dependency Injection, Orquestração Multi-Agente (Orquestrador + Agente Brasil + Agente EUA), RAG com fidelidade à base, uso da API gratuita do Google Gemini como padrão e suporte BYOK para múltiplos provedores de IA.
2. **[Projeto Base de Referência](cross-service-superagente-feat-alteracao-cargos/)** — Implementação original em Python/GCP usada como referência para o formato da base de conhecimento em JSON (`app/dados/`), normalização de texto/feedback com emojis (`app/utils.py`), expiração de sessão/memória (`app/firestoredb.py`) e roteamento de especialistas (`app/chat_agent_memory_master.py`).

## 2. Regras Arquiteturais Inegociáveis

- **Ports & Adapters (Arquitetura Hexagonal)**:
  - `src/domain/` e `src/application/` são **100% puros**: zero imports de Next.js, SDKs de IA (`@ai-sdk/*`, `@google/genai`, `openai`), bancos de dados ou variáveis de ambiente (`process.env`).
  - Toda integração externa é definida por **Ports** (`LLMProviderPort`, `EmbeddingProviderPort`, `KnowledgeRetrieverPort`, `ConversationMemoryPort`, `TelemetryPort`) e implementada em `src/infrastructure/adapters/`.
- **Strategy Pattern**:
  - **Provedores de IA (`LLMProviderStrategy`)**: Google Gemini Free Tier (`gemini-2.5-flash` + `text-embedding-004`) como padrão da PoC, com troca dinâmica (BYOK) para OpenAI, Anthropic, Groq ou OpenRouter.
  - **Agentes de Mercado (`MarketSpecialistStrategy`)**: Estratégias dedicadas para o Mercado Brasileiro (`BrazilMarketStrategy`), Mercado Americano (`USMarketStrategy`) e Comparativo Cross-Market (`CrossMarketStrategy`), orquestradas pelo `MarketOrchestratorService`.
  - **Recuperação RAG (`RetrievalStrategy`)**: Índice vetorial local/em memória para execução serverless de custo zero na Vercel, intercambiável com Upstash Vector / Supabase `pgvector`.
- **Dependency Injection (DI) & Zero Estado Global**:
  - Todas as dependências são injetadas via construtor a partir do Composition Root (`src/infrastructure/di/container.ts`).
  - **Proibido estado global mutável** (eliminando o anti-pattern `_current_user_id` e `_last_used_thread_id` do projeto legado). Todo contexto trafega via `RequestContext`.
- **Governança de RAG e Segurança**:
  - Respostas estritamente ancoradas na base de dados fornecida em `data/br_market/`, `data/us_market/` e `data/shared/`, sempre retornando as citações (`sources`) e o especialista responsável (`attendant`).
  - Chaves de API configuradas pelo usuário (BYOK) nunca devem ser logadas ou persistidas em texto aberto.

## 3. Fluxo de Desenvolvimento (Spec Kit)

1. `/speckit-constitution` — Definição e evolução da Constituição do Projeto (`.specify/memory/constitution.md`).
2. `/speckit-specify` — Especificação funcional da feature (`specs/<feature>/spec.md`).
3. `/speckit-plan` — Plano técnico detalhado, contratos das Ports e modelo de dados (`specs/<feature>/plan.md`).
4. `/speckit-tasks` — Quebra em tarefas ordenadas orientadas a testes (`specs/<feature>/tasks.md`).
5. `/speckit-implement` — Execução e validação das tarefas.
