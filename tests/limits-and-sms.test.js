import { describe, expect, it } from 'vitest'
import { decideOtpSend, otpLimits } from '../server/ratelimit.js'
import { countSegments, messages } from '../server/sms4free.js'

const zero = { phoneHour: 0, phoneDay: 0, ipHour: 0, globalDay: 0 }

describe('OTP send limits', () => {
  const limits = otpLimits({})
  it('allows under the limits', () => expect(decideOtpSend(zero, limits)).toBeNull())
  it('per phone per hour', () => expect(decideOtpSend({ ...zero, phoneHour: 3 }, limits)).toBe('too_many_codes'))
  it('per phone per day', () => expect(decideOtpSend({ ...zero, phoneDay: 5 }, limits)).toBe('too_many_codes'))
  it('per IP per hour', () => expect(decideOtpSend({ ...zero, ipHour: 10 }, limits)).toBe('too_many_codes'))
  it('global daily cap (configurable)', () => {
    expect(decideOtpSend({ ...zero, globalDay: 100 }, limits)).toBe('sms_daily_cap')
    expect(decideOtpSend({ ...zero, globalDay: 100 }, otpLimits({ SMS_DAILY_CAP: '200' }))).toBeNull()
  })
})

describe('sms', () => {
  it('counts sms4free segments', () => {
    expect(countSegments('א'.repeat(134))).toBe(1)
    expect(countSegments('א'.repeat(135))).toBe(2)
    expect(countSegments('א'.repeat(201))).toBe(2)
    expect(countSegments('א'.repeat(202))).toBe(3)
  })
  it('all templates fit in one SMS', () => {
    const alert = { name: 'ש'.repeat(40), phoneLast4: '4567', staffName: 'ד'.repeat(40), when: '25.12, 10:42' }
    expect(countSegments(messages.otp('123456'))).toBe(1)
    expect(countSegments(messages.redeemed(alert))).toBe(1)
    expect(countSegments(messages.redeemUndone(alert))).toBe(1)
    expect(countSegments(messages.lowBalance(29))).toBe(1)
  })
})
