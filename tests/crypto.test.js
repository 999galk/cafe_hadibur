import { describe, expect, it } from 'vitest'
import { SHORT_CODE_ALPHABET, hmacHex, randomDigits, randomShortCode, randomToken, safeEqual, sha256Hex } from '../server/crypto.js'

describe('crypto helpers', () => {
  it('HMAC-SHA256 matches the standard test vector', async () => {
    expect(await hmacHex('key', 'The quick brown fox jumps over the lazy dog')).toBe(
      'f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8',
    )
  })

  it('PIN hash matches scripts/create_owner.py (python hmac, same inputs)', async () => {
    expect(await hmacHex('test-pepper', '123456')).toBe('f751fa825c5baab291fae960cb4ad0ed28e78f4688e797a3d446a885df6e1920')
  })

  it('sha256', async () => {
    expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })

  it('random values have the right shape', () => {
    for (let i = 0; i < 200; i++) {
      expect(randomDigits(6)).toMatch(/^\d{6}$/)
      const code = randomShortCode()
      expect(code).toHaveLength(6)
      for (const ch of code) expect(SHORT_CODE_ALPHABET).toContain(ch)
    }
    expect(randomToken(16)).toMatch(/^[A-Za-z0-9_-]{22}$/)
  })

  it('safeEqual', () => {
    expect(safeEqual('abc', 'abc')).toBe(true)
    expect(safeEqual('abc', 'abd')).toBe(false)
    expect(safeEqual('abc', 'ab')).toBe(false)
    expect(safeEqual(null, 'ab')).toBe(false)
  })
})
