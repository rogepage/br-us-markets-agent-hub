# SuperAgente Financeiro (Brasil 🇧🇷 & EUA 🇺🇸) — RAG Multi-Agente

Plataforma conversacional baseada em **RAG (Retrieval-Augmented Generation)** e **Orquestração Multi-Agente** especializada em responder como funciona e como operar no **Mercado Financeiro Brasileiro (B3)** e no **Mercado Financeiro Americano (NYSE / NASDAQ / CME)**, pronta para hospedagem na **Vercel** e execução/testes em **Docker**.

O sistema evolui a arquitetura do projeto base `cross-service-superagente-feat-alteracao-cargos/`, aplicando:
- **Ports & Adapters (Hexagonal Architecture)**: `src/domain/` e `src/application/` 100% isolados de frameworks e SDKs externos.
- **Strategy Pattern**:
  - **Especialistas de Mercado (`MarketSpecialistStrategy`)**: `BrazilMarketStrategy` (B3/CVM), `USMarketStrategy` (NYSE/NASDAQ/SEC/FINRA) e `CrossMarketStrategy` (Comparativo BR vs. US), coordenados pelo `MarketOrchestratorService`.
  - **Provedores de IA (`LLMProviderStrategyFactory`)**: **Google Gemini Gratuito** (`gemini-2.5-flash` + `text-embedding-004`) como padrão da PoC, com troca dinâmica em tempo de execução (**BYOK — Bring Your Own Key**) para **OpenAI**, **Anthropic**, **Groq** e **OpenRouter**.
- **Dependency Injection (DI) & Zero Estado Global**: Injeção via construtor no Composition Root (`src/infrastructure/di/container.ts`) com `RequestContext` imutável por requisição.

---

## Como Executar com Docker (Ambiente de Teste e Aplicação)

```bash
# 1. Executar a suíte completa de testes automatizados dentro do container Docker
make docker-test
# (ou: docker compose --profile test run --rm --build superagente-test)

# 2. Subir a aplicação em container Docker (http://localhost:3000)
make up
# (ou: docker compose up -d --build superagente-app)

# 3. Verificar saúde da API e estatísticas da base RAG
make health

# 4. Derrubar os containers
make down
```

---

## Como Executar Localmente (Node.js 20+)

```bash
# Instalar dependências
npm install

# Rodar os 21 testes automatizados (Vitest)
npm test

# Verificar tipagem estrita TypeScript
npm run typecheck

# Iniciar servidor de desenvolvimento (http://localhost:3000)
npm run dev
```

---

## Como Alimentar a Base de Dados RAG

Adicione ou edite arquivos `.json` (no formato FAQ com `id`, `market`, `topic`, `pergunta`, `variações`, `resposta`, `tags`) ou `.md` nas pastas:
- `data/br_market/` — Mercado Financeiro Brasileiro (B3, CVM, Tesouro Direto, Ações, FIIs, ETFs, BDRs, WIN/WDO, IR/DARF)
- `data/us_market/` — Mercado Financeiro Americano (NYSE, NASDAQ, CME, SEC, FINRA, Stocks, ETFs, REITs, Fractional Shares, PDT Rule, T+1, Options, W-8BEN)
- `data/shared/` — Conceitos compartilhados e comparativos diretos Brasil vs. EUA
# br-us-markets-agent-hub
