import { hmacHex, randomDigits } from './crypto.js'

// Creates or re-keys a PIN, retrying on the (unlikely) collision with another employee's PIN.
export async function assignNewPin(env, write) {
  for (let attempt = 0; attempt < 10; attempt++) {
    const pin = randomDigits(6)
    try {
      await write(await hmacHex(env.PIN_PEPPER, pin))
      return pin
    } catch (e) {
      if (!String(e?.message || '').includes('UNIQUE constraint failed: staff.pin_hash')) throw e
    }
  }
  throw new Error('could not allocate a unique PIN')
}
