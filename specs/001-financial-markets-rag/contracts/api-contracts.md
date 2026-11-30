# Phase 1 API & Knowledge Base Contracts: SuperAgente Financeiro (BR & US)

**Feature**: `001-financial-markets-rag`  
**Date**: 2026-11-30

---

## 1. HTTP Endpoint: `POST /api/chat`

Processa uma mensagem do usuário através do `ChatOrchestrationUseCasePort`, aplicando detecção de feedback/agradecimento, roteamento pelo `MarketOrchestratorService` e execução pelo `MarketSpecialistStrategy` (`BR_MARKET`, `US_MARKET` ou `CROSS_MARKET`), com suporte opcional a **BYOK (Bring Your Own Key)**.

### Request Headers
- `Content-Type: application/json`
- `X-Request-ID`: *(Opcional)* UUID ou identificador alfanumérico (`^[a-zA-Z0-9\-_]{1,64}$`). Caso ausente, gerado automaticamente pelo servidor e devolvido no header de resposta.

### Request Body (JSON)
```json
{
  "sessionId": "sess_9f8a7b6c",
  "message": "Como funciona o lote padrão e o mercado fracionário para comprar ações na B3?",
  "forcedMarket": "AUTO",
  "providerConfig": {
    "provider": "gemini",
    "model": "gemini-2.5-flash",
    "apiKey": ""
  }
}
```
- `sessionId` *(string, obrigatório)*: Identificador da sessão conversacional.
- `message` *(string, obrigatório, 1..4000 chars)*: Pergunta, agradecimento ou emoji de avaliação (`👍` / `👎`).
- `forcedMarket` *(enum opcional: `"AUTO"` | `"BR"` | `"US"` | `"CROSS"`, default `"AUTO"`)*: Permite que a UI force um especialista específico ou deixe o Orquestrador decidir automaticamente.
- `providerConfig` *(objeto opcional)*:
  - `provider`: `"gemini"` (default gratuito) | `"openai"` | `"anthropic"` | `"groq"` | `"openrouter"`
  - `model`: Nome do modelo (ex.: `"gemini-2.5-flash"`, `"gpt-4o-mini"`, `"claude-3-5-haiku-latest"`, `"llama-3.3-70b-versatile"`).
  - `apiKey`: Chave BYOK opcional do usuário. Se omitida ou vazia no provider `"gemini"`, utiliza `process.env.GEMINI_API_KEY`.

### Response `200 OK` (JSON)
```json
{
  "requestId": "req_1732989600_a1b2",
  "sessionId": "sess_9f8a7b6c",
  "threadId": "thr_sess_9f8a7b6c_1732989600",
  "message": "Na B3, o **lote padrão** de ações é composto por 100 ações (ticker terminado em número padrão, como `PETR4` ou `VALE3`). Já o **mercado fracionário** permite comprar ou vender de 1 a 99 ações adicionando a letra **F** ao final do código (ex.: `PETR4F`, `VALE3F`).",
  "route": "BR_MARKET",
  "attendant": "BR_MARKET_AGENT",
  "citations": [
    {
      "id": "br_b3_lote_padrao_fracionario",
      "title": "Como funcionam o lote padrão e o mercado fracionário na B3?",
      "market": "BR",
      "topic": "Operação de Ações na B3",
      "sourceFile": "data/br_market/operacao_acoes_b3.json",
      "score": 0.94,
      "snippet": "O lote padrão na B3 equivale a 100 ações (ex: PETR4). Para negociar de 1 a 99 ações, utiliza-se o mercado fracionário..."
    }
  ],
  "providerUsed": "gemini",
  "modelUsed": "gemini-2.5-flash",
  "durationMs": 412,
  "disclaimer": "Conteúdo estritamente educacional sobre funcionamento e operação de mercado. Não constitui recomendação de investimento (CVM/SEC)."
}
```

### Error Responses (`400`, `401`, `429`, `503`)
```json
{
  "requestId": "req_1732989600_err1",
  "error": {
    "code": "LLM_INVALID_API_KEY",
    "message": "A chave de API informada para o provedor 'openai' é inválida ou não foi fornecida. Verifique suas configurações de IA ou volte para o provedor padrão (Google Gemini Gratuito)."
  }
}
```

---

## 2. HTTP Endpoint: `POST /api/feedback`

Registra avaliação explícita (`👍` positivo / `👎` negativo) para a sessão ativa e limpa a memória da thread (evolução direta de `is_feedback_emoji`, `update_current_thread_feedback` e `delete_user_memory` do `cross-service-superagente`).

### Request Body (JSON)
```json
{
  "sessionId": "sess_9f8a7b6c",
  "feedback": "👍🏽"
}
```

### Response `200 OK` (JSON)
```json
{
  "requestId": "req_1732989650_fb1",
  "accepted": true,
  "feedbackType": "positivo",
  "threadId": "thr_sess_9f8a7b6c_1732989600",
  "replyMessage": "Agradecemos sua avaliação! O contexto atual foi encerrado para iniciarmos uma nova consulta sempre que precisar."
}
```

---

## 3. HTTP Endpoint: `GET /api/knowledge`

Retorna o catálogo e estatísticas da base de conhecimento RAG carregada (`BR`, `US`, `SHARED`), além dos provedores de IA suportados e seus modelos recomendados.

### Response `200 OK` (JSON)
```json
{
  "stats": {
    "totalItems": 24,
    "byMarket": {
      "BR": 10,
      "US": 10,
      "SHARED": 4
    }
  },
  "supportedProviders": [
    {
      "id": "gemini",
      "name": "Google Gemini (Padrão Gratuito)",
      "defaultModel": "gemini-2.5-flash",
      "requiresUserKey": false
    },
    {
      "id": "openai",
      "name": "OpenAI (BYOK)",
      "defaultModel": "gpt-4o-mini",
      "requiresUserKey": true
    },
    {
      "id": "anthropic",
      "name": "Anthropic Claude (BYOK)",
      "defaultModel": "claude-3-5-haiku-latest",
      "requiresUserKey": true
    },
    {
      "id": "groq",
      "name": "Groq Cloud (BYOK)",
      "defaultModel": "llama-3.3-70b-versatile",
      "requiresUserKey": true
    }
  ]
}
```

---

## 4. Schema Canônico dos Arquivos da Base de Dados RAG (`data/**/*.json`)

Mantém compatibilidade retroativa com o formato `pergunta` / `variações` / `resposta` do `cross-service-superagente` (`app/dados/*.json`), adicionando metadados de mercado e tópico:

```json
[
  {
    "id": "br_b3_lote_padrao_fracionario",
    "market": "BR",
    "topic": "Operação de Ações na B3",
    "pergunta": "Como funcionam o lote padrão e o mercado fracionário na B3?",
    "variações": [
      "Como comprar menos de 100 ações na bolsa brasileira?",
      "O que significa o F no final do ticker como PETR4F?",
      "Diferença entre lote padrão e fracionário na B3"
    ],
    "resposta": "Na B3 (Bolsa do Brasil), as ações são negociadas em dois ambientes de quantidade:\n\n1. **Lote Padrão (múltiplos de 100 ações)**: Utiliza o ticker original de 4 letras e número (ex.: `PETR4`, `VALE3`, `ITUB4`). A ordem mínima é de 100 ações.\n2. **Mercado Fracionário (1 a 99 ações)**: Basta acrescentar a letra **`F`** ao final do ticker (ex.: `PETR4F`, `VALE3F`). Ideal para quem está começando ou deseja aportar valores menores.\n\n**Como operar no Home Broker**: Digite o código com `F` (se for de 1 a 99 ações), escolha o tipo de ordem (*Ordem Limitada* para definir o preço máximo que aceita pagar ou *Ordem a Mercado* para execução imediata), confira a validade (ex.: *Para o Dia* / *VAC*) e envie a ordem.",
    "tags": ["b3", "acoes", "lote padrao", "fracionario", "home broker", "ticker"]
  }
]
```
