/**
 * Morse table: International Morse code (dot/dash ↔ character).
 * Pure data + pure lookup; no imports, no side effects.
 *
 * Requirements: Req 5.1–5.7, design §5.
 */

export type Symbol = 'dot' | 'dash';

/** White square (U+25A1): placeholder for unknown sequences. Never spoken, undoable. */
export const UNKNOWN_PLACEHOLDER = '\u25A1';

/** Eight dots: control prosign for undo. Not a printable table entry. */
export const ERASE_PROSIGN = '........';

/** Dot-dash-dot-dash (.-.-): control prosign for speak. Not a printable table entry. */
export const SPEAK_PROSIGN = '.-.-';

/**
 * Morse code lookup: dot/dash string → character (letters, digits, punctuation).
 * Does not include the control prosigns ERASE_PROSIGN or SPEAK_PROSIGN.
 */
const MORSE_TABLE: Record<string, string> = {
  // Letters A–Z
  '.-': 'A',
  '-...': 'B',
  '-.-.': 'C',
  '-..': 'D',
  '.': 'E',
  '..-.': 'F',
  '--.': 'G',
  '....': 'H',
  '..': 'I',
  '.---': 'J',
  '-.-': 'K',
  '.-..': 'L',
  '--': 'M',
  '-.': 'N',
  '---': 'O',
  '.--.': 'P',
  '--.-': 'Q',
  '.-.': 'R',
  '...': 'S',
  '-': 'T',
  '..-': 'U',
  '...-': 'V',
  '.--': 'W',
  '-..-': 'X',
  '-.--': 'Y',
  '--..': 'Z',

  // Digits 0–9
  '-----': '0',
  '.----': '1',
  '..---': '2',
  '...--': '3',
  '....-': '4',
  '.....': '5',
  '-....': '6',
  '--...': '7',
  '---..': '8',
  '----.': '9',

  // Punctuation
  '.-.-.-': '.',    // period
  '--..--': ',',    // comma
  '..--..': '?',    // question mark
  '.----.': "'",    // apostrophe
  '-.-.--': '!',    // exclamation mark
  '-..-.': '/',     // slash
  '-.--.': '(',     // open paren
  '-.--.-': ')',    // close paren
  '.-...': '&',     // ampersand
  '---...': ':',    // colon
  '-.-.-.': ';',    // semicolon
  '-...-': '=',     // equals
  '.-.-.': '+',     // plus
  '-....-': '-',    // minus/hyphen
  '..--.-': '_',    // underscore
  '.-..-.': '"',    // quotation mark
  '.--.-.': '@',    // at sign
};

/**
 * Reverse lookup: character → dot/dash string.
 * Built once from MORSE_TABLE for quick lookup.
 */
const REVERSE_TABLE: Record<string, string> = Object.entries(MORSE_TABLE).reduce(
  (acc, [code, char]) => {
    acc[char] = code;
    return acc;
  },
  {} as Record<string, string>
);

/**
 * Decode a dot/dash sequence into a character.
 *
 * @param seq Dot/dash string (e.g., '.-' for 'A', '....' for 'H')
 * @returns The character, or null if unknown (the caller maps null → □).
 *
 * Note: ERASE_PROSIGN and SPEAK_PROSIGN are not in the table and return null.
 */
export function decodeSequence(seq: string): string | null {
  return MORSE_TABLE[seq] ?? null;
}

/**
 * Encode a character into a dot/dash sequence.
 *
 * @param char The character to encode.
 * @returns The dot/dash string, or null if unknown.
 *
 * Note: Does not encode the control prosigns; they are not printable.
 */
export function encodeChar(char: string): string | null {
  return REVERSE_TABLE[char] ?? null;
}
