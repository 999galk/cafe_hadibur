import { useCallback, useEffect, useRef, useState } from 'react'
import { business } from '../../data/content.js'
import { useLegal } from '../../components/LegalModals.jsx'
import { api, errorText } from '../api.js'
import PunchGrid from '../PunchGrid.jsx'
import QrCode from '../QrCode.jsx'

const POLL_MS = 4000
const RESEND_AFTER_S = 60

function PhoneStep({ initialPhone, onSent }) {
  const { open } = useLegal()
  const [phone, setPhone] = useState(initialPhone)
  const [agree, setAgree] = useState(false)
  const [remember, setRemember] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await api('/api/auth/otp/request', { method: 'POST', body: { phone } })
      onSent(phone, remember)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="pc-panel" onSubmit={submit}>
      <h2 className="pc-h2">כניסה לכרטיסייה</h2>
      <p className="pc-muted">9 קפה, והעשירי עלינו. נשלח קוד אימות ב-SMS.</p>
      <label className="pc-label" htmlFor="phone">מספר נייד</label>
      <input id="phone" className="pc-input" type="tel" inputMode="tel" autoComplete="tel" placeholder="05X-XXXXXXX"
        value={phone} onChange={(e) => setPhone(e.target.value)} required dir="ltr" />

      <label className="pc-check">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} required />
        <span>
          קראתי ואני מסכים/ה ל<button type="button" className="pc-link" onClick={() => open('terms')}>תנאי השימוש</button>{' '}
          ול<button type="button" className="pc-link" onClick={() => open('privacy')}>מדיניות הפרטיות</button>
        </span>
      </label>
      <label className="pc-check">
        <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
        <span>לזכור אותי במכשיר הזה (שומר עוגייה)</span>
      </label>

      {error && <p className="pc-error" role="alert">{error}</p>}
      <button className="btn btn--primary pc-btn-block" disabled={busy || !agree}>{busy ? 'שולחים…' : 'שלחו לי קוד'}</button>
    </form>
  )
}

function CodeStep({ phone, remember, onVerified, onBack }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [wait, setWait] = useState(RESEND_AFTER_S)

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  const verify = async (value) => {
    setError('')
    setBusy(true)
    try {
      const res = await api('/api/auth/otp/verify', { method: 'POST', body: { phone, code: value, remember } })
      onVerified(res.needsName)
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  const onChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6)
    setCode(value)
    if (value.length === 6 && !busy) verify(value)
  }

  const resend = async () => {
    setError('')
    setInfo('')
    try {
      await api('/api/auth/otp/request', { method: 'POST', body: { phone } })
      setInfo('שלחנו קוד חדש.')
      setWait(RESEND_AFTER_S)
    } catch (err) {
      setError(errorText(err))
    }
  }

  return (
    <form className="pc-panel" onSubmit={(e) => { e.preventDefault(); if (code.length === 6) verify(code) }}>
      <h2 className="pc-h2">הקלידו את הקוד</h2>
      <p className="pc-muted">שלחנו קוד בן 6 ספרות ל-<span dir="ltr">{phone}</span></p>
      <label className="pc-label" htmlFor="otp">קוד אימות</label>
      <input id="otp" className="pc-input pc-input--code" type="text" inputMode="numeric" autoComplete="one-time-code"
        pattern="\d{6}" maxLength={6} value={code} onChange={onChange} autoFocus dir="ltr" required />
      {error && <p className="pc-error" role="alert">{error}</p>}
      {info && <p className="pc-info" role="status">{info}</p>}
      <button className="btn btn--primary pc-btn-block" disabled={busy || code.length !== 6}>{busy ? 'בודקים…' : 'כניסה'}</button>
      <div className="pc-row-links">
        <button type="button" className="pc-link" onClick={onBack}>החלפת מספר</button>
        <button type="button" className="pc-link" onClick={resend} disabled={wait > 0}>
          {wait > 0 ? `שליחה חוזרת בעוד ${wait} שנ׳` : 'שליחת קוד חדש'}
        </button>
      </div>
    </form>
  )
}

function NameStep({ onSaved }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      onSaved(await api('/api/me', { method: 'PATCH', body: { name } }))
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <form className="pc-panel" onSubmit={submit}>
      <h2 className="pc-h2">נעים להכיר!</h2>
      <p className="pc-muted">איך קוראים לך? כך נזהה אותך בקופה.</p>
      <label className="pc-label" htmlFor="name">שם</label>
      <input id="name" className="pc-input" autoComplete="given-name" maxLength={40} value={name}
        onChange={(e) => setName(e.target.value)} autoFocus required />
      {error && <p className="pc-error" role="alert">{error}</p>}
      <button className="btn btn--primary pc-btn-block" disabled={busy || !name.trim()}>יאללה, לכרטיסייה</button>
    </form>
  )
}

function CardView({ me, pulseFrom, news, onLogout, onDelete }) {
  const { card } = me
  const staffUrl = `${window.location.origin}/staff?c=${encodeURIComponent(me.qrToken)}`
  return (
    <>
      <section className="pc-panel pc-card">
        <h2 className="pc-h2">היי {me.name} 👋</h2>
        <PunchGrid card={card} pulseFrom={pulseFrom} />
        <p className={`pc-status ${card.freeReady ? 'is-free' : ''}`} role="status" aria-live="polite">
          {news && <strong className="pc-news">{news} </strong>}
          {card.freeReady ? 'קפה חינם מחכה לך ☕ הראו את המסך בקופה' : `עוד ${card.toFree} ניקובים לקפה חינם`}
          {card.extra > 0 && <span className="pc-muted"> (<bdi>+{card.extra}</bdi> לכרטיסייה הבאה)</span>}
        </p>
      </section>

      <section className="pc-panel pc-center">
        <p className="pc-strong">בקופה מראים את הקוד הזה</p>
        <QrCode value={staffUrl} label="קוד QR אישי לסריקה בקופה" />
        <p className="pc-muted">קוד ידני: <span className="pc-code" dir="ltr">{me.shortCode}</span></p>
        {me.redeemedTotal > 0 && <p className="pc-muted">כבר נהנית מ-{me.redeemedTotal} קפה חינם 🎉</p>}
      </section>

      <details className="pc-panel pc-tip">
        <summary>טיפ: לשמור את הכרטיסייה במסך הבית</summary>
        <p>פותחים את תפריט הדפדפן (או תפריט השיתוף באייפון) ובוחרים "הוספה למסך הבית". הכרטיסייה תיפתח בלחיצה אחת.</p>
      </details>

      <div className="pc-row-links pc-foot-actions">
        <button className="pc-link" onClick={onLogout}>התנתקות</button>
        <button className="pc-link pc-link--danger" onClick={onDelete}>מחיקת הכרטיסייה</button>
      </div>
    </>
  )
}

export default function CardApp() {
  const { open } = useLegal()
  const [step, setStep] = useState('loading') // loading | phone | code | name | card
  const [phone, setPhone] = useState('')
  const [remember, setRemember] = useState(false)
  const [me, setMe] = useState(null)
  const [pulseFrom, setPulseFrom] = useState(null)
  const [news, setNews] = useState('')
  const lastPunches = useRef(null)
  const lastRedeemed = useRef(0)

  const applyMe = useCallback((data) => {
    const prev = lastPunches.current
    if (prev !== null && data.card.punches > prev) {
      setPulseFrom(Math.min(prev, 9))
      setNews(data.card.punches - prev === 1 ? 'ניקוב חדש!' : `${data.card.punches - prev} ניקובים חדשים!`)
    } else if (prev !== null && data.redeemedTotal > lastRedeemed.current) {
      setPulseFrom(null)
      setNews('בתיאבון! ☕')
    }
    lastPunches.current = data.card.punches
    lastRedeemed.current = data.redeemedTotal
    setMe(data)
  }, [])

  const load = useCallback(async () => {
    try {
      const data = await api('/api/me')
      applyMe(data)
      setStep(data.name ? 'card' : 'name')
    } catch (err) {
      if (err.status === 401) {
        lastPunches.current = null
        setStep('phone')
      }
    }
  }, [applyMe])

  useEffect(() => {
    load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Live updates while the card is on screen.
  useEffect(() => {
    if (step !== 'card') return
    const tick = () => document.visibilityState === 'visible' && load()
    const id = setInterval(tick, POLL_MS)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [step, load])

  useEffect(() => {
    if (!news) return
    const t = setTimeout(() => {
      setNews('')
      setPulseFrom(null)
    }, 6000)
    return () => clearTimeout(t)
  }, [news])

  const logout = async () => {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => {})
    setMe(null)
    lastPunches.current = null
    setStep('phone')
  }

  const remove = async () => {
    if (!window.confirm('למחוק את הכרטיסייה ואת כל הניקובים? אי אפשר לשחזר.')) return
    try {
      await api('/api/me', { method: 'DELETE' })
      setMe(null)
      lastPunches.current = null
      setPhone('')
      setStep('phone')
    } catch (err) {
      window.alert(errorText(err))
    }
  }

  return (
    <div className="pc-page">
      <header className="pc-header">
        <a href="/" aria-label={`${business.name} — לאתר`}>
          <img src={business.logo} alt={business.name} className="pc-logo" />
        </a>
        <h1 className="pc-title">הכרטיסייה שלי</h1>
      </header>

      <main className="pc-main">
        {step === 'loading' && <p className="pc-muted pc-center">טוען…</p>}
        {step === 'phone' && (
          <PhoneStep initialPhone={phone} onSent={(p, r) => { setPhone(p); setRemember(r); setStep('code') }} />
        )}
        {step === 'code' && (
          <CodeStep phone={phone} remember={remember} onBack={() => setStep('phone')}
            onVerified={(needsName) => (needsName ? setStep('name') : load())} />
        )}
        {step === 'name' && <NameStep onSaved={(data) => { applyMe(data); setStep('card') }} />}
        {step === 'card' && me && <CardView me={me} pulseFrom={pulseFrom} news={news} onLogout={logout} onDelete={remove} />}
      </main>

      <footer className="pc-footer">
        <a href="/">לאתר {business.name}</a>
        <span aria-hidden="true">·</span>
        <button className="pc-link" onClick={() => open('terms')}>תנאי שימוש</button>
        <span aria-hidden="true">·</span>
        <button className="pc-link" onClick={() => open('privacy')}>מדיניות פרטיות</button>
        <span aria-hidden="true">·</span>
        <button className="pc-link" onClick={() => open('accessibility')}>הצהרת נגישות</button>
      </footer>
    </div>
  )
}
