/**
 * Serializable timing profile: learned dot/dash/gap averages and sample counts.
 * Pure; no localStorage or side effects.
 *
 * Requirements: Req 6.6, 6.7, 7.1; design §2/§7.
 */

/**
 * The learned timing profile that can be saved/restored.
 * Stores learned EWMA averages, sample counts, tremor fraction, and pause floors.
 * Thresholds are derived at runtime from these values + hard-coded defaults.
 */
export interface TimingProfile {
  version: 1;                       // profile format version
  dotAvg: number;                   // EWMA of classified dot durations (ms)
  dashAvg: number;                  // EWMA of classified dash durations (ms)
  withinLetterGapAvg: number;       // EWMA of within-letter gaps (ms)
  betweenLetterGapAvg: number;      // EWMA of between-letter gaps (ms)
  dotSamples: number;               // cumulative dot samples
  dashSamples: number;              // cumulative dash samples
  withinLetterGapSamples: number;   // cumulative within-letter gap samples
  betweenLetterGapSamples: number;  // cumulative between-letter gap samples
  minPressFraction: number;         // tremor filter as a fraction of dotAvg (default 0.25)
  letterGapFloor: number;           // user/carer-set minimum letter-gap threshold (ms, default 0)
  wordGapFloor: number;             // user/carer-set minimum word-gap threshold (ms, default 0)
}

/**
 * Returns a fresh profile with all defaults and zero samples.
 * Used as the starting point for new users (Req 7.1) and as the fallback
 * if deserialization fails.
 */
export function defaultProfile(): TimingProfile {
  return {
    version: 1,
    dotAvg: 240,                // 1 unit × 240 ms/unit
    dashAvg: 720,               // 3 units × 240 ms/unit
    withinLetterGapAvg: 240,    // 1 unit × 240 ms/unit
    betweenLetterGapAvg: 720,   // 3 units × 240 ms/unit
    dotSamples: 0,
    dashSamples: 0,
    withinLetterGapSamples: 0,
    betweenLetterGapSamples: 0,
    minPressFraction: 0.25,
    letterGapFloor: 0,
    wordGapFloor: 0,
  };
}

/**
 * Serialize a profile to JSON.
 *
 * @param p The profile to serialize.
 * @returns JSON string representation.
 */
export function serializeProfile(p: TimingProfile): string {
  return JSON.stringify(p);
}

/**
 * Deserialize a profile from JSON.
 * Returns null for:
 *   - Invalid JSON
 *   - Unknown version
 *   - Any missing or invalid numeric field (NaN, negative, or missing entirely)
 *
 * This is strict validation: a profile with any invalid field yields null,
 * forcing the caller to use defaultProfile() instead (Req 6.6, step (c)).
 *
 * @param json JSON string.
 * @returns The parsed profile, or null if invalid.
 */
export function deserializeProfile(json: string): TimingProfile | null {
  try {
    const obj = JSON.parse(json);

    // Type guard: check shape and version
    if (typeof obj !== 'object' || obj === null) {
      return null;
    }

    if (obj.version !== 1) {
      return null;
    }

    // Validate every required field: must be a finite non-negative number, present.
    const requiredNumbers = [
      'dotAvg',
      'dashAvg',
      'withinLetterGapAvg',
      'betweenLetterGapAvg',
      'minPressFraction',
      'letterGapFloor',
      'wordGapFloor',
    ];
    for (const field of requiredNumbers) {
      const val = obj[field];
      if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
        return null;
      }
    }

    // Validate sample counts: must be non-negative integers.
    const sampleFields = [
      'dotSamples',
      'dashSamples',
      'withinLetterGapSamples',
      'betweenLetterGapSamples',
    ];
    for (const field of sampleFields) {
      const val = obj[field];
      if (typeof val !== 'number' || isNaN(val) || val < 0 || !Number.isInteger(val)) {
        return null;
      }
    }

    // All fields valid; construct and return the profile.
    const profile: TimingProfile = {
      version: 1,
      dotAvg: obj.dotAvg,
      dashAvg: obj.dashAvg,
      withinLetterGapAvg: obj.withinLetterGapAvg,
      betweenLetterGapAvg: obj.betweenLetterGapAvg,
      dotSamples: obj.dotSamples,
      dashSamples: obj.dashSamples,
      withinLetterGapSamples: obj.withinLetterGapSamples,
      betweenLetterGapSamples: obj.betweenLetterGapSamples,
      minPressFraction: obj.minPressFraction,
      letterGapFloor: obj.letterGapFloor,
      wordGapFloor: obj.wordGapFloor,
    };

    return profile;
  } catch {
    // Any error during parse or validation: return null.
    return null;
  }
}
