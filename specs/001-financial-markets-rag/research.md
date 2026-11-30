# Phase 0 Research: SuperAgente Financeiro (BR & US) — Hexagonal RAG on Vercel

**Feature**: `001-financial-markets-rag`  
**Date**: 2026-11-30

## 1. Runtime & Hospedagem na Vercel

- **Decision**: **Next.js 15 (App Router) + TypeScript 5.x (Strict Mode)**
- **Rationale**:
  - É o runtime de primeira classe da Vercel, com deploy zero-config, cold start mínimo em Serverless Functions e suporte nativo a API Routes + Interface Web React no mesmo repositório.
  - TypeScript com interfaces estritas permite modelar **Ports & Adapters (Hexagonal Architecture)**, **Strategy Pattern** e **Dependency Injection** com verificação em tempo de compilação e zero overhead em runtime.
- **Alternatives Considered**:
  - *Python Serverless na Vercel (FastAPI/Flask)*: Limite rígido de 250MB de bundle descompactado na Vercel (frequentemente estourado por `langchain` + dependências científicas) e exige um frontend separado para a UI de chat.

## 2. Abstração Multi-Provider de IA (Gemini Free Tier Default + BYOK)

- **Decision**: **Strategy Pattern (`LLMProviderStrategyFactory`) + Adapters isolados usando Vercel AI SDK (`ai`, `@ai-sdk/google`, `@ai-sdk/openai`, `@ai-sdk/anthropic`)**
- **Rationale**:
  - O provedor padrão da PoC é o **Google Gemini Free Tier** (`gemini-2.5-flash` para geração/roteamento e `text-embedding-004` para embeddings) via `@ai-sdk/google` usando `GEMINI_API_KEY` do ambiente.
  - Quando o usuário envia uma configuração **BYOK** (`provider`, `model`, `apiKey`) na requisição, a `LLMProviderStrategyFactory` instancia dinamicamente o adapter correspondente (`GeminiProviderStrategy`, `OpenAIProviderStrategy`, `AnthropicProviderStrategy`, `OpenAICompatibleStrategy` para Groq/OpenRouter) injetando a chave apenas no escopo daquele `RequestContext`.
- **Alternatives Considered**:
  - *Chamadas REST manuais para cada provedor*: Maior complexidade de manutenção para lidar com *structured outputs*, retentativas e diferenças de payload entre Gemini, OpenAI e Anthropic.

## 3. Motor de RAG Serverless (Híbrido: Semântico + Léxico BM25 em Memória)

- **Decision**: **Hybrid Knowledge Retriever Strategy (`HybridInMemoryRetrieverAdapter`) com suporte a Embeddings Vetoriais (`Cosine Similarity`) + Busca Léxica Ponderada (`BM25 / TF-IDF Token Matching`)**
- **Rationale**:
  - Evolui o modelo de `app/dados/*.json` do projeto base (`cross-service-superagente`), onde cada item possui `id`, `pergunta`, `variações` e `resposta`, acrescentando `market` (`BR` | `US` | `SHARED`), `topic` e `sources`.
  - Na Vercel, manter a base estruturada em `data/br_market/`, `data/us_market/` e `data/shared/` com busca híbrida (vetor via `EmbeddingProviderPort` + score léxico BM25 normalizado sem acentos herdado de `utils.normalizar_texto`) oferece:
    1. **Custo Zero de Infraestrutura** (não exige banco externo pago para a PoC).
    2. **Resiliência Total**: Caso o usuário configure via BYOK um provedor que só forneça chat (ex.: Anthropic ou Groq, que não possuem API própria de embeddings) e não haja `GEMINI_API_KEY` configurada no ambiente, o `HybridInMemoryRetrieverAdapter` degrada graciosamente para o motor BM25/Léxico sem falhar.
    3. **Extensibilidade Hexagonal**: Como implementa `KnowledgeRetrieverPort`, pode ser substituído ou combinado com `UpstashVectorRetrieverAdapter` ou `SupabasePgVectorAdapter` via `container.ts`.
- **Alternatives Considered**:
  - *OpenAI Assistants Vector Store (como no projeto legado)*: Acopla a base de dados à OpenAI, impede o uso gratuito com Gemini e gera custo por armazenamento/chamada.

## 4. Orquestração Multi-Agente (Orquestrador + Agente Brasil + Agente EUA)

- **Decision**: **`MarketOrchestratorService` + `MarketSpecialistStrategy` (`BrazilMarketStrategy`, `USMarketStrategy`, `CrossMarketStrategy`)**
- **Rationale**:
  - No projeto legado (`chat_agent_memory_master.py`), um agente ReAct decidia entre as tools `CLT` e `BENEFICIOS` (segmentado por cargo).
  - Na nova arquitetura:
    1. **Fase 1 (Classificação Rápida e Determinística + LLM Router)**:
       - Primeiro verifica determinísticamente se a mensagem é um **emoji de feedback** (`👍`/`👎`, removendo modificadores Unicode de tom de pele conforme `utils.py` do projeto legado) ou um **agradecimento curto** (`obrigado`, `valeu`), evitando gasto desnecessário de tokens.
       - Para perguntas, o `MarketOrchestratorService` classifica a intenção em `BR_MARKET`, `US_MARKET`, `CROSS_MARKET` ou `OUT_OF_SCOPE` (combinando heurística de entidades financeiras canônicas como `B3`, `DARF`, `FII`, `Tesouro`, `Mini-Índice`, `NYSE`, `NASDAQ`, `PDT`, `W-8BEN`, `401k` com classificação estruturada via `LLMProviderPort`).
    2. **Fase 2 (Execução por Strategy)**:
       - `BR_MARKET` → `BrazilMarketStrategy`: Recupera chunks com `market IN ('BR', 'SHARED')` e gera resposta com prompt especialista em B3/CVM.
       - `US_MARKET` → `USMarketStrategy`: Recupera chunks com `market IN ('US', 'SHARED')` e gera resposta com prompt especialista em NYSE/NASDAQ/SEC/FINRA.
       - `CROSS_MARKET` → `CrossMarketStrategy`: Executa buscas paralelas (`Promise.all`) nas bases `BR` e `US` (+ `SHARED`) e sintetiza a comparação estruturada entre os dois mercados.

## 5. Eliminação de Estado Global e Gestão de Memória

- **Decision**: **`RequestContext` Imutável + `ConversationMemoryPort` com TTL de 15 minutos**
- **Rationale**:
  - O projeto legado utilizava `global _current_user_id, _last_used_thread_id` em `chat_agent_memory_master.py`, causando condição de corrida entre usuários simultâneos.
  - Agora, cada requisição HTTP constrói um `RequestContext` único que é passado explicitamente para o caso de uso e estratégias.
  - A memória de sessão (`ConversationMemoryPort`) armazena os turnos por `sessionId`, verifica expiração via `ClockPort` (`isThreadExpired(lastActive, ttlMinutes)`), e limpa o histórico ativo quando o usuário envia feedback `👍`/`👎`, preservando a regra de negócio original de `main.py` e `firestoredb.py`.
