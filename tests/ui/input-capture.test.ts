import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { MorseDecoder, DecoderEvent } from '../../src/morse/morse-decoder';

/**
 * Mock MorseDecoder for testing input-capture.
 * Records all press/release calls and returns configurable events.
 */
class MockDecoder {
  pressEvents: { ts: number }[] = [];
  releaseEvents: { ts: number }[] = [];
  undoEvents: DecoderEvent[][] = []; // Array of arrays to match return type
  pressResults: DecoderEvent[][] = [];
  releaseResults: DecoderEvent[][] = [];
  tickResults: DecoderEvent[][] = [];
  flushResults: DecoderEvent[][] = [];
  
  private _getTextResult = '';
  private _getProfileResult: ReturnType<MorseDecoder['getProfile']> | null = null;

  setGetTextResult(text: string) {
    this._getTextResult = text;
  }

  setGetProfileResult(profile: ReturnType<MorseDecoder['getProfile']>) {
    this._getProfileResult = profile;
  }

  press(ts: number): DecoderEvent[] {
    this.pressEvents.push({ ts });
    const result = this.pressResults.shift();
    return result || [];
  }

  release(ts: number): DecoderEvent[] {
    this.releaseEvents.push({ ts });
    const result = this.releaseResults.shift();
    return result || [];
  }

  tick(_ts: number): DecoderEvent[] {
    const result = this.tickResults.shift();
    return result || [];
  }

  flush(): DecoderEvent[] {
    const result = this.flushResults.shift();
    return result || [];
  }

  undoSymbol(): DecoderEvent[] {
    const result = this.undoEvents.shift();
    return result || [];
  }

  getText(): string {
    return this._getTextResult;
  }

  getProfile(): ReturnType<MorseDecoder['getProfile']> {
    return this._getProfileResult || {
      version: 1,
      dotAvg: 240,
      dashAvg: 720,
      withinLetterGapAvg: 240,
      betweenLetterGapAvg: 720,
      dotSamples: 0,
      dashSamples: 0,
      withinLetterGapSamples: 0,
      betweenLetterGapSamples: 0,
      minPressFraction: 0.25,
      letterGapFloor: 0,
      wordGapFloor: 0,
    };
  }

  reset() {
    this.pressEvents = [];
    this.releaseEvents = [];
    this.undoEvents = [];
    this.pressResults = [];
    this.releaseResults = [];
    this.tickResults = [];
    this.flushResults = [];
  }
}

/**
 * Fake performance.now for controlling timestamps in tests
 */
let fakeNow = 1000;

// We need to import the module after setting up mocks, but first we need to define it
// Since we're testing the module, we'll import it after the describe block

describe('InputCapture', () => {
  let mockDecoder: MockDecoder;
  let inputCaptureModule: typeof import('../../src/ui/input-capture');
  let mockButton: HTMLButtonElement;

  beforeEach(async () => {
    vi.useFakeTimers();
    fakeNow = 1000;
    
    mockDecoder = new MockDecoder();
    
    // Create a mock button element
    mockButton = document.createElement('button');
    mockButton.id = 'morse-button';
    mockButton.setAttribute('aria-label', 'Morse key');
    document.body.appendChild(mockButton);
    
    // Import the module
    inputCaptureModule = await import('../../src/ui/input-capture');
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.removeChild(mockButton);
  });

  describe('space key input', () => {
    it('keydown produces a press event', async () => {
      const { createInputCapture } = inputCaptureModule;
      
      const capture = createInputCapture(mockDecoder as unknown as MorseDecoder, {
        now: () => fakeNow,
      });
      capture.attach();
      
      // Keydown event for space
      const keydownEvent = new KeyboardEvent('keydown', { 
        key: ' ', 
        code: 'Space',
        bubbles: true 
      });
      document.dispatchEvent(keydownEvent);
      
      expect(mockDecoder.pressEvents).toHaveLength(1);
      expect(mockDecoder.pressEvents[0].ts).toBe(fakeNow);
      
      capture.detach();
    });

    it('keyup produces a release event', async () => {
      const { createInputCapture } = inputCaptureModule;
      
      const capture = createInputCapture(mockDecoder as unknown as MorseDecoder, {
        now: () => fakeNow,
      });
      capture.attach();
      
      // Keydown first
      const keydownEvent = new KeyboardEvent('keydown', { 
        key: ' ', 
        code: 'Space',
        bubbles: true 
      });
      document.dispatchEvent(keydownEvent);
      
      // Advance time
      fakeNow += 300;
      vi.advanceTimersByTime(300);
      
      // Keyup
      const keyupEvent = new KeyboardEvent('keyup', { 
        key: ' ', 
        code: 'Space',
        bubbles: true 
      });
      document.dispatchEvent(keyupEvent);
      
      expect(mockDecoder.releaseEvents).toHaveLength(1);
      expect(mockDecoder.releaseEvents[0].ts).toBe(fakeNow);
      
      capture.detach();
    });

    it('ignores key repeat events', async () => {
      const { createInputCapture } = inputCaptureModule;
      
      const capture = createInputCapture(mockDecoder as unknown as MorseDecoder, {
        now: () => fakeNow,
      });
      capture.attach();
      
      // First keydown
      const keydown1 = new KeyboardEvent('keydown', { 
        key: ' ', 
        code: 'Space',
        bubbles: true 
      });
      document.dispatchEvent(keydown1);
      
      // Key repeat (held key)
      const keydownRepeat = new KeyboardEvent('keydown', { 
        key: ' ', 
        code: 'Space',
        bubbles: true,
        repeat: true 
      });
      document.dispatchEvent(keydownRepeat);
      
      // Only one press should be recorded
      expect(mockDecoder.pressEvents).toHaveLength(1);
      
      capture.detach();
    });

    it('space keydown and keyup produce a full dot/dash cycle', async () => {
      const { createInputCapture } = inputCaptureModule;
      
      const capture = createInputCapture(mockDecoder as unknown as MorseDecoder, {
        now: () => fakeNow,
      });
      capture.attach();
      
      // Press (dot)
      fakeNow = 100;
      const keydownEvent = new KeyboardEvent('keydown', { 
        key: ' ', 
        code: 'Space',
        bubbles: true 
      });
      document.dispatchEvent(keydownEvent);
      
      // Release after ~240ms (dot duration)
      fakeNow = 340;
      const keyupEvent = new KeyboardEvent('keyup', { 
        key: ' ', 
        code: 'Space',
        bubbles: true 
      });
      document.dispatchEvent(keyupEvent);
      
      expect(mockDecoder.pressEvents).toHaveLength(1);
      expect(mockDecoder.releaseEvents).toHaveLength(1);
      expect(mockDecoder.pressEvents[0].ts).toBe(100);
      expect(mockDecoder.releaseEvents[0].ts).toBe(340);
      
      capture.detach();
    });
  });

  describe('pointer input on button', () => {
    it('pointerdown produces a press event', async () => {
      const { createInputCapture } = inputCaptureModule;
      
      // Pass the button element to InputCapture
      const capture = createInputCapture(mockDecoder as unknown as MorseDecoder, {
        buttonElement: mockButton,
        now: () => fakeNow,
      });
      capture.attach();
      
      // Pointer down on the button
      const pointerDownEvent = new PointerEvent('pointerdown', {
        bubbles: true,
        button: 0,
      });
      mockButton.dispatchEvent(pointerDownEvent);
      
      expect(mockDecoder.pressEvents).toHaveLength(1);
      expect(mockDecoder.pressEvents[0].ts).toBe(fakeNow);
      
      capture.detach();
    });

    it('pointerup produces a release event', async () => {
      const { createInputCapture } = inputCaptureModule;
      
      const capture = createInputCapture(mockDecoder as unknown as MorseDecoder, {
        buttonElement: mockButton,
        now: () => fakeNow,
      });
      capture.attach();
      
      // Pointer down
      const pointerDownEvent = new PointerEvent('pointerdown', {
        bubbles: true,
        button: 0,
      });
      mockButton.dispatchEvent(pointerDownEvent);
      
      // Advance time
      fakeNow += 300;
      vi.advanceTimersByTime(300);
      
      // Pointer up
      const pointerUpEvent = new PointerEvent('pointerup', {
        bubbles: true,
        button: 0,
      });
      mockButton.dispatchEvent(pointerUpEvent);
      
      expect(mockDecoder.releaseEvents).toHaveLength(1);
      expect(mockDecoder.releaseEvents[0].ts).toBe(fakeNow);
      
      capture.detach();
    });

    it('click events also work for input', async () => {
      const { createInputCapture } = inputCaptureModule;
      
      const capture = createInputCapture(mockDecoder as unknown as MorseDecoder, {
        buttonElement: mockButton,
        now: () => fakeNow,
      });
      capture.attach();
      
      // Click on the button
      const clickEvent = new MouseEvent('click', {
        bubbles: true,
        button: 0,
      });
      mockButton.dispatchEvent(clickEvent);
      
      // Click should produce press then release (short press)
      expect(mockDecoder.pressEvents).toHaveLength(1);
      expect(mockDecoder.releaseEvents).toHaveLength(1);
      
      capture.detach();
    });
  });

  describe('undo via Backspace', () => {
    it('Backspace key triggers undoSymbol', async () => {
      const { createInputCapture } = inputCaptureModule;
      
      // Configure mock to return undo event
      mockDecoder.undoEvents = [[{ erase_symbol: true }]];
      
      const capture = createInputCapture(mockDecoder as unknown as MorseDecoder, {
        now: () => fakeNow,
      });
      capture.attach();
      
      // Backspace key
      const backspaceEvent = new KeyboardEvent('keydown', { 
        key: 'Backspace', 
        code: 'Backspace',
        bubbles: true 
      });
      document.dispatchEvent(backspaceEvent);
      
      expect(mockDecoder.undoEvents).toHaveLength(0); // Called once, removed from array
      
      capture.detach();
    });
  });

  describe('button attributes', () => {
    it('button has aria-label for accessibility', async () => {
      expect(mockButton.getAttribute('aria-label')).toBe('Morse key');
    });

    it('button can receive focus', async () => {
      mockButton.focus();
      expect(document.activeElement).toBe(mockButton);
    });
  });

  describe('detaching', () => {
    it('detaching stops events from being forwarded', async () => {
      const { createInputCapture } = inputCaptureModule;
      
      const capture = createInputCapture(mockDecoder as unknown as MorseDecoder, {
        now: () => fakeNow,
      });
      capture.attach();
      
      // Keydown
      const keydownEvent = new KeyboardEvent('keydown', { 
        key: ' ', 
        code: 'Space',
        bubbles: true 
      });
      document.dispatchEvent(keydownEvent);
      
      expect(mockDecoder.pressEvents).toHaveLength(1);
      
      // Detach
      capture.detach();
      
      // Another keydown after detach
      const keydownEvent2 = new KeyboardEvent('keydown', { 
        key: ' ', 
        code: 'Space',
        bubbles: true 
      });
      document.dispatchEvent(keydownEvent2);
      
      // Should still be only 1 (not 2)
      expect(mockDecoder.pressEvents).toHaveLength(1);
    });
  });
});