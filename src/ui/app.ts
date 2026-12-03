/**
 * App UI: telegraph register design with live tape, message panel, brass key,
 * code book, and adaptive timing display.
 * 
 * Requirements: Step 0 telegraph register redesign.
 */

import type { MorseDecoder, DecoderEvent } from '../morse/morse-decoder';
import type { Speaker } from '../speech/speaker';
import type { ProfileStore } from '../storage/profile-store';
import { PHRASES, expandKeyword } from '../words/phrases';

/**
 * Symbol represents a dot or dash in the register tape
 */
interface TapeSymbol {
  type: 'dot' | 'dash';
  letterId: number; // Groups symbols by letter
}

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
  
  // Header
  const header = doc.createElement('header');
  header.className = 'app-header';
  
  const title = doc.createElement('h1');
  title.className = 'app-title';
  title.textContent = 'Dot-Dash';
  
  const tagline = doc.createElement('p');
  tagline.className = 'app-tagline';
  tagline.textContent = 'Type with one key. Your words are spoken aloud.';
  
  header.appendChild(title);
  header.appendChild(tagline);
  
  // How to type (details element)
  const howTo = doc.createElement('details');
  howTo.className = 'how-to-type';
  
  const howToSummary = doc.createElement('summary');
  howToSummary.textContent = 'How to type';
  
  const howToList = doc.createElement('ol');
  howToList.className = 'how-to-list';
  
  const instructions = [
    'Short press for a dot, long press for a dash',
    'Pause to finish a letter, a longer pause adds a space',
    'Eight dots erase the last letter',
    'Dot dash dot dash speaks your message',
  ];
  
  instructions.forEach(text => {
    const li = doc.createElement('li');
    li.textContent = text;
    howToList.appendChild(li);
  });
  
  howTo.appendChild(howToSummary);
  howTo.appendChild(howToList);
  
  // Register tape (shows dots and dashes)
  const registerTape = doc.createElement('div');
  registerTape.className = 'register-tape';
  registerTape.setAttribute('aria-hidden', 'true');
  
  // Two-column row wrapper
  const twoColumnRow = doc.createElement('div');
  twoColumnRow.className = 'two-column-row';
  
  // Message panel (left column)
  const messagePanel = doc.createElement('div');
  messagePanel.className = 'message-panel';
  
  const messageText = doc.createElement('div');
  messageText.className = 'message-text';
  messageText.setAttribute('aria-live', 'polite');
  messageText.setAttribute('aria-atomic', 'true');
  
  const messageHint = doc.createElement('div');
  messageHint.className = 'message-hint';
  messageHint.textContent = 'Your message appears here';
  
  messagePanel.appendChild(messageHint);
  messagePanel.appendChild(messageText);
  
  // The key (right column)
  const keyContainer = doc.createElement('div');
  keyContainer.className = 'key-container';
  
  const keyButton = doc.createElement('button');
  keyButton.className = 'morse-key';
  keyButton.setAttribute('aria-label', 'Morse key');
  
  const keyPlinth = doc.createElement('div');
  keyPlinth.className = 'key-plinth';
  
  const keyPlate = doc.createElement('div');
  keyPlate.className = 'key-plate';
  
  const keyLabel = doc.createElement('div');
  keyLabel.className = 'key-label';
  keyLabel.textContent = 'Press and hold';
  
  const keySublabel = doc.createElement('div');
  keySublabel.className = 'key-sublabel';
  keySublabel.textContent = 'Space bar or tap';
  
  const contactLamp = doc.createElement('div');
  contactLamp.className = 'contact-lamp';
  contactLamp.setAttribute('aria-hidden', 'true');
  
  keyPlate.appendChild(keyLabel);
  keyPlate.appendChild(keySublabel);
  keyPlinth.appendChild(contactLamp);
  keyPlinth.appendChild(keyPlate);
  keyButton.appendChild(keyPlinth);
  keyContainer.appendChild(keyButton);
  
  twoColumnRow.appendChild(messagePanel);
  twoColumnRow.appendChild(keyContainer);
  
  // Action row
  const controls = doc.createElement('div');
  controls.className = 'controls';
  
  const speakButton = doc.createElement('button');
  speakButton.className = 'control-button primary';
  speakButton.setAttribute('aria-label', 'Speak message');
  speakButton.textContent = 'Speak';
  
  const undoButton = doc.createElement('button');
  undoButton.className = 'control-button secondary';
  undoButton.setAttribute('aria-label', 'Undo');
  undoButton.textContent = 'Undo';
  
  const clearButton = doc.createElement('button');
  clearButton.className = 'control-button secondary';
  clearButton.setAttribute('aria-label', 'Clear text');
  clearButton.textContent = 'Clear';
  
  const showLargeButton = doc.createElement('button');
  showLargeButton.className = 'control-button secondary';
  showLargeButton.setAttribute('aria-label', 'Show large text');
  showLargeButton.textContent = 'Show large';
  
  controls.appendChild(speakButton);
  controls.appendChild(undoButton);
  controls.appendChild(clearButton);
  controls.appendChild(showLargeButton);
  
  // Code book (phrase board)
  const phraseBoard = doc.createElement('div');
  phraseBoard.className = 'phrase-board';
  
  const phraseBoardTitle = doc.createElement('h2');
  phraseBoardTitle.className = 'phrase-board-title';
  phraseBoardTitle.textContent = 'Telegraph code book';
  phraseBoard.appendChild(phraseBoardTitle);
  
  PHRASES.forEach(phrase => {
    const phraseButton = doc.createElement('button');
    phraseButton.className = 'phrase-button';
    phraseButton.setAttribute('aria-label', `Say ${phrase.fullText}`);
    
    const keyword = doc.createElement('div');
    keyword.className = 'phrase-keyword';
    keyword.textContent = phrase.keyword;
    
    const morseMarks = doc.createElement('div');
    morseMarks.className = 'phrase-morse';
    
    // Render morse as dot/dash spans
    phrase.morse.split('').forEach(char => {
      if (char === '.') {
        const dot = doc.createElement('span');
        dot.className = 'morse-dot';
        dot.textContent = '•';
        morseMarks.appendChild(dot);
      } else if (char === '-') {
        const dash = doc.createElement('span');
        dash.className = 'morse-dash';
        dash.textContent = '–';
        morseMarks.appendChild(dash);
      } else if (char === ' ') {
        const space = doc.createElement('span');
        space.className = 'morse-space';
        space.textContent = '\u00A0';
        morseMarks.appendChild(space);
      }
    });
    
    const fullText = doc.createElement('div');
    fullText.className = 'phrase-text';
    fullText.textContent = phrase.fullText;
    
    phraseButton.appendChild(keyword);
    phraseButton.appendChild(morseMarks);
    phraseButton.appendChild(fullText);
    
    phraseButton.addEventListener('click', () => {
      speakText(phrase.fullText);
    });
    
    phraseBoard.appendChild(phraseButton);
  });
  
  // Footer with timing
  const footer = doc.createElement('footer');
  footer.className = 'app-footer';
  
  const footerTiming = doc.createElement('div');
  footerTiming.className = 'footer-timing';
  footerTiming.textContent = 'Your timing: dot — ms, dash — ms';
  
  const resetButton = doc.createElement('button');
  resetButton.className = 'control-button secondary small';
  resetButton.setAttribute('aria-label', 'Reset timing');
  resetButton.textContent = 'Reset timing';
  
  footer.appendChild(footerTiming);
  footer.appendChild(resetButton);
  
  // Assemble the main UI
  main.appendChild(header);
  main.appendChild(howTo);
  main.appendChild(registerTape);
  main.appendChild(twoColumnRow);
  main.appendChild(controls);
  main.appendChild(phraseBoard);
  main.appendChild(footer);
  
  container.appendChild(main);
  
  // State
  let tapeSymbols: TapeSymbol[] = [];
  let currentLetterId = 0;
  let currentLetterSymbols: TapeSymbol[] = [];
  let isPressed = false;
  let tickTimerId: number | null = null;
  let showLargeOverlay: HTMLElement | null = null;
  
  // Check if speaker has a voice
  checkSpeakerVoice();
  
  // Update register tape display
  function updateTape(): void {
    registerTape.innerHTML = '';
    
    // Keep last 40 symbols
    const displaySymbols = tapeSymbols.slice(-40);
    
    // Group by letter
    const letterGroups = new Map<number, TapeSymbol[]>();
    displaySymbols.forEach(symbol => {
      if (!letterGroups.has(symbol.letterId)) {
        letterGroups.set(symbol.letterId, []);
      }
      letterGroups.get(symbol.letterId)!.push(symbol);
    });
    
    // Render each letter group
    const sortedLetterIds = Array.from(letterGroups.keys()).sort((a, b) => a - b);
    sortedLetterIds.forEach((letterId, index) => {
      const symbols = letterGroups.get(letterId)!;
      const letterGroup = doc.createElement('span');
      letterGroup.className = 'letter-group';
      
      symbols.forEach(symbol => {
        const span = doc.createElement('span');
        span.className = symbol.type === 'dot' ? 'morse-dot' : 'morse-dash';
        span.textContent = symbol.type === 'dot' ? '•' : '–';
        letterGroup.appendChild(span);
      });
      
      // Add letter marker below if this is a committed letter (not the last group)
      if (index < sortedLetterIds.length - 1) {
        const letterText = getLetterFromTapeGroup(letterId);
        if (letterText) {
          const letterMarker = doc.createElement('span');
          letterMarker.className = 'letter-marker';
          letterMarker.textContent = letterText;
          letterGroup.appendChild(letterMarker);
        }
      }
      
      registerTape.appendChild(letterGroup);
      
      // Add space between letter groups
      if (index < sortedLetterIds.length - 1) {
        const space = doc.createElement('span');
        space.className = 'letter-space';
        space.textContent = '\u00A0';
        registerTape.appendChild(space);
      }
    });
    
    // Show faint line if empty
    if (registerTape.children.length === 0) {
      registerTape.textContent = '\u00A0';
    }
  }
  
  function getLetterFromTapeGroup(_letterId: number): string {
    // Get the text at the time this letter was committed
    // This is a simplification; we just return empty for now
    // In practice, we'd need to track committed text separately
    return '';
  }
  
  function updateMessageDisplay(): void {
    const text = decoder.getText();
    if (text) {
      messageHint.style.display = 'none';
      messageText.textContent = text;
      messageText.style.display = 'block';
    } else {
      messageHint.style.display = 'block';
      messageText.style.display = 'none';
      messageText.textContent = '';
    }
  }
  
  function updateFooterTiming(): void {
    const profile = decoder.getProfile();
    const dotMs = Math.round(profile.dotAvg);
    const dashMs = Math.round(profile.dashAvg);
    footerTiming.textContent = `Your timing: dot ${dotMs} ms, dash ${dashMs} ms`;
  }
  
  function updateKeyState(): void {
    if (isPressed) {
      keyButton.classList.add('pressed');
      keyLabel.textContent = 'Sending';
      contactLamp.classList.add('lit');
    } else {
      keyButton.classList.remove('pressed');
      keyLabel.textContent = 'Press and hold';
      contactLamp.classList.remove('lit');
    }
  }
  
  function setSpeakingState(text: string | null): void {
    // Remove existing speaking status
    const existing = messagePanel.querySelector('.speaking-status');
    if (existing) {
      existing.remove();
    }
    
    if (text) {
      messagePanel.classList.add('speaking');
      const speakingStatus = doc.createElement('div');
      speakingStatus.className = 'speaking-status';
      speakingStatus.textContent = `Speaking: ${text}`;
      messagePanel.appendChild(speakingStatus);
    } else {
      messagePanel.classList.remove('speaking');
    }
  }
  
  // Update UI from decoder events
  function handleDecoderEvents(events: DecoderEvent[]): void {
    let letterCommitted = false;
    
    for (const event of events) {
      if (event.symbol === 'dot') {
        currentLetterSymbols.push({ type: 'dot', letterId: currentLetterId });
        tapeSymbols.push({ type: 'dot', letterId: currentLetterId });
      } else if (event.symbol === 'dash') {
        currentLetterSymbols.push({ type: 'dash', letterId: currentLetterId });
        tapeSymbols.push({ type: 'dash', letterId: currentLetterId });
      } else if (event.letter) {
        // Letter committed: advance to next letter
        currentLetterId++;
        currentLetterSymbols = [];
        letterCommitted = true;
      } else if (event.space) {
        // Space committed
        updateMessageDisplay();
      } else if (event.erase_symbol || event.erase_letter || event.erase_word) {
        // Erase: clear current symbols and update
        currentLetterSymbols = [];
        // For simplicity, we'll just clear everything and rebuild from decoder text
        // A more sophisticated implementation would track symbol history
        tapeSymbols = [];
        currentLetterId = 0;
      } else if (event.speak) {
        // Speak prosign: speak the text, clear in-progress symbols
        currentLetterSymbols = [];
        speakDecodedText();
      }
    }
    
    // Update UI once after processing all events
    updateTape();
    if (letterCommitted) {
      updateMessageDisplay();
      updateFooterTiming();
      // Save profile to storage
      store.saveProfile(decoder.getProfile());
    }
  }
  
  function speakDecodedText(): void {
    const text = decoder.getText().trim();
    if (!text) return;
    
    // Check if the text matches a keyword (case-insensitive)
    const expanded = expandKeyword(text.toUpperCase());
    speakText(expanded);
  }
  
  function speakText(text: string): void {
    setSpeakingState(text);
    speaker.speak(text).then(() => {
      // Speech completed
      setSpeakingState(null);
    }).catch(err => {
      console.error('Speech error:', err);
      setSpeakingState(null);
    });
  }
  
  function clearText(): void {
    // Clear by calling undoSymbol repeatedly
    while (decoder.getText().length > 0) {
      decoder.undoSymbol();
    }
    tapeSymbols = [];
    currentLetterSymbols = [];
    currentLetterId = 0;
    updateTape();
    updateMessageDisplay();
  }
  
  function resetTiming(): void {
    store.resetProfile();
    updateFooterTiming();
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
    updateKeyState();
    const events = decoder.press(ts);
    handleDecoderEvents(events);
  }
  
  function handleKeyRelease(ts: number): void {
    if (!isPressed) return;
    isPressed = false;
    updateKeyState();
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
      currentLetterSymbols = [];
      tapeSymbols = [];
      currentLetterId = 0;
      updateTape();
      updateMessageDisplay();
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
    currentLetterSymbols = [];
    tapeSymbols = [];
    currentLetterId = 0;
    updateTape();
    updateMessageDisplay();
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
  
  // Initial UI update
  updateMessageDisplay();
  updateFooterTiming();
  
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
