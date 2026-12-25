import { requireStaff } from '../../guards.js'
import { json } from '../../http.js'
import { getBalance } from '../../sms4free.js'
import { startOfMonthUtc } from '../../time.js'

export async function onRequestGet(context) {
  await requireStaff(context, { owner: true })
  const { DB } = context.env
  const since = startOfMonthUtc()
  const [customers, month, sms, balance] = await Promise.all([
    DB.prepare('SELECT COUNT(*) AS n FROM customers').first(),
    DB.prepare(
      `SELECT COALESCE(SUM(CASE WHEN type = 'punch' AND undone = 0 THEN amount ELSE 0 END), 0) AS punches,
              COALESCE(SUM(CASE WHEN type = 'redeem' AND undone = 0 THEN 1 ELSE 0 END), 0) AS redeems
       FROM events WHERE created_at >= ?`,
    ).bind(since).first(),
    DB.prepare(
      `SELECT purpose, COUNT(*) AS sent, COALESCE(SUM(segments), 0) AS segments,
              COALESCE(SUM(est_cost_ils), 0) AS cost, SUM(CASE WHEN ok = 0 THEN 1 ELSE 0 END) AS failed
       FROM sms_log WHERE created_at >= ? GROUP BY purpose`,
    ).bind(since).all(),
    getBalance(context.env),
  ])
  return json({
    customers: customers.n,
    month: { since, punches: month.punches, redeems: month.redeems },
    sms: { balance, byPurpose: sms.results },
  })
}
