/**
 * Input capture adapter: unifies space bar, pointer, and click events into
 * a press/release stream for the MorseDecoder.
 * 
 * This is the only DOM-touching adapter. All timing classification and decoding
 * happens in src/morse/ - this module only captures input events.
 * 
 * Requirements: Req 1.1, 1.2, 1.3, 1.4, 1.5, 8.2, 8.3, 8.6, NFR accessibility.
 */

import type { MorseDecoder } from '../morse/morse-decoder';

/**
 * Configuration options for InputCapture
 */
export interface InputCaptureOptions {
  /** Interval for tick timer in ms (default 100ms) */
  tickInterval?: number;
  /** Timeout for idle flush in ms (default 2000ms) */
  idleFlushTimeout?: number;
  /** Element to attach pointer listeners to (default document.body) */
  targetElement?: HTMLElement;
  /** The Morse button element for pointer events */
  buttonElement?: HTMLButtonElement | null;
  /** Clock function returning milliseconds (default performance.now) */
  now?: () => number;
}

/**
 * InputCapture: captures keyboard and pointer events and forwards them
 * to a MorseDecoder instance.
 */
export class InputCapture {
  private decoder: MorseDecoder;
  private options: Required<InputCaptureOptions>;
  private attached = false;
  
  // Event listener references for cleanup
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;
  private boundClick: (e: MouseEvent) => void;
  
  // Timer IDs
  private tickTimerId: number | null = null;
  private idleFlushTimerId: number | null = null;
  
  // Track current press state
  private isPressed = false;

  constructor(decoder: MorseDecoder, options: InputCaptureOptions = {}) {
    this.decoder = decoder;
    this.options = {
      tickInterval: options.tickInterval ?? 100,
      idleFlushTimeout: options.idleFlushTimeout ?? 2000,
      targetElement: options.targetElement ?? document.body,
      buttonElement: options.buttonElement ?? null,
      now: options.now ?? (() => performance.now()),
    };

    // Bind event handlers
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundPointerDown = this.handlePointerDown.bind(this);
    this.boundPointerUp = this.handlePointerUp.bind(this);
    this.boundClick = this.handleClick.bind(this);
  }

  /**
   * Attach event listeners to capture input
   */
  attach(): void {
    if (this.attached) return;
    
    const button = this.options.buttonElement;

    // Keyboard events on document
    document.addEventListener('keydown', this.boundKeyDown);
    document.addEventListener('keyup', this.boundKeyUp);

    // Pointer events on button (if provided)
    if (button) {
      button.addEventListener('pointerdown', this.boundPointerDown);
      button.addEventListener('pointerup', this.boundPointerUp);
      button.addEventListener('click', this.boundClick);
      
      // Ensure button has proper accessibility attributes
      this.ensureButtonAccessibility(button);
    }

    // Start tick timer
    this.startTickTimer();
    
    this.attached = true;
  }

  /**
   * Detach event listeners and clear timers
   */
  detach(): void {
    if (!this.attached) return;

    // Remove keyboard listeners
    document.removeEventListener('keydown', this.boundKeyDown);
    document.removeEventListener('keyup', this.boundKeyUp);

    // Remove button listeners
    const button = this.options.buttonElement;
    if (button) {
      button.removeEventListener('pointerdown', this.boundPointerDown);
      button.removeEventListener('pointerup', this.boundPointerUp);
      button.removeEventListener('click', this.boundClick);
    }

    // Stop timers
    this.stopTickTimer();
    this.stopIdleFlushTimer();

    this.attached = false;
  }

  /**
   * Ensure the button meets accessibility requirements
   */
  private ensureButtonAccessibility(button: HTMLButtonElement): void {
    // Set aria-label if not already set
    if (!button.getAttribute('aria-label')) {
      button.setAttribute('aria-label', 'Morse key');
    }
    
    // Ensure button can receive focus
    button.setAttribute('tabindex', '0');
    
    // Ensure minimum size (will be handled by CSS, but we ensure it's focusable)
    button.style.outline = 'none';
  }

  /**
   * Handle keydown events (space bar or Backspace)
   */
  private handleKeyDown(e: KeyboardEvent): void {
    // Handle undo (Backspace) first
    if (e.code === 'Backspace' || e.key === 'Backspace') {
      e.preventDefault();
      this.handleUndo();
      return;
    }
    
    // Only handle space bar
    if (e.code !== 'Space' && e.key !== ' ') return;
    
    // Ignore repeat events from held key
    if (e.repeat) return;
    
    // Prevent default to avoid scrolling on space
    e.preventDefault();
    
    // Handle press
    if (!this.isPressed) {
      this.isPressed = true;
      const ts = this.options.now();
      this.decoder.press(ts);
      ts; // timestamp recorded
      this.resetIdleFlushTimer();
    }
  }

  /**
   * Handle keyup events (space bar)
   */
  private handleKeyUp(e: KeyboardEvent): void {
    // Only handle space bar
    if (e.code !== 'Space' && e.key !== ' ') return;
    
    e.preventDefault();
    
    if (this.isPressed) {
      this.isPressed = false;
      const ts = this.options.now();
      this.decoder.release(ts);
      ts; // timestamp recorded
    }
  }

  /**
   * Handle pointerdown on the button
   */
  private handlePointerDown(e: PointerEvent): void {
    // Only handle left button (button 0)
    if (e.button !== 0) return;
    
    e.preventDefault();
    
    if (!this.isPressed) {
      this.isPressed = true;
      const ts = this.options.now();
      this.decoder.press(ts);
      ts; // timestamp recorded
      this.resetIdleFlushTimer();
    }
  }

  /**
   * Handle pointerup on the button
   */
  private handlePointerUp(e: PointerEvent): void {
    // Only handle left button
    if (e.button !== 0) return;
    
    e.preventDefault();
    
    if (this.isPressed) {
      this.isPressed = false;
      const ts = this.options.now();
      this.decoder.release(ts);
      ts; // timestamp recorded
    }
  }

  /**
   * Handle click events (fallback for touch/click)
   */
  private handleClick(e: MouseEvent): void {
    // Only handle left button
    if (e.button !== 0) return;
    
    // If already pressed, let pointerup handle release
    if (this.isPressed) return;
    
    // For click, we do a quick press/release cycle
    const pressTs = this.options.now();
    this.decoder.press(pressTs);
    
    // Release after a short delay (simulating a dot)
    const releaseTs = pressTs + 240;
    this.decoder.release(releaseTs);
  }

  /**
   * Handle undo via Backspace
   */
  private handleUndo(): void {
    const ts = this.options.now();
    this.decoder.undoSymbol();
    ts; // timestamp recorded
  }

  /**
   * Start the tick timer to commit letters promptly
   */
  private startTickTimer(): void {
    this.tickTimerId = window.setInterval(() => {
      const ts = this.options.now();
      this.decoder.tick(ts);
    }, this.options.tickInterval);
  }

  /**
   * Stop the tick timer
   */
  private stopTickTimer(): void {
    if (this.tickTimerId !== null) {
      clearInterval(this.tickTimerId);
      this.tickTimerId = null;
    }
  }

  /**
   * Reset the idle flush timer
   */
  private resetIdleFlushTimer(): void {
    this.stopIdleFlushTimer();
    
    this.idleFlushTimerId = window.setTimeout(() => {
      // Flush as fallback before speak action
      this.decoder.flush();
    }, this.options.idleFlushTimeout);
  }

  /**
   * Stop the idle flush timer
   */
  private stopIdleFlushTimer(): void {
    if (this.idleFlushTimerId !== null) {
      clearTimeout(this.idleFlushTimerId);
      this.idleFlushTimerId = null;
    }
  }
}

/**
 * Factory function to create an InputCapture instance
 */
export function createInputCapture(
  decoder: MorseDecoder,
  options?: InputCaptureOptions
): InputCapture {
  return new InputCapture(decoder, options);
}