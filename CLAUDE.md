# CLAUDE.md — Guia de Contexto do Projeto SuperAgente Financeiro (BR & US)

Consulte [AGENTS.md](AGENTS.md) e [.specify/memory/constitution.md](.specify/memory/constitution.md) para todas as diretrizes arquiteturais, stack tecnológica recomendada para Vercel, contratos de Ports & Adapters e regras da Constituição do projeto.

## Resumo Rápido
- **Domínio**: Chatbot RAG Multi-Agente especializado em Mercado Financeiro Brasileiro (B3) e Mercado Financeiro Americano (NYSE/NASDAQ/CME) e como operar em cada mercado.
- **Arquitetura**: Ports & Adapters (Hexagonal Architecture), Strategy Pattern (para provedores de LLM, agentes especialistas por mercado e motores de busca RAG) e Dependency Injection (Constructor Injection via Composition Root, zero estado global).
- **IA & Provedores**: Google Gemini API gratuita (`gemini-2.5-flash` + `text-embedding-004`) como padrão da PoC, com suporte dinâmico BYOK (*Bring Your Own Key*) para OpenAI, Anthropic, Groq e OpenRouter.
- **Hospedagem & Stack Recomendada**: Vercel (Next.js 15 App Router + TypeScript + Vercel AI SDK + RAG Vector Index local/serverless + Vitest).
- **Referência Legada**: `cross-service-superagente-feat-alteracao-cargos/` (usado como base conceitual de roteamento de especialistas, estrutura de dados FAQ em JSON, ciclo de memória e avaliação 👍/👎).
- **Idioma dos Artefatos**: Português (pt-BR) para documentação, specs, planos e prompts; identificadores técnicos de código em inglês.
