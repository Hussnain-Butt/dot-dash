import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { resolve } from 'path'

/**
 * Layout style verification for register tape, contact lamp, and code book grid.
 * 
 * Requirements:
 * - Register tape hides horizontal scrollbar while showing newest marks at right
 * - Register tape letters are at least 1.125rem (18px)
 * - Contact lamp is in the plinth at top-right with 12px inset
 * - Code book marks stay on one line with proper spacing
 * - Code book grid uses three columns from 700px up, stacks below
 */

describe('layout styles', () => {
  const cssPath = resolve(__dirname, '../../src/ui/styles.css')
  const css = readFileSync(cssPath, 'utf-8')

  describe('register tape scrollbar', () => {
    it('hides horizontal scrollbar with overflow-x hidden', () => {
      const tapeMatch = css.match(/\.register-tape\s*\{[^}]*overflow-x:\s*hidden[^}]*\}/s)
      expect(tapeMatch).not.toBeNull()
    })

    it('hides scrollbar with scrollbar-width none', () => {
      const tapeMatch = css.match(/\.register-tape\s*\{[^}]*scrollbar-width:\s*none[^}]*\}/s)
      expect(tapeMatch).not.toBeNull()
    })

    it('hides webkit scrollbar', () => {
      const webkitMatch = css.match(/\.register-tape::-webkit-scrollbar\s*\{[^}]*display:\s*none[^}]*\}/s)
      expect(webkitMatch).not.toBeNull()
    })
  })

  describe('register tape letter size', () => {
    it('letter-marker is at least 1.125rem (18px)', () => {
      const letterMatch = css.match(/\.letter-marker\s*\{[^}]*font-size:\s*1\.125rem[^}]*\}/s)
      expect(letterMatch).not.toBeNull()
    })
  })

  describe('contact lamp position', () => {
    it('key-plinth has top padding for lamp clearance', () => {
      const plinthMatch = css.match(/\.key-plinth\s*\{[^}]*padding:\s*2\.5rem\s+1\.5rem\s+1\.5rem\s+1\.5rem[^}]*\}/s)
      expect(plinthMatch).not.toBeNull()
    })

    it('contact lamp is positioned at top-right with 12px inset', () => {
      const lampMatch = css.match(/\.contact-lamp\s*\{[^}]*top:\s*12px[^}]*right:\s*12px[^}]*\}/s)
      expect(lampMatch).not.toBeNull()
    })

    it('contact lamp is at least 16px with visible ring', () => {
      const lampMatch = css.match(/\.contact-lamp\s*\{[^}]*min-width:\s*16px[^}]*min-height:\s*16px[^}]*border:\s*2px solid var\(--brass-deep\)[^}]*\}/s)
      expect(lampMatch).not.toBeNull()
    })
  })

  describe('code book marks wrapping', () => {
    it('phrase-morse container allows wrapping between letter groups', () => {
      const morseMatch = css.match(/\.phrase-morse\s*\{[^}]*display:\s*inline-flex[^}]*flex-wrap:\s*wrap[^}]*\}/s)
      expect(morseMatch).not.toBeNull()
    })

    it('morse-letter-group keeps marks of one letter on same line', () => {
      const letterGroupMatch = css.match(/\.morse-letter-group\s*\{[^}]*display:\s*inline-flex[^}]*flex-wrap:\s*nowrap[^}]*\}/s)
      expect(letterGroupMatch).not.toBeNull()
    })

    it('phrase-morse has 4px gap between letter groups', () => {
      const gapMatch = css.match(/\.phrase-morse\s*\{[^}]*gap:\s*4px[^}]*\}/s)
      expect(gapMatch).not.toBeNull()
    })

    it('phrase-morse has row-gap for wrapped lines below 700px', () => {
      const rowGapMatch = css.match(/\.phrase-morse\s*\{[^}]*row-gap:\s*4px[^}]*\}/s)
      expect(rowGapMatch).not.toBeNull()
    })
  })

  describe('code book grid layout', () => {
    it('phrase-button stacks on narrow screens (default single column)', () => {
      const mobileMatch = css.match(/\.phrase-button\s*\{[^}]*grid-template-columns:\s*1fr[^}]*\}/s)
      expect(mobileMatch).not.toBeNull()
    })

    it('phrase-button uses three-column grid from 700px up', () => {
      const wideMatch = css.match(/@media\s*\(min-width:\s*700px\)\s*\{[^}]*\.phrase-button\s*\{[^}]*grid-template-columns:\s*minmax\(6rem,\s*auto\)\s+max-content\s+1fr[^}]*\}/s)
      expect(wideMatch).not.toBeNull()
    })
  })
})
