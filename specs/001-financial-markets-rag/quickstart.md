# Quickstart: SuperAgente Financeiro (BR & US)

**Feature**: `001-financial-markets-rag`  
**Date**: 2026-11-30

---

## 1. Pré-requisitos

- **Node.js 20+** e **npm**
- Uma chave gratuita do Google AI Studio (`GEMINI_API_KEY`) obtida em `https://aistudio.google.com/apikey` *(opcional para rodar testes ou modo de demonstração offline, pois o sistema possui fallback determinístico estruturado baseado nos chunks do RAG quando nenhuma chave está configurada)*.

## 2. Configuração Local

```bash
# 1. Instalar dependências
npm install

# 2. Copiar variáveis de ambiente de exemplo
cp .env.example .env.local
# Edite .env.local e preencha GEMINI_API_KEY=AIza...

# 3. Rodar a suíte de testes (Unitários, Arquitetura Hexagonal, Roteamento BR/US/Cross e BYOK)
npm test

# 4. Iniciar o servidor de desenvolvimento (http://localhost:3000)
npm run dev
```

## 3. Como Adicionar ou Atualizar a Base de Dados RAG

A base de conhecimento fica no diretório `data/` na raiz do projeto, dividida por mercado:
- `data/br_market/*.json` — Mercado Financeiro Brasileiro e operação na B3
- `data/us_market/*.json` — Mercado Financeiro Americano e operação na NYSE/NASDAQ/CME
- `data/shared/*.json` — Conceitos compartilhados e comparativos diretos Brasil vs. EUA

Você pode adicionar novos arquivos `.json` seguindo o mesmo formato do projeto base `cross-service-superagente` (`id`, `market`, `topic`, `pergunta`, `variações`, `resposta`, `tags`) ou arquivos `.md`. O carregador do adapter RAG indexa automaticamente todos os arquivos ao iniciar.

## 4. Deploy na Vercel

1. Conecte o repositório na **Vercel** (ou execute `npx vercel`).
2. Configure a variável de ambiente `GEMINI_API_KEY` no painel da Vercel (Settings → Environment Variables).
3. Usuários finais também poderão testar outros modelos (`OpenAI`, `Anthropic`, `Groq`, `OpenRouter` ou sua própria chave `Gemini`) diretamente pelo painel **Configurar IA (BYOK)** na interface web.
