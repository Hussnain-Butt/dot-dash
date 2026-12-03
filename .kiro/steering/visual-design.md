---
inclusion: fileMatch
fileMatchPattern:
  - src/ui/**
  - tests/ui/**
---

# Dot-Dash — Visual Design

## Concept

The 1844 Morse register, which embossed dots and dashes on a paper strip, brought back as a voice. One memorable element, the live register tape; everything else quiet and disciplined.

## Color Palette (CSS custom properties)

| Property | Color | Hex | Use |
|----------|-------|-----|-----|
| `--walnut` | Walnut | `#2B1D14` | Page background |
| `--walnut-raised` | Walnut raised | `#3A281C` | Panel backgrounds |
| `--paper` | Paper | `#EFE6D2` | Tape and message background |
| `--ink` | Ink | `#1E2A3A` | Marks and text on paper |
| `--brass` | Brass | `#C9A24A` | Key and primary button |
| `--brass-deep` | Brass deep | `#8A6A24` | Borders and pressed brass |
| `--verdigris` | Verdigris | `#5FA08C` | Active and speaking state (panel border, lamp) |
| `--verdigris-dark` | Verdigris dark | `#2E6B58` | Text on paper (4.5:1 on #EFE6D2) |
| `--parchment` | Parchment | `#F3E9D6` | Text on walnut |

Every text-background pair must maintain at least 4.5:1 contrast ratio.

## Typography

System fonts only:

- **Serif stack** (Palatino Linotype, Book Antiqua, Palatino, Georgia, serif): headings, labels, phrase sentences
- **Typewriter stack** (Courier New, Courier, ui-monospace, monospace): decoded message, keywords, register marks text — because the message is the telegram

**Label style**: Sentence case for every label; no all-caps labels, no eyebrow labels above headings, no arrows in button text.

## Layout

- Max width: 1100px, centred horizontally with auto side margins
- Responsive: two-column on wide screens, stacked on narrow screens

### Header

- Name: **Dot-Dash**
- Tagline: Type with one key. Your words are spoken aloud.

### How to Use (details element)

Native `<details>` element, titled "How to type" with four short lines:

1. Short press for a dot, long press for a dash
2. Pause to finish a letter, a longer pause adds a space
3. Eight dots erase the last letter
4. Dot dash dot dash speaks your message

### Register Tape

A paper strip with:

- Faint center line
- Each dot: small filled ink circle
- Each dash: rounded ink bar
- Drawn with `<span>` elements
- Newest at the right, older marks scroll off to the left
- Each committed letter printed in typewriter face (18px or larger) under its group of marks, centred under the group
- Group in progress at the right edge
- Keep the last 40 symbols
- `aria-hidden="true"` (message panel is the aria-live region)

### Two-column Row

Wide screens: message panel left, key right
Narrow screens: stacked, key full width and at least 40vh tall

#### Message Panel

Paper-like telegram form with:

- Decoded text at least 40px in typewriter face
- Hint: "Your message appears here" when empty
- While speech plays:
  - Show "Speaking: " and the spoken sentence under the message
  - Add verdigris left border
  - Remove both when speech ends

#### The Key

Large brass plate on walnut plinth with:

- Label: "Press and hold"
- Sub-label: "Space bar or tap"
- Verdigris contact lamp on plinth (12px inset from top-left corner)
- While pressed:
  - Plate moves down 4px
  - Shadow shrinks
  - Contact lamp lights
  - Label reads "Sending"
- With `prefers-reduced-motion`: keep lamp and label, drop movement
- Never rely on color alone for state

### Action Row

- **Speak**: primary brass button
- **Undo**, **Clear**, **Show large**: outlined secondary buttons

### Code Book

Six quick phrases styled like a telegraph code book:

- Each row: full-width button, at least 56px high
- Keyword in typewriter face
- Morse marks drawn with same dot/dash shapes as tape
- Sentence in serif face
- Rows separated by thin brass-deep rules
- Three-column grid on wide screens (900px+): keyword (120px), marks (200px), sentence (flex)
- Single-column stack on narrow screens (below 900px)
- Activating a row speaks its sentence

### Footer

Quiet footer with:

- "Reset timing" button
- Learned timing display: "Your timing: dot N ms, dash N ms"
- Rounded from decoder profile
- Updated after each committed letter (adaptive learning visible)

## Accessibility

- 3px parchment focus ring with 2px offset on every control
- Targets at least 44px
- `prefers-reduced-motion`: removes all animation
- `forced-colors` mode: keeps borders and lamp visible
- No horizontal scroll at 320px width
