/**
 * ProfileStore module: localStorage wrapper for timing profile persistence.
 * 
 * Requirements: Req 6 (profile storage), Req 7.1 (localStorage persistence).
 */

import type { TimingProfile } from '../morse/profile';
import { serializeProfile, deserializeProfile } from '../morse/profile';

const STORAGE_KEY = 'dot-dash-profile';

export interface ProfileStore {
  /**
   * Load the timing profile from storage.
   * @returns The loaded profile, or null if not found or invalid
   */
  loadProfile(): TimingProfile | null;
  
  /**
   * Save the timing profile to storage.
   * @param profile - The profile to save
   */
  saveProfile(profile: TimingProfile): void;
  
  /**
   * Reset the profile (remove from storage).
   */
  resetProfile(): void;
}

/**
 * Implementation of ProfileStore using localStorage.
 */
class LocalStorageProfileStore implements ProfileStore {
  private storage: Storage;
  
  constructor(storage: Storage = localStorage) {
    this.storage = storage;
  }
  
  loadProfile(): TimingProfile | null {
    try {
      const json = this.storage.getItem(STORAGE_KEY);
      if (json === null) {
        return null;
      }
      return deserializeProfile(json);
    } catch {
      return null;
    }
  }
  
  saveProfile(profile: TimingProfile): void {
    const json = serializeProfile(profile);
    this.storage.setItem(STORAGE_KEY, json);
  }
  
  resetProfile(): void {
    this.storage.removeItem(STORAGE_KEY);
  }
}

/**
 * Factory function to create a ProfileStore instance.
 * In production, this returns a real LocalStorageProfileStore.
 * In tests, a custom storage can be injected.
 */
export function createProfileStore(storage: Storage = localStorage): ProfileStore {
  return new LocalStorageProfileStore(storage);
}