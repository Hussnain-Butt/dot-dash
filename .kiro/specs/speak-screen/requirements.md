# Requirements Document

## Introduction

Speak-Screen is the visible app layer of Dot-Dash. It sits on top of the finished pure MorseDecoder from src/morse/ and provides the user interface: a large Morse key button for one-switch input, a live tape display, speech output via the Web Speech API, and six quick-phrase buttons for carers and pointer users.

The app must work with the decoder's learned timing profile, persist it to localStorage, provide accessible undo and speak controls, support a large-text overlay mode for visibility-limited users, and maintain a telegraph-office aesthetic with WCAG 2.2 AA contrast and reduced-motion support.

## Glossary

- **Morse button**: Large on-screen switch (44x44 px min) activated by space bar, pointer, or mouse click.
- **Live tape**: Real-time display of dots and dashes in the current letter.
- **aria-live region**: Text display announced by screen readers as it updates.
- **Phrase board**: List of six keyword/Morse/full-text buttons for direct speech output.
- **Show Large**: Full-screen overlay displaying text in 48 px+ type.
- **Telegraph aesthetic**: Dark warm background, brass accents, system fonts, high contrast.

## Requirements

### Requirement 1: One on-screen app with large Morse button, live tape, text display, and controls

As a user with limited visibility or mobility, I want one screen with a large Morse button, a live display of dots and dashes as I type, the decoded text announced in a live region, and all controls at least 44 by 44 pixels with visible focus.

**User Story:** As a user, I want a cohesive, large-button interface so I can interact with one switch without managing multiple small controls.

#### Acceptance Criteria

1.1 WHERE the app first loads, THE screen SHALL display a large Morse button (at least 44 x 44 px), a live tape showing the current letter's dots and dashes, the full decoded text in an aria-live polite region, and buttons for Undo, Speak, Clear, and Show Large.

1.2 WHEN any interactive element receives focus, THE system SHALL show a visible focus indicator and provide an aria-label or visible text.

1.3 WHEN the Morse button, Undo, Speak, Clear, or Show Large buttons are rendered, EACH SHALL be at least 44 x 44 px.

1.4 WHEN the live tape updates, THE screen SHALL show dots and dashes or equivalent shapes, never by colour alone, and SHALL show a space or pause after each letter.

1.5 THE live region SHALL announce decoded text as letters, words, and spaces form, using aria-live polite to avoid interrupting speech synthesis.

### Requirement 2: Input capture

As a user, I want to press the space bar, the on-screen Morse button, or use touch without having to manage multiple inputs.

**User Story:** As a user, I want all input methods handled transparently.

#### Acceptance Criteria

2.1 WHEN a space-bar keydown or pointerdown on the Morse button occurs, THE input-capture adapter SHALL forward press to MorseDecoder.

2.2 WHEN space-bar keyup or pointerup occurs, THE adapter SHALL forward release with performance.now() timestamps.

2.3 WHEN a space key is held, THE decoder SHALL interpret it as one continuous press until release; WHEN key-repeat events fire, THE decoder SHALL ignore them.

2.4 WHEN MorseDecoder emits events, THE UI SHALL update the live tape and decoded-text display.

2.5 WHEN Backspace is pressed, THE UI SHALL call decoder.undoSymbol().

2.6 WHEN the Undo button is activated, THE UI SHALL call decoder.undoSymbol().

2.7 WHEN Enter is pressed or the Speak button is activated, THE UI SHALL call decoder.flush() and trigger speech synthesis.

2.8 WHEN MorseDecoder emits a speak event, THE UI SHALL speak the current text immediately.

### Requirement 3: Speech output

As a user, I want to hear my message spoken aloud; common phrases like I need water are spoken as full text, and speech works even if unavailable.

**User Story:** As a user, I want quick phrases available without typing, so urgent communications are fast and reliable.

#### Acceptance Criteria

3.1 WHEN Enter is pressed, the Speak button is clicked, or the speak event fires, THE system SHALL speak the current text using window.speechSynthesis.

3.2 WHEN the text equals one of the six keywords (WATER, PAIN, HELP, YES, NO, THANKS), THE system SHALL speak the full phrase instead.

3.3 WHEN speechSynthesis loads, THE system SHALL wait for the voiceschanged event and prefer a local English voice over others.

3.4 WHEN no voices are available or speech synthesis is unavailable, THE system SHALL show a brief notice and open Show Large mode so the message is never lost.

3.5 THE system SHALL use speechSynthesis.cancel() to stop the current utterance before speaking the next.

3.6 WHEN speaking, THE system SHALL respect prefers-reduced-motion by omitting animations.

### Requirement 4: Phrase board

As a carer or a pointer user, I want a board showing the six urgent phrases with their Morse codes so I can tap or click to speak them directly.

**User Story:** As a carer, I want one-click access to common phrases so I can help the user communicate quickly.

#### Acceptance Criteria

4.1 WHERE the app displays the phrase board, EACH of the six phrases SHALL show its keyword, its Morse code, and its full text.

4.2 WHEN a phrase button is clicked or tapped, THE system SHALL speak the corresponding full text immediately.

4.3 WHEN a phrase is spoken, THE system SHALL update the main text display (or show it in Show Large) so the user sees what was spoken.

4.4 THE phrase board SHALL respect the same styling rules as the main app (telegraph look, contrast, focus indicators).

### Requirement 5: Show Large overlay

As a user with low vision, I want an overlay showing the current text or phrase in very large type, closed by Escape or a Close button, with focus returning to the main Morse button when closed.

**User Story:** As a user with low vision, I want to enlarge any text on demand so I can read my message clearly.

#### Acceptance Criteria

5.1 WHEN the Show Large button is activated, THE system SHALL open a full-screen or large overlay displaying the current decoded text in very large type (e.g., 48 px or more).

5.2 WHEN Escape is pressed or the Close button is clicked, THE overlay SHALL close and focus SHALL return to the Morse button.

5.3 THE overlay SHALL use the same telegraph aesthetic and contrast rules as the main app.

5.4 WHEN Show Large is open, the main app controls and the phrase board MAY be visible or hidden; the large text SHALL be the focus.

### Requirement 6: Timing profile storage

As a user, I want my learned Morse timing saved so I do not have to re-teach the app after each session; a Reset button lets me start fresh if needed.

**User Story:** As a user, I want my timing to persist across sessions so I do not lose my learning on refresh or later visits.

#### Acceptance Criteria

6.1 WHEN the app loads, THE system SHALL read the stored timing profile from localStorage; IF stored data is missing or corrupt, THE system SHALL use the decoder's defaults.

6.2 AFTER each committed letter, THE system SHALL save the current profile to localStorage so learning persists.

6.3 WHEN the Reset Timing button is activated, THE system SHALL clear the stored profile and reinitialize the decoder to defaults.

6.4 THE system SHALL store only the timing profile; NO personal text, NO phrase history, NO analytics, and NO outbound network calls.

6.5 NOTHING SHALL be stored except the timing profile; this is a device-only, offline app with no backend.

### Requirement 7: Telegraph-office aesthetic

As a user, I want a visually cohesive, high-contrast app that respects my motion preferences and conveys meaning through shape and text, not colour alone.

**User Story:** As a user, I want an accessible, beautiful interface that reflects the historical telegraph tradition while respecting modern accessibility standards.

#### Acceptance Criteria

7.1 THE app background SHALL be a dark warm colour (e.g., dark brown or charcoal with amber warmth) with brass and amber accents.

7.2 ALL text contrast SHALL meet WCAG 2.2 AA (minimum 4.5:1 for normal text, 3:1 for large text).

7.3 THE focus indicator on the Morse button and other controls SHALL have at least 3:1 contrast against the adjacent area and SHALL be at least 3 px wide.

7.4 THE Morse button's outline/border SHALL have at least 3:1 contrast against the adjacent background.

7.5 THE system SHALL use system serif and monospace fonts only (no web fonts, no network requests for fonts).

7.6 WHEN the user's system preferences specify prefers-reduced-motion: reduce, THE system SHALL omit all non-essential animations.

7.7 INFORMATION like symbol state, text presence, and focus SHALL be conveyed by shape, text, or semantic HTML, never by colour alone.

## Non-Functional Requirements

- **Offline and zero network:** No runtime network calls; no analytics; no authentication; no backend.
- **No web fonts:** Only system serif and monospace fonts; every font reference must be a system stack with no @import or external URL.
- **localStorage only:** The timing profile is the only data persisted; nothing else is stored.
- **Accessibility (WCAG 2.2 AA):** 4.5:1 contrast for text; 3:1 for focus rings and button outlines; 44 x 44 px minimum clickable targets.
- **Real-time responsiveness:** Input events processed and displayed promptly; speech synthesis triggered immediately.
- **Tech conformance:** TypeScript, Vite, Vitest, unit tests in tests/ui/, jsdom environment for DOM tests.
- **Language:** All UI text and code comments in English; Urdu mode is a separate optional feature.
