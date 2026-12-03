# Design

## Overview

Speak-Screen is the visible app layer of Dot-Dash, sitting on top of the finished pure MorseDecoder from src/morse/. It provides the user interface: a large Morse key button for one-switch input, a live tape display, speech output via the Web Speech API, and six quick-phrase buttons for carers and pointer users.

The design follows structure.md (UI in src/ui/, storage in src/storage/), accessibility.md, product.md, and the finished morse-decoder spec.

## Architecture

Speak-Screen is built from five modules plus CSS styling. All modules sit in src/ui/, src/speech/, or src/storage/ and consume the public MorseDecoder interface from src/morse/ without importing from it.

### Module responsibilities

- src/speech/speaker.ts: Web Speech API wrapper with voice loading, phrase expansion, utterance lifecycle, graceful fallback.
- src/words/phrases.ts: Six phrases (pure data): WATER (I need water), PAIN (I am in pain), HELP (Please call someone), YES (Yes), NO (No), THANKS (Thank you).
- src/storage/profile-store.ts: localStorage wrapper with loadProfile(), saveProfile(), resetProfile() methods.
- src/ui/input-capture.ts: Input adapter from morse-decoder Task 7, reused. Listens to space bar and pointer events, forwards to MorseDecoder.
- src/ui/app.ts: Main UI orchestrator rendering Morse button, live tape, text display, control buttons, phrase board, and Show Large overlay. Wires input to decoder to display, decoder to speaker, buttons to actions, profile load/save.
- src/ui/styles.css: Telegraph aesthetic with dark warm background, brass accents, system fonts, WCAG 2.2 AA contrast, 3:1 focus rings, prefers-reduced-motion support.

### Module dependency flow

Input -> input-capture.ts -> MorseDecoder -> decoder events -> app.ts (render + storage)
                                                            |
                                                   speaker.ts (speech synthesis)
                                                            |
                                                   profile-store.ts (localStorage)

## Components and Interfaces

### Phrase (src/words/phrases.ts)

`
interface Phrase {
  keyword: string;      // e.g., "WATER"
  morse: string;        // e.g., ".-- .- - . -."
  fullText: string;     // e.g., "I need water"
}
`

### Speaker (src/speech/speaker.ts)

`
interface Speaker {
  speak(text: string): Promise<void>;
  loadVoices(): Promise<void>;
}
`

### ProfileStore (src/storage/profile-store.ts)

`
interface ProfileStore {
  loadProfile(): TimingProfile | null;
  saveProfile(profile: TimingProfile): void;
  resetProfile(): void;
}
`

### App rendering structure

Main screen: Morse button (44x44 px) | Live tape | Text display (aria-live) | Control buttons | Phrase board | Show Large overlay

## Data Models

### UI State (internal to app.ts)

- decoder: MorseDecoder from src/morse/
- speaker: Speaker from src/speech/
- profileStore: ProfileStore from src/storage/
- currentText: string (full decoded text)
- currentTape: Symbol[] (dots/dashes in current letter)
- showLargeOpen: boolean
- lastSpokenPhrase: string

### Speech synthesis flow

Space key | Morse button | Speak button | Enter | Phrase button -> decoder.flush() -> currentText -> expandKeyword() -> speaker.speak() -> utterance

### localStorage persistence

App init: profileStore.loadProfile() -> decoder.loadProfile() -> use defaults if null/corrupt

After each {letter} event: profileStore.saveProfile(decoder.getProfile())

Reset Timing: profileStore.resetProfile() -> decoder reinitialize to defaults

## Implementation notes

- Input-capture.ts (from morse-decoder Task 7) is reused unchanged.
- Speaker.ts wraps window.speechSynthesis with phrase expansion (keyword matching) and voice loading (prefer local English).
- ProfileStore is injectable so tests use fake localStorage.
- All six requirements map to modules:
  - Req 1 (screen, button, tape, controls): app.ts + styles.css
  - Req 2 (input capture): input-capture.ts + app.ts wiring
  - Req 3 (speech, keyword match, voice, fallback): speaker.ts + app.ts
  - Req 4 (phrase board): phrases.ts + app.ts rendering
  - Req 5 (Show Large overlay): app.ts + styles.css
  - Req 6 (profile storage): profile-store.ts + app.ts load/save
  - Req 7 (telegraph look, contrast, fonts, reduced-motion): styles.css
