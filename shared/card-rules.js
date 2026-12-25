// Punch-card rules, shared by the API (server/) and the UI (src/punch/).
// 9 punches fill the card; the 10th coffee is free. Extra punches carry over.

export const PUNCHES_FOR_FREE = 9
export const CARD_SLOTS = PUNCHES_FOR_FREE + 1
export const MAX_PUNCH_PER_ACTION = 5

export class RuleError extends Error {
  constructor(code) {
    super(code)
    this.code = code
  }
}

export function applyPunch(punches, amount) {
  if (!Number.isInteger(amount) || amount < 1 || amount > MAX_PUNCH_PER_ACTION) {
    throw new RuleError('bad_amount')
  }
  return punches + amount
}

export const canRedeem = (punches) => punches >= PUNCHES_FOR_FREE

export function applyRedeem(punches) {
  if (!canRedeem(punches)) throw new RuleError('not_enough_punches')
  return punches - PUNCHES_FOR_FREE
}

// Punch count after reversing `event` (the card's latest live event).
export function reverseEvent(punches, event) {
  if (event.type === 'punch') {
    if (punches < event.amount) throw new RuleError('undo_conflict')
    return punches - event.amount
  }
  if (event.type === 'redeem') return punches + PUNCHES_FOR_FREE
  throw new RuleError('not_undoable')
}

export function cardView(punches) {
  return {
    punches,
    filled: Math.min(punches, PUNCHES_FOR_FREE),
    extra: Math.max(0, punches - PUNCHES_FOR_FREE),
    toFree: Math.max(0, PUNCHES_FOR_FREE - punches),
    freeReady: canRedeem(punches),
    slots: CARD_SLOTS,
  }
}
