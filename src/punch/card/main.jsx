import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LegalProvider } from '../../components/LegalModals.jsx'
import AccessibilityWidget from '../../components/AccessibilityWidget.jsx'
import CardApp from './CardApp.jsx'
import '../../index.css'
import '../punch.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LegalProvider>
      <CardApp />
      <AccessibilityWidget />
    </LegalProvider>
  </StrictMode>,
)
