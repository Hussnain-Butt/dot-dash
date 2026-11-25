import { describe, it, expect } from 'vitest'
import { assert, property, nat } from 'fast-check'

describe('smoke test', () => {
  it('asserts the toolchain works', () => {
    expect(1 + 1).toBe(2)
  })

  it('runs in the node environment (no DOM)', () => {
    expect(typeof document).toBe('undefined')
  })

  it('fast-check: addition is commutative', () => {
    assert(property(nat(1000), nat(1000), (a, b) => a + b === b + a))
  })
})
