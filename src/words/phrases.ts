/**
 * Phrases module: six fixed quick phrases for urgent communication.
 * 
 * Requirements: Req 4 (phrase board).
 */

export interface Phrase {
  keyword: string;    // e.g., "WATER"
  morse: string;      // e.g., ".-- .- - . -."
  fullText: string;   // e.g., "I need water"
}

/**
 * Six fixed quick phrases for urgent communication.
 * These are pre-set phrases that can be quickly inserted into the message.
 */
export const PHRASES: Phrase[] = [
  {
    keyword: 'WATER',
    morse: '.-- .- - . -.',  // W A T E R
    fullText: 'I need water',
  },
  {
    keyword: 'PAIN',
    morse: '.--. .- .. -.',  // P A I N
    fullText: 'I am in pain',
  },
  {
    keyword: 'HELP',
    morse: '.... . .-.. .--.',  // H E L P
    fullText: 'Please call someone',
  },
  {
    keyword: 'YES',
    morse: '-.-- ...',  // Y E S
    fullText: 'Yes',
  },
  {
    keyword: 'NO',
    morse: '-. ---',  // N O
    fullText: 'No',
  },
  {
    keyword: 'THANKS',
    morse: '- .... .- -. -.- ...',  // T H A N K S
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