const Cup = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="pc-slot__icon">
    <path d="M4 8h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Zm12 1h1.5a2.5 2.5 0 0 1 0 5H16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M7 3.5c0 1 1 1 1 2M10.5 3.5c0 1 1 1 1 2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
)

// `pulseFrom`: index of the first newly-filled slot (for the punch animation).
export default function PunchGrid({ card, pulseFrom = null }) {
  const slots = Array.from({ length: card.slots }, (_, i) => i)
  return (
    <ol className="pc-grid" aria-label={`${card.filled} מתוך ${card.slots - 1} ניקובים`}>
      {slots.map((i) => {
        const isFree = i === card.slots - 1
        const filled = isFree ? card.freeReady : i < card.filled
        const pulse = pulseFrom !== null && filled && (isFree || i >= pulseFrom)
        return (
          <li key={i} className={`pc-slot ${filled ? 'is-filled' : ''} ${isFree ? 'pc-slot--free' : ''} ${pulse ? 'is-pulse' : ''}`}>
            {isFree ? <span className="pc-slot__free">חינם</span> : <Cup />}
          </li>
        )
      })}
    </ol>
  )
}
