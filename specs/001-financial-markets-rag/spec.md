# Feature Specification: SuperAgente RAG Multi-Agente para Mercados Financeiros (Brasil & EUA)

**Feature Branch**: `001-financial-markets-rag`  
**Created**: 2026-11-30  
**Status**: Approved for Planning  
**Input**: Chatbot RAG hospedado na Vercel que responde sobre o mercado financeiro brasileiro (B3) e americano (NYSE/NASDAQ/CME) e como operar neles, com Orquestrador e Agentes Especialistas por mercado, usando a API gratuita do Google Gemini por padrão na PoC e permitindo configurar chaves de IA para outros provedores/modelos, implementado com Ports & Adapters (Hexagonal Architecture), Strategy Pattern e Dependency Injection, evoluindo a base `cross-service-superagente`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Consultas sobre Mercado Financeiro Brasileiro e Operação na B3 (Priority: P1)

Um investidor ou estudante envia uma dúvida sobre como funciona ou como operar no mercado financeiro brasileiro (ex.: horários do pregão da B3, diferença entre lote padrão e mercado fracionário, como operar Mini-Índice/Mini-Dólar, tributação/DARF em ações e FIIs, Tesouro Direto ou tipos de ordens no Home Broker). O Orquestrador identifica que o contexto é o mercado brasileiro (`BR_MARKET`), aciona o **Agente Especialista Brasil**, recupera os trechos relevantes da base de conhecimento brasileira via RAG e responde com precisão, citando as fontes da base e o especialista que atendeu.

**Why this priority**: É o fluxo principal do produto para o público local e valida de ponta a ponta o Orquestrador, o Agente Especialista Brasil, o motor RAG e o provedor padrão gratuito (Gemini).

**Independent Test**: Enviar uma pergunta sobre operação na B3 (ex.: *"Como funciona o lote padrão e o mercado fracionário de ações na B3?"*) e verificar que a rota classificada é `BR_MARKET`, apenas documentos do escopo `BR`/`SHARED` são recuperados, a resposta cita as fontes da base e informa `attendant: "BR_MARKET_AGENT"`.

**Acceptance Scenarios**:

1. **Given** a base de conhecimento do mercado brasileiro carregada, **When** o usuário pergunta *"Como operar ações no mercado fracionário da B3 e quais são os horários?"*, **Then** o Orquestrador roteia para o `BrazilMarketAgent`, que responde com base exclusivamente nos documentos `BR` recuperados, exibindo as citações (`citations`) e o disclaimer educacional.
2. **Given** uma sessão ativa com uma pergunta anterior sobre ações na B3, **When** o usuário faz uma pergunta de acompanhamento (*"E como funciona a isenção de IR de 20 mil reais?"*), **Then** o sistema mantém a memória conversacional da sessão e responde dentro do contexto tributário brasileiro.

---

### User Story 2 - Consultas sobre Mercado Financeiro Americano e Operação nos EUA (Priority: P1)

Um usuário deseja entender como funciona e como operar no mercado financeiro americano (ex.: bolsas NYSE/NASDAQ/CME, compra de Stocks, ETFs, REITs e ADRs, frações de ações — *fractional shares*, regra de *Pattern Day Trader* — PDT Rule de US\$ 25.000, liquidação `T+1`, horários de *Pre-Market* e *After-Hours*, formulário `W-8BEN` e retenção de 30% sobre dividendos). O Orquestrador classifica a intenção como `US_MARKET` e delega ao **Agente Especialista EUA**, que consulta apenas a base RAG do mercado americano.

**Why this priority**: Atende ao segundo pilar central do produto (mercado americano) e comprova o isolamento de contexto e de base RAG entre os agentes especialistas.

**Independent Test**: Enviar uma pergunta sobre operação nos EUA (ex.: *"O que é a regra PDT (Pattern Day Trader) para operar day trade nos Estados Unidos?"*) e verificar que a rota selecionada é `US_MARKET`, os documentos recuperados pertencem ao escopo `US`/`SHARED` (sem contaminação de regras da B3) e o atendente registrado é `US_MARKET_AGENT`.

**Acceptance Scenarios**:

1. **Given** a base de conhecimento do mercado americano carregada, **When** o usuário pergunta *"Como funciona a regra de Pattern Day Trader (PDT) e a liquidação nas bolsas americanas?"*, **Then** o Orquestrador roteia para o `USMarketAgent`, que explica a exigência de US\$ 25.000 em conta margem e o ciclo `T+1` com citações da base `US`.
2. **Given** uma pergunta sobre tributação de dividendos nos EUA para não-residentes, **When** processada pelo `USMarketAgent`, **Then** a resposta detalha o formulário `W-8BEN` e a alíquota na fonte conforme a base RAG americana, sem misturar com a isenção de dividendos da B3.

---

### User Story 3 - Consultas Comparativas Cross-Market (Brasil vs. EUA) (Priority: P2)

O usuário faz uma pergunta que compara ou conecta os dois mercados (ex.: *"Qual a diferença entre investir em empresas americanas via BDR na B3 ou abrindo conta direto em corretora nos EUA?"* ou *"Compare como funcionam as opções de ações no Brasil e nos Estados Unidos"*). O Orquestrador identifica a intenção `CROSS_MARKET`, consulta ambos os agentes especialistas (`BrazilMarketAgent` e `USMarketAgent`) em paralelo e sintetiza uma resposta comparativa estruturada.

**Why this priority**: Demonstra o poder real da arquitetura Multi-Agente com Orquestrador, indo além de um simples roteador binário.

**Independent Test**: Enviar uma pergunta comparativa entre B3 e NYSE/NASDAQ e validar que tanto fontes `BR` quanto `US` são recuperadas e consolidadas em uma resposta comparativa com `attendant: "CROSS_MARKET_ORCHESTRATOR"`.

**Acceptance Scenarios**:

1. **Given** bases `BR`, `US` e `SHARED` disponíveis, **When** o usuário pergunta *"Quais as diferenças práticas entre operar ações na B3 e operar Stocks na NYSE/NASDAQ?"*, **Then** o Orquestrador aciona ambos os especialistas e retorna uma tabela/comparativo cobrindo lotes, horários, moeda, liquidação e tributação com citações de ambos os mercados.

---

### User Story 4 - Troca Dinâmica de Provedor de IA (Gemini Gratuito Padrão + BYOK Multi-Provider) (Priority: P2)

Por padrão, o usuário utiliza a aplicação sem precisar configurar nenhuma chave, rodando sobre a camada gratuita da API do Google Gemini (`gemini-2.5-flash` + `text-embedding-004`). Caso deseje usar sua própria chave de API (*Bring Your Own Key* — BYOK) para testar ou operar com outro modelo/provedor (Google Gemini customizado, OpenAI `gpt-4o`/`gpt-4o-mini`, Anthropic `claude-3-7-sonnet`/`claude-3-5-haiku`, Groq ou OpenRouter), ele seleciona o provedor, informa a chave na interface (ou no payload da requisição) e o sistema alterna a estratégia de LLM em tempo de execução sem alterar o comportamento dos agentes ou do RAG.

**Why this priority**: Requisito técnico e funcional explícito para viabilizar a PoC gratuita na Vercel enquanto garante flexibilidade multi-modelo via Strategy Pattern e Ports & Adapters.

**Independent Test**: Realizar uma chamada sem chave customizada (validando o uso do `GeminiStrategy` padrão) e, em seguida, realizar uma chamada informando `provider: "openai"` (ou `"anthropic"` / `"gemini"`) com chave configurada, verificando nos metadados da resposta que o provedor selecionado foi utilizado pelo caso de uso.

**Acceptance Scenarios**:

1. **Given** nenhuma chave customizada informada pelo usuário, **When** uma pergunta é enviada, **Then** o sistema utiliza automaticamente a estratégia padrão (`gemini-2.5-flash` via `GEMINI_API_KEY` do ambiente).
2. **Given** que o usuário seleciona outro provedor (`openai`, `anthropic`, `groq` ou `gemini`) e informa uma API Key válida para a requisição, **When** envia uma pergunta, **Then** a `LLMProviderStrategyFactory` injeta o adapter correspondente para aquela requisição sem vazar a chave para logs ou outras sessões concorrentes.
3. **Given** que o usuário informa uma API Key inválida ou atinge limite de cota (HTTP 401/429), **When** envia uma pergunta, **Then** o sistema retorna uma mensagem de erro amigável e estruturada indicando falha de autenticação ou limite de requisição do provedor selecionado.

---

### User Story 5 - Ciclo de Memória, Agradecimentos e Avaliação com Emojis (Herança Evoluída do `cross-service`) (Priority: P3)

Ao concluir uma conversa, o usuário pode agradecer (`"obrigado"`, `"valeu"`) ou enviar um emoji de avaliação (`👍` ou `👎`, com ou sem modificador de tom de pele). O sistema reconhece o agradecimento solicitando a avaliação, ou registra o feedback positivo/negativo na sessão atual e limpa a memória ativa para iniciar um novo ciclo limpo na próxima dúvida.

**Why this priority**: Preserva as melhores práticas de UX e telemetria do projeto base `cross-service-superagente`, adaptadas para a nova interface web/API na Vercel.

**Independent Test**: Enviar `"obrigado"` e verificar a resposta solicitando `👍` ou `👎`; em seguida enviar `"👍🏽"` (com tom de pele) e confirmar que o feedback `"positivo"` foi registrado e o histórico ativo da thread foi encerrado.

**Acceptance Scenarios**:

1. **Given** uma sessão ativa, **When** o usuário envia `"Muito obrigado!"`, **Then** o sistema responde agradecendo e convidando o usuário a avaliar com `👍` ou `👎`.
2. **Given** uma sessão ativa, **When** o usuário envia `"👍"` ou `"👎🏿"` (ou clica nos botões de feedback da UI), **Then** o sistema normaliza o emoji, registra o feedback (`positivo` ou `negativo`) e limpa a memória conversacional da sessão.

---

### Edge Cases

- **Pergunta fora de escopo (`OUT_OF_SCOPE`)**: Se o usuário perguntar sobre receitas culinárias, esportes ou programação não relacionada ao mercado financeiro, o Orquestrador deve recusar educadamente e sugerir exemplos de perguntas sobre o mercado brasileiro (B3) ou americano (NYSE/NASDAQ).
- **Pedido de recomendação de compra/venda ("Qual ação vai subir amanhã?")**: Os agentes devem recusar recomendações personalizadas de investimento (compliance CVM/SEC) e explicar os conceitos educacionais e operacionais baseados nos documentos do RAG.
- **Informação ausente na base RAG**: Se a pergunta for sobre mercado financeiro mas o tópico específico não existir nos documentos recuperados (score abaixo do limiar mínimo), o agente deve informar com transparência que o tópico não consta na base de conhecimento atual, sem alucinar regras ou alíquotas.
- **Expiração de Sessão (TTL)**: Se a última interação da sessão ocorreu há mais de `15` minutos, o histórico anterior é considerado expirado e uma nova thread é iniciada automaticamente.
- **Concorrência Multi-Usuário**: Duas requisições simultâneas com `sessionId` e `providerConfig` distintos jamais podem compartilhar estado global (`RequestContext` estritamente isolado).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema DEVE classificar toda mensagem recebida através de um **Agente Orquestrador** em uma das rotas: `BR_MARKET`, `US_MARKET`, `CROSS_MARKET`, `GREETING_OR_FEEDBACK` ou `OUT_OF_SCOPE`.
- **FR-002**: O sistema DEVE possuir um **Agente Especialista no Mercado Brasileiro (`BrazilMarketAgent`)** conectado exclusivamente aos documentos de escopo `BR` e `SHARED` da base RAG.
- **FR-003**: O sistema DEVE possuir um **Agente Especialista no Mercado Americano (`USMarketAgent`)** conectado exclusivamente aos documentos de escopo `US` e `SHARED` da base RAG.
- **FR-004**: Quando a rota for `CROSS_MARKET`, o sistema DEVE consultar ambos os especialistas (`BR` e `US`) e consolidar uma resposta comparativa clara.
- **FR-005**: O motor de RAG DEVE carregar e indexar arquivos estruturados (`.json` no padrão FAQ com `pergunta`, `variações`, `resposta` herdado do `cross-service` e `.md`) organizados por mercado (`data/br_market/`, `data/us_market/`, `data/shared/`).
- **FR-006**: Toda resposta fundamentada no RAG DEVE incluir a lista de citações (`citations`: título, mercado, fonte/arquivo e score de relevância) e o identificador do especialista que respondeu (`attendant`).
- **FR-007**: O sistema DEVE utilizar a API gratuita do **Google Gemini** (`gemini-2.5-flash` e `text-embedding-004`) como provedor padrão quando nenhuma configuração customizada for enviada.
- **FR-008**: O sistema DEVE permitir a configuração dinâmica de provedor e chave de API (**BYOK**) por requisição/sessão para **Google Gemini**, **OpenAI**, **Anthropic**, **Groq** e **OpenRouter** via **Strategy Pattern**.
- **FR-009**: O sistema DEVE manter memória conversacional por `sessionId` com tempo de expiração configurável (padrão `15` minutos) e suportar avaliação explícita (`👍` / `👎`) com normalização de emojis e limpeza de memória pós-feedback.
- **FR-010**: A arquitetura do código DEVE implementar estritamente **Ports & Adapters (Hexagonal Architecture)**, **Strategy Pattern** e **Dependency Injection** (via construtor no Composition Root), sem variáveis globais mutáveis de sessão/usuário.
- **FR-011**: O sistema DEVE disponibilizar uma interface web moderna (compatível com deploy direto na **Vercel**) contendo chat interativo, badge do agente que respondeu (`Brasil 🇧🇷`, `EUA 🇺🇸`, `Comparativo BR/US 🌐`), painel de fontes RAG consultadas, botões de feedback `👍`/`👎` e modal/drawer para configuração opcional de API Key (BYOK) e escolha de provedor/modelo.

### Key Entities

- **`MarketScope`**: Escopo de domínio do conhecimento (`BR`, `US`, `SHARED`).
- **`IntentRoute`**: Rota decidida pelo Orquestrador (`BR_MARKET`, `US_MARKET`, `CROSS_MARKET`, `GREETING_OR_FEEDBACK`, `OUT_OF_SCOPE`).
- **`KnowledgeDocument` / `KnowledgeChunk`**: Unidade da base de conhecimento contendo `id`, `marketScope`, `topic`, `title`, `question`, `variations`, `content`, `sourceFile` e vetor de embedding.
- **`RequestContext`**: Contexto imutável da requisição contendo `requestId`, `sessionId`, `providerConfig` (provider, model, apiKey opcional mascarável) e `timestamp`.
- **`ChatTurn` / `SessionThread`**: Histórico conversacional associado a um `sessionId`, com `lastActiveAt`, lista de mensagens e `feedback` (`positive` | `negative` | `null`).
- **`AgentResponse`**: Resposta padronizada contendo `message`, `route`, `attendant`, `citations[]`, `providerUsed`, `modelUsed`, `durationMs` e `disclaimer`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% das perguntas de teste sobre regras operacionais exclusivas da B3 (ex.: lote padrão/fracionário, DARF, Mini-Índice) são roteadas para `BR_MARKET` e respondidas apenas com fontes `BR`/`SHARED`.
- **SC-002**: 100% das perguntas de teste sobre regras operacionais exclusivas dos EUA (ex.: PDT Rule US\$ 25k, W-8BEN, NYSE/NASDAQ Pre-Market) são roteadas para `US_MARKET` e respondidas apenas com fontes `US`/`SHARED`.
- **SC-003**: 100% das perguntas comparativas (ex.: BDR vs. Stock direto, Opções B3 vs. Opções CBOE/EUA) acionam a estratégia `CROSS_MARKET` e trazem citações de ambos os mercados.
- **SC-004**: O núcleo de domínio e aplicação (`src/domain/` e `src/application/`) possui **zero** dependências diretas de SDKs externos ou frameworks web, com 100% dos testes unitários e de contrato executando em menos de 3 segundos via adapters em memória.
- **SC-005**: A troca de provedor via configuração BYOK (`gemini`, `openai`, `anthropic`, `groq`, `openrouter`) ocorre em tempo de execução sem necessidade de rebuild ou redeploy na Vercel.

## Assumptions

- Para a PoC na Vercel, a base de conhecimento inicial será armazenada no repositório em `data/br_market/`, `data/us_market/` e `data/shared/` (permitindo que o usuário adicione ou substitua arquivos `.json` e `.md` facilmente), com recuperação híbrida (similaridade vetorial + busca léxica/BM25 em memória) para funcionar mesmo quando o usuário testar offline ou com chaves de provedores que não forneçam endpoint de embedding dedicado.
- As chaves BYOK informadas pelo usuário na interface web são mantidas apenas no estado local do navegador (`sessionStorage`/`localStorage` opcional no cliente) e trafegam via HTTPS por requisição, nunca sendo persistidas em banco de dados no servidor.
