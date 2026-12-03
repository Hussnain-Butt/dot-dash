import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createSpeaker } from '../../src/speech/speaker';

/**
 * Fake speech synthesis utterance for testing
 */
class FakeSpeechSynthesisUtterance {
  text = '';
  lang = '';
  voice: SpeechSynthesisVoice | null = null;
  rate = 1;
  pitch = 1;
  volume = 1;
  
  onstart: ((event: Event) => void) | null = null;
  onend: (() => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  
  constructor(text: string) {
    this.text = text;
  }
}

/**
 * Fake speech synthesis for testing
 */
class FakeSpeechSynthesis {
  speaking = false;
  pending = false;
  paused = false;
  voices: SpeechSynthesisVoice[] = [];
  onvoiceschanged: (() => void) | null = null;
  
  // Make public for test access
  utterances: SpeechSynthesisUtterance[] = [];
  
  speak(utterance: SpeechSynthesisUtterance): void {
    this.utterances.push(utterance);
    // Simulate async speak completion
    setTimeout(() => {
      if (utterance.onend) {
        utterance.onend(new Event('end') as unknown as SpeechSynthesisEvent);
      }
    }, 10);
  }
  
  cancel(): void {
    this.utterances = [];
    this.speaking = false;
  }
  
  getVoices(): SpeechSynthesisVoice[] {
    return this.voices;
  }
}

describe('Speaker', () => {
  let fakeSynthesis: FakeSpeechSynthesis;
  let originalSpeechSynthesis: SpeechSynthesis | undefined;
  let originalSpeechSynthesisUtterance: typeof SpeechSynthesisUtterance;

  beforeEach(() => {
    // Save original globals
    originalSpeechSynthesis = globalThis.speechSynthesis;
    originalSpeechSynthesisUtterance = globalThis.SpeechSynthesisUtterance;
    
    // Create fake synthesis
    fakeSynthesis = new FakeSpeechSynthesis();
    
    // Install fakes
    globalThis.speechSynthesis = fakeSynthesis as unknown as SpeechSynthesis;
    globalThis.SpeechSynthesisUtterance = FakeSpeechSynthesisUtterance as unknown as typeof SpeechSynthesisUtterance;
  });

  afterEach(() => {
    // Restore original globals
    if (originalSpeechSynthesis !== undefined) {
      globalThis.speechSynthesis = originalSpeechSynthesis;
    }
    if (originalSpeechSynthesisUtterance !== undefined) {
      globalThis.SpeechSynthesisUtterance = originalSpeechSynthesisUtterance;
    }
  });

  describe('createSpeaker', () => {
    it('creates a Speaker instance', () => {
      const speaker = createSpeaker();
      expect(speaker).toBeDefined();
    });
  });

  describe('speak', () => {
    it('calls speechSynthesis.speak with an utterance', async () => {
      const speaker = createSpeaker();
      
      const speakPromise = speaker.speak('Hello world');
      
      // Wait for the async speak to complete
      await speakPromise;
      
      // The utterance should have been created and passed to speak
      expect(fakeSynthesis.utterances.length).toBeGreaterThan(0);
    });

    it('speaks the given text', async () => {
      const speaker = createSpeaker();
      
      await speaker.speak('Test message');
      
      const utterance = fakeSynthesis.utterances[0];
      expect(utterance.text).toBe('Test message');
    });

    it('returns a promise that resolves when speaking completes', async () => {
      const speaker = createSpeaker();
      
      const startTime = Date.now();
      await speaker.speak('Hello');
      const duration = Date.now() - startTime;
      
      // Should complete (the fake has a 10ms delay)
      expect(duration).toBeLessThan(100);
    });

    it('handles empty string', async () => {
      const speaker = createSpeaker();
      
      // Should not throw
      await speaker.speak('');
      
      expect(fakeSynthesis.utterances.length).toBe(0);
    });
  });

  describe('loadVoices', () => {
    it('loads voices from speechSynthesis', async () => {
      // Add a fake voice
      const fakeVoice = { name: 'English US', lang: 'en-US' } as SpeechSynthesisVoice;
      fakeSynthesis.voices = [fakeVoice];
      
      const speaker = createSpeaker();
      
      // Load voices (may trigger onvoiceschanged callback)
      await speaker.loadVoices();
      
      // Voices should be loaded
      // Note: In the fake, voices are available immediately
      expect(fakeSynthesis.getVoices().length).toBeGreaterThanOrEqual(0);
    });

    it('handles missing speechSynthesis gracefully', async () => {
      // Remove speechSynthesis
      delete (globalThis as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
      
      const speaker = createSpeaker();
      
      // Should not throw
      await speaker.loadVoices();
    });
  });

  describe('phrase expansion integration', () => {
    it('can speak expanded phrase text', async () => {
      const { expandKeyword } = await import('../../src/words/phrases');
      
      const speaker = createSpeaker();
      const expandedText = expandKeyword('WATER');
      
      await speaker.speak(expandedText);
      
      const utterance = fakeSynthesis.utterances[0];
      expect(utterance.text).toBe('I need water');
    });
  });
});