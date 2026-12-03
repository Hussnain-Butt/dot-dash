/**
 * Adaptive timing engine: learns the user's own dot, dash, and gap thresholds.
 * Pure functions and data; no imports, no side effects.
 *
 * Requirements: Req 2.1, 2.2, 2.3, 3.3, 4.2, 4.4, 6.1–6.5, 7.1–7.3, 10.1–10.2, 11.1–11.2.
 * Design: §4 (algorithm), §4.2 (constants), §4.3–4.8 (formulas).
 */

import type { TimingProfile } from './profile';

// ============================================================================
// Constants (design §4.2)
// ============================================================================

export const UNIT_MS_DEFAULT = 240;              // ms per unit at ~5 WPM
export const DEFAULT_DOT = 1 * UNIT_MS_DEFAULT;  // 240
export const DEFAULT_DASH = 3 * UNIT_MS_DEFAULT; // 720
export const DEFAULT_WITHIN_LETTER_GAP = 1 * UNIT_MS_DEFAULT;  // 240
export const DEFAULT_BETWEEN_LETTER_GAP = 3 * UNIT_MS_DEFAULT; // 720
export const DOT_DASH_EWMA_ALPHA = 0.3;
export const GAP_EWMA_ALPHA = 0.3;
export const CALIBRATION_TARGET = 5;    // fully learned after 5 dots and 5 dashes
export const MIN_PRESS_FRACTION = 0.25; // tremor filter
export const MIN_PRESS_FLOOR_MS = 40;   // hard floor for tremor filter

// ============================================================================
// AdaptiveTiming state type
// ============================================================================

/**
 * The adaptive timing engine state: learned EWMAs, sample counts, and pause floors.
 * All fields are mutable; pure functions return new instances after updates.
 */
export interface AdaptiveTiming {
  dotAvg: number;
  dashAvg: number;
  withinLetterGapAvg: number;
  betweenLetterGapAvg: number;
  dotSamples: number;
  dashSamples: number;
  withinLetterGapSamples: number;
  betweenLetterGapSamples: number;
  minPressFraction: number;
  letterGapFloor: number;
  wordGapFloor: number;
}

// ============================================================================
// Initialization
// ============================================================================

/**
 * Create a fresh AdaptiveTiming from a profile.
 * The profile contains learned averages and counts; this function copies them
 * into the state.
 */
export function createAdaptiveTiming(profile: TimingProfile): AdaptiveTiming {
  return {
    dotAvg: profile.dotAvg,
    dashAvg: profile.dashAvg,
    withinLetterGapAvg: profile.withinLetterGapAvg,
    betweenLetterGapAvg: profile.betweenLetterGapAvg,
    dotSamples: profile.dotSamples,
    dashSamples: profile.dashSamples,
    withinLetterGapSamples: profile.withinLetterGapSamples,
    betweenLetterGapSamples: profile.betweenLetterGapSamples,
    minPressFraction: profile.minPressFraction,
    letterGapFloor: profile.letterGapFloor,
    wordGapFloor: profile.wordGapFloor,
  };
}

// ============================================================================
// EWMA update functions (design §4.3)
// ============================================================================

/**
 * Update the dot EWMA: α·sample + (1−α)·avg (or seed on first sample).
 */
export function recordDot(timing: AdaptiveTiming, sample: number): AdaptiveTiming {
  const avg =
    timing.dotSamples === 0
      ? sample
      : DOT_DASH_EWMA_ALPHA * sample + (1 - DOT_DASH_EWMA_ALPHA) * timing.dotAvg;
  return { ...timing, dotAvg: avg, dotSamples: timing.dotSamples + 1 };
}

/**
 * Update the dash EWMA.
 */
export function recordDash(timing: AdaptiveTiming, sample: number): AdaptiveTiming {
  const avg =
    timing.dashSamples === 0
      ? sample
      : DOT_DASH_EWMA_ALPHA * sample + (1 - DOT_DASH_EWMA_ALPHA) * timing.dashAvg;
  return { ...timing, dashAvg: avg, dashSamples: timing.dashSamples + 1 };
}

/**
 * Update the within-letter gap EWMA.
 */
export function recordWithinLetterGap(timing: AdaptiveTiming, sample: number): AdaptiveTiming {
  const avg =
    timing.withinLetterGapSamples === 0
      ? sample
      : GAP_EWMA_ALPHA * sample + (1 - GAP_EWMA_ALPHA) * timing.withinLetterGapAvg;
  return {
    ...timing,
    withinLetterGapAvg: avg,
    withinLetterGapSamples: timing.withinLetterGapSamples + 1,
  };
}

/**
 * Update the between-letter gap EWMA.
 * Note: between-word gaps are excluded from learning (the caller decides).
 */
export function recordBetweenLetterGap(timing: AdaptiveTiming, sample: number): AdaptiveTiming {
  const avg =
    timing.betweenLetterGapSamples === 0
      ? sample
      : GAP_EWMA_ALPHA * sample + (1 - GAP_EWMA_ALPHA) * timing.betweenLetterGapAvg;
  return {
    ...timing,
    betweenLetterGapAvg: avg,
    betweenLetterGapSamples: timing.betweenLetterGapSamples + 1,
  };
}

// ============================================================================
// Threshold derivation (design §4.4–4.6)
// ============================================================================

/**
 * Compute the blend fraction f (0 → 1 as min(dotSamples, dashSamples) goes 0 → 5).
 * Used to blend from defaults to learned averages.
 */
function getBlendFraction(timing: AdaptiveTiming): number {
  const minSamples = Math.min(timing.dotSamples, timing.dashSamples);
  return Math.min(minSamples / CALIBRATION_TARGET, 1);
}

/**
 * Compute the gap blend fraction g (0 → 1 as min(withinLetterGapSamples, betweenLetterGapSamples) goes 0 → 5).
 */
function getGapBlendFraction(timing: AdaptiveTiming): number {
  const minSamples = Math.min(timing.withinLetterGapSamples, timing.betweenLetterGapSamples);
  return Math.min(minSamples / CALIBRATION_TARGET, 1);
}

/**
 * Get the effective (blended) dot average.
 */
function getEffectiveDotAvg(timing: AdaptiveTiming): number {
  const f = getBlendFraction(timing);
  return (1 - f) * DEFAULT_DOT + f * timing.dotAvg;
}

/**
 * Get the effective (blended) dash average.
 */
function getEffectiveDashAvg(timing: AdaptiveTiming): number {
  const f = getBlendFraction(timing);
  return (1 - f) * DEFAULT_DASH + f * timing.dashAvg;
}

/**
 * Get the effective (blended) within-letter gap average.
 */
function getEffectiveWithinLetterGap(timing: AdaptiveTiming): number {
  const g = getGapBlendFraction(timing);
  return (1 - g) * DEFAULT_WITHIN_LETTER_GAP + g * timing.withinLetterGapAvg;
}

/**
 * Get the effective (blended) between-letter gap average.
 */
function getEffectiveBetweenLetterGap(timing: AdaptiveTiming): number {
  const g = getGapBlendFraction(timing);
  return (1 - g) * DEFAULT_BETWEEN_LETTER_GAP + g * timing.betweenLetterGapAvg;
}

/**
 * Get the dot/dash classification threshold: midpoint between the two averages.
 */
export function getDotDashThreshold(timing: AdaptiveTiming): number {
  const effDot = getEffectiveDotAvg(timing);
  const effDash = getEffectiveDashAvg(timing);
  return (effDot + effDash) / 2;
}

/**
 * Get the letter-gap segmentation threshold: midpoint between within-letter and between-letter gaps,
 * clamped to letterGapFloor.
 */
export function getLetterGapThreshold(timing: AdaptiveTiming): number {
  const effWithin = getEffectiveWithinLetterGap(timing);
  const effBetween = getEffectiveBetweenLetterGap(timing);
  const threshold = (effWithin + effBetween) / 2;
  return Math.max(timing.letterGapFloor, threshold);
}

/**
 * Get the word-gap segmentation threshold: (5/3) × between-letter gap,
 * clamped to wordGapFloor.
 * This ratio is derived from the standard 3:7 between-letter:between-word units.
 */
export function getWordGapThreshold(timing: AdaptiveTiming): number {
  const effBetween = getEffectiveBetweenLetterGap(timing);
  const threshold = (5 / 3) * effBetween;
  return Math.max(timing.wordGapFloor, threshold);
}

/**
 * Get the minimum press duration for the tremor filter: max(40, 0.25 × effDotAvg).
 */
export function getMinPressDuration(timing: AdaptiveTiming): number {
  const effDot = getEffectiveDotAvg(timing);
  return Math.max(MIN_PRESS_FLOOR_MS, MIN_PRESS_FRACTION * effDot);
}

// ============================================================================
// Press classification with ambiguous-band majority bias (design §4.5)
// ============================================================================

export type ClassifyResult = 'dot' | 'dash' | 'ignored';

/**
 * Classify a press duration as dot, dash, or ignored (tremor).
 *
 * @param timing The adaptive timing state.
 * @param duration The press duration in milliseconds.
 * @returns 'dot', 'dash', or 'ignored'.
 */
export function classifyPress(timing: AdaptiveTiming, duration: number): ClassifyResult {
  // Filter sub-threshold presses as tremor
  const minDuration = getMinPressDuration(timing);
  if (duration < minDuration) {
    return 'ignored';
  }

  const threshold = getDotDashThreshold(timing);
  const effDot = getEffectiveDotAvg(timing);
  const effDash = getEffectiveDashAvg(timing);
  const span = Math.abs(effDash - effDot);
  const zoneHalfWidth = 0.15 * span;
  const zoneLo = threshold - zoneHalfWidth;
  const zoneHi = threshold + zoneHalfWidth;

  // Clear dot (below the band)
  if (duration < zoneLo) {
    return 'dot';
  }

  // Clear dash (above the band)
  if (duration > zoneHi) {
    return 'dash';
  }

  // Ambiguous band: apply majority bias (Req 2.3)
  if (timing.dotSamples > timing.dashSamples) {
    return 'dot';
  }
  if (timing.dashSamples > timing.dotSamples) {
    return 'dash';
  }

  // Tie: break toward the threshold
  return duration < threshold ? 'dot' : 'dash';
}
