'use client';

import React, { useEffect, useRef, useState } from 'react';
import { UI_TRANSLATIONS } from '../i18n/translations';

type SupportedLocale = 'pt-BR' | 'en-US' | 'es-ES';
type ForcedMarketMode = 'AUTO' | 'BR' | 'US' | 'CROSS';
type LLMProviderId = 'gemini' | 'openai' | 'anthropic' | 'groq' | 'openrouter';

interface Citation {
  id: string;
  title: string;
  market: 'BR' | 'US' | 'SHARED';
  topic: string;
  sourceFile: string;
  score: number;
  snippet: string;
}

interface StageTimings {
  memoryMs: number;
  orchestratorMs: number;
  ragRetrievalMs: number;
  llmGenerationMs: number;
  orchestratorReviewMs?: number;
  totalMs: number;
}

interface OrchestratorReviewStatus {
  enabled: boolean;
  approved: boolean;
  notes: string;
}

interface UIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: string;
  threadId?: string;
  questionSnippet?: string;
  route?: string;
  attendant?: string;
  citations?: Citation[];
  providerUsed?: string;
  modelUsed?: string;
  durationMs?: number;
  timings?: StageTimings;
  disclaimer?: string;
  orchestratorReasoning?: string;
  reviewStatus?: OrchestratorReviewStatus;
  isLiveLLM?: boolean;
  feedbackGiven?: 'positivo' | 'negativo';
}

const PROVIDER_MODELS: Record<LLMProviderId, string[]> = {
  gemini: [
    'gemini-3.1-flash-lite',
    'gemini-3-flash-preview',
    'gemini-flash-lite-latest',
    'gemini-3.8-flash',
  ],
  openai: ['gpt-4o-mini', 'gpt-4o'],
  anthropic: ['claude-3-5-haiku-latest', 'claude-3-7-sonnet-latest'],
  groq: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
  openrouter: [
    'google/gemini-2.0-flash-001',
    'openai/gpt-4o-mini',
    'anthropic/claude-3.5-haiku',
  ],
};

const QUICK_PROMPTS: Array<{
  marketBadge: string;
  label: string;
  prompt: string;
}> = [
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
  {
    marketBadge: '🌐 BR vs US',
    label: 'Investir via BDR na B3 vs. Corretora nos EUA',
    prompt:
      'Qual a diferença operacional e tributária entre investir em empresas americanas via BDR na B3 ou abrindo conta direto nos EUA?',
  },
];

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={i}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

function FormattedMarkdown({ content }: { content: string }) {
  const blocks = content.split('\n\n');

  return (
    <div className="markdown-body">
      {blocks.map((block, bIdx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        // Renderização de Tabelas Markdown
        const lines = trimmed.split('\n').map((l) => l.trim());
        if (
          lines.length >= 2 &&
          lines[0].startsWith('|') &&
          lines[1].includes('---')
        ) {
          const headerCells = lines[0]
            .split('|')
            .map((c) => c.trim())
            .filter(Boolean);
          const bodyRows = lines.slice(2).map((row) =>
            row
              .split('|')
              .map((c) => c.trim())
              .filter(Boolean)
          );

          return (
            <div key={bIdx} className="markdown-table-wrap">
              <table className="markdown-table">
                <thead>
                  <tr>
                    {headerCells.map((h, hIdx) => (
                      <th key={hIdx}>{renderInlineFormatting(h)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {bodyRows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx}>{renderInlineFormatting(cell)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        // Títulos ### ou ####
        if (trimmed.startsWith('### ')) {
          return (
            <h3 key={bIdx}>
              {renderInlineFormatting(trimmed.replace(/^###\s+/, ''))}
            </h3>
          );
        }

        // Lista de itens
        if (lines.every((l) => /^(-|\*|\d+\.)\s+/.test(l))) {
          return (
            <ul key={bIdx}>
              {lines.map((line, lIdx) => (
                <li key={lIdx}>
                  {renderInlineFormatting(
                    line.replace(/^(-|\*|\d+\.)\s+/, '')
                  )}
                </li>
              ))}
            </ul>
          );
        }

        // Bloco misto com título/introdução + itens de lista
        if (lines.length > 1 && lines.some((l) => /^(-|\*|\d+\.)\s+/.test(l))) {
          return (
            <div key={bIdx} style={{ marginBottom: '0.65rem' }}>
              {lines.map((line, lIdx) => {
                if (/^(-|\*|\d+\.)\s+/.test(line)) {
                  return (
                    <div
                      key={lIdx}
                      style={{ paddingLeft: '1rem', marginTop: '0.28rem' }}
                    >
                      •{' '}
                      {renderInlineFormatting(
                        line.replace(/^(-|\*|\d+\.)\s+/, '')
                      )}
                    </div>
                  );
                }
                return (
                  <p key={lIdx} style={{ marginTop: '0.35rem' }}>
                    {renderInlineFormatting(line)}
                  </p>
                );
              })}
            </div>
          );
        }

        return <p key={bIdx}>{renderInlineFormatting(trimmed)}</p>;
      })}
    </div>
  );
}

export default function SuperAgentePage() {
  const [sessionId, setSessionId] = useState<string>('sess_init');
  const [locale, setLocale] = useState<SupportedLocale>('pt-BR');
  const [forcedMarket, setForcedMarket] = useState<ForcedMarketMode>('AUTO');
  const [provider, setProvider] = useState<LLMProviderId>('gemini');
  const [model, setModel] = useState<string>('gemini-3.1-flash-lite');
  const [apiKey, setApiKey] = useState<string>('');
  const [serverKeysConfigured, setServerKeysConfigured] = useState<
    Record<string, boolean>
  >({});
  const [enableResponseReview, setEnableResponseReview] =
    useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [inputText, setInputText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [thinkingStep, setThinkingStep] = useState<number>(0);
  const [feedbackStatus, setFeedbackStatus] = useState<string | null>(null);
  const [threadResetIndex, setThreadResetIndex] = useState<number>(1);
  const t = UI_TRANSLATIONS[locale];

  const [messages, setMessages] = useState<UIMessage[]>([
    {
      id: 'welcome_1',
      role: 'assistant',
      attendant: 'CROSS_MARKET_ORCHESTRATOR',
      route: 'GREETING_OR_FEEDBACK',
      content: UI_TRANSLATIONS['pt-BR'].welcomeMessage,
    },
  ]);

  const messagesAreaRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  function scrollToBottom(behavior: ScrollBehavior = 'smooth') {
    if (messagesAreaRef.current) {
      messagesAreaRef.current.scrollTo({
        top: messagesAreaRef.current.scrollHeight,
        behavior,
      });
    }
    messagesEndRef.current?.scrollIntoView({ behavior, block: 'end' });
  }

  // Rolagem automática sempre que uma nova mensagem chega ou o loading inicia/termina
  useEffect(() => {
    const timer = setTimeout(() => {
      scrollToBottom('smooth');
    }, 40);
    return () => clearTimeout(timer);
  }, [messages, isLoading]);

  // Alterna o estágio visual de "pesquisando / pensando" enquanto aguarda a IA
  useEffect(() => {
    if (!isLoading) {
      setThinkingStep(0);
      return;
    }
    const interval = setInterval(() => {
      setThinkingStep((prev) => (prev + 1) % 3);
    }, 850);
    return () => clearInterval(interval);
  }, [isLoading]);

  // Inicializa sessionId, carrega config BYOK do localStorage e consulta status das chaves no servidor
  useEffect(() => {
    setSessionId(`sess_${Math.random().toString(36).slice(2, 10)}`);

    try {
      const saved = localStorage.getItem('superagente_byok_config');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.provider) setProvider(parsed.provider);
        if (
          parsed.model &&
          parsed.model !== 'gemini-2.5-flash' &&
          parsed.model !== 'gemini-2.0-flash'
        ) {
          setModel(parsed.model);
        }
        if (parsed.apiKey) setApiKey(parsed.apiKey);
        if (typeof parsed.enableResponseReview === 'boolean') {
          setEnableResponseReview(parsed.enableResponseReview);
        }
        if (
          parsed.locale === 'pt-BR' ||
          parsed.locale === 'en-US' ||
          parsed.locale === 'es-ES'
        ) {
          setLocale(parsed.locale);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === 'welcome_1'
                ? { ...m, content: UI_TRANSLATIONS[parsed.locale as SupportedLocale].welcomeMessage }
                : m
            )
          );
        }
      }
    } catch {
      // ignore localStorage read errors
    }

    fetch('/api/knowledge')
      .then((r) => r.json())
      .then((data) => {
        if (data?.serverKeysConfigured) {
          setServerKeysConfigured(data.serverKeysConfigured);
        }
      })
      .catch(() => {});
  }, []);

  function saveByokSettings(
    nextProvider: LLMProviderId,
    nextModel: string,
    nextKey: string,
    nextReview = enableResponseReview,
    nextLocale = locale
  ) {
    setProvider(nextProvider);
    setModel(nextModel);
    setApiKey(nextKey);
    setEnableResponseReview(nextReview);
    setLocale(nextLocale);
    try {
      localStorage.setItem(
        'superagente_byok_config',
        JSON.stringify({
          provider: nextProvider,
          model: nextModel,
          apiKey: nextKey,
          enableResponseReview: nextReview,
          locale: nextLocale,
        })
      );
    } catch {
      // ignore localStorage write errors
    }
  }

  function changeLocale(nextLocale: SupportedLocale) {
    saveByokSettings(provider, model, apiKey, enableResponseReview, nextLocale);
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome_1'
          ? { ...m, content: UI_TRANSLATIONS[nextLocale].welcomeMessage }
          : m
      )
    );
  }

  const isCurrentProviderKeyReady =
    Boolean(apiKey.trim()) || Boolean(serverKeysConfigured[provider]);

  async function sendMessage(textToSend?: string) {
    const text = (textToSend ?? inputText).trim();
    if (!text || isLoading) return;

    const nowIso = new Date().toISOString();
    const userMsg: UIMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: text,
      createdAt: nowIso,
    };

    const activeClientHistory = messages
      .slice(threadResetIndex)
      .slice(-6)
      .map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        createdAt: m.createdAt || nowIso,
        route: m.route,
        attendant: m.attendant,
      }));

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) {
      setInputText('');
    }
    setIsLoading(true);
    setFeedbackStatus(null);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          message: text,
          locale,
          forcedMarket,
          enableResponseReview,
          clientHistory: activeClientHistory,
          providerConfig: {
            provider,
            model,
            apiKey: apiKey.trim() || undefined,
          },
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: 'assistant',
            attendant: 'SYSTEM_FEEDBACK_HANDLER',
            content: `⚠️ **Erro (${data?.error?.code || response.status})**: ${
              data?.error?.message || 'Não foi possível processar a solicitação.'
            }`,
          },
        ]);
        return;
      }

      const assistantMsg: UIMessage = {
        id: data.requestId || `a_${Date.now()}`,
        role: 'assistant',
        content: data.message,
        createdAt: new Date().toISOString(),
        threadId: data.threadId,
        questionSnippet: text.slice(0, 140),
        route: data.route,
        attendant: data.attendant,
        citations: data.citations || [],
        providerUsed: data.providerUsed,
        modelUsed: data.modelUsed,
        durationMs: data.durationMs,
        timings: data.timings,
        disclaimer: data.disclaimer,
        orchestratorReasoning: data.orchestratorReasoning,
        reviewStatus: data.reviewStatus,
        isLiveLLM: data.isLiveLLM,
      };

      setMessages((prev) => {
        const next = [...prev, assistantMsg];
        if (
          data.attendant === 'SYSTEM_FEEDBACK_HANDLER' &&
          (text.includes('👍') || text.includes('👎'))
        ) {
          setThreadResetIndex(next.length);
        }
        return next;
      });
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_net_${Date.now()}`,
          role: 'assistant',
          content: '⚠️ Falha de conexão ao comunicar com a API do SuperAgente.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleFeedback(emoji: '👍' | '👎', targetMsg?: UIMessage) {
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          feedback: emoji,
          messageId: targetMsg?.id,
          threadId: targetMsg?.threadId,
          route: targetMsg?.route,
          attendant: targetMsg?.attendant,
          provider: targetMsg?.providerUsed,
          model: targetMsg?.modelUsed,
          questionSnippet: targetMsg?.questionSnippet,
        }),
      });
      const data = await res.json();
      if (targetMsg) {
        const chosen: 'positivo' | 'negativo' =
          emoji === '👍' ? 'positivo' : 'negativo';
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === targetMsg.id ? { ...msg, feedbackGiven: chosen } : msg
          )
        );
      }
      setThreadResetIndex(messages.length);
      setFeedbackStatus(data.replyMessage || 'Avaliação registrada!');
    } catch {
      setFeedbackStatus('Erro ao registrar avaliação.');
    }
  }

  function formatAttendantBadge(attendant?: string) {
    switch (attendant) {
      case 'BR_MARKET_AGENT':
        return { label: '🇧🇷 Especialista Brasil (B3 / CVM)', cls: 'badge badge-br' };
      case 'US_MARKET_AGENT':
        return {
          label: '🇺🇸 Especialista EUA (NYSE / NASDAQ / SEC)',
          cls: 'badge badge-us',
        };
      case 'CROSS_MARKET_ORCHESTRATOR':
        return {
          label: '🌐 Orquestrador Comparativo (BR vs. US)',
          cls: 'badge badge-cross',
        };
      default:
        return { label: '🤖 SuperAgente Orquestrador', cls: 'badge' };
    }
  }

  return (
    <div className="app-shell">
      <header className="top-header">
        <div className="brand-title">
          <h1>{t.title}</h1>
          <p>{t.subtitle}</p>
        </div>

        <div className="header-controls">
          <div style={{ display: 'flex', gap: '0.25rem' }} aria-label="Idioma">
            {(
              [
                { id: 'pt-BR', label: '🇧🇷 PT' },
                { id: 'en-US', label: '🇺🇸 EN' },
                { id: 'es-ES', label: '🇪🇸 ES' },
              ] as const
            ).map((lang) => (
              <button
                key={lang.id}
                type="button"
                className={`btn ${locale === lang.id ? 'btn-active' : ''}`}
                style={{ padding: '0.35rem 0.55rem', fontSize: '0.78rem' }}
                onClick={() => changeLocale(lang.id)}
              >
                {lang.label}
              </button>
            ))}
          </div>

          <span
            className={`badge ${
              isCurrentProviderKeyReady ? 'badge-live' : 'badge-warn'
            }`}
          >
            {isCurrentProviderKeyReady
              ? `⚡ ${t.liveAiActive}: ${provider.toUpperCase()} (${model})`
              : `⚠️ ${t.noApiKeyBadge} (${provider.toUpperCase()})`}
          </span>
          <button
            type="button"
            className={`btn ${
              isCurrentProviderKeyReady ? 'btn-primary' : 'btn-warn'
            }`}
            onClick={() => setShowSettingsModal(true)}
          >
            {t.configureAiBtn}
          </button>
        </div>
      </header>

      <div className="main-grid">
        <aside className="sidebar">
          <h2>{t.activeSpecialistsTitle}</h2>
          <div className="agent-card">
            <strong>{t.brAgentTitle}</strong>
            <span>{t.brAgentDesc}</span>
          </div>
          <div className="agent-card">
            <strong>{t.usAgentTitle}</strong>
            <span>{t.usAgentDesc}</span>
          </div>

          <h2>{t.quickPromptsTitle}</h2>
          <div className="sample-list">
            {t.quickPrompts.map((item, idx) => (
              <button
                key={idx}
                type="button"
                className="sample-btn"
                onClick={() => sendMessage(item.prompt)}
              >
                <strong>{item.marketBadge}</strong> — {item.label}
              </button>
            ))}
          </div>
        </aside>

        <section className="chat-panel">
          <div className="market-selector-bar">
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
              {(
                [
                  { id: 'AUTO', label: t.modeAuto },
                  { id: 'BR', label: t.modeBr },
                  { id: 'US', label: t.modeUs },
                  { id: 'CROSS', label: t.modeCross },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  className={`btn ${forcedMarket === mode.id ? 'btn-active' : ''}`}
                  onClick={() => setForcedMarket(mode.id)}
                >
                  {mode.label}
                </button>
              ))}
              <button
                type="button"
                className={`btn ${enableResponseReview ? 'btn-active' : ''}`}
                title="Compliance CVM/SEC + RAG"
                onClick={() =>
                  saveByokSettings(provider, model, apiKey, !enableResponseReview)
                }
              >
                {t.reviewToggle}: {enableResponseReview ? 'ON' : 'OFF'}
              </button>
            </div>

            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
              <span
                style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}
              >
                {t.closeSessionHint}
              </span>
              <button
                type="button"
                className="btn"
                title="Avaliação Positiva"
                onClick={() => handleFeedback('👍')}
              >
                👍
              </button>
              <button
                type="button"
                className="btn"
                title="Avaliação Negativa"
                onClick={() => handleFeedback('👎')}
              >
                👎
              </button>
            </div>
          </div>

          {!isCurrentProviderKeyReady && (
            <div className="api-warning-banner">
              <span>
                💡 <strong>Ative a Análise Generativa da IA:</strong> nenhuma{' '}
                <code>GEMINI_API_KEY</code> foi detectada no servidor. Cole sua chave
                gratuita do Google AI Studio (ou OpenAI/Claude/Groq) para que o
                Agente Especialista raciocine e personalize cada resposta!
              </span>
              <button
                type="button"
                className="btn btn-warn"
                onClick={() => setShowSettingsModal(true)}
              >
                Colar API Key Agora
              </button>
            </div>
          )}

          {feedbackStatus && (
            <div
              style={{
                background: 'rgba(16, 185, 129, 0.15)',
                borderBottom: '1px solid rgba(16, 185, 129, 0.4)',
                padding: '0.45rem 1rem',
                fontSize: '0.8rem',
                color: '#34d399',
                flexShrink: 0,
              }}
            >
              ✅ {feedbackStatus}
            </div>
          )}

          <div className="messages-area" ref={messagesAreaRef}>
            {messages.map((m) => {
              if (m.role === 'user') {
                return (
                  <div key={m.id} className="message-bubble message-user">
                    {m.content}
                  </div>
                );
              }

              const badge = formatAttendantBadge(m.attendant);
              return (
                <div key={m.id} className="message-bubble message-assistant">
                  <div className="message-meta">
                    <span className={badge.cls}>{badge.label}</span>
                    {m.route && <span>Rota: {m.route}</span>}
                    {m.providerUsed && (
                      <span
                        className={`badge ${
                          m.isLiveLLM ? 'badge-live' : 'badge-warn'
                        }`}
                      >
                        {m.isLiveLLM
                          ? `🧠 IA Analisando (${m.providerUsed} / ${m.modelUsed})`
                          : `📚 Base RAG Local (Sem API Key)`}
                      </span>
                    )}
                    {typeof m.durationMs === 'number' && (
                      <span>⏱️ {m.durationMs}ms</span>
                    )}
                  </div>

                  {m.orchestratorReasoning && (
                    <div className="orchestrator-trace">
                      <strong>{t.orchestratorReasoningLabel}</strong>{' '}
                      {m.orchestratorReasoning}
                      {m.reviewStatus?.enabled && (
                        <div style={{ marginTop: '0.35rem', color: '#86efac' }}>
                          <strong>
                            {m.reviewStatus.approved
                              ? t.reviewApprovedLabel
                              : t.reviewAdjustedLabel}
                          </strong>{' '}
                          {m.reviewStatus.notes}
                        </div>
                      )}
                    </div>
                  )}

                  <FormattedMarkdown content={m.content} />

                  {m.citations && m.citations.length > 0 && (
                    <div className="citations-box">
                      <strong>
                        {t.ragSourcesLabel} ({m.citations.length}):
                      </strong>
                      {m.citations.map((c) => (
                        <div key={c.id} className="citation-item">
                          <div>
                            <strong>
                              [{c.market}] {c.topic}
                            </strong>{' '}
                            —{' '}
                            <span style={{ color: '#34d399' }}>
                              {t.relevanceLabel}: {(c.score * 100).toFixed(0)}%
                            </span>
                          </div>
                          <div style={{ color: 'var(--text-secondary)' }}>
                            {t.sourceLabel}: <code>{c.sourceFile}</code> • ID:{' '}
                            <code>{c.id}</code>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {m.timings && (
                    <div className="timings-bar">
                      <span className="timing-pill">
                        ⏱️ <strong>{t.timingsTotal}:</strong> {m.timings.totalMs}ms
                      </span>
                      <span className="timing-pill">
                        💾 <strong>{t.timingsMemory}:</strong> {m.timings.memoryMs}ms
                      </span>
                      <span className="timing-pill">
                        🧭 <strong>{t.timingsOrchestrator}:</strong>{' '}
                        {m.timings.orchestratorMs}ms
                      </span>
                      <span className="timing-pill">
                        🔎 <strong>{t.timingsRag}:</strong> {m.timings.ragRetrievalMs}ms
                      </span>
                      <span className="timing-pill">
                        🧠 <strong>{t.timingsAi} ({m.providerUsed}):</strong>{' '}
                        {m.timings.llmGenerationMs}ms
                      </span>
                      {typeof m.timings.orchestratorReviewMs === 'number' &&
                        m.timings.orchestratorReviewMs > 0 && (
                          <span className="timing-pill">
                            🛡️ <strong>{t.timingsReview}:</strong>{' '}
                            {m.timings.orchestratorReviewMs}ms
                          </span>
                        )}
                    </div>
                  )}

                  {m.id !== 'welcome_1' &&
                    m.attendant !== 'SYSTEM_FEEDBACK_HANDLER' && (
                      <div className="feedback-row">
                        <span>
                          {m.feedbackGiven
                            ? `${t.feedbackDonePrefix} (${
                                m.feedbackGiven === 'positivo' ? '👍' : '👎'
                              }).`
                            : t.feedbackAskSession}
                        </span>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            type="button"
                            className={`feedback-btn ${
                              m.feedbackGiven === 'positivo'
                                ? 'feedback-btn-selected-pos'
                                : ''
                            }`}
                            disabled={Boolean(m.feedbackGiven)}
                            onClick={() => handleFeedback('👍', m)}
                          >
                            {t.feedbackPositiveBtn}
                          </button>
                          <button
                            type="button"
                            className={`feedback-btn ${
                              m.feedbackGiven === 'negativo'
                                ? 'feedback-btn-selected-neg'
                                : ''
                            }`}
                            disabled={Boolean(m.feedbackGiven)}
                            onClick={() => handleFeedback('👎', m)}
                          >
                            {t.feedbackNegativeBtn}
                          </button>
                        </div>
                      </div>
                    )}

                  {m.disclaimer && (
                    <div
                      style={{
                        marginTop: '0.7rem',
                        fontSize: '0.73rem',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      ⚖️ {m.disclaimer}
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="message-bubble message-assistant">
                <div className="thinking-card">
                  <div className="thinking-icon-wrap" aria-hidden="true">
                    <div className="thinking-ring" />
                    <span className="thinking-core">
                      {thinkingStep === 0 ? '🧭' : thinkingStep === 1 ? '🔎' : '🧠'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                    <strong>
                      {thinkingStep === 0
                        ? t.thinkingStage0Title
                        : thinkingStep === 1
                          ? t.thinkingStage1Title
                          : t.thinkingStage2Title}
                    </strong>
                    <span
                      className={`thinking-step ${
                        thinkingStep === 0 ? 'thinking-step-active' : ''
                      }`}
                    >
                      {t.thinkingStep1}
                    </span>
                    <span
                      className={`thinking-step ${
                        thinkingStep === 1 ? 'thinking-step-active' : ''
                      }`}
                    >
                      {t.thinkingStep2}
                    </span>
                    <span
                      className={`thinking-step ${
                        thinkingStep === 2 ? 'thinking-step-active' : ''
                      }`}
                    >
                      {t.thinkingStep3} {provider.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <form
            className="input-bar"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <input
              type="text"
              className="chat-input"
              placeholder={t.inputPlaceholder}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isLoading || !inputText.trim()}
            >
              {isLoading ? t.sendingBtn : t.sendBtn}
            </button>
          </form>
        </section>
      </div>

      {showSettingsModal && (
        <div
          className="modal-backdrop"
          onClick={() => setShowSettingsModal(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setShowSettingsModal(false);
          }}
        >
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <h3>{t.modalTitle}</h3>
              <button
                type="button"
                className="btn"
                aria-label={t.modalCloseBtn}
                title={t.modalCloseBtn}
                onClick={() => setShowSettingsModal(false)}
                style={{ padding: '0.25rem 0.6rem', lineHeight: 1.2 }}
              >
                ✕
              </button>
            </div>
            <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
              {t.modalDesc}
            </p>

            <div className="form-field">
              <label>{t.modalProviderLabel}</label>
              <select
                value={provider}
                onChange={(e) => {
                  const nextProv = e.target.value as LLMProviderId;
                  setProvider(nextProv);
                  setModel(PROVIDER_MODELS[nextProv][0]);
                }}
              >
                <option value="gemini">Google Gemini (Recomendado / Gratuito)</option>
                <option value="openai">OpenAI (GPT-4o / GPT-4o-mini)</option>
                <option value="anthropic">Anthropic (Claude 3.5 / 3.7)</option>
                <option value="groq">Groq Cloud (Llama 3.3 70B — Gratuito/Rápido)</option>
                <option value="openrouter">OpenRouter (Multi-Model)</option>
              </select>
            </div>

            <div className="form-field">
              <label>Modelo</label>
              <select value={model} onChange={(e) => setModel(e.target.value)}>
                {PROVIDER_MODELS[provider].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label>API Key ({provider.toUpperCase()})</label>
              <input
                type="password"
                placeholder={
                  provider === 'gemini'
                    ? 'Cole sua chave AIzaSy... do Google AI Studio'
                    : 'Cole sua chave sk-... ou gsk_...'
                }
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                A chave fica salva apenas no seu navegador (localStorage) e é enviada
                por requisição via HTTPS.
              </span>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
                fontSize: '0.84rem',
                cursor: 'pointer',
                background: 'var(--bg-input)',
                padding: '0.6rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
              }}
            >
              <input
                type="checkbox"
                checked={enableResponseReview}
                onChange={(e) => setEnableResponseReview(e.target.checked)}
              />
              <span>
                <strong>🛡️ Ativar Revisão do Orquestrador na Resposta</strong>{' '}
                (verifica compliance CVM/SEC e fidelidade ao RAG antes de responder)
              </span>
            </label>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
                marginTop: '0.5rem',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                className="btn"
                onClick={() => setShowSettingsModal(false)}
              >
                {t.modalCloseBtn}
              </button>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    saveByokSettings('gemini', 'gemini-3.1-flash-lite', '');
                    setShowSettingsModal(false);
                  }}
                >
                  {t.modalClearBtn}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    saveByokSettings(provider, model, apiKey);
                    setShowSettingsModal(false);
                  }}
                >
                  {t.modalSaveBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
