import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  TimingProfile,
  defaultProfile,
  serializeProfile,
  deserializeProfile,
} from '../../src/morse/profile';

describe('profile', () => {
  describe('defaultProfile', () => {
    it('returns all defaults with zero samples', () => {
      const p = defaultProfile();
      expect(p.version).toBe(1);
      expect(p.dotAvg).toBe(240);
      expect(p.dashAvg).toBe(720);
      expect(p.withinLetterGapAvg).toBe(240);
      expect(p.betweenLetterGapAvg).toBe(720);
      expect(p.dotSamples).toBe(0);
      expect(p.dashSamples).toBe(0);
      expect(p.withinLetterGapSamples).toBe(0);
      expect(p.betweenLetterGapSamples).toBe(0);
      expect(p.minPressFraction).toBe(0.25);
      expect(p.letterGapFloor).toBe(0);
      expect(p.wordGapFloor).toBe(0);
    });
  });

  describe('serialization', () => {
    it('serializes a valid profile to JSON string', () => {
      const p = defaultProfile();
      const json = serializeProfile(p);
      expect(typeof json).toBe('string');
      expect(json).toContain('"version"');
    });

    it('round-trips a valid profile: serialize then deserialize', () => {
      const original = defaultProfile();
      const json = serializeProfile(original);
      const restored = deserializeProfile(json);
      expect(restored).toEqual(original);
    });

    it('round-trips a modified profile', () => {
      const original: TimingProfile = {
        version: 1,
        dotAvg: 250,
        dashAvg: 750,
        withinLetterGapAvg: 260,
        betweenLetterGapAvg: 780,
        dotSamples: 10,
        dashSamples: 8,
        withinLetterGapSamples: 5,
        betweenLetterGapSamples: 3,
        minPressFraction: 0.3,
        letterGapFloor: 100,
        wordGapFloor: 500,
      };
      const json = serializeProfile(original);
      const restored = deserializeProfile(json);
      expect(restored).toEqual(original);
    });
  });

  describe('deserialization edge cases', () => {
    it('returns null for invalid JSON', () => {
      expect(deserializeProfile('not json')).toBeNull();
      expect(deserializeProfile('{')).toBeNull();
      expect(deserializeProfile('')).toBeNull();
    });

    it('returns null for unknown version', () => {
      const json = JSON.stringify({ ...defaultProfile(), version: 2 });
      expect(deserializeProfile(json)).toBeNull();
    });

    it('returns null for missing required fields', () => {
      const incomplete = JSON.stringify({ version: 1, dotAvg: 240 });
      expect(deserializeProfile(incomplete)).toBeNull();
    });

    it('returns null for NaN in numeric fields', () => {
      const p = defaultProfile();
      const badJson = serializeProfile(p).replace('"dotAvg":240', '"dotAvg":NaN');
      expect(deserializeProfile(badJson)).toBeNull();
    });

    it('returns null for Infinity (1e999) in numeric fields', () => {
      const obj = { ...defaultProfile(), dotAvg: 1e999 };
      const json = JSON.stringify(obj);
      expect(deserializeProfile(json)).toBeNull();
    });

    it('returns null for negative values in numeric fields', () => {
      const p = defaultProfile();
      const modified = { ...p, dotAvg: -100 };
      const json = serializeProfile(modified);
      expect(deserializeProfile(json)).toBeNull();
    });

    it('returns null for negative sample counts', () => {
      const p = defaultProfile();
      const modified = { ...p, dotSamples: -1 };
      const json = serializeProfile(modified);
      expect(deserializeProfile(json)).toBeNull();
    });

    it('returns null for invalid minPressFraction', () => {
      const p = defaultProfile();
      const modified = { ...p, minPressFraction: -0.1 };
      const json = serializeProfile(modified);
      expect(deserializeProfile(json)).toBeNull();
    });
  });

  describe('property: P12 — Profile round-trip', () => {
    it('every valid generated profile round-trips', () => {
      const profileGen = fc.record({
        version: fc.constant(1),
        dotAvg: fc.integer({ min: 1, max: 1000 }),
        dashAvg: fc.integer({ min: 1, max: 2000 }),
        withinLetterGapAvg: fc.integer({ min: 1, max: 1000 }),
        betweenLetterGapAvg: fc.integer({ min: 1, max: 2000 }),
        dotSamples: fc.integer({ min: 0, max: 100 }),
        dashSamples: fc.integer({ min: 0, max: 100 }),
        withinLetterGapSamples: fc.integer({ min: 0, max: 100 }),
        betweenLetterGapSamples: fc.integer({ min: 0, max: 100 }),
        minPressFraction: fc.float({
          min: Math.fround(0.001),
          max: Math.fround(1),
          noNaN: true,
        }),
        letterGapFloor: fc.integer({ min: 0, max: 1000 }),
        wordGapFloor: fc.integer({ min: 0, max: 2000 }),
      });

      fc.assert(
        fc.property(profileGen, (original: TimingProfile) => {
          const json = serializeProfile(original);
          const restored = deserializeProfile(json);
          expect(restored).toEqual(original);
        })
      );
    });

    it('returns null when NaN is present in numeric fields', () => {
      const obj = { ...defaultProfile(), dotAvg: NaN };
      const json = JSON.stringify(obj);
      expect(deserializeProfile(json)).toBeNull();
    });

    it('returns null when a field is corrupted', () => {
      const original = defaultProfile();
      const json = serializeProfile(original);
      
      // Corrupt one field: replace a valid number with an invalid one
      const corrupted = json.replace('"dotAvg":240', '"dotAvg":-100');
      expect(deserializeProfile(corrupted)).toBeNull();
    });

    it('corrupted/unknown-version data returns null', () => {
      fc.assert(
        fc.property(fc.anything(), (bad) => {
          const json = typeof bad === 'string' ? bad : JSON.stringify(bad);
          const result = deserializeProfile(json);
          // Either null or a valid TimingProfile
          if (result !== null) {
            expect(result.version).toBe(1);
            expect(typeof result.dotAvg).toBe('number');
            expect(result.dotAvg).toBeGreaterThanOrEqual(0);
          }
        })
      );
    });
  });
});
