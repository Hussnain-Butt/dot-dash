import { describe, it, expect } from 'vitest';
import {
  ERASE_PROSIGN,
  SPEAK_PROSIGN,
  decodeSequence,
  encodeChar,
} from '../../src/morse/morse-table';

describe('morse-table', () => {
  describe('decodeSequence', () => {
    it('decodes all letters A–Z', () => {
      const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      for (const char of letters) {
        const code = encodeChar(char);
        expect(code).toBeDefined();
        expect(decodeSequence(code!)).toBe(char);
      }
    });

    it('decodes all digits 0–9', () => {
      const digits = '0123456789';
      for (const char of digits) {
        const code = encodeChar(char);
        expect(code).toBeDefined();
        expect(decodeSequence(code!)).toBe(char);
      }
    });

    it('decodes all punctuation marks', () => {
      const punctuation = '.,-?\'!/()\&:;=+-_"@';
      for (const char of punctuation) {
        const code = encodeChar(char);
        expect(code).toBeDefined();
        expect(decodeSequence(code!)).toBe(char);
      }
    });

    it('returns null for unknown sequences', () => {
      expect(decodeSequence('.......')).toBeNull();  // 7 dots, not a valid char
      expect(decodeSequence('----')).toBeNull();     // 4 dashes, not a valid char
      expect(decodeSequence('.-.-.-.-')).toBeNull(); // 8 chars, not in table
    });

    it('returns null for ERASE_PROSIGN (not a printable entry)', () => {
      expect(decodeSequence(ERASE_PROSIGN)).toBeNull();
    });

    it('returns null for SPEAK_PROSIGN (not a printable entry)', () => {
      expect(decodeSequence(SPEAK_PROSIGN)).toBeNull();
    });
  });

  describe('encodeChar', () => {
    it('encodes all letters A–Z', () => {
      const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      for (const char of letters) {
        const code = encodeChar(char);
        expect(code).toBeDefined();
        expect(/^[\.\-]+$/.test(code!)).toBe(true);
      }
    });

    it('encodes all digits 0–9', () => {
      const digits = '0123456789';
      for (const char of digits) {
        const code = encodeChar(char);
        expect(code).toBeDefined();
        expect(/^[\.\-]+$/.test(code!)).toBe(true);
      }
    });

    it('encodes all punctuation marks', () => {
      const punctuation = '.,-?\'!/()\&:;=+-_"@';
      for (const char of punctuation) {
        const code = encodeChar(char);
        expect(code).toBeDefined();
        expect(/^[\.\-]+$/.test(code!)).toBe(true);
      }
    });

    it('returns null for ERASE_PROSIGN (control, not printable)', () => {
      expect(encodeChar('\u{0008}')).toBeNull();  // backspace or other control
    });

    it('returns null for unknown characters', () => {
      expect(encodeChar('\n')).toBeNull();
      expect(encodeChar('\t')).toBeNull();
      expect(encodeChar('@+#')).toBeNull();
    });
  });

  describe('round-trip invariant', () => {
    it('every printable entry round-trips: char → code → char', () => {
      const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const digits = '0123456789';
      const punctuation = '.,-?\'!/()\&:;=+-_"@';
      const all = letters + digits + punctuation;

      for (const char of all) {
        const code = encodeChar(char);
        expect(code).toBeDefined();
        const decoded = decodeSequence(code!);
        expect(decoded).toBe(char);
      }
    });
  });

  describe('prosign exclusion', () => {
    it('ERASE_PROSIGN is excluded from the printable table', () => {
      expect(decodeSequence(ERASE_PROSIGN)).toBeNull();
    });

    it('SPEAK_PROSIGN is excluded from the printable table', () => {
      expect(decodeSequence(SPEAK_PROSIGN)).toBeNull();
    });

    it('both prosigns are defined as constants', () => {
      expect(ERASE_PROSIGN).toBe('........');
      expect(SPEAK_PROSIGN).toBe('.-.-');
    });
  });
});
