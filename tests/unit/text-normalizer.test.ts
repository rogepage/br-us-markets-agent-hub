import { describe, expect, it } from 'vitest';
import {
  getFeedbackType,
  isFeedbackEmoji,
  isGratitudeMessage,
  isThreadExpired,
  normalizeText,
  removeSkinToneModifiers,
} from '../../src/domain/value-objects/text-normalizer';

describe('TextNormalizer & Emoji Feedback (Evolved from cross-service utils.py)', () => {
  it('normalizes accents and case properly', () => {
    expect(normalizeText('  Operação de Ações e Opções na B3! ')).toBe(
      'operacao de acoes e opcoes na b3'
    );
  });

  it('removes skin tone modifiers from feedback emojis', () => {
    expect(removeSkinToneModifiers('👍🏻')).toBe('👍');
    expect(removeSkinToneModifiers('👍🏽')).toBe('👍');
    expect(removeSkinToneModifiers('👎🏿')).toBe('👎');
    expect(isFeedbackEmoji('👍🏽')).toBe(true);
    expect(isFeedbackEmoji('👎🏻')).toBe(true);
    expect(getFeedbackType('👍🏽')).toBe('positivo');
    expect(getFeedbackType('👎🏿')).toBe('negativo');
  });

  it('detects gratitude messages in PT, EN, and ES', () => {
    expect(isGratitudeMessage('Obrigado!')).toBe(true);
    expect(isGratitudeMessage('valeu')).toBe(true);
    expect(isGratitudeMessage('Thank you!')).toBe(true);
    expect(isGratitudeMessage('Muchas gracias!')).toBe(true);
    expect(isGratitudeMessage('Como comprar PETR4?')).toBe(false);
  });

  it('evaluates thread TTL expiration deterministically', () => {
    const t0 = new Date('2026-11-30T15:00:00.000Z');
    const t10 = new Date('2026-11-30T15:10:00.000Z');
    const t16 = new Date('2026-11-30T15:16:00.000Z');

    expect(isThreadExpired(t0, t10, 15)).toBe(false);
    expect(isThreadExpired(t0, t16, 15)).toBe(true);
  });
});
