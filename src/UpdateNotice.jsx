// A tab, phone app or desktop app left open keeps running the version it was opened with.
// Look for a newer build whenever the app comes back into view (and every 30 minutes) and offer
// to load it. It never reloads by itself, so a game or lesson in progress is not lost.
import { useEffect, useState } from 'react'

const EVERY = 30 * 60e3
const entryOf = (html) => html.match(/assets\/index-[\w-]+\.js/)?.[0] || null

export default function UpdateNotice() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!import.meta.env.PROD || !location.protocol.startsWith('http')) return
    const running = entryOf([...document.scripts].map((s) => s.src).join(' '))
    if (!running) return
    let last = 0
    const check = async () => {
      if (document.hidden || Date.now() - last < 60e3) return
      last = Date.now()
      try {
        const res = await fetch(import.meta.env.BASE_URL, { cache: 'no-store' })
        const latest = res.ok ? entryOf(await res.text()) : null
        if (latest && latest !== running) setReady(true)
      } catch { /* offline: try again later */ }
    }
    check()
    const timer = setInterval(check, EVERY)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check); window.removeEventListener('focus', check) }
  }, [])
  if (!ready) return null
  return (
    <div className="update-notice" role="status">
      <span>A new version is ready.</span>
      <button onClick={() => location.reload()}>Update now</button>
      <button className="link-btn" onClick={() => setReady(false)}>Later</button>
    </div>
  )
}
