import { useEffect, useState } from 'react'
import { api, errorText } from '../api.js'

const PURPOSE = { otp: 'קודי אימות', alert: 'התראות מימוש', low_balance: 'התראות יתרה' }
const ils = (n) => `₪${Number(n).toFixed(2)}`

export default function Summary({ onPrint }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/api/owner/summary').then(setData).catch((e) => setError(errorText(e)))
  }, [])

  const totalCost = data ? data.sms.byPurpose.reduce((s, p) => s + p.cost, 0) : 0

  return (
    <>
      {error && <p className="pc-error pc-panel" role="alert">{error}</p>}
      {data && (
        <>
          <section className="pc-panel">
            <h2 className="pc-h2">החודש</h2>
            <div className="pc-stats">
              <div><strong>{data.customers}</strong><span>כרטיסיות</span></div>
              <div><strong>{data.month.punches}</strong><span>ניקובים</span></div>
              <div><strong>{data.month.redeems}</strong><span>קפה חינם</span></div>
            </div>
          </section>

          <section className="pc-panel">
            <h2 className="pc-h2">SMS</h2>
            <p>
              יתרה ב-sms4free:{' '}
              <strong>{data.sms.balance === null ? 'לא זמינה' : `${data.sms.balance} הודעות`}</strong>
            </p>
            <ul className="pc-list">
              {data.sms.byPurpose.map((p) => (
                <li key={p.purpose} className="pc-list__item">
                  <span>{PURPOSE[p.purpose] || p.purpose}</span>
                  <span>{p.sent} נשלחו{p.failed ? ` · ${p.failed} נכשלו` : ''} · {ils(p.cost)}</span>
                </li>
              ))}
              {!data.sms.byPurpose.length && <li className="pc-muted">עדיין לא נשלחו הודעות החודש.</li>}
            </ul>
            <p className="pc-muted">עלות משוערת החודש: {ils(totalCost)} (לפי מחיר החבילה, לפני מע"מ)</p>
          </section>
        </>
      )}

      <section className="pc-panel">
        <h2 className="pc-h2">שלט לקופה</h2>
        <p className="pc-muted">ה-QR בשלט מוביל לכתובת שממנה פותחים את הדף הזה. כדאי להדפיס מהדומיין הסופי של האתר.</p>
        <button className="btn btn--primary" onClick={onPrint}>פתיחת שלט להדפסה</button>
      </section>
    </>
  )
}
