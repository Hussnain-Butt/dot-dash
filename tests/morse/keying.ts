/**
 * Test helper: drives a decoder with ideal Morse timing.
 * Takes a Morse string such as ".- -..." where one space is a letter gap
 * and " / " (space-slash-space) is a word gap.
 */

import type { MorseDecoder, DecoderEvent } from '../../src/morse/morse-decoder';

export interface KeyingResult {
  events: DecoderEvent[];
  endTime: number;
}

/**
 * Drive a decoder with ideal Morse timing.
 * 
 * @param decoder - The decoder instance to drive
 * @param morseStr - Morse string such as ".- -..." where:
 *   - one space separates letters (letter gap = 3 units)
 *   - " / " (space-slash-space) is a word gap (7 units)
 *   - dots and dashes within a letter have 1-unit gaps between them
 * @param startTime - Starting timestamp (default 100 ms)
 * @param unit - Duration of one unit in ms (default 240 ms)
 * @returns Events and the end time
 */
export function keyMorse(
  decoder: MorseDecoder,
  morseStr: string,
  startTime = 100,
  unit = 240
): KeyingResult {
  const events: DecoderEvent[] = [];
  let time = startTime;

  // Split by " / " for word boundaries, then by space for letter boundaries
  const words = morseStr.split(' / ');

  for (let w = 0; w < words.length; w++) {
    const word = words[w];
    const letters = word.split(' ');

    for (let l = 0; l < letters.length; l++) {
      const letter = letters[l];

      // Within a letter, symbols are separated by 1-unit gaps
      for (let s = 0; s < letter.length; s++) {
        const symbol = letter[s];

        if (symbol === '.') {
          // Dot: 1 unit press
          events.push(...decoder.press(time));
          time += unit;
          events.push(...decoder.release(time));
        } else if (symbol === '-') {
          // Dash: 3 units press
          events.push(...decoder.press(time));
          time += 3 * unit;
          events.push(...decoder.release(time));
        }

        // Gap within letter: 1 unit (except after the last symbol)
        if (s < letter.length - 1) {
          time += unit;
        }
      }

      // Gap between letters: 3 units (except after the last letter of the word)
      if (l < letters.length - 1) {
        time += 3 * unit;
      }
    }

    // Gap between words: 7 units (except after the last word)
    if (w < words.length - 1) {
      time += 7 * unit;
    }
  }

  // Tick after the last symbol to commit the final letter
  time += 3 * unit; // letter gap duration
  events.push(...decoder.tick(time));

  return { events, endTime: time };
}
