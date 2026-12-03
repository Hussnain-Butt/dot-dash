import { describe, it, expect } from 'vitest';
import {
  ERASE_PROSIGN,
  SPEAK_PROSIGN,
  decodeSequence,
  encodeChar,
} from '../../src/morse/morse-table';

describe('morse-table', () => {
  describe('literal char-to-code mappings', () => {
    it('all 26 letters map to their correct codes', () => {
      const letterCodes: Record<string, string> = {
        'A': '.-',    'B': '-...',  'C': '-.-.',  'D': '-..',   'E': '.',
        'F': '..-.',  'G': '--.',   'H': '....',  'I': '..',    'J': '.---',
        'K': '-.-',   'L': '.-..',  'M': '--',    'N': '-.',    'O': '---',
        'P': '.--.',  'Q': '--.-',  'R': '.-.',   'S': '...',   'T': '-',
        'U': '..-',   'V': '...-',  'W': '.--',   'X': '-..-',  'Y': '-.--',
        'Z': '--..',
      };
      for (const [char, expectedCode] of Object.entries(letterCodes)) {
        expect(encodeChar(char)).toBe(expectedCode);
        expect(decodeSequence(expectedCode)).toBe(char);
      }
    });

    it('all 10 digits map to their correct codes', () => {
      const digitCodes: Record<string, string> = {
        '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
        '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
      };
      for (const [char, expectedCode] of Object.entries(digitCodes)) {
        expect(encodeChar(char)).toBe(expectedCode);
        expect(decodeSequence(expectedCode)).toBe(char);
      }
    });

    it('all punctuation marks map to their correct codes', () => {
      const punctCodes: Record<string, string> = {
        '.': '.-.-.-',  ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', 
        '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...',
        ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-',
        '"': '.-..-.', '@': '.--.-.', 
      };
      for (const [char, expectedCode] of Object.entries(punctCodes)) {
        expect(encodeChar(char)).toBe(expectedCode);
        expect(decodeSequence(expectedCode)).toBe(char);
      }
    });
  });

  describe('table size and reserved prosigns', () => {
    it('table contains exactly 26 + 10 + 17 = 53 entries', () => {
      // Count table entries
      let count = 0;
      for (const _ of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') count++;
      for (const _ of '0123456789') count++;
      for (const _ of ".,?'!/()&:;=+-_\"@") count++;
      expect(count).toBe(53);
      
      // Verify by encoding all and counting unique codes
      const codes = new Set<string>();
      for (const char of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?'!/()&:;=+-_\"@") {
        const code = encodeChar(char);
        expect(code).toBeDefined();
        codes.add(code!);
      }
      expect(codes.size).toBe(53);
    });

    it('no code in the table equals ERASE_PROSIGN (........)', () => {
      const allChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?'!/()&:;=+-_\"@";
      for (const char of allChars) {
        expect(encodeChar(char)).not.toBe(ERASE_PROSIGN);
      }
    });

    it('no code in the table equals SPEAK_PROSIGN (.-.-)', () => {
      const allChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?'!/()&:;=+-_\"@";
      for (const char of allChars) {
        expect(encodeChar(char)).not.toBe(SPEAK_PROSIGN);
      }
    });
  });

  describe('decodeSequence', () => {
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
    it('returns null for unknown characters', () => {
      expect(encodeChar('\n')).toBeNull();
      expect(encodeChar('\t')).toBeNull();
      expect(encodeChar('#')).toBeNull();
      expect(encodeChar('*')).toBeNull();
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

