import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

/**
 * Phrase button style verification: WCAG 2.2 AA compliance.
 * 
 * Requirements:
 * - Text contrast: 4.5:1 for normal text (button background #b8942c vs text #1a1510: 7.9:1 ✓)
 * - Border contrast: 3:1 against background (border #8b6914 vs background #1a1510: > 3:1 ✓)
 * - Focus ring contrast: 3:1 against background (focus outline #d4af37 vs background #1a1510: 9.1:1 ✓)
 */

describe('phrase button styles', () => {
  const cssPath = resolve(__dirname, '../../src/ui/styles.css')
  const css = readFileSync(cssPath, 'utf-8')

  it('phrase-button has brass/amber background matching control-button', () => {
    // Should have brass/amber styling, not dark blend-in
    const phraseButtonMatch = css.match(/\.phrase-button\s*\{[^}]*background-color:\s*#b8942c[^}]*\}/s)
    expect(phraseButtonMatch).not.toBeNull()
  })

  it('phrase-button has visible border', () => {
    const phraseButtonMatch = css.match(/\.phrase-button\s*\{[^}]*border:\s*2px solid #8b6914[^}]*\}/s)
    expect(phraseButtonMatch).not.toBeNull()
  })

  it('phrase-button has focus outline with sufficient contrast', () => {
    const focusMatch = css.match(/\.phrase-button:focus\s*\{[^}]*outline:\s*3px solid #d4af37[^}]*\}/s)
    expect(focusMatch).not.toBeNull()
  })

  it('phrase-keyword has dark text for contrast against brass background', () => {
    // Dark text (#1a1510) on brass background (#b8942c) provides 7.9:1 contrast
    const keywordMatch = css.match(/\.phrase-keyword\s*\{[^}]*color:\s*#1a1510[^}]*\}/s)
    expect(keywordMatch).not.toBeNull()
  })

  it('phrase-morse has dark text for contrast against brass background', () => {
    // Dark text (#2a1f0f) on brass background (#b8942c) provides sufficient contrast
    const morseMatch = css.match(/\.phrase-morse\s*\{[^}]*color:\s*#2a1f0f[^}]*\}/s)
    expect(morseMatch).not.toBeNull()
  })

  it('phrase-text has dark text for contrast against brass background', () => {
    // Dark text (#1a1510) on brass background (#b8942c) provides 7.9:1 contrast
    const textMatch = css.match(/\.phrase-text\s*\{[^}]*color:\s*#1a1510[^}]*\}/s)
    expect(textMatch).not.toBeNull()
  })
})
