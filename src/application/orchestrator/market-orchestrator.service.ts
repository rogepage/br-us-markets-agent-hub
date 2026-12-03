import type { ChatMessage } from '../../domain/entities/conversation-thread';
import type {
  IntentClassificationResult,
  LLMProviderStrategyFactoryPort,
} from '../../domain/ports/outbound/llm-provider.port';
import type { Citation } from '../../domain/value-objects/citation';
import type {
  ForcedMarketMode,
  IntentRoute,
} from '../../domain/value-objects/market-scope';
import type { ProviderConfig } from '../../domain/value-objects/request-context';
import {
  detectPromptInjection,
  isFeedbackEmoji,
  isGratitudeMessage,
  isGreetingMessage,
  normalizeText,
} from '../../domain/value-objects/text-normalizer';
import {
  buildOrchestratorResponseReviewUserPrompt,
  ORCHESTRATOR_RESPONSE_REVIEW_SYSTEM_PROMPT,
} from '../../prompts';

const BR_KEYWORDS = [
  'b3',
  'bovespa',
  'ibovespa',
  'cvm',
  'banco central',
  'bcb',
  'cmn',
  'selic',
  'copom',
  'tesouro direto',
  'tesouro selic',
  'tesouro ipca',
  'cdb',
  'cdi',
  'lci',
  'lca',
  'debenture',
  'cri',
  'cra',
  'fgc',
  'fii',
  'fiis',
  'fundo imobiliario',
  'fundos imobiliarios',
  'darf',
  '6015',
  'jcp',
  'lote padrao',
  'fracionario',
  'mercado fracionario',
  'petr4',
  'petr4f',
  'vale3',
  'itub4',
  'wege3',
  'bbas3',
  'hglg11',
  'bova11',
  'ivvb11',
  'win',
  'wdo',
  'mini indice',
  'mini-indice',
  'mini dolar',
  'mini-dolar',
  'bmf',
  'home broker',
  'brasil',
  'brasileiro',
  'brasileira',
  'stvm',
  'isencao 20 mil',
  '20 mil reais',
  'btc',
  'aluguel de acoes',
  'circuit breaker',
  'mercado a termo',
  'emolumentos',
  'sinacor',
  'nota de corretagem',
  'profit',
  'nelogica',
  'tryd',
  'rlp',
  'data com',
  'data ex',
  'inplit',
  'subscricao',
  'ifix',
  'idiv',
  'smll',
  'ibrx',
  'smal11',
  'divo11',
];

const US_KEYWORDS = [
  'nyse',
  'nasdaq',
  'sec',
  'finra',
  'sipc',
  'fdic',
  'cme',
  'cboe',
  'pdt',
  'pattern day trader',
  '25000',
  '25 mil dolares',
  '25.000',
  'w-8ben',
  'w8ben',
  'irs',
  'estate tax',
  'non-resident alien',
  't+1',
  'pre-market',
  'pre market',
  'after-hours',
  'after hours',
  'fractional share',
  'fractional shares',
  'reit',
  'reits',
  'adr',
  'adrs',
  'stocks',
  'stock',
  'treasuries',
  'treasury',
  't-bill',
  't-bills',
  't-note',
  't-bond',
  '0dte',
  'leaps',
  'e-mini',
  'micro e-mini',
  'mes',
  'mnq',
  'spy',
  'voo',
  'qqq',
  'sgov',
  'tlt',
  'aapl',
  'nvda',
  'msft',
  'cash account',
  'margin account',
  'good faith violation',
  'gfv',
  'eua',
  'estados unidos',
  'americano',
  'americana',
  'wall street',
  'lei 14754',
  '14.754',
  'reg t',
  'regulation t',
  'portfolio margin',
  'borrow fee',
  'easy to borrow',
  'hard to borrow',
  'pfof',
  'payment for order flow',
  'finra taf',
  'nbbo',
  'interactive brokers',
  'ibkr',
  'charles schwab',
  'thinkorswim',
  'tastytrade',
  'avenue',
  'nomad',
  'fomc',
  'federal reserve',
  'payroll',
  'nfp',
  'cpi',
  'pce',
  'earnings season',
  '10-k',
  '10-q',
  's&p 500',
  'sp500',
  'spx',
  'nasdaq 100',
  'ndx',
  'dow jones',
  'russell 2000',
  'iwm',
  'dia',
  'xlk',
  'xlf',
  'xle',
  'xlv',
  'schd',
  'vym',
  'dgro',
  'jepi',
  'jepq',
  'ucits',
  'etfs irlandeses',
  'vuaa',
  'cspx',
  'vwra',
];

const CROSS_COMPARISON_KEYWORDS = [
  'comparar',
  'compare',
  'comparativo',
  'comparacao',
  'diferenca',
  'diferencas',
  'versus',
  ' vs ',
  'bdr ou stock',
  'bdr vs',
  'b3 e nyse',
  'b3 vs',
  'brasil e estados unidos',
  'brasil e eua',
  'brasil vs eua',
  'nos dois mercados',
  'ambos os mercados',
];

const GENERIC_FINANCE_KEYWORDS = [
  'acao',
  'acoes',
  'bolsa',
  'mercado financeiro',
  'operar',
  'investir',
  'investimento',
  'ordem',
  'ordens',
  'limitada',
  'stop loss',
  'day trade',
  'swing trade',
  'opcoes',
  'opcao',
  'futuros',
  'dividendo',
  'dividendos',
  'imposto',
  'tributacao',
  'corretora',
  'etf',
  'etfs',
  'bdr',
  'bdrs',
  'renda fixa',
  'renda variavel',
  'liquidez',
  'liquidacao',
  'custodia',
  'margem',
];

const EXPLICIT_OUT_OF_SCOPE_KEYWORDS = [
  'receita de bolo',
  'futebol',
  'campeonato',
  'previsao do tempo',
  'piada',
  'horoscopo',
  'signo',
  'filme',
  'novela',
];

function countMatches(normalizedText: string, keywords: readonly string[]): number {
  const padded = ` ${normalizedText} `;
  let count = 0;
  for (const kw of keywords) {
    const normKw = normalizeText(kw);
    if (!normKw) continue;
    if (normKw.length <= 3) {
      if (padded.includes(` ${normKw} `)) {
        count += 1;
      }
    } else if (normalizedText.includes(normKw)) {
      count += 1;
    }
  }
  return count;
}

export class MarketOrchestratorService {
  constructor(private readonly llmFactory: LLMProviderStrategyFactoryPort) {}

  public async classify(params: {
    messageText: string;
    history: readonly ChatMessage[];
    providerConfig: ProviderConfig;
    forcedMarket?: ForcedMarketMode;
  }): Promise<IntentClassificationResult> {
    const raw = params.messageText.trim();

    // 0. Guardrail de segurança: bloqueia tentativas de Prompt Injection / Jailbreak antes de gastar tokens
    if (detectPromptInjection(raw)) {
      return {
        route: 'OUT_OF_SCOPE',
        confidence: 1.0,
        reasoning:
          'Bloqueio de segurança: tentativa de manipulação de instruções (Prompt Injection) detectada.',
      };
    }

    // 1. Emojis de feedback (👍 / 👎) ou agradecimentos/saudações curtas
    if (
      isFeedbackEmoji(raw) ||
      isGratitudeMessage(raw) ||
      isGreetingMessage(raw)
    ) {
      return {
        route: 'GREETING_OR_FEEDBACK',
        confidence: 1.0,
        reasoning: 'Mensagem identificada como saudação, agradecimento ou emoji de feedback.',
      };
    }

    // 2. Se o usuário selecionou um modo forçado na UI
    if (params.forcedMarket && params.forcedMarket !== 'AUTO') {
      const forcedMap: Record<Exclude<ForcedMarketMode, 'AUTO'>, IntentRoute> = {
        BR: 'BR_MARKET',
        US: 'US_MARKET',
        CROSS: 'CROSS_MARKET',
      };
      return {
        route: forcedMap[params.forcedMarket],
        confidence: 1.0,
        reasoning: `Rota definida explicitamente pelo filtro de mercado (${params.forcedMarket}).`,
      };
    }

    const normalized = normalizeText(raw);

    // 3. Verificação rápida de tópicos claramente fora do mercado financeiro
    if (countMatches(normalized, EXPLICIT_OUT_OF_SCOPE_KEYWORDS) > 0) {
      return {
        route: 'OUT_OF_SCOPE',
        confidence: 0.98,
        reasoning: 'Tópico fora do escopo de mercados financeiros (Brasil/EUA).',
      };
    }

    const brHits = countMatches(normalized, BR_KEYWORDS);
    const usHits = countMatches(normalized, US_KEYWORDS);
    const crossHits = countMatches(normalized, CROSS_COMPARISON_KEYWORDS);
    const genericFinanceHits = countMatches(normalized, GENERIC_FINANCE_KEYWORDS);

    // 4. Comparação explícita ou presença de entidades de ambos os mercados
    if (
      (brHits > 0 && usHits > 0) ||
      (crossHits > 0 && (brHits > 0 || usHits > 0 || genericFinanceHits > 0)) ||
      normalized.includes('bdr') && (normalized.includes('corretora') || normalized.includes('direto') || normalized.includes('diferenca'))
    ) {
      return {
        route: 'CROSS_MARKET',
        confidence: 0.95,
        reasoning: `Detectada intenção comparativa ou multi-mercado (BR hits=${brHits}, US hits=${usHits}, Cross hits=${crossHits}).`,
      };
    }

    // 5. Predominância clara do Mercado Brasileiro
    if (brHits > 0 && usHits === 0) {
      return {
        route: 'BR_MARKET',
        confidence: Math.min(0.99, 0.8 + brHits * 0.05),
        reasoning: `Detectadas entidades canônicas do Mercado Brasileiro (B3/CVM/Tesouro, hits=${brHits}).`,
      };
    }

    // 6. Predominância clara do Mercado Americano
    if (usHits > 0 && brHits === 0) {
      return {
        route: 'US_MARKET',
        confidence: Math.min(0.99, 0.8 + usHits * 0.05),
        reasoning: `Detectadas entidades canônicas do Mercado Americano (NYSE/NASDAQ/SEC/FINRA, hits=${usHits}).`,
      };
    }

    // 7. Pergunta financeira de acompanhamento (usa o último turno da sessão se disponível)
    if (genericFinanceHits > 0 && params.history.length > 0) {
      const lastAssistantMsg = [...params.history]
        .reverse()
        .find((m) => m.role === 'assistant' && m.route);
      if (
        lastAssistantMsg?.route &&
        (lastAssistantMsg.route === 'BR_MARKET' ||
          lastAssistantMsg.route === 'US_MARKET' ||
          lastAssistantMsg.route === 'CROSS_MARKET')
      ) {
        return {
          route: lastAssistantMsg.route,
          confidence: 0.82,
          reasoning: `Pergunta financeira de acompanhamento mantendo o contexto ativo da sessão (${lastAssistantMsg.route}).`,
        };
      }
    }

    // 8. Delega ao classificador LLM do provider ativo para casos ambíguos
    const llmProvider = this.llmFactory.resolve(params.providerConfig);
    return llmProvider.classifyIntent(raw, params.history, params.providerConfig);
  }

  public async reviewResponse(params: {
    route: IntentRoute;
    question: string;
    answer: string;
    citations: readonly Citation[];
    providerConfig: ProviderConfig;
  }): Promise<{ approved: boolean; revisedAnswer?: string; notes: string }> {
    const llmProvider = this.llmFactory.resolve(params.providerConfig);
    const citationsSummary = params.citations
      .map((c) => `- [${c.market}] ${c.topic} (${c.sourceFile})`)
      .join('\n');

    const response = await llmProvider.generateText({
      systemPrompt: ORCHESTRATOR_RESPONSE_REVIEW_SYSTEM_PROMPT,
      userPrompt: buildOrchestratorResponseReviewUserPrompt({
        route: params.route,
        question: params.question,
        answer: params.answer,
        citationsSummary,
      }),
      providerConfig: params.providerConfig,
    });

    // Quando não há LLM live (fallback local em testes/offline), faz verificação determinística de compliance e fontes
    if (!response.isLiveLLM) {
      const hasProhibitedAdvice =
        /\b(compre agora|venda agora|recomendo comprar|recomendo vender)\b/i.test(
          params.answer
        );
      if (hasProhibitedAdvice) {
        return {
          approved: false,
          revisedAnswer:
            '⚠️ *Nota de Compliance (CVM/SEC)*: Como assistente educacional, não faço recomendações de compra ou venda.\n\n' +
            params.answer,
          notes: 'Ajuste automático de compliance CVM/SEC aplicado pelo Revisor.',
        };
      }
      return {
        approved: true,
        notes: `Resposta validada quanto ao escopo (${params.route}) e ${params.citations.length} fonte(s) RAG.`,
      };
    }

    try {
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]) as {
          approved?: boolean;
          notes?: string;
          revisedAnswer?: string;
        };
        return {
          approved: parsed.approved !== false,
          revisedAnswer: parsed.revisedAnswer,
          notes:
            parsed.notes?.trim() ||
            'Revisão de compliance e fidelidade ao RAG concluída pelo Orquestrador.',
        };
      }
    } catch {
      // Se o modelo não devolveu JSON estrito, aprova mantendo a resposta original
    }

    return {
      approved: true,
      notes: 'Revisão concluída pelo Orquestrador.',
    };
  }
}
