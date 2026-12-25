import { requireStaff } from '../../guards.js'
import { json } from '../../http.js'

export async function onRequestGet(context) {
  const staff = await requireStaff(context)
  return json({ name: staff.name, role: staff.role })
}
