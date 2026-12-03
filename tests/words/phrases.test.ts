import { describe, it, expect } from 'vitest';
import { PHRASES, expandKeyword } from '../../src/words/phrases';
import { encodeChar } from '../../src/morse/morse-table';

describe('phrases', () => {
  describe('PHRASES array', () => {
    it('contains exactly 6 phrases', () => {
      expect(PHRASES).toHaveLength(6);
    });

    it('each phrase has keyword, morse, and fullText', () => {
      for (const phrase of PHRASES) {
        expect(phrase).toHaveProperty('keyword');
        expect(phrase).toHaveProperty('morse');
        expect(phrase).toHaveProperty('fullText');
      }
    });

    it('contains WATER phrase', () => {
      const water = PHRASES.find(p => p.keyword === 'WATER');
      expect(water).toBeDefined();
      expect(water?.fullText).toBe('I need water');
      expect(water?.morse).toBe('.-- .- - . .-.'); // W A T E R in Morse
    });

    it('contains PAIN phrase', () => {
      const pain = PHRASES.find(p => p.keyword === 'PAIN');
      expect(pain).toBeDefined();
      expect(pain?.fullText).toBe('I am in pain');
    });

    it('contains HELP phrase', () => {
      const help = PHRASES.find(p => p.keyword === 'HELP');
      expect(help).toBeDefined();
      expect(help?.fullText).toBe('Please call someone');
    });

    it('contains YES phrase', () => {
      const yes = PHRASES.find(p => p.keyword === 'YES');
      expect(yes).toBeDefined();
      expect(yes?.fullText).toBe('Yes');
    });

    it('contains NO phrase', () => {
      const no = PHRASES.find(p => p.keyword === 'NO');
      expect(no).toBeDefined();
      expect(no?.fullText).toBe('No');
    });

    it('contains THANKS phrase', () => {
      const thanks = PHRASES.find(p => p.keyword === 'THANKS');
      expect(thanks).toBeDefined();
      expect(thanks?.fullText).toBe('Thank you');
    });

    it('each morse string contains only dots, dashes, and spaces', () => {
      for (const phrase of PHRASES) {
        expect(phrase.morse).toMatch(/^[.\- ]+$/);
      }
    });

    it('every phrase code matches its keyword encoded from the Morse table', () => {
      for (const phrase of PHRASES) {
        const keyword = phrase.keyword;
        const encoded = keyword.split('').map(char => encodeChar(char)).join(' ');
        expect(phrase.morse).toBe(encoded);
      }
    });

    it('WATER encodes to .-- .- - . .-.', () => {
      const water = PHRASES.find(p => p.keyword === 'WATER');
      expect(water?.morse).toBe('.-- .- - . .-.');
    });

    it('YES encodes to -.-- . ...', () => {
      const yes = PHRASES.find(p => p.keyword === 'YES');
      expect(yes?.morse).toBe('-.-- . ...');
    });
  });

  describe('expandKeyword', () => {
    it('returns fullText for known keyword', () => {
      expect(expandKeyword('WATER')).toBe('I need water');
      expect(expandKeyword('PAIN')).toBe('I am in pain');
      expect(expandKeyword('HELP')).toBe('Please call someone');
      expect(expandKeyword('YES')).toBe('Yes');
      expect(expandKeyword('NO')).toBe('No');
      expect(expandKeyword('THANKS')).toBe('Thank you');
    });

    it('returns original text for unknown keyword', () => {
      expect(expandKeyword('UNKNOWN')).toBe('UNKNOWN');
      expect(expandKeyword('')).toBe('');
      expect(expandKeyword('hello')).toBe('hello');
    });

    it('is case-sensitive', () => {
      expect(expandKeyword('water')).toBe('water');
      expect(expandKeyword('Water')).toBe('Water');
      expect(expandKeyword('WATER')).toBe('I need water');
    });
  });
});