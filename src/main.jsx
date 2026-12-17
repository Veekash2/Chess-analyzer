import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import UpdateNotice from './UpdateNotice.jsx'
import { savedTheme } from './ThemePicker.jsx'

// apply the saved theme before the first paint (no flash of the default theme)
document.documentElement.dataset.theme = savedTheme()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <UpdateNotice />
  </StrictMode>,
)

// installable app + offline: register the service worker (production builds only)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}) })
}

// keep progress, puzzles and downloaded games on the device: ask the browser not to clear this
// site's storage when space runs low (Chrome grants this to installed apps)
if (navigator.storage?.persist) {
  navigator.storage.persisted().then((yes) => { if (!yes) navigator.storage.persist().catch(() => {}) }).catch(() => {})
}
