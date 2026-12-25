import { useEffect, useState } from 'react'
import { business } from '../../data/content.js'
import { api, errorText } from '../api.js'
import ActivityLog from './ActivityLog.jsx'
import Employees from './Employees.jsx'
import PrintSign from './PrintSign.jsx'
import Register from './Register.jsx'
import Summary from './Summary.jsx'

const OWNER_TABS = [
  { id: 'register', label: 'קופה' },
  { id: 'employees', label: 'עובדים' },
  { id: 'log', label: 'יומן' },
  { id: 'summary', label: 'SMS ושלט' },
]

function Login({ onLoggedIn }) {
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      onLoggedIn(await api('/api/staff/login', { method: 'POST', body: { pin } }))
    } catch (err) {
      setError(errorText(err))
      setPin('')
      setBusy(false)
    }
  }

  return (
    <form className="pc-panel" onSubmit={submit}>
      <h2 className="pc-h2">כניסת צוות</h2>
      <label className="pc-label" htmlFor="pin">קוד עובד (6 ספרות)</label>
      <input id="pin" className="pc-input pc-input--code" type="password" inputMode="numeric" autoComplete="off"
        maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} autoFocus dir="ltr" />
      {error && <p className="pc-error" role="alert">{error}</p>}
      <button className="btn btn--primary pc-btn-block" disabled={busy || pin.length !== 6}>כניסה</button>
    </form>
  )
}

export default function StaffApp() {
  const [me, setMe] = useState(undefined) // undefined = loading, null = logged out
  const [tab, setTab] = useState('register')
  const [printing, setPrinting] = useState(false)

  useEffect(() => {
    api('/api/staff/me').then(setMe).catch(() => setMe(null))
  }, [])

  const logout = async () => {
    await api('/api/staff/logout', { method: 'POST' }).catch(() => {})
    setMe(null)
  }

  if (printing) return <PrintSign onClose={() => setPrinting(false)} />

  return (
    <div className="pc-page pc-page--staff">
      <header className="pc-header pc-header--staff">
        <img src={business.logo} alt={business.name} className="pc-logo pc-logo--sm" />
        <h1 className="pc-title">צוות</h1>
        {me && (
          <div className="pc-whoami">
            <span>{me.name}</span>
            <button className="pc-link" onClick={logout}>יציאה</button>
          </div>
        )}
      </header>

      {me?.role === 'owner' && (
        <nav className="pc-tabs" aria-label="אזורים">
          {OWNER_TABS.map((t) => (
            <button key={t.id} className={`pc-tab ${tab === t.id ? 'is-active' : ''}`} onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}>
              {t.label}
            </button>
          ))}
        </nav>
      )}

      <main className="pc-main pc-main--wide">
        {me === undefined && <p className="pc-muted pc-center">טוען…</p>}
        {me === null && <Login onLoggedIn={setMe} />}
        {me && (tab === 'register' || me.role !== 'owner') && <Register me={me} onSessionLost={() => setMe(null)} />}
        {me?.role === 'owner' && tab === 'employees' && <Employees me={me} />}
        {me?.role === 'owner' && tab === 'log' && <ActivityLog />}
        {me?.role === 'owner' && tab === 'summary' && <Summary onPrint={() => setPrinting(true)} />}
      </main>
    </div>
  )
}
