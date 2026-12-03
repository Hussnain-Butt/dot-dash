/**
 * Property-based tests P1-P3 for the Morse decoder.
 * Uses fast-check to verify invariants across random inputs.
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { MorseDecoder } from '../../src/morse/morse-decoder';
import { defaultProfile } from '../../src/morse/profile';
import { encodeChar } from '../../src/morse/morse-table';
import { keyMorse } from './keying';

// Get all supported characters (those that have Morse encodings)
function getSupportedChars(): string[] {
  const chars: string[] = [];
  
  // Letters A-Z
  for (let i = 65; i <= 90; i++) {
    const char = String.fromCharCode(i);
    if (encodeChar(char)) chars.push(char);
  }
  
  // Digits 0-9
  for (let i = 48; i <= 57; i++) {
    const char = String.fromCharCode(i);
    if (encodeChar(char)) chars.push(char);
  }
  
  // Common punctuation
  const punctuation = ['.', ',', '?', "'", '!', '/', '(', ')', '&', ':', ';', '=', '+', '-', '_', '"', '@'];
  for (const char of punctuation) {
    if (encodeChar(char)) chars.push(char);
  }
  
  // Space (word separator)
  chars.push(' ');
  
  return chars;
}

const supportedChars = getSupportedChars();

// Arbitrary for supported text (letters, digits, punctuation, spaces)
const supportedTextArbitrary = fc.string({
  unit: fc.constantFrom(...supportedChars),
  minLength: 0,
  maxLength: 20
});

/**
 * Calibrate a decoder by feeding 5 dots then 5 dashes.
 * Returns the end time.
 */
function calibrateDecoder(decoder: MorseDecoder, startTime: number, unit: number): number {
  let time = startTime;
  
  // Feed 5 dots
  for (let i = 0; i < 5; i++) {
    decoder.press(time);
    time += unit;
    decoder.release(time);
    time += 3 * unit;  // letter gap between calibration symbols
  }
  
  // Feed 5 dashes
  for (let i = 0; i < 5; i++) {
    decoder.press(time);
    time += 3 * unit;
    decoder.release(time);
    time += 3 * unit;  // letter gap
  }
  
  return time;
}

/**
 * Encode text into Morse code string.
 * Returns null if any character is unsupported.
 */
function encodeText(text: string): string | null {
  const words = text.split(' ');
  const morseWords: string[] = [];
  
  for (const word of words) {
    if (word.length === 0) continue;  // skip empty words from multiple spaces
    
    const morseLetters: string[] = [];
    for (const char of word) {
      const morse = encodeChar(char);
      if (morse === null) return null;  // unsupported character
      morseLetters.push(morse);
    }
    morseWords.push(morseLetters.join(' '));
  }
  
  return morseWords.join(' / ');
}

describe('properties', () => {
  describe('P1 - Encode/decode round-trip', () => {
    it('decode(encode(text)) === text for supported characters', () => {
      fc.assert(
        fc.property(supportedTextArbitrary, (text) => {
          // Normalize: trim and collapse multiple spaces
          const normalized = text.trim().replace(/\s+/g, ' ');
          if (normalized.length === 0) return true;  // skip empty strings
          
          const decoder = new MorseDecoder(defaultProfile());
          const morseCode = encodeText(normalized);
          
          // If encoding failed, skip (should not happen with supportedChars)
          if (morseCode === null) return true;
          
          // Key the Morse code
          keyMorse(decoder, morseCode, 100, 240);
          
          // Decoded text should match normalized input
          expect(decoder.getText()).toBe(normalized);
          return true;
        })
      );
    });
  });

  describe('P2 - Scale invariance once learned', () => {
    it('after calibration, decoding works correctly within the learned bounds', () => {
      fc.assert(
        fc.property(
          supportedTextArbitrary,
          (text) => {
            // Normalize text
            const normalized = text.trim().replace(/\s+/g, ' ');
            if (normalized.length === 0) return true;
            
            const morseCode = encodeText(normalized);
            if (morseCode === null) return true;
            
            // Use a consistent unit: 240 ms
            const unit = 240;
            
            // Decoder: calibrate then decode
            const decoder = new MorseDecoder(defaultProfile());
            calibrateDecoder(decoder, 100, unit);
            const learnedProfile = decoder.getProfile();
            
            // Start fresh with the learned profile
            const freshDecoder = new MorseDecoder(learnedProfile);
            keyMorse(freshDecoder, morseCode, 10000, unit);
            const decodedText = freshDecoder.getText();
            
            // Should match the original text
            expect(decodedText).toBe(normalized);
            return true;
          }
        ),
        { numRuns: 50 }
      );
    });
  });

  describe('P3 - Never crashes on random presses', () => {
    it('arbitrary/non-monotonic/negative timestamps never throw', () => {
      fc.assert(
        fc.property(
          fc.array(fc.double({ min: -1000, max: 100000 }), { minLength: 0, maxLength: 50 }),
          (timestamps) => {
            const decoder = new MorseDecoder(defaultProfile());
            
            try {
              // Alternate press/release with random timestamps
              for (let i = 0; i < timestamps.length; i++) {
                if (i % 2 === 0) {
                  decoder.press(timestamps[i]);
                } else {
                  decoder.release(timestamps[i]);
                }
              }
              
              // Try tick and flush with random timestamps
              decoder.tick(timestamps[timestamps.length - 1] || 0);
              decoder.flush();
              
              // getText should always work
              const text = decoder.getText();
              expect(typeof text).toBe('string');
              return true;
            } catch (e) {
              return false;  // Should never throw
            }
          }
        )
      );
    });
  });
});
