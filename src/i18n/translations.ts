import type { SupportedLocale } from '../domain/value-objects/market-scope';

export interface QuickPromptItem {
  readonly marketBadge: string;
  readonly label: string;
  readonly prompt: string;
}

export interface UITranslations {
  readonly title: string;
  readonly subtitle: string;
  readonly liveAiActive: string;
  readonly noApiKeyBadge: string;
  readonly configureAiBtn: string;
  readonly activeSpecialistsTitle: string;
  readonly brAgentTitle: string;
  readonly brAgentDesc: string;
  readonly usAgentTitle: string;
  readonly usAgentDesc: string;
  readonly quickPromptsTitle: string;
  readonly quickPrompts: readonly QuickPromptItem[];
  readonly modeAuto: string;
  readonly modeBr: string;
  readonly modeUs: string;
  readonly modeCross: string;
  readonly reviewToggle: string;
  readonly closeSessionHint: string;
  readonly warningNoKeyPrefix: string;
  readonly warningNoKeySuffix: string;
  readonly pasteKeyBtn: string;
  readonly welcomeMessage: string;
  readonly orchestratorReasoningLabel: string;
  readonly reviewApprovedLabel: string;
  readonly reviewAdjustedLabel: string;
  readonly ragSourcesLabel: string;
  readonly relevanceLabel: string;
  readonly sourceLabel: string;
  readonly timingsTotal: string;
  readonly timingsMemory: string;
  readonly timingsOrchestrator: string;
  readonly timingsRag: string;
  readonly timingsAi: string;
  readonly timingsReview: string;
  readonly feedbackAskSession: string;
  readonly feedbackDonePrefix: string;
  readonly feedbackPositiveBtn: string;
  readonly feedbackNegativeBtn: string;
  readonly thinkingStage0Title: string;
  readonly thinkingStage1Title: string;
  readonly thinkingStage2Title: string;
  readonly thinkingStep1: string;
  readonly thinkingStep2: string;
  readonly thinkingStep3: string;
  readonly inputPlaceholder: string;
  readonly sendBtn: string;
  readonly sendingBtn: string;
  readonly modalTitle: string;
  readonly modalDesc: string;
  readonly modalProviderLabel: string;
  readonly modalModelLabel: string;
  readonly modalApiKeyLabel: string;
  readonly modalKeyNote: string;
  readonly modalReviewCheckbox: string;
  readonly modalReviewNote: string;
  readonly modalCloseBtn: string;
  readonly modalClearBtn: string;
  readonly modalSaveBtn: string;
}

export const UI_TRANSLATIONS: Record<SupportedLocale, UITranslations> = {
  'pt-BR': {
    title: 'SuperAgente Financeiro — Mercados Brasil 🇧🇷 & EUA 🇺🇸',
    subtitle:
      'Ports & Adapters (Hexagonal) • Strategy Pattern • Dependency Injection • RAG Multi-Agente',
    liveAiActive: 'IA Generativa Ativa',
    noApiKeyBadge: 'Sem API Key — Modo Base RAG Local',
    configureAiBtn: '🔑 Configurar Chave de IA',
    activeSpecialistsTitle: 'Especialistas Ativos',
    brAgentTitle: '🇧🇷 BrazilMarketAgent (19 Fontes B3)',
    brAgentDesc:
      'Ações, FIIs, ETFs, BDRs, WIN/WDO, RLP, BTC, Circuit Breaker, Tesouro Direto, FGC e IR/DARF.',
    usAgentTitle: '🇺🇸 USMarketAgent (15 Fontes EUA)',
    usAgentDesc:
      'Stocks, ETFs, REITs, Fractional Shares, PDT Rule (US$ 25k), Reg T, T+1, Options, FOMC/Payroll, W-8BEN e UCITS.',
    quickPromptsTitle: 'Perguntas Rápidas (Clique para testar)',
    quickPrompts: [
      {
        marketBadge: '🇧🇷 B3',
        label: 'Lote padrão vs. fracionário na B3',
        prompt:
          'Tenho R$ 500 para começar: como funcionam o lote padrão e o mercado fracionário para comprar ações na B3?',
      },
      {
        marketBadge: '🇧🇷 B3',
        label: 'Minicontratos WIN e WDO e RLP na B3',
        prompt:
          'Como funcionam na prática os minicontratos futuros de Mini-Índice (WIN) e Mini-Dólar (WDO) e o que é o RLP?',
      },
      {
        marketBadge: '🇧🇷 B3',
        label: 'Aluguel de Ações (BTC) e Venda a Descoberto',
        prompt:
          'Como posso ganhar renda extra alugando minhas ações na B3 (BTC) ou operar vendido (Short)?',
      },
      {
        marketBadge: '🇧🇷 B3',
        label: 'Imposto de Renda, isenção de R$ 20 mil e DARF',
        prompt:
          'Vendi ações e FIIs neste mês: como funciona a isenção de R$ 20 mil e quando preciso pagar o DARF 6015?',
      },
      {
        marketBadge: '🇺🇸 EUA',
        label: 'Regra PDT (US$ 25.000) e Conta Cash vs. Margin',
        prompt:
          'Quero fazer Day Trade nos Estados Unidos com US$ 2.000: como a regra PDT de US$ 25.000 me afeta e qual a alternativa na Conta Cash?',
      },
      {
        marketBadge: '🇺🇸 EUA',
        label: 'Stocks, ETFs, REITs e Fractional Shares',
        prompt:
          'Como funcionam as Fractional Shares (frações de ações), ETFs e REITs para operar nas bolsas americanas?',
      },
      {
        marketBadge: '🇺🇸 EUA',
        label: 'Tributação W-8BEN e ETFs Irlandeses (UCITS)',
        prompt:
          'Como funciona o formulário W-8BEN, os 30% de imposto sobre dividendos nos EUA e a alternativa dos ETFs Irlandeses (UCITS)?',
      },
      {
        marketBadge: '🌐 BR vs US',
        label: 'Comparativo completo B3 vs. NYSE/NASDAQ',
        prompt:
          'Quais são as principais diferenças práticas entre operar no mercado financeiro brasileiro (B3) e no mercado financeiro americano (NYSE/NASDAQ)?',
      },
    ],
    modeAuto: '🧭 Auto (Orquestrador)',
    modeBr: '🇧🇷 Só Brasil (B3)',
    modeUs: '🇺🇸 Só EUA (NYSE/NASDAQ)',
    modeCross: '🌐 Comparativo BR vs. US',
    reviewToggle: '🛡️ Revisão Orquestrador',
    closeSessionHint: 'Encerrar sessão/contexto (avalie):',
    warningNoKeyPrefix: 'Ative a Análise Generativa da IA:',
    warningNoKeySuffix:
      'nenhuma chave foi detectada no servidor para este provedor. Cole sua chave para que o Agente Especialista raciocine sobre o RAG.',
    pasteKeyBtn: 'Colar API Key Agora',
    welcomeMessage:
      'Olá! Sou o **SuperAgente Financeiro (BR & US)**.\n\nConto com um **Orquestrador Multi-Agente** e especialistas dedicados ao **Mercado Financeiro Brasileiro (B3 🇧🇷)** e ao **Mercado Financeiro Americano (NYSE / NASDAQ / CME 🇺🇸)** fundamentados em **41 fontes RAG**.\n\n💡 *Para encerrar a sessão/contexto atual e iniciar uma nova conversa do zero, é necessário avaliar a conversa enviando 👍 ou 👎.*\n\nEscolha uma pergunta ao lado ou digite sua dúvida abaixo!',
    orchestratorReasoningLabel: '🧭 Raciocínio do Orquestrador:',
    reviewApprovedLabel: '🛡️ Verificação de Saída (Aprovada):',
    reviewAdjustedLabel: '🛡️ Verificação de Saída (Ajustada):',
    ragSourcesLabel: '📚 Fontes RAG Recuperadas e Analisadas',
    relevanceLabel: 'Relevância',
    sourceLabel: 'Fonte',
    timingsTotal: 'Total',
    timingsMemory: 'Memória',
    timingsOrchestrator: 'Orquestrador',
    timingsRag: 'Busca RAG',
    timingsAi: 'IA',
    timingsReview: 'Revisão',
    feedbackAskSession:
      'Esta resposta foi útil? Para encerrar a sessão/contexto, avalie a conversa:',
    feedbackDonePrefix: 'Sessão/contexto encerrado! Avaliação registrada',
    feedbackPositiveBtn: '👍 Útil',
    feedbackNegativeBtn: '👎 Melhorar',
    thinkingStage0Title: 'Orquestrador analisando sua pergunta...',
    thinkingStage1Title: 'Pesquisando na base de conhecimento RAG...',
    thinkingStage2Title: 'Especialista pensando e estruturando a resposta...',
    thinkingStep1: '1. Classificando mercado (Brasil B3 vs. EUA NYSE/NASDAQ)',
    thinkingStep2: '2. Recuperando documentos e regras relevantes no RAG',
    thinkingStep3: '3. Sintetizando análise com o provedor',
    inputPlaceholder:
      'Pergunte sobre como operar na B3 (Brasil), NYSE/NASDAQ (EUA), ou envie 👍 / 👎...',
    sendBtn: 'Enviar',
    sendingBtn: 'Analisando...',
    modalTitle: '🔑 Configurar Motor de IA (Gemini Gratuito / BYOK)',
    modalDesc:
      'Para que o Orquestrador e os Agentes Especialistas analisem sua pergunta com IA generativa em cima do RAG, informe uma chave de API abaixo ou configure no arquivo .env.',
    modalProviderLabel: 'Provedor de IA (LLMProviderStrategy)',
    modalModelLabel: 'Modelo',
    modalApiKeyLabel: 'API Key',
    modalKeyNote:
      'A chave fica salva apenas no seu navegador (localStorage) e é enviada por requisição via HTTPS.',
    modalReviewCheckbox: '🛡️ Ativar Revisão do Orquestrador na Resposta',
    modalReviewNote:
      '(verifica compliance CVM/SEC e fidelidade ao RAG antes de responder)',
    modalCloseBtn: 'Fechar',
    modalClearBtn: 'Limpar Chave Local',
    modalSaveBtn: 'Salvar e Ativar IA',
  },
  'en-US': {
    title: 'Financial SuperAgent — Brazil 🇧🇷 & US 🇺🇸 Markets',
    subtitle:
      'Ports & Adapters (Hexagonal) • Strategy Pattern • Dependency Injection • Multi-Agent RAG',
    liveAiActive: 'Live Generative AI',
    noApiKeyBadge: 'No API Key — Local RAG Mode',
    configureAiBtn: '🔑 Configure AI Key',
    activeSpecialistsTitle: 'Active Specialists',
    brAgentTitle: '🇧🇷 BrazilMarketAgent (19 B3 Sources)',
    brAgentDesc:
      'B3 Stocks, FIIs, ETFs, BDRs, WIN/WDO Futures, RLP, BTC Stock Lending, Circuit Breaker, Tesouro Direto, FGC & DARF Tax.',
    usAgentTitle: '🇺🇸 USMarketAgent (15 US Sources)',
    usAgentDesc:
      'Stocks, ETFs, REITs, Fractional Shares, PDT Rule (US$ 25k), Reg T, T+1, Options, FOMC/Payroll, W-8BEN & Irish UCITS ETFs.',
    quickPromptsTitle: 'Quick Prompts (Click to test)',
    quickPrompts: [
      {
        marketBadge: '🇧🇷 B3',
        label: 'Standard vs. Fractional Lots on B3',
        prompt:
          'How do standard 100-share lots and the fractional market (ticker ending in F) work for buying stocks on Brazil B3?',
      },
      {
        marketBadge: '🇧🇷 B3',
        label: 'WIN & WDO Mini-Futures and RLP on B3',
        prompt:
          'How do Mini-Ibovespa (WIN) and Mini-Dollar (WDO) futures contracts and RLP work on B3?',
      },
      {
        marketBadge: '🇧🇷 B3',
        label: 'Income Tax, R$ 20k Exemption & DARF 6015',
        prompt:
          'How do capital gains taxes, the R$ 20,000 monthly exemption, and DARF 6015 work on B3?',
      },
      {
        marketBadge: '🇺🇸 US',
        label: 'PDT Rule (US$ 25k) & Cash vs. Margin',
        prompt:
          'I want to day trade US stocks with US$ 2,000: how does the US$ 25,000 PDT rule affect me and how does a Cash Account help?',
      },
      {
        marketBadge: '🇺🇸 US',
        label: 'Stocks, ETFs, REITs & Fractional Shares',
        prompt:
          'How do Fractional Shares, ETFs, and REITs work when trading on NYSE and NASDAQ?',
      },
      {
        marketBadge: '🇺🇸 US',
        label: 'W-8BEN, 30% Dividend Tax & Irish UCITS ETFs',
        prompt:
          'How do the W-8BEN form, 30% US dividend withholding tax, and Irish UCITS ETFs work for non-US investors?',
      },
      {
        marketBadge: '🌐 BR vs US',
        label: 'Full Comparison: B3 vs. NYSE/NASDAQ',
        prompt:
          'What are the main practical differences between trading on Brazil B3 and trading on US exchanges (NYSE/NASDAQ)?',
      },
    ],
    modeAuto: '🧭 Auto (Orchestrator)',
    modeBr: '🇧🇷 Brazil Only (B3)',
    modeUs: '🇺🇸 US Only (NYSE/NASDAQ)',
    modeCross: '🌐 Compare BR vs. US',
    reviewToggle: '🛡️ Orchestrator Review',
    closeSessionHint: 'End session/context (rate):',
    warningNoKeyPrefix: 'Enable Generative AI Analysis:',
    warningNoKeySuffix:
      'no server API key was detected for this provider. Paste your key so the Specialist Agent can reason over RAG.',
    pasteKeyBtn: 'Paste API Key Now',
    welcomeMessage:
      'Hello! I am the **Financial SuperAgent (BR & US)**.\n\nI feature a **Multi-Agent Orchestrator** and dedicated specialists for the **Brazilian Financial Market (B3 🇧🇷)** and the **US Financial Market (NYSE / NASDAQ / CME 🇺🇸)** grounded in **41 RAG sources**.\n\n💡 *To end the current session/context and start a fresh conversation, please rate the conversation with 👍 or 👎.*\n\nPick a prompt on the left or type your question below!',
    orchestratorReasoningLabel: '🧭 Orchestrator Reasoning:',
    reviewApprovedLabel: '🛡️ Output Review (Approved):',
    reviewAdjustedLabel: '🛡️ Output Review (Adjusted):',
    ragSourcesLabel: '📚 Retrieved & Analyzed RAG Sources',
    relevanceLabel: 'Relevance',
    sourceLabel: 'Source',
    timingsTotal: 'Total',
    timingsMemory: 'Memory',
    timingsOrchestrator: 'Orchestrator',
    timingsRag: 'RAG Search',
    timingsAi: 'AI',
    timingsReview: 'Review',
    feedbackAskSession:
      'Was this answer helpful? To end the session/context, please rate the conversation:',
    feedbackDonePrefix: 'Session/context closed! Rating recorded',
    feedbackPositiveBtn: '👍 Helpful',
    feedbackNegativeBtn: '👎 Improve',
    thinkingStage0Title: 'Orchestrator analyzing your question...',
    thinkingStage1Title: 'Searching the RAG knowledge base...',
    thinkingStage2Title: 'Specialist thinking and structuring the answer...',
    thinkingStep1: '1. Classifying market (Brazil B3 vs. US NYSE/NASDAQ)',
    thinkingStep2: '2. Retrieving relevant documents and rules from RAG',
    thinkingStep3: '3. Synthesizing analysis with provider',
    inputPlaceholder:
      'Ask about trading on B3 (Brazil), NYSE/NASDAQ (US), or send 👍 / 👎...',
    sendBtn: 'Send',
    sendingBtn: 'Analyzing...',
    modalTitle: '🔑 Configure AI Engine (Free Gemini / BYOK)',
    modalDesc:
      'To enable live generative AI analysis by the Orchestrator and Specialist Agents over RAG, enter an API key below or set it in .env.',
    modalProviderLabel: 'AI Provider (LLMProviderStrategy)',
    modalModelLabel: 'Model',
    modalApiKeyLabel: 'API Key',
    modalKeyNote:
      'The key is stored only in your browser (localStorage) and sent per request over HTTPS.',
    modalReviewCheckbox: '🛡️ Enable Orchestrator Output Review',
    modalReviewNote:
      '(checks CVM/SEC compliance and RAG grounding before replying)',
    modalCloseBtn: 'Close',
    modalClearBtn: 'Clear Local Key',
    modalSaveBtn: 'Save & Enable AI',
  },
  'es-ES': {
    title: 'SuperAgente Financiero — Mercados Brasil 🇧🇷 & EE. UU. 🇺🇸',
    subtitle:
      'Ports & Adapters (Hexagonal) • Strategy Pattern • Dependency Injection • RAG Multi-Agente',
    liveAiActive: 'IA Generativa Activa',
    noApiKeyBadge: 'Sin API Key — Modo RAG Local',
    configureAiBtn: '🔑 Configurar Clave IA',
    activeSpecialistsTitle: 'Especialistas Activos',
    brAgentTitle: '🇧🇷 BrazilMarketAgent (19 Fuentes B3)',
    brAgentDesc:
      'Acciones B3, FIIs, ETFs, BDRs, Futuros WIN/WDO, RLP, Préstamo BTC, Circuit Breaker, Tesouro Direto, FGC y DARF.',
    usAgentTitle: '🇺🇸 USMarketAgent (15 Fuentes EE. UU.)',
    usAgentDesc:
      'Stocks, ETFs, REITs, Fractional Shares, Regla PDT (US$ 25k), Reg T, T+1, Options, FOMC/Payroll, W-8BEN y ETFs UCITS.',
    quickPromptsTitle: 'Preguntas Rápidas (Haz clic para probar)',
    quickPrompts: [
      {
        marketBadge: '🇧🇷 B3',
        label: 'Lote estándar vs. fraccionario en B3',
        prompt:
          '¿Cómo funcionan el lote estándar de 100 acciones y el mercado fraccionario (con F) para comprar acciones en la bolsa B3 de Brasil?',
      },
      {
        marketBadge: '🇧🇷 B3',
        label: 'Minicontratos WIN y WDO y RLP en B3',
        prompt:
          '¿Cómo funcionan en la práctica los futuros Mini-Índice (WIN) y Mini-Dólar (WDO) y qué es el RLP en B3?',
      },
      {
        marketBadge: '🇧🇷 B3',
        label: 'Impuestos, exención R$ 20 mil y DARF 6015',
        prompt:
          '¿Cómo funcionan los impuestos, la exención mensual de R$ 20.000 y el pago del DARF 6015 en Brasil?',
      },
      {
        marketBadge: '🇺🇸 EE. UU.',
        label: 'Regla PDT (US$ 25.000) y Cuenta Cash vs. Margin',
        prompt:
          'Quiero hacer Day Trade en EE. UU. con US$ 2.000: ¿cómo me afecta la regla PDT de US$ 25.000 y cómo ayuda una Cuenta Cash?',
      },
      {
        marketBadge: '🇺🇸 EE. UU.',
        label: 'Stocks, ETFs, REITs y Fractional Shares',
        prompt:
          '¿Cómo funcionan las Fractional Shares, ETFs y REITs para operar en NYSE y NASDAQ?',
      },
      {
        marketBadge: '🇺🇸 EE. UU.',
        label: 'Formulario W-8BEN y ETFs Irlandeses (UCITS)',
        prompt:
          '¿Cómo funcionan el formulario W-8BEN, la retención del 30% en dividendos de EE. UU. y los ETFs Irlandeses UCITS?',
      },
      {
        marketBadge: '🌐 BR vs US',
        label: 'Comparativa completa B3 vs. NYSE/NASDAQ',
        prompt:
          '¿Cuáles son las principales diferencias prácticas entre operar en la bolsa B3 de Brasil y operar en NYSE/NASDAQ de EE. UU.?',
      },
    ],
    modeAuto: '🧭 Auto (Orquestador)',
    modeBr: '🇧🇷 Solo Brasil (B3)',
    modeUs: '🇺🇸 Solo EE. UU. (NYSE/NASDAQ)',
    modeCross: '🌐 Comparativa BR vs. US',
    reviewToggle: '🛡️ Revisión Orquestador',
    closeSessionHint: 'Cerrar sesión/contexto (evalúa):',
    warningNoKeyPrefix: 'Activa el Análisis Generativo de IA:',
    warningNoKeySuffix:
      'no se detectó clave en el servidor para este proveedor. Pega tu clave para que el Agente Especialista razone sobre el RAG.',
    pasteKeyBtn: 'Pegar API Key Ahora',
    welcomeMessage:
      '¡Hola! Soy el **SuperAgente Financiero (BR & US)**.\n\nCuento con un **Orquestador Multi-Agente** y especialistas dedicados al **Mercado Financiero Brasileño (B3 🇧🇷)** y al **Mercado Financiero Estadounidense (NYSE / NASDAQ / CME 🇺🇸)** basados en **41 fuentes RAG**.\n\n💡 *Para cerrar la sesión/contexto actual e iniciar una nueva conversación, es necesario evaluar la conversación enviando 👍 o 👎.*\n\n¡Elige una pregunta a la izquierda o escribe tu consulta abajo!',
    orchestratorReasoningLabel: '🧭 Razonamiento del Orquestador:',
    reviewApprovedLabel: '🛡️ Verificación de Salida (Aprobada):',
    reviewAdjustedLabel: '🛡️ Verificación de Salida (Ajustada):',
    ragSourcesLabel: '📚 Fuentes RAG Recuperadas y Analizadas',
    relevanceLabel: 'Relevancia',
    sourceLabel: 'Fuente',
    timingsTotal: 'Total',
    timingsMemory: 'Memoria',
    timingsOrchestrator: 'Orquestador',
    timingsRag: 'Búsqueda RAG',
    timingsAi: 'IA',
    timingsReview: 'Revisión',
    feedbackAskSession:
      '¿Te resultó útil esta respuesta? Para cerrar la sesión/contexto, evalúa la conversación:',
    feedbackDonePrefix: '¡Sesión/contexto cerrado! Evaluación registrada',
    feedbackPositiveBtn: '👍 Útil',
    feedbackNegativeBtn: '👎 Mejorar',
    thinkingStage0Title: 'Orquestador analizando tu pregunta...',
    thinkingStage1Title: 'Buscando en la base de conocimiento RAG...',
    thinkingStage2Title: 'Especialista pensando y estructurando la respuesta...',
    thinkingStep1: '1. Clasificando mercado (Brasil B3 vs. EE. UU. NYSE/NASDAQ)',
    thinkingStep2: '2. Recuperando documentos y reglas relevantes en el RAG',
    thinkingStep3: '3. Sintetizando análisis con el proveedor',
    inputPlaceholder:
      'Pregunta cómo operar en B3 (Brasil), NYSE/NASDAQ (EE. UU.), o envía 👍 / 👎...',
    sendBtn: 'Enviar',
    sendingBtn: 'Analizando...',
    modalTitle: '🔑 Configurar Motor de IA (Gemini Gratuito / BYOK)',
    modalDesc:
      'Para que el Orquestador y los Agentes Especialistas analicen tu consulta con IA generativa sobre el RAG, ingresa una clave de API abajo o configúrala en .env.',
    modalProviderLabel: 'Proveedor de IA (LLMProviderStrategy)',
    modalModelLabel: 'Modelo',
    modalApiKeyLabel: 'API Key',
    modalKeyNote:
      'La clave se guarda solo en tu navegador (localStorage) y se envía por solicitud vía HTTPS.',
    modalReviewCheckbox: '🛡️ Activar Revisión del Orquestador en la Respuesta',
    modalReviewNote:
      '(verifica cumplimiento CVM/SEC y fidelidad al RAG antes de responder)',
    modalCloseBtn: 'Cerrar',
    modalClearBtn: 'Limpiar Clave Local',
    modalSaveBtn: 'Guardar y Activar IA',
  },
};
