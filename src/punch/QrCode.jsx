import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export default function QrCode({ value, label, className = '' }) {
  const [svg, setSvg] = useState('')

  useEffect(() => {
    let alive = true
    QRCode.toString(value, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#34211a', light: '#ffffff' } })
      .then((s) => alive && setSvg(s))
      .catch(() => alive && setSvg(''))
    return () => {
      alive = false
    }
  }, [value])

  // SVG markup comes from the qrcode library, not from user input.
  return <div className={`pc-qr ${className}`} role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: svg }} />
}
