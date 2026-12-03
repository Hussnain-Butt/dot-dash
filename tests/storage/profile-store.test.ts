import { describe, it, expect } from 'vitest';
import { createProfileStore } from '../../src/storage/profile-store';
import { defaultProfile } from '../../src/morse/profile';

/**
 * Fake localStorage for testing
 */
class FakeLocalStorage {
  private store: Map<string, string> = new Map();
  
  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }
  
  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
  
  removeItem(key: string): void {
    this.store.delete(key);
  }
  
  clear(): void {
    this.store.clear();
  }
  
  get length(): number {
    return this.store.size;
  }
  
  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }
}

describe('ProfileStore', () => {
  const STORAGE_KEY = 'dot-dash-profile';

  describe('createProfileStore', () => {
    it('creates a ProfileStore instance', () => {
      const fakeStorage = new FakeLocalStorage();
      const store = createProfileStore(fakeStorage as unknown as Storage);
      expect(store).toBeDefined();
    });
  });

  describe('loadProfile', () => {
    it('returns null when no profile is stored', () => {
      const fakeStorage = new FakeLocalStorage();
      const store = createProfileStore(fakeStorage as unknown as Storage);
      const profile = store.loadProfile();
      expect(profile).toBeNull();
    });

    it('returns null for invalid JSON', () => {
      const fakeStorage = new FakeLocalStorage();
      fakeStorage.setItem(STORAGE_KEY, 'not valid json');
      
      const store = createProfileStore(fakeStorage as unknown as Storage);
      const profile = store.loadProfile();
      expect(profile).toBeNull();
    });

    it('returns null for unknown version', () => {
      const fakeStorage = new FakeLocalStorage();
      const profile = defaultProfile();
      // Use a string to simulate unknown version to avoid TypeScript error
      const profileJson = JSON.stringify(profile).replace('"version":1', '"version":999');
      fakeStorage.setItem(STORAGE_KEY, profileJson);
      
      const store = createProfileStore(fakeStorage as unknown as Storage);
      const result = store.loadProfile();
      expect(result).toBeNull();
    });

    it('returns null for NaN values', () => {
      const fakeStorage = new FakeLocalStorage();
      const profile = defaultProfile();
      (profile as unknown as Record<string, unknown>).dotAvg = NaN;
      fakeStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      
      const store = createProfileStore(fakeStorage as unknown as Storage);
      const result = store.loadProfile();
      expect(result).toBeNull();
    });

    it('returns null for negative values', () => {
      const fakeStorage = new FakeLocalStorage();
      const profile = defaultProfile();
      profile.dotAvg = -100;
      fakeStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      
      const store = createProfileStore(fakeStorage as unknown as Storage);
      const result = store.loadProfile();
      expect(result).toBeNull();
    });

    it('returns the profile for valid stored data', () => {
      const fakeStorage = new FakeLocalStorage();
      const profile = defaultProfile();
      profile.dotAvg = 250;
      profile.dashAvg = 750;
      fakeStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
      
      const store = createProfileStore(fakeStorage as unknown as Storage);
      const result = store.loadProfile();
      
      expect(result).not.toBeNull();
      expect(result?.dotAvg).toBe(250);
      expect(result?.dashAvg).toBe(750);
      expect(result?.version).toBe(1);
    });
  });

  describe('saveProfile', () => {
    it('saves profile to localStorage', () => {
      const fakeStorage = new FakeLocalStorage();
      const store = createProfileStore(fakeStorage as unknown as Storage);
      const profile = defaultProfile();
      profile.dotAvg = 300;
      
      store.saveProfile(profile);
      
      const stored = fakeStorage.getItem(STORAGE_KEY);
      expect(stored).not.toBeNull();
      
      const parsed = JSON.parse(stored!);
      expect(parsed.dotAvg).toBe(300);
    });

    it('can round-trip a profile', () => {
      const fakeStorage = new FakeLocalStorage();
      const store = createProfileStore(fakeStorage as unknown as Storage);
      const original = defaultProfile();
      original.dotAvg = 280;
      original.dashAvg = 840;
      original.withinLetterGapAvg = 280;
      original.betweenLetterGapAvg = 840;
      original.dotSamples = 10;
      original.dashSamples = 10;
      original.withinLetterGapSamples = 5;
      original.betweenLetterGapSamples = 5;
      original.minPressFraction = 0.3;
      original.letterGapFloor = 50;
      original.wordGapFloor = 100;
      
      store.saveProfile(original);
      const loaded = store.loadProfile();
      
      expect(loaded).not.toBeNull();
      expect(loaded).toEqual(original);
    });
  });

  describe('resetProfile', () => {
    it('removes profile from localStorage', () => {
      const fakeStorage = new FakeLocalStorage();
      const store = createProfileStore(fakeStorage as unknown as Storage);
      const profile = defaultProfile();
      store.saveProfile(profile);
      
      // Verify it's saved
      expect(fakeStorage.getItem(STORAGE_KEY)).not.toBeNull();
      
      store.resetProfile();
      
      // Verify it's removed
      expect(fakeStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it('can reset then load returns null', () => {
      const fakeStorage = new FakeLocalStorage();
      const store = createProfileStore(fakeStorage as unknown as Storage);
      const profile = defaultProfile();
      store.saveProfile(profile);
      
      store.resetProfile();
      
      const loaded = store.loadProfile();
      expect(loaded).toBeNull();
    });
  });

  describe('injectable storage', () => {
    it('accepts custom storage in constructor', () => {
      const customStorage = new FakeLocalStorage();
      const store = createProfileStore(customStorage as unknown as Storage);
      
      // Save something
      const profile = defaultProfile();
      profile.dotAvg = 500;
      store.saveProfile(profile);
      
      // Should be in our custom storage
      expect(customStorage.getItem(STORAGE_KEY)).not.toBeNull();
    });
  });
});