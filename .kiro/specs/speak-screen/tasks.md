# Implementation Plan

## Overview

The app must ship tomorrow, so exactly three tasks: (1) the word/phrase and storage modules with unit tests, (2) input capture wired through to speech with jsdom tests, (3) the UI look and accessibility checks.

## Task Dependency Graph

```json
{
  "waves": [
    {
      "id": 1,
      "tasks": ["1"],
      "description": "Phrases, speaker, profile-store foundation"
    },
    {
      "id": 2,
      "tasks": ["2"],
      "dependsOn": [1],
      "description": "Input-capture, app.ts, Show Large"
    },
    {
      "id": 3,
      "tasks": ["3"],
      "dependsOn": [2],
      "description": "Styles, accessibility verification"
    }
  ]
}
```

## Tasks

- [x] 1. Phrases, speaker, and profile store with unit tests (no DOM)

Deliverables: src/words/phrases.ts (Phrase interface, PHRASES array, expandKeyword helper), src/speech/speaker.ts (Speaker class with loadVoices and speak methods), src/storage/profile-store.ts (ProfileStore interface), tests/speech/speaker.test.ts (phrase expansion, voice loading), tests/storage/profile-store.test.ts (load/save/reset localStorage).

Verification: npm test passes. No DOM touched. ProfileStore is injectable with fake localStorage.

- [ ] 2. Input capture, app.ts wiring, and jsdom tests

Deliverables: src/ui/input-capture.ts (from morse-decoder Task 7), src/ui/app.ts (render Morse button, live tape, text display, control buttons, phrase board, Show Large overlay), tests/ui/app.test.ts (input produces press/release, decoder events update tape/text, speaker called on speak, phrase buttons work).

Verification: npm test passes. App wires input through to spoken speech with fake speaker and fake storage. No web fonts. Focus indicators visible.

- [ ] 3. Telegraph aesthetic, Show Large, and accessibility verification

Deliverables: src/ui/styles.css (dark warm background, brass accents, system serif/monospace fonts, WCAG 2.2 AA contrast 4.5:1 or 3:1 large, 3:1 focus rings, prefers-reduced-motion), Morse button visual (embossed when released, 44x44 px), Show Large overlay (48 px+ serif text, Escape support), aria-labels (Morse Key, Undo, Speak message, Clear text, Show large text, Reset timing), live region (aria-live polite).

Verification: npm run build produces no warnings. Manual: press space, see tape and text update; click Show Large, see large text; press Escape, focus returns. Browser DevTools verify contrast, target sizes, focus, no colour-alone info. Set OS prefers-reduced-motion, reload, verify no animations.

## Notes

All requirements covered. All three tasks must pass npm test before merge.