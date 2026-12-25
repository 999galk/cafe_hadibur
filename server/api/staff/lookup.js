import { customerStaffView } from '../../customers.js'
import { requireStaff } from '../../guards.js'
import { HttpError, json } from '../../http.js'
import { normalizeIsraeliMobile } from '../../phone.js'

// GET /api/staff/lookup?c=<qr token> | ?code=<short code> | ?phone=<05X…>
export async function onRequestGet(context) {
  const staff = await requireStaff(context)
  const q = new URL(context.request.url).searchParams
  const { DB } = context.env
  let row = null
  if (q.get('c')) {
    row = await DB.prepare('SELECT * FROM customers WHERE qr_token = ?').bind(q.get('c')).first()
  } else if (q.get('code')) {
    row = await DB.prepare('SELECT * FROM customers WHERE short_code = ?').bind(q.get('code').trim().toUpperCase()).first()
  } else if (q.get('phone')) {
    const phone = normalizeIsraeliMobile(q.get('phone'))
    if (!phone) throw new HttpError(400, 'bad_phone')
    row = await DB.prepare('SELECT * FROM customers WHERE phone = ?').bind(phone).first()
  } else {
    throw new HttpError(400, 'missing_query')
  }
  if (!row) throw new HttpError(404, 'not_found')
  return json(await customerStaffView(context.env, row, staff))
}
