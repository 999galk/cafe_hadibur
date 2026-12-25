import { describe, expect, it } from 'vitest'
import { formatLocal, last4, normalizeIsraeliMobile } from '../server/phone.js'

describe('normalizeIsraeliMobile', () => {
  it.each([
    ['0521234567', '972521234567'],
    ['052-123-4567', '972521234567'],
    ['+972 52 123 4567', '972521234567'],
    ['972521234567', '972521234567'],
    ['00972521234567', '972521234567'],
    ['(052) 1234567', '972521234567'],
  ])('%s -> %s', (input, expected) => expect(normalizeIsraeliMobile(input)).toBe(expected))

  it.each(['', '031234567', '05212345', '052123456789', '+15551234567', 'abc', null, 521234567])('rejects %s', (input) =>
    expect(normalizeIsraeliMobile(input)).toBeNull(),
  )

  it('formats', () => {
    expect(formatLocal('972521234567')).toBe('052-1234567')
    expect(last4('972521234567')).toBe('4567')
  })
})
