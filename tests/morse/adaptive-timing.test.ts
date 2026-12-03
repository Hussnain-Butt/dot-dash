import { describe, it, expect } from 'vitest';
import {
  createAdaptiveTiming,
  getDotDashThreshold,
  getLetterGapThreshold,
  getWordGapThreshold,
  getMinPressDuration,
  recordDot,
  recordDash,
  recordWithinLetterGap,
  recordBetweenLetterGap,
  classifyPress,
} from '../../src/morse/adaptive-timing';
import { defaultProfile } from '../../src/morse/profile';

describe('adaptive-timing', () => {
  describe('defaults', () => {
    it('reproduces the §4.1 threshold table exactly', () => {
      const timing = createAdaptiveTiming(defaultProfile());

      // Defaults: 240 ms/unit
      expect(getDotDashThreshold(timing)).toBe(480);    // (240 + 720) / 2
      expect(getLetterGapThreshold(timing)).toBe(480);  // (240 + 720) / 2
      expect(getWordGapThreshold(timing)).toBe(1200);   // (5/3) * 720
    });
  });

  describe('EWMA updates', () => {
    it('seeds the dot average on the first dot', () => {
      let timing = createAdaptiveTiming(defaultProfile());
      timing = recordDot(timing, 250);
      expect(timing.dotAvg).toBe(250);
    });

    it('updates the dot average with EWMA formula: α·new + (1−α)·old', () => {
      let timing = createAdaptiveTiming(defaultProfile());
      timing = recordDot(timing, 240);  // seed to 240
      timing = recordDot(timing, 250);  // should be 0.3 * 250 + 0.7 * 240 = 75 + 168 = 243
      expect(timing.dotAvg).toBeCloseTo(243, 1);
    });

    it('increments sample count on each dot', () => {
      let timing = createAdaptiveTiming(defaultProfile());
      expect(timing.dotSamples).toBe(0);
      timing = recordDot(timing, 240);
      expect(timing.dotSamples).toBe(1);
      timing = recordDot(timing, 250);
      expect(timing.dotSamples).toBe(2);
    });

    it('seeds and updates dash average independently', () => {
      let timing = createAdaptiveTiming(defaultProfile());
      timing = recordDash(timing, 720);  // seed
      expect(timing.dashAvg).toBe(720);
      timing = recordDash(timing, 750);  // 0.3 * 750 + 0.7 * 720 = 225 + 504 = 729
      expect(timing.dashAvg).toBeCloseTo(729, 1);
      expect(timing.dashSamples).toBe(2);
    });

    it('tracks gap EWMAs independently', () => {
      let timing = createAdaptiveTiming(defaultProfile());
      timing = recordWithinLetterGap(timing, 250);
      timing = recordBetweenLetterGap(timing, 750);
      expect(timing.withinLetterGapAvg).toBe(250);
      expect(timing.betweenLetterGapAvg).toBe(750);
    });
  });

  describe('default-blend fractions', () => {
    it('f = 0 (no data yet) uses pure defaults', () => {
      const timing = createAdaptiveTiming(defaultProfile());
      expect(getDotDashThreshold(timing)).toBe(480);  // pure defaults
    });

    it('with 5 dots and 5 dashes, f = 1 so threshold uses learned averages', () => {
      let timing = createAdaptiveTiming(defaultProfile());

      // Collect 5 dots at 300 ms (all same, so EWMA converges to 300)
      for (let i = 0; i < 5; i++) {
        timing = recordDot(timing, 300);
      }
      // Collect 5 dashes at 900 ms (all same, so EWMA converges to 900)
      for (let i = 0; i < 5; i++) {
        timing = recordDash(timing, 900);
      }

      // After 5 of each, f = 1
      // effDot = 300, effDash = 900
      // threshold = (300 + 900) / 2 = 600
      const threshold = getDotDashThreshold(timing);
      expect(threshold).toBeCloseTo(600, 8);
    });

    it('gap fraction g rises similarly', () => {
      let timing = createAdaptiveTiming(defaultProfile());

      // 5 within-letter gaps and 2 between-letter gaps (g limited by min=2)
      for (let i = 0; i < 5; i++) {
        timing = recordWithinLetterGap(timing, 250);
      }
      for (let i = 0; i < 2; i++) {
        timing = recordBetweenLetterGap(timing, 800);
      }

      // g = 2/5 = 0.4
      // effWithin = 0.6 * 240 + 0.4 * 250 = 144 + 100 = 244
      // effBetween = 0.6 * 720 + 0.4 * 800 = 432 + 320 = 752
      // letterThreshold = (244 + 752) / 2 = 498
      const letterThreshold = getLetterGapThreshold(timing);
      expect(letterThreshold).toBeCloseTo(498, 8);
    });
  });

  describe('pause floors', () => {
    it('letterGapFloor clamps the letter-gap threshold', () => {
      let timing = createAdaptiveTiming(defaultProfile());
      // With no data, g = 0, so thresholds are pure defaults
      // effWithin = 240, effBetween = 720, threshold = 480
      // Setting a floor of 300 should clamp to 480 (which is already ≥ 300)
      const unfloorThreshold = getLetterGapThreshold(timing);
      expect(unfloorThreshold).toBe(480);

      timing.letterGapFloor = 600;
      const floored = getLetterGapThreshold(timing);
      expect(floored).toBe(600);
      expect(floored).toBeGreaterThanOrEqual(timing.letterGapFloor);
    });

    it('wordGapFloor clamps the word-gap threshold', () => {
      let timing = createAdaptiveTiming(defaultProfile());
      // With no data, wordGap = (5/3) * 720 = 1200
      const unflooredWordGap = getWordGapThreshold(timing);
      expect(unflooredWordGap).toBe(1200);

      timing.wordGapFloor = 1500;
      const floored = getWordGapThreshold(timing);
      expect(floored).toBe(1500);
      expect(floored).toBeGreaterThanOrEqual(timing.wordGapFloor);
    });
  });

  describe('tremor filter', () => {
    it('with five 100ms dots and five 300ms dashes, minPressDuration is exactly 40', () => {
      let timing = createAdaptiveTiming(defaultProfile());
      // Record 5 dots at 100 ms
      for (let i = 0; i < 5; i++) {
        timing = recordDot(timing, 100);
      }
      // Record 5 dashes at 300 ms
      for (let i = 0; i < 5; i++) {
        timing = recordDash(timing, 300);
      }
      // After EWMA, dotAvg should converge toward 100
      // minPressDuration = max(40, 0.25 * dotAvg)
      // If dotAvg → 100, then 0.25 * 100 = 25
      // max(40, 25) = 40
      expect(getMinPressDuration(timing)).toBe(40);
    });

    it('respects the MIN_PRESS_FLOOR_MS of 40', () => {
      let timing = createAdaptiveTiming(defaultProfile());
      // With a user whose dots are very fast (100 ms)
      for (let i = 0; i < 5; i++) {
        timing = recordDot(timing, 100);
      }
      // min = max(40, 0.25 * 100) = max(40, 25) = 40 (floored)
      expect(getMinPressDuration(timing)).toBeGreaterThanOrEqual(40);
    });
  });

  describe('classifyPress', () => {
    it('classifies a clear dot (well below threshold) as dot', () => {
      const timing = createAdaptiveTiming(defaultProfile());
      // threshold = 480, dotAvg = 240, dashAvg = 720, span = 480
      // zoneHalfWidth = 0.15 * 480 = 72
      // zoneLo = 480 - 72 = 408
      // A press of 300 ms is well below 408 → dot
      expect(classifyPress(timing, 300)).toBe('dot');
    });

    it('classifies a clear dash (well above threshold) as dash', () => {
      const timing = createAdaptiveTiming(defaultProfile());
      // zoneHi = 480 + 72 = 552
      // A press of 650 ms is above 552 → dash
      expect(classifyPress(timing, 650)).toBe('dash');
    });

    it('classifies a sub-threshold press as ignored', () => {
      const timing = createAdaptiveTiming(defaultProfile());
      // minPressDuration = max(40, 0.25 * 240) = 60
      // A press of 30 ms is below 60 → ignored
      expect(classifyPress(timing, 30)).toBe('ignored');
    });

    it('applies majority bias inside the ambiguous band', () => {
      let timing = createAdaptiveTiming(defaultProfile());
      // Collect 10 dots and 2 dashes
      for (let i = 0; i < 10; i++) {
        timing = recordDot(timing, 240);
      }
      for (let i = 0; i < 2; i++) {
        timing = recordDash(timing, 720);
      }

      // Inside the ambiguous band, the majority (10 dots) wins
      // A press right at the threshold (480 ms) should be a dot
      expect(classifyPress(timing, 480)).toBe('dot');
    });

    it('with one dot and one dash, tie breaks inside the band [408, 552]', () => {
      let timing = createAdaptiveTiming(defaultProfile());
      // 1 dot and 1 dash (balanced)
      timing = recordDot(timing, 240);
      timing = recordDash(timing, 720);

      // Band is 408 to 552
      // Inside the band, tie breaks toward threshold
      // A press of 450 ms (below threshold 480) → dot
      expect(classifyPress(timing, 450)).toBe('dot');

      // A press of 500 ms (above threshold 480) → dash
      expect(classifyPress(timing, 500)).toBe('dash');

      // Test band edges: 407 and 408 (just outside/on)
      expect(classifyPress(timing, 407)).toBe('dot');
      expect(classifyPress(timing, 408)).toBe('dot');

      // Test band edges: 552 and 553 (on/just outside)
      expect(classifyPress(timing, 552)).toBe('dash');
      expect(classifyPress(timing, 553)).toBe('dash');
    });

    it('dash majority case at 480 with 1 dot and 1 dash, all inside band', () => {
      let timing = createAdaptiveTiming(defaultProfile());
      timing = recordDot(timing, 240);
      timing = recordDash(timing, 720);

      // At the exact threshold 480, with equal votes, tie breaks to dash (at or above threshold)
      expect(classifyPress(timing, 480)).toBe('dash');
    });
  });
});

