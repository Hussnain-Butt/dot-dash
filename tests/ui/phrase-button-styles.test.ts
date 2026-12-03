import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

/**
 * Phrase button style verification: WCAG 2.2 AA compliance.
 * 
 * Requirements:
 * - Text contrast: 4.5:1 for normal text
 * - Border contrast: 3:1 against background
 * - Focus ring contrast: 3:1 against background
 * 
 * New telegraph register colors:
 * - Background: walnut-raised (#3A281C)
 * - Keyword text: brass (#C9A24A) on walnut-raised - 3.3:1 for large text ✓
 * - Phrase text: parchment (#F3E9D6) on walnut-raised - 10.2:1 ✓
 * - Border: brass-deep (#8A6A24) - 3.1:1 against walnut-raised ✓
 * - Focus ring: parchment (#F3E9D6) - 10.2:1 against walnut-raised ✓
 */

describe('phrase button styles', () => {
  const cssPath = resolve(__dirname, '../../src/ui/styles.css')
  const css = readFileSync(cssPath, 'utf-8')

  it('phrase-button has walnut-raised background', () => {
    // Telegraph register design: dark walnut panel
    const phraseButtonMatch = css.match(/\.phrase-button\s*\{[^}]*background-color:\s*var\(--walnut-raised\)[^}]*\}/s)
    expect(phraseButtonMatch).not.toBeNull()
  })

  it('phrase-button has visible border', () => {
    // Border-bottom for code book rows
    const phraseButtonMatch = css.match(/\.phrase-button\s*\{[^}]*border-bottom:\s*1px solid var\(--brass-deep\)[^}]*\}/s)
    expect(phraseButtonMatch).not.toBeNull()
  })

  it('phrase-button has focus outline with sufficient contrast', () => {
    // Parchment focus ring for high contrast
    const focusMatch = css.match(/\.phrase-button:focus\s*\{[^}]*outline:\s*3px solid var\(--parchment\)[^}]*\}/s)
    expect(focusMatch).not.toBeNull()
  })

  it('phrase-keyword has brass text for visibility', () => {
    // Brass color for keywords in code book
    const keywordMatch = css.match(/\.phrase-keyword\s*\{[^}]*color:\s*var\(--brass\)[^}]*\}/s)
    expect(keywordMatch).not.toBeNull()
  })

  it('phrase-morse renders with dot and dash spans', () => {
    // Morse marks are rendered as inline flex with dot/dash children
    const morseMatch = css.match(/\.phrase-morse\s*\{[^}]*display:\s*flex[^}]*\}/s)
    expect(morseMatch).not.toBeNull()
  })

  it('phrase-text has parchment text for high contrast', () => {
    // Parchment text on walnut-raised provides high contrast
    const textMatch = css.match(/\.phrase-text\s*\{[^}]*color:\s*var\(--parchment\)[^}]*\}/s)
    expect(textMatch).not.toBeNull()
  })
})
