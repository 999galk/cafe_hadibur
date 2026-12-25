import { useEffect, useState } from 'react'
import { api, errorText, formatTime, ltr } from '../api.js'
import PunchGrid from '../PunchGrid.jsx'

const lastEventText = (ev) => {
  if (!ev) return ''
  const what = ev.type === 'redeem' ? 'מימוש קפה חינם' : `ניקוב ${ltr(`+${ev.amount}`)}`
  return `${what} · ${ev.staffName || ''} · ${formatTime(ev.createdAt)}`
}

export default function Register({ me, onSessionLost }) {
  const [query, setQuery] = useState('')
  const [customer, setCustomer] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const fail = (err) => {
    if (err.status === 401) return onSessionLost()
    setError(errorText(err))
  }

  const lookup = async (params) => {
    setError('')
    setToast('')
    setBusy(true)
    try {
      setCustomer(await api(`/api/staff/lookup?${new URLSearchParams(params)}`))
    } catch (err) {
      setCustomer(null)
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  // Opened from the customer's personal QR: /staff?c=<token>
  useEffect(() => {
    const url = new URL(window.location.href)
    const token = url.searchParams.get('c')
    if (!token) return
    url.searchParams.delete('c')
    window.history.replaceState(null, '', url.pathname + url.search)
    lookup({ c: token })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const search = (e) => {
    e.preventDefault()
    const q = query.trim()
    if (!q) return
    const digits = q.replace(/[\s\-+()]/g, '')
    lookup(/^\d{9,}$/.test(digits) ? { phone: q } : { code: q })
  }

  const act = async (path, body, done, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return
    setError('')
    setBusy(true)
    try {
      setCustomer(await api(`/api/${path}`, { method: 'POST', body: { customerId: customer.id, ...body } }))
      setToast(done)
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const c = customer
  return (
    <>
      <form className="pc-panel pc-search" onSubmit={search}>
        <p className="pc-muted">סורקים את ה-QR של הלקוח במצלמה של הטלפון, או מקלידים כאן:</p>
        <div className="pc-search__row">
          <input className="pc-input" aria-label="קוד ידני או מספר טלפון" placeholder="קוד ידני או טלפון"
            value={query} onChange={(e) => setQuery(e.target.value)} dir="ltr" />
          <button className="btn btn--primary" disabled={busy}>חיפוש</button>
        </div>
      </form>

      {error && <p className="pc-error pc-panel" role="alert">{error}</p>}

      {c && (
        <section className="pc-panel pc-customer" aria-live="polite">
          <div className="pc-customer__head">
            <div>
              <h2 className="pc-h2">{c.name}</h2>
              <p className="pc-muted">טלפון …{c.phoneLast4} · קוד <span dir="ltr">{c.shortCode}</span></p>
            </div>
            <button className="pc-link" onClick={() => { setCustomer(null); setToast(''); setQuery('') }}>סגירה</button>
          </div>

          <PunchGrid card={c.card} />
          <p className={`pc-status ${c.card.freeReady ? 'is-free' : ''}`}>
            {c.card.freeReady ? 'מגיע לו/ה קפה חינם!' : `${c.card.filled} ניקובים · עוד ${c.card.toFree} לקפה חינם`}
            {c.card.extra > 0 && ` (${ltr(`+${c.card.extra}`)} לכרטיסייה הבאה)`}
          </p>
          {toast && <p className="pc-info" role="status">{toast}</p>}

          <div className="pc-actions">
            {[1, 2, 3].map((n) => (
              <button key={n} className="btn btn--primary pc-btn-big" disabled={busy}
                onClick={() => act('staff/punch', { amount: n }, `נוקב ${ltr(`+${n}`)} ✓`)}>
                <span dir="ltr">+{n}</span>
              </button>
            ))}
          </div>
          <button className="btn pc-btn-redeem pc-btn-block" disabled={busy || !c.card.freeReady}
            onClick={() => act('staff/redeem', {}, 'מומש קפה חינם ✓', `לממש קפה חינם ל${c.name}?`)}>
            מימוש קפה חינם
          </button>

          {c.lastEvent && (
            <div className="pc-last">
              <span className="pc-muted">פעולה אחרונה: {lastEventText(c.lastEvent)}</span>
              {c.lastEvent.undoable && (
                <button className="pc-link pc-link--danger" disabled={busy}
                  onClick={() => act('staff/undo', {}, 'הפעולה בוטלה', `לבטל: ${lastEventText(c.lastEvent)}?`)}>
                  ביטול
                </button>
              )}
            </div>
          )}

          {me.role === 'owner' && (
            <button className="pc-link pc-small" disabled={busy}
              onClick={() => act('owner/rotate-qr', {}, 'ה-QR של הלקוח הוחלף. הקוד הישן כבר לא עובד.',
                'להחליף את ה-QR של הלקוח? צילומי מסך ישנים יפסיקו לעבוד.')}>
              החלפת QR (אם צילום מסך שלו מסתובב)
            </button>
          )}
        </section>
      )}
    </>
  )
}
