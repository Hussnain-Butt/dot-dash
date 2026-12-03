/**
 * Phrases module: six fixed quick phrases for urgent communication.
 * 
 * Requirements: Req 4 (phrase board).
 */

import { encodeChar } from '../morse/morse-table';

export interface Phrase {
  keyword: string;    // e.g., "WATER"
  morse: string;      // e.g., ".-- .- - . .-."
  fullText: string;   // e.g., "I need water"
}

/**
 * Encode a keyword to its Morse representation (letters joined by single spaces).
 * 
 * @param keyword - The keyword to encode (e.g., "WATER")
 * @returns The Morse code string (e.g., ".-- .- - . .-.")
 */
function encodeKeyword(keyword: string): string {
  return keyword.split('').map(char => encodeChar(char)).join(' ');
}

/**
 * Six fixed quick phrases for urgent communication.
 * These are pre-set phrases that can be quickly inserted into the message.
 * Morse codes are derived from keywords using the Morse table.
 */
export const PHRASES: Phrase[] = [
  {
    keyword: 'WATER',
    morse: encodeKeyword('WATER'),
    fullText: 'I need water',
  },
  {
    keyword: 'PAIN',
    morse: encodeKeyword('PAIN'),
    fullText: 'I am in pain',
  },
  {
    keyword: 'HELP',
    morse: encodeKeyword('HELP'),
    fullText: 'Please call someone',
  },
  {
    keyword: 'YES',
    morse: encodeKeyword('YES'),
    fullText: 'Yes',
  },
  {
    keyword: 'NO',
    morse: encodeKeyword('NO'),
    fullText: 'No',
  },
  {
    keyword: 'THANKS',
    morse: encodeKeyword('THANKS'),
    fullText: 'Thank you',
  },
];

/**
 * Expand a keyword to its full text.
 * If the keyword is not recognized, return the original text.
 * 
 * @param text - The text to expand (may be a keyword like "WATER")
 * @returns The expanded text
 */
export function expandKeyword(text: string): string {
  const phrase = PHRASES.find(p => p.keyword === text);
  if (phrase) {
    return phrase.fullText;
  }
  return text;
}