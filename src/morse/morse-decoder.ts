/**
 * Morse decoder: press/release events → decoded text with adaptive timing,
 * undo, and control prosigns (erase, speak).
 * Pure functions and state; no imports, no side effects.
 *
 * Requirements: Req 1.5, 2.1, 2.3, 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 4.4, 5.1, 5.4,
 * 5.5, 5.6, 5.7, 6.3, 6.6, 7.1, 8.1, 8.2, 8.4, 8.5, 8.6, 9.1, 9.2, 10.1, 11.1, 11.2.
 */

import type { TimingProfile } from './profile';
import { defaultProfile } from './profile';
import {
  createAdaptiveTiming,
  getLetterGapThreshold,
  getWordGapThreshold,
  recordDot,
  recordDash,
  recordWithinLetterGap,
  recordBetweenLetterGap,
  classifyPress,
  type AdaptiveTiming,
} from './adaptive-timing';
import {
  decodeSequence,
  ERASE_PROSIGN,
  SPEAK_PROSIGN,
  UNKNOWN_PLACEHOLDER,
} from './morse-table';

// ============================================================================
// Event types
// ============================================================================

export interface DecoderEvent {
  symbol?: 'dot' | 'dash';
  letter?: string;
  space?: true;
  erase_symbol?: true;
  erase_letter?: true;
  erase_word?: true;
  speak?: true;
  ignored?: true;
}

// ============================================================================
// DecoderState
// ============================================================================

interface DecoderState {
  text: string;
  currentLetter: string;      // accumulated dot/dash sequence (e.g., '.-')
  pressed: boolean;
  lastReleaseTs: number | null;
  lastPressTs: number | null;
  consecutiveErase: boolean;  // tracks if the last commit was an erase prosign
  timing: AdaptiveTiming;
}

// ============================================================================
// MorseDecoder
// ============================================================================

export class MorseDecoder {
  private state: DecoderState;

  constructor(profile?: TimingProfile) {
    const p = profile || defaultProfile();
    this.state = {
      text: '',
      currentLetter: '',
      pressed: false,
      lastReleaseTs: null,
      lastPressTs: null,
      consecutiveErase: false,
      timing: createAdaptiveTiming(p),
    };
  }

  /**
   * Press event: measure gap, potentially commit the previous letter or space,
   * start tracking the new press.
   */
  press(ts: number): DecoderEvent[] {
    const events: DecoderEvent[] = [];

    // Guard: non-monotonic timestamp
    if (this.state.lastPressTs !== null && ts < this.state.lastPressTs) {
      events.push({ ignored: true });
      return events;
    }

    // Measure gap from last release
    if (this.state.lastReleaseTs !== null) {
      const gap = ts - this.state.lastReleaseTs;
      const letterThreshold = getLetterGapThreshold(this.state.timing);
      const wordThreshold = getWordGapThreshold(this.state.timing);

      if (gap < letterThreshold) {
        // Within-letter gap: continue the current letter and learn
        this.state.timing = recordWithinLetterGap(this.state.timing, gap);
      } else if (gap < wordThreshold) {
        // Between-letter gap: commit the current letter and learn
        const commitEvents = this.commitCurrentLetter();
        events.push(...commitEvents);
        this.state.timing = recordBetweenLetterGap(this.state.timing, gap);
      } else {
        // Between-word gap: commit letter, add space, do not learn
        const commitEvents = this.commitCurrentLetter();
        events.push(...commitEvents);
        if (this.state.text.length > 0 && !this.state.text.endsWith(' ')) {
          this.state.text += ' ';
          events.push({ space: true });
        }
      }
    }

    this.state.pressed = true;
    this.state.lastPressTs = ts;
    return events;
  }

  /**
   * Release event: measure press duration, classify as dot/dash or ignore as tremor.
   */
  release(ts: number): DecoderEvent[] {
    const events: DecoderEvent[] = [];

    // Guard: no preceding press
    if (!this.state.pressed || this.state.lastPressTs === null) {
      events.push({ ignored: true });
      return events;
    }

    // Guard: non-monotonic timestamp
    if (ts < this.state.lastPressTs) {
      events.push({ ignored: true });
      return events;
    }

    const duration = ts - this.state.lastPressTs;

    // Classify the press
    const classification = classifyPress(this.state.timing, duration);

    if (classification === 'ignored') {
      events.push({ ignored: true });
    } else if (classification === 'dot') {
      this.state.currentLetter += '.';
      this.state.timing = recordDot(this.state.timing, duration);
      events.push({ symbol: 'dot' });
    } else {
      // dash
      this.state.currentLetter += '-';
      this.state.timing = recordDash(this.state.timing, duration);
      events.push({ symbol: 'dash' });
    }

    this.state.pressed = false;
    this.state.lastReleaseTs = ts;
    return events;
  }

  /**
   * Tick: if enough time has passed since the last release, commit the current
   * letter if it's non-empty.
   */
  tick(ts: number): DecoderEvent[] {
    const events: DecoderEvent[] = [];

    // Guard: still pressed or no previous release or empty current letter
    if (this.state.pressed || this.state.lastReleaseTs === null || this.state.currentLetter.length === 0) {
      return events;
    }

    const gap = ts - this.state.lastReleaseTs;
    const letterThreshold = getLetterGapThreshold(this.state.timing);

    // Commit the letter if the gap exceeds the letter threshold
    if (gap >= letterThreshold) {
      const commitEvents = this.commitCurrentLetter();
      events.push(...commitEvents);
    }

    return events;
  }

  /**
   * Flush: commit the current letter if non-empty (no trailing space).
   */
  flush(): DecoderEvent[] {
    const events: DecoderEvent[] = [];

    if (this.state.currentLetter.length > 0) {
      const commitEvents = this.commitCurrentLetter();
      events.push(...commitEvents);
    }

    return events;
  }

  /**
   * Commit the current letter if non-empty.
   * Empty-letter guard: if currentLetter is empty, do nothing.
   * Handles prosigns (erase, speak) and regular characters.
   */
  private commitCurrentLetter(): DecoderEvent[] {
    const events: DecoderEvent[] = [];

    // Empty-letter guard: do not commit empty letters
    if (this.state.currentLetter.length === 0) {
      return events;
    }

    const sequence = this.state.currentLetter;

    // Check for control prosigns
    if (sequence === ERASE_PROSIGN) {
      // ........ (erase prosign)
      if (this.state.consecutiveErase) {
        // Second consecutive erase → delete word
        this.undoWord();
        events.push({ erase_word: true });
        this.state.consecutiveErase = false;
      } else {
        // First erase → delete letter
        this.undoLetter();
        events.push({ erase_letter: true });
        this.state.consecutiveErase = true;
      }
    } else if (sequence === SPEAK_PROSIGN) {
      // .-.- (speak prosign)
      events.push({ speak: true });
      this.state.consecutiveErase = false;
    } else {
      // Regular character: decode the sequence
      const char = decodeSequence(sequence) || UNKNOWN_PLACEHOLDER;
      this.state.text += char;
      events.push({ letter: char });
      this.state.consecutiveErase = false;
    }

    // Always clear the current letter after a real commit
    this.state.currentLetter = '';
    return events;
  }

  /**
   * Undo the last symbol (pop the last dot/dash from currentLetter if non-empty,
   * else remove the last committed character).
   */
  undoSymbol(): DecoderEvent[] {
    const events: DecoderEvent[] = [];

    if (this.state.currentLetter.length > 0) {
      // Partial letter: pop the last dot/dash
      this.state.currentLetter = this.state.currentLetter.slice(0, -1);
      events.push({ erase_symbol: true });
    } else if (this.state.text.length > 0) {
      // No partial letter: remove the last committed character
      this.state.text = this.state.text.slice(0, -1);
      events.push({ erase_symbol: true });
    }

    return events;
  }

  /**
   * Undo the last committed letter (strip trailing spaces, then remove the last character).
   */
  private undoLetter(): void {
    if (this.state.text.length === 0) {
      return;
    }

    // Strip trailing spaces first
    this.state.text = this.state.text.trimEnd();

    // Now remove the last character
    if (this.state.text.length > 0) {
      this.state.text = this.state.text.slice(0, -1);
    }
  }

  /**
   * Undo the last word (strip trailing spaces, then remove everything back to and
   * including the space before it; or clear all if no space).
   */
  private undoWord(): void {
    if (this.state.text.length === 0) {
      return;  // nothing to undo
    }

    // Strip trailing spaces
    let text = this.state.text.trimEnd();

    if (text.length === 0) {
      this.state.text = '';
      return;
    }

    // Find the last space
    const lastSpaceIdx = text.lastIndexOf(' ');
    if (lastSpaceIdx === -1) {
      // No space: clear all text
      this.state.text = '';
    } else {
      // Remove everything from the last space onwards (including the space)
      this.state.text = text.slice(0, lastSpaceIdx);
      // Note: we don't add back the space; we remove up to and including it
    }
  }

  /**
   * Get the current decoded text.
   */
  getText(): string {
    return this.state.text;
  }

  /**
   * Get the current learned timing profile.
   */
  getProfile(): TimingProfile {
    return {
      version: 1,
      dotAvg: this.state.timing.dotAvg,
      dashAvg: this.state.timing.dashAvg,
      withinLetterGapAvg: this.state.timing.withinLetterGapAvg,
      betweenLetterGapAvg: this.state.timing.betweenLetterGapAvg,
      dotSamples: this.state.timing.dotSamples,
      dashSamples: this.state.timing.dashSamples,
      withinLetterGapSamples: this.state.timing.withinLetterGapSamples,
      betweenLetterGapSamples: this.state.timing.betweenLetterGapSamples,
      minPressFraction: this.state.timing.minPressFraction,
      letterGapFloor: this.state.timing.letterGapFloor,
      wordGapFloor: this.state.timing.wordGapFloor,
    };
  }

  /**
   * Reset the timing to defaults while keeping the typed text.
   * Returns the new default profile.
   */
  resetTiming(): TimingProfile {
    const defaultProf = defaultProfile();
    this.state.timing = createAdaptiveTiming(defaultProf);
    return defaultProf;
  }
}
