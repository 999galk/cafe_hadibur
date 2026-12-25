// Israeli mobile numbers only (sms4free sends to 05X numbers only). Canonical form: 9725XXXXXXXX.
export function normalizeIsraeliMobile(input) {
  if (typeof input !== 'string') return null
  let d = input.replace(/[\s\-().]/g, '')
  if (d.startsWith('+')) d = d.slice(1)
  if (d.startsWith('00972')) d = d.slice(2)
  if (d.startsWith('972')) d = '0' + d.slice(3)
  if (!/^05\d{8}$/.test(d)) return null
  return '972' + d.slice(1)
}

export const last4 = (phone) => (phone ? phone.slice(-4) : '')

export function formatLocal(phone) {
  const local = '0' + phone.slice(3)
  return `${local.slice(0, 3)}-${local.slice(3)}`
}
