import { useEffect, useState } from 'react'
import { api, errorText } from '../api.js'

export default function Employees({ me }) {
  const [staff, setStaff] = useState([])
  const [name, setName] = useState('')
  const [shownPin, setShownPin] = useState(null) // { name, pin }
  const [error, setError] = useState('')

  const load = () => api('/api/owner/staff').then((d) => setStaff(d.staff)).catch((e) => setError(errorText(e)))
  useEffect(() => {
    load()
  }, [])

  const run = async (fn) => {
    setError('')
    try {
      await fn()
      await load()
    } catch (e) {
      setError(errorText(e))
    }
  }

  const add = (e) => {
    e.preventDefault()
    run(async () => {
      const res = await api('/api/owner/staff', { method: 'POST', body: { name } })
      setShownPin({ name: res.name, pin: res.pin })
      setName('')
    })
  }

  const resetPin = (s) =>
    window.confirm(`ליצור קוד חדש ל${s.name}? הקוד הישן יפסיק לעבוד.`) &&
    run(async () => {
      const res = await api(`/api/owner/staff/${s.id}`, { method: 'PATCH', body: { resetPin: true } })
      setShownPin({ name: res.name, pin: res.pin })
    })

  const toggle = (s) =>
    run(() => api(`/api/owner/staff/${s.id}`, { method: 'PATCH', body: { active: !s.active } }))

  return (
    <>
      {shownPin && (
        <div className="pc-panel pc-pin-box" role="alert">
          <p>הקוד של <strong>{shownPin.name}</strong>:</p>
          <p className="pc-pin" dir="ltr">{shownPin.pin}</p>
          <p className="pc-muted">רשמו ומסרו אותו. הוא לא יוצג שוב.</p>
          <button className="btn btn--primary" onClick={() => setShownPin(null)}>רשמתי</button>
        </div>
      )}
      {error && <p className="pc-error pc-panel" role="alert">{error}</p>}

      <form className="pc-panel pc-search" onSubmit={add}>
        <h2 className="pc-h2">הוספת עובד/ת</h2>
        <div className="pc-search__row">
          <input className="pc-input" aria-label="שם העובד/ת" placeholder="שם" maxLength={40} value={name}
            onChange={(e) => setName(e.target.value)} required />
          <button className="btn btn--primary" disabled={!name.trim()}>הוספה</button>
        </div>
      </form>

      <ul className="pc-panel pc-list">
        {staff.map((s) => (
          <li key={s.id} className={`pc-list__item ${s.active ? '' : 'is-off'}`}>
            <span>
              {s.name} {s.role === 'owner' && <span className="pc-badge">בעלים</span>}
              {!s.active && <span className="pc-badge pc-badge--off">מושבת</span>}
            </span>
            <span className="pc-list__actions">
              <button className="pc-link" onClick={() => resetPin(s)}>קוד חדש</button>
              {s.id !== me.id && s.role !== 'owner' && (
                <button className="pc-link" onClick={() => toggle(s)}>{s.active ? 'השבתה' : 'הפעלה'}</button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
