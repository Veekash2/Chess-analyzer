// "Install app" button. Chrome/Edge/Samsung on Android (and desktop Chrome) fire
// beforeinstallprompt once the site is installable; iPhone Safari has no prompt, so we show
// the Share -> Add to Home Screen steps instead. Hidden when already running as an app.
import { useEffect, useState } from 'react'

let deferred = null
const listeners = new Set()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; listeners.forEach((f) => f()) })
  window.addEventListener('appinstalled', () => { deferred = null; listeners.forEach((f) => f()) })
}
const standalone = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export default function InstallApp() {
  const [, bump] = useState(0)
  const [help, setHelp] = useState(false)
  useEffect(() => { const f = () => bump((n) => n + 1); listeners.add(f); return () => listeners.delete(f) }, [])
  if (typeof window === 'undefined' || standalone()) return null
  if (deferred) {
    return (
      <button className="link-btn hero-alt install-btn" onClick={async () => { const d = deferred; deferred = null; d.prompt(); await d.userChoice.catch(() => {}); bump((n) => n + 1) }}>
        📲 Install app →
      </button>
    )
  }
  if (!isIos()) return null
  return (
    <>
      <button className="link-btn hero-alt install-btn" onClick={() => setHelp(!help)}>📲 Install on iPhone →</button>
      {help && <p className="small install-help">In Safari, tap <strong>Share</strong> (the square with the arrow) then <strong>Add to Home Screen</strong>.</p>}
    </>
  )
}
