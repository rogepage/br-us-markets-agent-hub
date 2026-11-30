<!--
Sync Impact Report
- Version change: 2.0.0 (Infocar Template) → 1.0.0 (SuperAgente Financeiro BR & US - Initial Ratification)
- Modified principles:
  - I. Arquitetura e Isolamento do Domínio → I. Arquitetura Hexagonal (Ports & Adapters) e Isolamento do Domínio — NÃO NEGOCIÁVEL
  - II. Precisão Financeira → II. Padrões de Projeto: Strategy e Dependency Injection (Zero Estado Global) — NÃO NEGOCIÁVEL
  - III. Integrações e Resiliência → III. Orquestração Multi-Agente por Mercado (Brasil & EUA)
  - IV. Simulação de Pagamentos → IV. Governança de RAG (Retrieval-Augmented Generation) e Fidelidade à Base
  - V. Determinismo Temporal → V. Estratégia Multi-Provider de IA (Gemini Free Tier Default + BYOK)
  - VI. Observabilidade e Privacidade → VI. Observabilidade, Memória Conversacional e Feedback Loop
  - VII. Testes → VII. Testes, Contratos e Determinismo
- Added sections:
  - Stack Tecnológica Recomendada (Vercel-Native)
  - Evolução sobre o Projeto Base (cross-service-superagente)
- Removed sections:
  - Regras específicas de cálculo de IPVA/Tabela Price e containers PHP do template anterior (Infocar)
- Templates checked:
  - ✅ .specify/templates/plan-template.md (aligned with Constitution Check gates)
  - ✅ .specify/templates/spec-template.md (aligned with requirements & user stories)
  - ✅ .specify/templates/tasks-template.md (aligned with phase structure)
  - ✅ AGENTS.md & CLAUDE.md (synchronized with new constitution)
- Follow-up TODOs: None
-->

# Constituição do Projeto — SuperAgente Financeiro (Mercados BR & US)

**Versão:** 1.0.0  
**Idioma dos artefatos:** pt-BR (código e identificadores técnicos em inglês)  
**Ratificação:** 2026-11-30 | **Última Alteração:** 2026-11-30  
**Base Arquitetural de Origem:** Evolução do `cross-service-superagente` (migrado de Cloud Functions + LangChain legado para Arquitetura Hexagonal Serverless na Vercel)

---

## Visão do Produto

O **SuperAgente Financeiro** é uma plataforma conversacional inteligente baseada em **RAG (Retrieval-Augmented Generation)** e **Orquestração Multi-Agente**, projetada para responder dúvidas sobre o funcionamento e a operacionalização de dois ecossistemas:
1. **Mercado Financeiro Brasileiro (BR)**: B3, CVM, Banco Central, Tesouro Direto, Renda Fixa (CDB, LCI, LCA, Debêntures), Renda Variável (Ações, FIIs, ETFs, BDRs), Derivativos (Opções, Mini-Índice `WIN`, Mini-Dólar `WDO`), tipos de ordens, horários de negociação, liquidação e tributação (IR, DARF, isenções).
2. **Mercado Financeiro Americano (US)**: NYSE, NASDAQ, CME, SEC, FINRA, Stocks, ETFs, ADRs, REITs, Options, Futures, Treasuries, regras operacionais (Pattern Day Trader — PDT Rule, tipos de conta Cash vs. Margin, horários Regular/Pre-Market/After-Hours, tipos de ordens) e aspectos tributários/operacionais para investidores locais e internacionais (W-8BEN, dividend withholding, estate tax).

---

## Core Principles

### I. Arquitetura Hexagonal (Ports & Adapters) e Isolamento do Domínio — NÃO NEGOCIÁVEL

* O núcleo da aplicação (`src/domain/` e `src/application/`) DEVE ser 100% agnóstico e isolado de frameworks web (Next.js/FastAPI), SDKs de IA (`@ai-sdk/*`, `@google/genai`, `openai`, `langchain`), bancos de dados e detalhes de hospedagem (Vercel).
* Nenhuma entidade ou caso de uso do domínio PODE importar diretamente clientes HTTP, SDKs de LLMs ou variáveis globais de ambiente (`process.env` / `os.environ`).
* Toda comunicação com o mundo externo DEVE ocorrer exclusivamente através de **Ports** (interfaces/contratos formais definidos na camada de domínio/aplicação):
  * **Inbound Ports (Driving)**:
    * `ChatOrchestrationUseCase`: Recebe a mensagem do usuário, gerencia memória e coordena o Orquestrador e os Agentes Especialistas.
    * `KnowledgeIngestionUseCase`: Processa, valida, divide em chunks e indexa a base de dados RAG fornecida pelo usuário.
    * `FeedbackEvaluationUseCase`: Registra avaliação explícita (`👍` positivo / `👎` negativo) e encerra/renova o ciclo de memória da thread, evoluindo o fluxo original do `cross-service-superagente`.
  * **Outbound Ports (Driven)**:
    * `LLMProviderPort`: Contrato unificado para geração de texto, roteamento estruturado (*structured outputs*) e streaming.
    * `EmbeddingProviderPort`: Contrato para geração de vetores semânticos a partir de textos e queries.
    * `KnowledgeRetrieverPort`: Contrato para busca semântica/híbrida filtrada por escopo de mercado (`BR`, `US`, `SHARED`).
    * `ConversationMemoryPort`: Contrato para leitura, gravação e expiração (TTL) do histórico de conversa por usuário/sessão.
    * `TelemetryPort`: Contrato para auditoria de interações (pergunta, resposta, agente acionado, provider utilizado, duração em ms e feedback).
* Implementações concretas DEVEM residir exclusivamente em `src/infrastructure/adapters/`.

### II. Padrões de Projeto: Strategy e Dependency Injection (Zero Estado Global) — NÃO NEGOCIÁVEL

* **Strategy Pattern Obrigatório**:
  * **Estratégia de Provedor de IA (`LLMProviderStrategy`)**: A troca entre Google Gemini (padrão gratuito da PoC), OpenAI, Anthropic, Groq ou OpenRouter DEVE ser realizada por seleção de estratégia em tempo de execução, sem `if/else` espalhados nos casos de uso.
  * **Estratégia de Especialista de Mercado (`MarketSpecialistStrategy`)**: Cada mercado (`BrazilMarketAgentStrategy`, `USMarketAgentStrategy`, `CrossMarketComparisonStrategy`) DEVE implementar um contrato comum de especialista (`MarketAgentPort`), encapsulando seu *system prompt*, regras de compliance, glossário e filtro de recuperação RAG (`marketScope`).
  * **Estratégia de Recuperação RAG (`RetrievalStrategy`)**: Permite alternar transparentemente entre busca vetorial local pré-indexada (ideal para deploy zero-cost na Vercel) e bancos vetoriais gerenciados (Upstash Vector, Supabase `pgvector`, Pinecone).
* **Dependency Injection (DI) e Inversão de Controle**:
  * Todos os serviços de aplicação, orquestradores e agentes DEVEM receber suas dependências via construtor (*Constructor Injection*).
  * Um único **Composition Root / DI Container** (`src/infrastructure/di/container`) DEVE ser responsável por instanciar os *Adapters* concretos e injetá-los nos *Use Cases*.
* **Proibição Absoluta de Estado Global Mutável**:
  * Em correção direta à dívida técnica do projeto base (`_current_user_id` e `_last_used_thread_id` globais em `chat_agent_memory_master.py`), é TERMINANTEMENTE PROIBIDO utilizar variáveis globais mutáveis de módulo para armazenar estado de sessão, usuário, thread ou chave de API.
  * Todo estado da requisição DEVE trafegar em um Value Object imutável `RequestContext` (`requestId`, `sessionId`, `userId`, `providerConfig`, `timestamp`).

### III. Orquestração Multi-Agente por Mercado (Brasil & EUA)

* O sistema DEVE operar sob o padrão **Orchestrator-Specialists (Supervisor Pattern)**, evoluindo a arquitetura de múltiplos assistentes do `cross-service-superagente`:
  1. **Orchestrator Agent (`MarketOrchestratorService`)**:
     * Analisa a mensagem do usuário e o histórico recente da sessão.
     * Classifica a intenção em uma das rotas canônicas:
       * `BR_MARKET`: Dúvidas sobre ativos, regras, operação e tributação no Brasil (B3/CVM/BCB).
       * `US_MARKET`: Dúvidas sobre ativos, regras, operação e tributação nos Estados Unidos (NYSE/NASDAQ/SEC/FINRA).
       * `CROSS_MARKET`: Perguntas comparativas ou que envolvam ambos os mercados (ex.: *"Qual a diferença entre operar opções na B3 e nas bolsas americanas?"* ou *"Como investir nos EUA morando no Brasil via BDR vs. corretora internacional?"*).
       * `GREETING_OR_FEEDBACK`: Saudações, agradecimentos (`obrigado`, `valeu`) ou emojis de avaliação (`👍` / `👎`), mantendo a experiência humanizada herdada do `cross-service-superagente`.
       * `OUT_OF_SCOPE`: Assuntos fora do domínio de mercado financeiro brasileiro ou americano (recusa educada e redirecionamento proativo).
  2. **Brazil Market Specialist Agent (`BrazilMarketAgent`)**:
     * Consulta exclusivamente documentos com escopo `BR` (e `SHARED`) no `KnowledgeRetrieverPort`.
     * Domina terminologia e regras operacionais da B3 (lote padrão vs. fracionário, leilão, circuit breaker, home broker, aluguel de ações/BTC, FGC, Tesouro Direto, DARF).
  3. **US Market Specialist Agent (`USMarketAgent`)**:
     * Consulta exclusivamente documentos com escopo `US` (e `SHARED`) no `KnowledgeRetrieverPort`.
     * Domina terminologia e regras operacionais dos EUA (lot sizes a partir de 1 share/fractional shares, PDT rule de US\$ 25.000, T+1 settlement, market/limit/stop orders, options chains, SEC/FINRA/SIPC).
  4. **Síntese Comparativa (`CROSS_MARKET`)**:
     * Quando a rota for `CROSS_MARKET`, o Orquestrador DEVE acionar ambos os especialistas (em paralelo) e consolidar uma resposta comparativa estruturada, citando as fontes de cada mercado.

### IV. Governança de RAG (Retrieval-Augmented Generation) e Fidelidade à Base

* **Ancoragem Estrita (*Grounding*)**: Os agentes NÃO DEVEM inventar regras operacionais, alíquotas, taxas ou procedimentos fora da base de conhecimento fornecida. Quando a informação não constar nos documentos recuperados, o agente DEVE declarar explicitamente que a informação específica não consta na base atual.
* **Estrutura Canônica da Base de Dados**:
  * Inspirada na pasta `app/dados/` do `cross-service-superagente`, porém com nomes de arquivos estritamente em **ASCII/UTF-8 padronizado (`snake_case` sem acentos)** para evitar falhas de filesystem:
    * `data/br_market/`: Documentos sobre mercado brasileiro e como operar no Brasil.
    * `data/us_market/`: Documentos sobre mercado americano e como operar nos EUA.
    * `data/shared/`: Conceitos universais de trading/investimentos, glossário e comparativos BR vs. US.
  * O pipeline de ingestão DEVE aceitar arquivos `.json` (formato estruturado de FAQ com `id`, `market`, `topic`, `question`, `variations`, `answer`, `sources`) e `.md` (guias operacionais em Markdown).
* **Citação e Rastreabilidade**: Toda resposta gerada via RAG DEVE retornar nos metadados os trechos/documentos (`sources`) utilizados na formulação da resposta e qual agente especialista atendeu à solicitação (`attendant`: `BR_MARKET_AGENT`, `US_MARKET_AGENT` ou `CROSS_MARKET_ORCHESTRATOR`).
* **Disclaimer Regulatório Obrigatório**: As respostas sobre operação no mercado financeiro DEVEM manter caráter estritamente educacional e informativo, deixando explícito que não constituem recomendação de investimento (compliance CVM / SEC).

### V. Estratégia Multi-Provider de IA (Gemini Free Tier Default + BYOK)

* **Provider Padrão da PoC (Custo Zero)**:
  * O sistema DEVE utilizar por padrão a **API gratuita do Google Gemini** (Google AI Studio):
    * Modelo de geração/orquestração padrão: `gemini-2.5-flash` (ou `gemini-2.0-flash`, configurável via `DEFAULT_LLM_MODEL`).
    * Modelo de embeddings padrão: `text-embedding-004`.
* **Suporte Multi-Provider e BYOK (*Bring Your Own Key*)**:
  * O usuário ou administrador DEVE poder configurar chaves de API alternativas — via variáveis de ambiente na Vercel ou via cabeçalho/configuração segura de sessão na UI (sem persistir a chave do usuário em banco de dados) — para alternar o motor de IA para:
    * **Google Gemini** (`gemini-2.5-flash`, `gemini-2.5-pro`)
    * **OpenAI** (`gpt-4o`, `gpt-4o-mini`)
    * **Anthropic** (`claude-3-7-sonnet`, `claude-3-5-haiku`)
    * **Groq / OpenRouter** (modelos abertos compatíveis com API OpenAI)
* **Resiliência e Tratamento de Erros de LLM**:
  * Rate limits (HTTP 429 — comum no tier gratuito), timeouts e falhas de autenticação (HTTP 401/403 por chave inválida) DEVEM ser capturados pelo adapter e traduzidos em erros de domínio tipados (`LLMQuotaExceededError`, `LLMInvalidApiKeyError`, `LLMProviderUnavailableError`), retornando mensagens amigáveis e acionáveis ao usuário.

### VI. Observabilidade, Memória Conversacional e Feedback Loop

* **Herança Evoluída do `cross-service-superagente`**:
  * O sistema preserva e moderniza os mecanismos de UX e telemetria do projeto base:
    * **Expiração de Contexto (Thread TTL)**: Sessões inativas além do limite configurável (`SESSION_TTL_MINUTES`, padrão `15` minutos) iniciam um novo contexto limpo.
    * **Detecção de Agradecimentos e Feedback**: Mensagens de agradecimento ou avaliação (`👍` / `👎`, com normalização Unicode e remoção de modificadores de tom de pele) acionam o registro de feedback na thread ativa e permitem limpar a memória conversacional.
    * **Telemetria Estruturada**: Cada interação registra `requestId`, `sessionId`, `marketRoute`, `attendant`, `provider`, `model`, `retrievedDocIds`, `durationMs` e `feedback`.
* **Privacidade e Segurança**:
  * Chaves de API fornecidas via BYOK NUNCA DEVEM ser exibidas em logs, URLs ou payloads de erro (mascaramento obrigatório `AIza****` / `sk-****`).

### VII. Testes, Contratos e Determinismo

* O domínio e os casos de uso DEVEM ser testáveis em isolamento total utilizando **In-Memory / Fake Adapters** (`FakeLLMProviderAdapter`, `InMemoryKnowledgeRetrieverAdapter`, `InMemoryConversationMemoryAdapter`, `FixedClockAdapter`), sem realizar chamadas de rede reais na suíte de testes unitários.
* Testes de contrato DEVEM validar:
  1. O roteamento correto do Orquestrador para perguntas de mercado brasileiro (`BR`), americano (`US`), comparativas (`CROSS`) e fora de escopo (`OUT_OF_SCOPE`).
  2. O isolamento dos filtros de RAG (uma pergunta estritamente sobre regras da B3 não deve misturar regras da SEC/FINRA e vice-versa).
  3. A fábrica/estratégia de provedores (`LLMProviderFactory`) selecionando corretamente `GeminiAdapter`, `OpenAIAdapter` ou `AnthropicAdapter` mediante injeção de configuração.
  4. A ausência de vazamento de estado entre requisições concorrentes.

---

## Stack Tecnológica Recomendada (Vercel-Native)

Para atender aos requisitos de hospedagem na **Vercel**, arquitetura **Ports & Adapters + Strategy + DI**, suporte nativo a **Gemini Free Tier + Multi-Provider BYOK** e **RAG**, a stack padrão recomendada para o projeto é:

| Camada | Tecnologia Recomendada | Justificativa Técnica |
| :--- | :--- | :--- |
| **Runtime & Hospedagem** | **Next.js 15 (App Router) + TypeScript 5.x** na **Vercel** | Deploy zero-config na Vercel, Serverless/Edge Functions sem o limite rígido de bundle de runtimes Python, e interface de chat web integrada no mesmo repositório. |
| **Abstração de LLM & Streaming** | **Vercel AI SDK (`ai` v4+)** com `@ai-sdk/google`, `@ai-sdk/openai`, `@ai-sdk/anthropic` | Implementa nativamente a base para os *Adapters* de `LLMProviderPort` e `EmbeddingProviderPort`, suportando *Structured Outputs* (Zod) para o Orquestrador e troca dinâmica de provider/API Key em runtime. |
| **Injeção de Dependência & Validação** | **Constructor Injection explícita (TypeScript Interfaces)** + **Zod** | Mantém o domínio livre de decoradores pesados ou reflexão mágica, com validação estrita de contratos e schemas. |
| **Motor de RAG & Vector Store** | **Híbrido (Strategy Pattern)**: <br>1. *PoC / Zero-Cost*: **Local Vector Index (JSON embeddings pré-computados + Cosine Similarity + BM25 em memória)** <br>2. *Escala Cloud*: **Upstash Vector** ou **Supabase (`pgvector`)** | Na Vercel, um índice vetorial JSON/binário gerado a partir da base do usuário roda em memória nas Serverless Functions com custo zero e latência `< 10ms`, podendo ser trocado via `KnowledgeRetrieverPort` para Upstash/Supabase sem tocar no domínio. |
| **Memória & Persistência** | **Strategy Pattern (`ConversationMemoryPort`)**: <br>1. *PoC*: **In-Memory / Upstash Redis (Free Tier Vercel KV)** <br>2. *Opcional*: **Firestore Adapter** (compatível com o `cross-service-superagente`) | Permite rodar localmente e na PoC da Vercel sem configuração complexa, mantendo compatibilidade com o modelo de coleções do projeto base se desejado. |
| **Testes Automatizados** | **Vitest** (Unitários, Contratos de Ports & Adapters e Testes de Roteamento Multi-Agente) | Execução ultrarrápida em TypeScript com suporte nativo a mocks/fakes das Ports. |

> **Nota sobre o Projeto Base (`cross-service-superagente`)**: O diretório `cross-service-superagente-feat-alteracao-cargos/` permanece no workspace como **referência arquitetural e funcional** (estrutura de FAQs em JSON por subgrupo, regras de normalização de texto/emojis em `utils.py`, ciclo de vida de memória/threads em `firestoredb.py` e roteamento entre especialistas em `chat_agent_memory_master.py`).

---

## Estrutura Arquitetural de Referência (Hexagonal)

```text
src/
├── domain/                         # NÚCLEO PURO (Zero dependências externas)
│   ├── entities/                   # ChatMessage, KnowledgeChunk, MarketScope (BR | US | SHARED), SessionThread
│   ├── value-objects/              # RequestContext, ProviderConfig, FeedbackType, Citation
│   ├── errors/                     # DomainError, LLMQuotaExceededError, OutOfScopeError
│   └── ports/                      # Contratos (Interfaces)
│       ├── inbound/                # ChatOrchestrationPort, KnowledgeIngestionPort, FeedbackPort
│       └── outbound/               # LLMProviderPort, EmbeddingProviderPort, KnowledgeRetrieverPort, ConversationMemoryPort, TelemetryPort
├── application/                    # CASOS DE USO E ORQUESTRAÇÃO
│   ├── use-cases/                  # ProcessChatMessageUseCase, IngestKnowledgeUseCase, SubmitFeedbackUseCase
│   ├── orchestrator/               # MarketOrchestratorService (classificação de rota BR / US / CROSS)
│   └── strategies/                 # MarketSpecialistStrategy (BrazilMarketStrategy, USMarketStrategy, CrossMarketStrategy)
├── infrastructure/                 # ADAPTERS & DETALHES TÉCNICOS
│   ├── adapters/
│   │   ├── llm/                    # GeminiLLMProviderAdapter (default), OpenAIAdapter, AnthropicAdapter, LLMProviderStrategyFactory
│   │   ├── rag/                    # LocalJsonVectorRetrieverAdapter, UpstashVectorRetrieverAdapter, KnowledgeChunker
│   │   ├── memory/                 # InMemoryConversationAdapter, UpstashRedisMemoryAdapter
│   │   └── telemetry/              # ConsoleJsonTelemetryAdapter
│   └── di/
│       └── container.ts            # Composition Root (monta e injeta todas as dependências)
├── app/                            # DRIVING ADAPTERS (Next.js App Router / Vercel Serverless API + Chat UI)
│   ├── api/
│   │   ├── chat/route.ts           # Endpoint HTTP/Streaming conectado ao container DI
│   │   └── feedback/route.ts       # Endpoint de avaliação 👍/👎
│   └── page.tsx                    # Interface de Chat com seletor de Mercado, Fontes RAG e Configuração BYOK
└── data/                           # BASE DE CONHECIMENTO RAG (Fornecida pelo Usuário)
    ├── br_market/                  # Base sobre Mercado Financeiro Brasileiro e como operar na B3
    ├── us_market/                  # Base sobre Mercado Financeiro Americano e como operar em NYSE/NASDAQ
    └── shared/                     # Conceitos compartilhados e comparativos BR vs. US
```

---

## Governance & Quality Gates

1. **Conformidade Hexagonal**: Nenhum PR ou implementação será aceito se `src/domain/` ou `src/application/` importar pacotes de infraestrutura (`@ai-sdk/*`, `next/*`, clientes de banco ou `process.env`).
2. **Validação de Injeção de Dependência e Strategy**: Novos provedores de LLM ou novos agentes especialistas de mercado DEVEM ser adicionados implementando `LLMProviderPort` ou `MarketSpecialistStrategy` e registrando-os no `container`, sem modificar a lógica central dos casos de uso (Princípio Aberto-Fechado — OCP).
3. **Zero Estado Global**: Toda execução concorrente deve ser isolada via `RequestContext`.
4. **Fidelidade RAG**: Toda resposta sobre mercado brasileiro ou americano deve citar os documentos recuperados (`citations`) e respeitar as fronteiras de escopo (`BR` vs. `US`).
5. **Fluxo Spec Kit**: O desenvolvimento das funcionalidades deve seguir o fluxo disciplinado:
   `constitution → specify → plan → tasks → implement → validate`.
