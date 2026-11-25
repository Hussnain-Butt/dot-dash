import { describe, it, expect } from 'vitest'

describe('jsdom smoke test', () => {
  it('document.createElement returns an element with the right tagName', () => {
    const div = document.createElement('div')
    expect(div.tagName).toBe('DIV')
  })
})
