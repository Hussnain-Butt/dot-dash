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
 * Committed letter with its symbols
 */
interface CommittedLetter {
  symbols: Array<'dot' | 'dash'>;
  letter: string;
  letterId: number;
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
    
    // Split morse into letters (separated by spaces) and wrap each letter's marks
    const letters = phrase.morse.split(' ');
    letters.forEach((letter, index) => {
      const letterGroup = doc.createElement('span');
      letterGroup.className = 'morse-letter-group';
      
      letter.split('').forEach(char => {
        if (char === '.') {
          const dot = doc.createElement('span');
          dot.className = 'morse-dot';
          dot.setAttribute('aria-hidden', 'true');
          letterGroup.appendChild(dot);
        } else if (char === '-') {
          const dash = doc.createElement('span');
          dash.className = 'morse-dash';
          dash.setAttribute('aria-hidden', 'true');
          letterGroup.appendChild(dash);
        }
      });
      
      morseMarks.appendChild(letterGroup);
      
      // Add space between letter groups (except after last)
      if (index < letters.length - 1) {
        const space = doc.createElement('span');
        space.className = 'morse-space';
        space.setAttribute('aria-hidden', 'true');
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
  let committedLetters: CommittedLetter[] = [];
  let currentLetterId = 0;
  let currentLetterSymbols: Array<'dot' | 'dash'> = [];
  let isPressed = false;
  let tickTimerId: number | null = null;
  let showLargeOverlay: HTMLElement | null = null;
  let escapeHandler: ((e: KeyboardEvent) => void) | null = null;
  
  // Check if speaker has a voice
  checkSpeakerVoice();
  
  // Update register tape display
  function updateTape(): void {
    registerTape.innerHTML = '';
    
    // Render committed letters
    committedLetters.forEach((committedLetter) => {
      const letterGroup = doc.createElement('span');
      letterGroup.className = 'letter-group';
      
      // Container for marks (horizontal row)
      const marksRow = doc.createElement('span');
      marksRow.className = 'marks-row';
      
      committedLetter.symbols.forEach(symbolType => {
        const span = doc.createElement('span');
        span.className = symbolType === 'dot' ? 'morse-dot' : 'morse-dash';
        span.setAttribute('aria-hidden', 'true');
        marksRow.appendChild(span);
      });
      
      letterGroup.appendChild(marksRow);
      
      // Letter marker below
      const letterMarker = doc.createElement('span');
      letterMarker.className = 'letter-marker';
      letterMarker.textContent = committedLetter.letter;
      letterGroup.appendChild(letterMarker);
      
      registerTape.appendChild(letterGroup);
    });
    
    // Add group in progress (if any)
    if (currentLetterSymbols.length > 0) {
      const letterGroup = doc.createElement('span');
      letterGroup.className = 'letter-group';
      
      const marksRow = doc.createElement('span');
      marksRow.className = 'marks-row';
      
      currentLetterSymbols.forEach(symbolType => {
        const span = doc.createElement('span');
        span.className = symbolType === 'dot' ? 'morse-dot' : 'morse-dash';
        span.setAttribute('aria-hidden', 'true');
        marksRow.appendChild(span);
      });
      
      letterGroup.appendChild(marksRow);
      registerTape.appendChild(letterGroup);
    }
    
    // Show faint line if empty
    if (registerTape.children.length === 0) {
      registerTape.textContent = '\u00A0';
    }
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
    let textChanged = false;
    
    for (const event of events) {
      if (event.symbol === 'dot') {
        currentLetterSymbols.push('dot');
      } else if (event.symbol === 'dash') {
        currentLetterSymbols.push('dash');
      } else if (event.letter) {
        // Letter committed: save the letter
        committedLetters.push({
          symbols: [...currentLetterSymbols],
          letter: event.letter,
          letterId: currentLetterId,
        });
        currentLetterId++;
        currentLetterSymbols = [];
        letterCommitted = true;
        textChanged = true;
      } else if (event.space) {
        // Space committed
        textChanged = true;
      } else if (event.erase_symbol) {
        // Erase symbol: remove the last mark from the current letter or the last committed letter
        if (currentLetterSymbols.length > 0) {
          currentLetterSymbols.pop();
        } else if (committedLetters.length > 0) {
          committedLetters.pop();
        }
        currentLetterSymbols = [];
        textChanged = true;
      } else if (event.erase_letter) {
        // Erase letter: remove the last committed letter
        if (committedLetters.length > 0) {
          committedLetters.pop();
        }
        currentLetterSymbols = [];
        textChanged = true;
      } else if (event.erase_word) {
        // Erase word: rebuild from decoder text
        const decoderText = decoder.getText();
        const remainingLetters = decoderText.replace(/\s/g, '').length;
        committedLetters = committedLetters.slice(0, remainingLetters);
        currentLetterSymbols = [];
        textChanged = true;
      } else if (event.speak) {
        // Speak prosign: speak the text, clear in-progress symbols
        currentLetterSymbols = [];
        speakDecodedText();
      }
    }
    
    // Update UI once after processing all events
    updateTape();
    if (textChanged) {
      updateMessageDisplay();
    }
    if (letterCommitted) {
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
    const allEvents: DecoderEvent[] = [];
    while (decoder.getText().length > 0 || currentLetterSymbols.length > 0) {
      const events = decoder.undoSymbol();
      allEvents.push(...events);
      if (events.length === 0) break; // Safety guard
    }
    handleDecoderEvents(allEvents);
  }
  
  function resetTiming(): void {
    const defaultProf = decoder.resetTiming();
    store.resetProfile();
    store.saveProfile(defaultProf);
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
    
    escapeHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        closeShowLarge();
      }
    };
    
    doc.addEventListener('keydown', escapeHandler);
  }
  
  function closeShowLarge(): void {
    if (!showLargeOverlay) return;
    
    // Remove event listener
    if (escapeHandler) {
      doc.removeEventListener('keydown', escapeHandler);
      escapeHandler = null;
    }
    
    // Remove overlay
    showLargeOverlay.remove();
    showLargeOverlay = null;
    
    // Return focus to the Morse key button
    keyButton.focus();
  }
  
  async function checkSpeakerVoice(): Promise<void> {
    await speaker.loadVoices();
    
    // Check if speaker has a voice
    if (!speaker.hasVoice()) {
      openShowLarge('Speech is unavailable. Text will display here.');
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
      const events = decoder.undoSymbol();
      handleDecoderEvents(events);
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
    const events = decoder.undoSymbol();
    handleDecoderEvents(events);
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
