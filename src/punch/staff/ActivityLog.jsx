import { useEffect, useState } from 'react'
import { api, errorText, formatTime, ltr } from '../api.js'

const label = (e) => {
  if (e.type === 'punch') return `ניקוב ${ltr(`+${e.amount}`)}`
  if (e.type === 'redeem') return 'מימוש קפה חינם'
  return `ביטול (${e.amount === 9 ? 'מימוש' : `ניקוב ${ltr(`+${e.amount}`)}`})`
}

export default function ActivityLog() {
  const [events, setEvents] = useState([])
  const [next, setNext] = useState(null)
  const [error, setError] = useState('')

  const load = async (before) => {
    try {
      const d = await api(`/api/owner/events${before ? `?before=${before}` : ''}`)
      setEvents((prev) => (before ? [...prev, ...d.events] : d.events))
      setNext(d.nextBefore)
    } catch (e) {
      setError(errorText(e))
    }
  }
  useEffect(() => {
    load()
  }, [])

  return (
    <section className="pc-panel">
      <h2 className="pc-h2">יומן פעולות</h2>
      {error && <p className="pc-error" role="alert">{error}</p>}
      {!events.length && !error && <p className="pc-muted">עדיין אין פעולות.</p>}
      <ul className="pc-log">
        {events.map((e) => (
          <li key={e.id} className={`pc-log__item pc-log__item--${e.type} ${e.undone ? 'is-undone' : ''}`}>
            <span className="pc-log__time">{formatTime(e.created_at)}</span>
            <span className="pc-log__what">{label(e)}{e.undone ? ' (בוטל)' : ''}</span>
            <span className="pc-log__who">
              {e.customer_name ? `${e.customer_name} …${e.customer_last4}` : '(כרטיסייה נמחקה)'} · {e.staff_name}
            </span>
          </li>
        ))}
      </ul>
      {next && <button className="btn btn--ghost pc-btn-block" onClick={() => load(next)}>עוד</button>}
    </section>
  )
}
