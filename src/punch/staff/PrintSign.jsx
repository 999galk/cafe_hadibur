import { business } from '../../data/content.js'
import QrCode from '../QrCode.jsx'

export default function PrintSign({ onClose }) {
  const cardUrl = `${window.location.origin}/card`
  return (
    <div className="pc-print">
      <div className="pc-print__bar no-print">
        <button className="btn btn--primary" onClick={() => window.print()}>הדפסה</button>
        <button className="btn btn--ghost" onClick={onClose}>חזרה</button>
        <span className="pc-muted">מדפיסים ממחשב, בגודל A5. הקוד מוביל אל <span dir="ltr">{cardUrl}</span></span>
      </div>
      <article className="pc-sign">
        <img src={business.logo} alt={business.name} className="pc-sign__logo" />
        <h1 className="pc-sign__title">הכרטיסייה הדיגיטלית</h1>
        <p className="pc-sign__sub">9 קפה, והעשירי עלינו ☕</p>
        <QrCode value={cardUrl} label="QR לכרטיסייה הדיגיטלית" className="pc-sign__qr" />
        <ol className="pc-sign__steps">
          <li>סורקים במצלמה</li>
          <li>נרשמים עם מספר הנייד</li>
          <li>מראים את הכרטיסייה בקופה</li>
        </ol>
      </article>
    </div>
  )
}
