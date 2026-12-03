/**
 * Speaker module: Web Speech API wrapper for speech output.
 * 
 * Requirements: Req 3 (speech output, keyword match, voice, fallback).
 */

export interface Speaker {
  /**
   * Speak the given text aloud.
   * @param text - The text to speak
   * @returns A promise that resolves when speaking completes
   */
  speak(text: string): Promise<void>;
  
  /**
   * Load available voices from the browser.
   * @returns A promise that resolves when voices are loaded
   */
  loadVoices(): Promise<void>;
  
  /**
   * Check if speech synthesis is available and has voices.
   * @returns true if at least one voice is available
   */
  hasVoice(): boolean;
}

/**
 * Implementation of Speaker using the Web Speech API.
 */
class SpeechSpeaker implements Speaker {
  private voices: SpeechSynthesisVoice[] = [];
  private voicesLoaded = false;
  
  constructor() {
    // Try to load voices immediately if available
    this.tryLoadVoices();
  }
  
  private tryLoadVoices(): void {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      return;
    }
    
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      this.voices = voices;
      this.voicesLoaded = true;
    } else {
      // Voices might not be loaded yet, set up listener
      window.speechSynthesis.onvoiceschanged = () => {
        this.voices = window.speechSynthesis.getVoices();
        this.voicesLoaded = true;
      };
    }
  }
  
  async loadVoices(): Promise<void> {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      return;
    }
    
    // If voices are already loaded, we're done
    if (this.voicesLoaded && this.voices.length > 0) {
      return;
    }
    
    // Try to get voices
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      this.voices = voices;
      this.voicesLoaded = true;
      return;
    }
    
    // If no voices yet, wait for the voiceschanged event
    return new Promise<void>((resolve) => {
      const onVoicesChanged = () => {
        this.voices = window.speechSynthesis.getVoices();
        this.voicesLoaded = true;
        window.speechSynthesis.onvoiceschanged = null;
        resolve();
      };
      
      window.speechSynthesis.onvoiceschanged = onVoicesChanged;
      
      // Fallback timeout in case the event never fires
      setTimeout(() => {
        if (!this.voicesLoaded) {
          window.speechSynthesis.onvoiceschanged = null;
          // Still resolve - we'll use whatever voices we have or default
          this.voicesLoaded = true;
          resolve();
        }
      }, 1000);
    });
  }
  
  hasVoice(): boolean {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      return false;
    }
    return this.voices.length > 0;
  }
  
  async speak(text: string): Promise<void> {
    if (!text || text.trim() === '') {
      return;
    }
    
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      console.warn('Speech synthesis not available');
      return;
    }
    
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();
    
    return new Promise((resolve, reject) => {
      const utterance = new SpeechSynthesisUtterance(text);
      
      // Try to use a local English voice if available
      const englishVoice = this.voices.find(v => 
        v.lang.startsWith('en') && v.localService
      );
      if (englishVoice) {
        utterance.voice = englishVoice;
      } else if (this.voices.length > 0) {
        // Fall back to any available English voice
        const anyEnglishVoice = this.voices.find(v => v.lang.startsWith('en'));
        if (anyEnglishVoice) {
          utterance.voice = anyEnglishVoice;
        }
      }
      
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.volume = 1;
      
      utterance.onend = () => {
        resolve();
      };
      
      utterance.onerror = (event) => {
        // Don't reject on 'interrupted' or 'canceled' errors
        if (event.error === 'interrupted' || event.error === 'canceled') {
          resolve();
        } else {
          reject(new Error(`Speech error: ${event.error}`));
        }
      };
      
      window.speechSynthesis.speak(utterance);
    });
  }
}

/**
 * Factory function to create a Speaker instance.
 * In production, this returns a real SpeechSpeaker.
 * In tests, this can be replaced with a mock.
 */
export function createSpeaker(): Speaker {
  return new SpeechSpeaker();
}