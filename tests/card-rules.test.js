import { describe, expect, it } from 'vitest'
import { PUNCHES_FOR_FREE, RuleError, applyPunch, applyRedeem, cardView, reverseEvent } from '../shared/card-rules.js'

describe('card rules', () => {
  it('9 punches fill the card', () => {
    expect(PUNCHES_FOR_FREE).toBe(9)
    expect(cardView(8)).toMatchObject({ filled: 8, toFree: 1, freeReady: false, extra: 0, slots: 10 })
    expect(cardView(9)).toMatchObject({ filled: 9, toFree: 0, freeReady: true })
  })

  it('punch accepts 1..5 only', () => {
    expect(applyPunch(3, 2)).toBe(5)
    for (const bad of [0, 6, 1.5, '1', -1]) expect(() => applyPunch(0, bad)).toThrow(RuleError)
  })

  it('redeem subtracts 9 and keeps the carry-over', () => {
    expect(applyRedeem(9)).toBe(0)
    expect(applyRedeem(10)).toBe(1)
    expect(cardView(10)).toMatchObject({ filled: 9, extra: 1, freeReady: true })
    expect(() => applyRedeem(8)).toThrow('not_enough_punches')
  })

  it('reverses the latest event', () => {
    expect(reverseEvent(5, { type: 'punch', amount: 2 })).toBe(3)
    expect(reverseEvent(0, { type: 'redeem', amount: 9 })).toBe(9)
    expect(() => reverseEvent(1, { type: 'punch', amount: 2 })).toThrow('undo_conflict')
    expect(() => reverseEvent(1, { type: 'undo', amount: 2 })).toThrow('not_undoable')
  })
})
