export class ApiError extends Error {
  constructor(code, status) {
    super(code)
    this.code = code
    this.status = status
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  let res
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('network', 0)
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(data?.error || 'server_error', res.status)
  return data
}

const MESSAGES = {
  network: 'אין חיבור לאינטרנט. נסו שוב.',
  bad_phone: 'צריך מספר נייד ישראלי תקין (05X).',
  too_many_codes: 'נשלחו יותר מדי קודים למספר הזה. נסו שוב בעוד שעה.',
  sms_daily_cap: 'שליחת הקודים מושהית זמנית. אפשר לבקש עזרה בקופה.',
  sms_failed: 'לא הצלחנו לשלוח SMS. נסו שוב בעוד רגע.',
  bad_code: 'הקוד שגוי. נסו שוב.',
  code_expired: 'הקוד פג תוקף. בקשו קוד חדש.',
  too_many_attempts: 'יותר מדי ניסיונות. נסו שוב מאוחר יותר.',
  bad_name: 'נא להזין שם (עד 40 תווים).',
  not_logged_in: 'צריך להתחבר מחדש.',
  bad_pin: 'קוד העובד שגוי.',
  not_found: 'לא נמצאה כרטיסייה.',
  missing_query: 'הקלידו קוד או מספר טלפון.',
  bad_amount: 'כמות ניקובים לא תקינה.',
  not_enough_punches: 'אין מספיק ניקובים למימוש.',
  nothing_to_undo: 'אין פעולה לבטל.',
  undo_window_passed: 'עברו יותר מ-15 דקות. רק הבעלים יכולים לבטל.',
  undo_conflict: 'הכרטיסייה התעדכנה בינתיים. רעננו ונסו שוב.',
  concurrent_update: 'הכרטיסייה התעדכנה בינתיים. רעננו ונסו שוב.',
  owner_only: 'הפעולה זמינה רק לבעלים.',
  cannot_disable_self: 'אי אפשר להשבית את החשבון של עצמך.',
}

export const errorText = (err) => MESSAGES[err?.code] || 'משהו השתבש. נסו שוב.'

const timeFmt = new Intl.DateTimeFormat('he-IL', {
  timeZone: 'Asia/Jerusalem',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})
export const ltr = (s) => `\u2066${s}\u2069`

export const formatTime = (ms) => timeFmt.format(new Date(ms))
