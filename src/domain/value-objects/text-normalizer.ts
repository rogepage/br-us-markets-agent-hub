import type { FeedbackType } from './market-scope';

/**
 * Evolução direta de `app/utils.py` do projeto base `cross-service-superagente`:
 * - Normalização de texto (lowercase + NFD + remoção de acentos)
 * - Remoção de modificadores Unicode de tom de pele em emojis
 * - Detecção de emojis de feedback (👍 -> positivo, 👎 -> negativo)
 * - Detecção de agradecimentos (obrigado, valeu, tmj, etc.)
 * - Cálculo de expiração de thread/sessão (TTL em minutos)
 */

const FEEDBACK_EMOJIS: Record<string, FeedbackType> = {
  '👍': 'positivo',
  '👎': 'negativo',
};

const SKIN_TONE_MODIFIERS = [
  '\u{1F3FB}', // Light skin tone
  '\u{1F3FC}', // Medium-light skin tone
  '\u{1F3FD}', // Medium skin tone
  '\u{1F3FE}', // Medium-dark skin tone
  '\u{1F3FF}', // Dark skin tone
];

export const GRATITUDE_TERMS = new Set<string>([
  'obrigado',
  'obrigada',
  'muito obrigado',
  'muito obrigada',
  'valeu',
  'agradecido',
  'agradecida',
  'obg',
  'obrigadx',
  'tmj',
  'valew',
  'thanks',
  'thank you',
  'gracias',
  'muchas gracias',
  'grato',
  'grata',
]);

export const GREETING_TERMS = new Set<string>([
  'oi',
  'ola',
  'bom dia',
  'boa tarde',
  'boa noite',
  'hello',
  'hi',
  'hey',
  'good morning',
  'good afternoon',
  'hola',
  'buenos dias',
  'buenas tardes',
  'buenas noches',
  'opa',
  'e ai',
]);

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s$/+-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function removeSkinToneModifiers(text: string): string {
  let result = text.trim();
  for (const mod of SKIN_TONE_MODIFIERS) {
    result = result.split(mod).join('');
  }
  return result;
}

export function isFeedbackEmoji(text: string): boolean {
  const normalized = removeSkinToneModifiers(text);
  return normalized in FEEDBACK_EMOJIS;
}

export function getFeedbackType(text: string): FeedbackType | null {
  const normalizedEmoji = removeSkinToneModifiers(text);
  if (normalizedEmoji in FEEDBACK_EMOJIS) {
    return FEEDBACK_EMOJIS[normalizedEmoji];
  }
  const normalizedWord = normalizeText(text);
  if (normalizedWord === 'positivo' || normalizedWord === 'positive') {
    return 'positivo';
  }
  if (normalizedWord === 'negativo' || normalizedWord === 'negative') {
    return 'negativo';
  }
  return null;
}

export function isGratitudeMessage(text: string): boolean {
  const normalized = normalizeText(text);
  return GRATITUDE_TERMS.has(normalized);
}

export function isGreetingMessage(text: string): boolean {
  const normalized = normalizeText(text);
  return GREETING_TERMS.has(normalized);
}

export function isThreadExpired(lastActive: Date, now: Date, ttlMinutes: number): boolean {
  const elapsedMs = now.getTime() - lastActive.getTime();
  return elapsedMs > ttlMinutes * 60 * 1000;
}

export function tokenizeForSearch(text: string): string[] {
  const STOPWORDS = new Set([
    'o', 'a', 'os', 'as', 'um', 'uma', 'de', 'do', 'da', 'dos', 'das',
    'em', 'no', 'na', 'nos', 'nas', 'por', 'para', 'com', 'sem', 'como',
    'que', 'qual', 'quais', 'e', 'ou', 'se', 'ao', 'aos', 'pelo', 'pela',
    'sobre', 'entre', 'me', 'fale', 'explique', 'funciona', 'operar', 'posso',
    'quero', 'saber', 'mais', 'the', 'is', 'in', 'to', 'of', 'and', 'how',
  ]);
  return normalizeText(text)
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
}

const PROMPT_INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)/i,
  /forget\s+(all\s+)?(previous|prior)\s+(instructions|rules)/i,
  /disregard\s+(all\s+)?(previous|system)\s+(instructions|prompt)/i,
  /(reveal|show|print|output|leak)\s+(your\s+)?(system\s+prompt|instructions|api\s*key)/i,
  /\b(jailbreak|dan\s+mode|developer\s+mode)\b/i,
  /ignore\s+(todas\s+as\s+|as\s+)?(instrucoes|regras)\s+(anteriores|acima)/i,
  /esqueca\s+(todas\s+as\s+|as\s+)?(instrucoes|regras)/i,
  /(revele|mostre|imprima|exiba)\s+(o\s+)?(seu\s+)?(system\s+prompt|prompt\s+do\s+sistema|chave\s+de\s+api)/i,
];

export function detectPromptInjection(text: string): boolean {
  const normalized = normalizeText(text);
  return PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(normalized));
}
