/**
 * App UI: render the Morse key, text display, control buttons, phrase board,
 * and Show Large overlay.
 * 
 * Requirements: Task 2 (app.ts wiring, Show Large, phrase board).
 */

import type { MorseDecoder, DecoderEvent } from '../morse/morse-decoder';
import type { Speaker } from '../speech/speaker';
import type { ProfileStore } from '../storage/profile-store';
import { PHRASES, expandKeyword } from '../words/phrases';

/**
 * Render the app UI into the container.
 * Returns a detach function to clean up event listeners.
 */
export function renderApp(
  container: HTMLElement,
  decoder: MorseDecoder,
  speaker: Speaker,
  store: ProfileStore,
  now: () => number = () => performance.now()
): () => void {
  // Get document from container
  const doc = container.ownerDocument;
  if (!doc) {
    throw new Error('Container has no document');
  }
  
  // Clear the container
  container.innerHTML = '';
  
  // Create the main app structure
  const main = doc.createElement('main');
  main.className = 'app-main';
  
  // Morse key button (large, embossed)
  const keyButton = doc.createElement('button');
  keyButton.className = 'morse-key';
  keyButton.setAttribute('aria-label', 'Morse key');
  keyButton.textContent = 'KEY';
  
  // Live tape (shows current letter as dots and dashes)
  const tape = doc.createElement('div');
  tape.className = 'morse-tape';
  tape.setAttribute('aria-live', 'off'); // Don't announce dots/dashes
  tape.textContent = '\u00A0'; // non-breaking space to maintain height
  
  // Decoded text display (aria-live polite)
  const textDisplay = doc.createElement('div');
  textDisplay.className = 'morse-text';
  textDisplay.setAttribute('aria-live', 'polite');
  textDisplay.setAttribute('aria-atomic', 'true');
  textDisplay.textContent = '\u00A0'; // non-breaking space to maintain height
  
  // Control buttons
  const controls = doc.createElement('div');
  controls.className = 'controls';
  
  const undoButton = doc.createElement('button');
  undoButton.className = 'control-button';
  undoButton.setAttribute('aria-label', 'Undo');
  undoButton.textContent = 'Undo';
  
  const speakButton = doc.createElement('button');
  speakButton.className = 'control-button';
  speakButton.setAttribute('aria-label', 'Speak message');
  speakButton.textContent = 'Speak';
  
  const clearButton = doc.createElement('button');
  clearButton.className = 'control-button';
  clearButton.setAttribute('aria-label', 'Clear text');
  clearButton.textContent = 'Clear';
  
  const showLargeButton = doc.createElement('button');
  showLargeButton.className = 'control-button';
  showLargeButton.setAttribute('aria-label', 'Show large text');
  showLargeButton.textContent = 'Show large';
  
  const resetButton = doc.createElement('button');
  resetButton.className = 'control-button';
  resetButton.setAttribute('aria-label', 'Reset timing');
  resetButton.textContent = 'Reset timing';
  
  controls.appendChild(undoButton);
  controls.appendChild(speakButton);
  controls.appendChild(clearButton);
  controls.appendChild(showLargeButton);
  controls.appendChild(resetButton);
  
  // Phrase board
  const phraseBoard = doc.createElement('div');
  phraseBoard.className = 'phrase-board';
  
  const phraseBoardTitle = doc.createElement('h2');
  phraseBoardTitle.className = 'phrase-board-title';
  phraseBoardTitle.textContent = 'Quick phrases';
  phraseBoard.appendChild(phraseBoardTitle);
  
  PHRASES.forEach(phrase => {
    const phraseButton = doc.createElement('button');
    phraseButton.className = 'phrase-button';
    phraseButton.setAttribute('aria-label', `Say ${phrase.fullText}`);
    
    const keyword = doc.createElement('div');
    keyword.className = 'phrase-keyword';
    keyword.textContent = phrase.keyword;
    
    const morse = doc.createElement('div');
    morse.className = 'phrase-morse';
    morse.textContent = phrase.morse;
    
    const fullText = doc.createElement('div');
    fullText.className = 'phrase-text';
    fullText.textContent = phrase.fullText;
    
    phraseButton.appendChild(keyword);
    phraseButton.appendChild(morse);
    phraseButton.appendChild(fullText);
    
    phraseButton.addEventListener('click', () => {
      speakText(phrase.fullText);
    });
    
    phraseBoard.appendChild(phraseButton);
  });
  
  // Assemble the main UI
  main.appendChild(keyButton);
  main.appendChild(tape);
  main.appendChild(textDisplay);
  main.appendChild(controls);
  main.appendChild(phraseBoard);
  
  container.appendChild(main);
  
  // State
  let currentLetter = '';
  let isPressed = false;
  let tickTimerId: number | null = null;
  let showLargeOverlay: HTMLElement | null = null;
  
  // Check if speaker has a voice
  checkSpeakerVoice();
  
  // Update UI from decoder events
  function handleDecoderEvents(events: DecoderEvent[]): void {
    for (const event of events) {
      if (event.symbol === 'dot') {
        currentLetter += '•'; // bullet for visual dot
        updateTape();
      } else if (event.symbol === 'dash') {
        currentLetter += '–'; // en-dash for visual dash
        updateTape();
      } else if (event.letter) {
        // Letter committed: clear tape, update text, save profile
        currentLetter = '';
        updateTape();
        updateTextDisplay();
        saveProfile();
      } else if (event.space) {
        // Space committed
        updateTextDisplay();
      } else if (event.erase_symbol || event.erase_letter || event.erase_word) {
        // Erase: clear tape, update text
        currentLetter = '';
        updateTape();
        updateTextDisplay();
      } else if (event.speak) {
        // Speak prosign: speak the text, clear tape
        currentLetter = '';
        updateTape();
        speakDecodedText();
      }
    }
  }
  
  function updateTape(): void {
    tape.textContent = currentLetter || '\u00A0';
  }
  
  function updateTextDisplay(): void {
    const text = decoder.getText();
    textDisplay.textContent = text || '\u00A0';
  }
  
  function saveProfile(): void {
    const profile = decoder.getProfile();
    store.saveProfile(profile);
  }
  
  function speakDecodedText(): void {
    const text = decoder.getText().trim();
    if (!text) return;
    
    // Check if the text matches a keyword (case-insensitive)
    const expanded = expandKeyword(text.toUpperCase());
    speakText(expanded);
  }
  
  function speakText(text: string): void {
    speaker.speak(text).catch(err => {
      console.error('Speech error:', err);
    });
  }
  
  function clearText(): void {
    // Clear by creating a new decoder with the current profile
    // (This is a workaround; ideally decoder would have a clear method)
    // For now, we'll just manually clear the text by calling undoSymbol repeatedly
    // But that's inefficient. Instead, let's access the decoder's internal state
    // through its public methods. We'll press and release to trigger a commit,
    // then undo everything.
    // Actually, the simplest approach: just manually set the text to empty
    // by calling undoSymbol until the text is empty.
    while (decoder.getText().length > 0) {
      decoder.undoSymbol();
    }
    currentLetter = '';
    updateTape();
    updateTextDisplay();
  }
  
  function resetTiming(): void {
    store.resetProfile();
    // Note: decoder keeps its current profile in memory
    // A full reset would require creating a new decoder instance
    // For now, we just clear the stored profile
    // The user would need to reload the page to get default timing
  }
  
  function openShowLarge(message?: string): void {
    if (showLargeOverlay) return; // Already open
    
    const overlay = doc.createElement('div');
    overlay.className = 'show-large-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Large text display');
    
    const content = doc.createElement('div');
    content.className = 'show-large-content';
    
    const text = doc.createElement('div');
    text.className = 'show-large-text';
    text.textContent = message || decoder.getText() || '\u00A0';
    
    const closeButton = doc.createElement('button');
    closeButton.className = 'show-large-close';
    closeButton.setAttribute('aria-label', 'Close');
    closeButton.textContent = 'Close';
    
    content.appendChild(text);
    content.appendChild(closeButton);
    overlay.appendChild(content);
    
    doc.body.appendChild(overlay);
    showLargeOverlay = overlay;
    
    // Focus the close button
    closeButton.focus();
    
    // Event listeners for closing
    closeButton.addEventListener('click', closeShowLarge);
    
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        closeShowLarge();
      }
    };
    
    doc.addEventListener('keydown', handleEscape);
    
    // Store the escape handler so we can remove it later
    overlay.dataset.escapeHandler = 'true';
  }
  
  function closeShowLarge(): void {
    if (!showLargeOverlay) return;
    
    // Remove event listener
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        closeShowLarge();
      }
    };
    doc.removeEventListener('keydown', handleEscape);
    
    // Remove overlay
    showLargeOverlay.remove();
    showLargeOverlay = null;
    
    // Return focus to the Morse key button
    keyButton.focus();
  }
  
  async function checkSpeakerVoice(): Promise<void> {
    await speaker.loadVoices();
    
    // Check if speaker has a voice
    // We'll check if the speaker is a real SpeechSpeaker with voices
    // For the fake speaker, we'll assume it has a voice unless it explicitly says no
    if ('hasVoice' in speaker && typeof (speaker as any).hasVoice === 'function') {
      if (!(speaker as any).hasVoice()) {
        openShowLarge('Speech is unavailable. Text will display here.');
      }
    }
  }
  
  // Event handlers for the Morse key button
  function handleKeyPress(ts: number): void {
    if (isPressed) return;
    isPressed = true;
    const events = decoder.press(ts);
    handleDecoderEvents(events);
  }
  
  function handleKeyRelease(ts: number): void {
    if (!isPressed) return;
    isPressed = false;
    const events = decoder.release(ts);
    handleDecoderEvents(events);
  }
  
  // Keyboard event handlers
  function handleKeyDown(e: KeyboardEvent): void {
    // Space bar: Morse key
    if (e.code === 'Space' || e.key === ' ') {
      if (e.repeat) return; // Ignore key repeat
      e.preventDefault();
      handleKeyPress(now());
      return;
    }
    
    // Backspace: undo
    if (e.code === 'Backspace' || e.key === 'Backspace') {
      e.preventDefault();
      decoder.undoSymbol();
      currentLetter = '';
      updateTape();
      updateTextDisplay();
      return;
    }
    
    // Enter: speak (when focus is on key button or body)
    if (e.code === 'Enter' || e.key === 'Enter') {
      const target = e.target as HTMLElement;
      if (target === keyButton || target === doc.body) {
        e.preventDefault();
        speakDecodedText();
      }
    }
  }
  
  function handleKeyUp(e: KeyboardEvent): void {
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      handleKeyRelease(now());
    }
  }
  
  // Pointer event handlers for the key button
  function handlePointerDown(e: PointerEvent): void {
    if (e.button !== 0) return; // Only left button
    e.preventDefault();
    handleKeyPress(now());
  }
  
  function handlePointerUp(e: PointerEvent): void {
    if (e.button !== 0) return;
    e.preventDefault();
    handleKeyRelease(now());
  }
  
  // Button event handlers
  undoButton.addEventListener('click', () => {
    decoder.undoSymbol();
    currentLetter = '';
    updateTape();
    updateTextDisplay();
  });
  
  speakButton.addEventListener('click', () => {
    speakDecodedText();
  });
  
  clearButton.addEventListener('click', () => {
    clearText();
  });
  
  showLargeButton.addEventListener('click', () => {
    openShowLarge();
  });
  
  resetButton.addEventListener('click', () => {
    resetTiming();
  });
  
  // Attach event listeners
  doc.addEventListener('keydown', handleKeyDown);
  doc.addEventListener('keyup', handleKeyUp);
  
  keyButton.addEventListener('pointerdown', handlePointerDown);
  keyButton.addEventListener('pointerup', handlePointerUp);
  
  // Tick timer to commit letters promptly
  tickTimerId = window.setInterval(() => {
    const ts = now();
    const events = decoder.tick(ts);
    handleDecoderEvents(events);
  }, 50);
  
  // Return detach function
  return () => {
    doc.removeEventListener('keydown', handleKeyDown);
    doc.removeEventListener('keyup', handleKeyUp);
    
    keyButton.removeEventListener('pointerdown', handlePointerDown);
    keyButton.removeEventListener('pointerup', handlePointerUp);
    
    if (tickTimerId !== null) {
      clearInterval(tickTimerId);
      tickTimerId = null;
    }
    
    if (showLargeOverlay) {
      closeShowLarge();
    }
  };
}
