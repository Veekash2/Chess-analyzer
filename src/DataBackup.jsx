// Backup / restore everything this app saves on the device (all localStorage keys starting with
// "smc-": opening progress, XP, puzzles, lessons, friend bots, settings...). Downloaded Chess.com
// games are not included - they are big and simply download again.
import { useRef, useState } from 'react'

const PREFIX = 'smc-'
const LAST = 'smc-last-backup'
const APP = 'singh-master-chess'

function collect() {
  const data = {}
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k.startsWith(PREFIX)) data[k] = localStorage.getItem(k)
  }
  return data
}
const stamp = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function DataBackup() {
  const [msg, setMsg] = useState(null)
  const [last, setLast] = useState(() => { try { return localStorage.getItem(LAST) } catch { return null } })
  const fileRef = useRef(null)

  const makeFile = () => {
    const now = new Date()
    try { localStorage.setItem(LAST, now.toISOString()) } catch { /* ignore */ }
    const body = JSON.stringify({ app: APP, version: 1, saved: now.toISOString(), data: collect() })
    return { file: new File([body], `singh-chess-backup-${stamp(now)}.json`, { type: 'application/json' }), count: Object.keys(collect()).length, now }
  }
  const done = (now, count, how) => { setLast(now.toISOString()); setMsg({ ok: true, text: `Backup ${how} - ${count} saved items.` }) }

  const download = () => {
    const { file, count, now } = makeFile()
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url; a.download = file.name
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    done(now, count, `downloaded as ${file.name}`)
  }
  const canShare = typeof navigator !== 'undefined' && navigator.canShare?.({ files: [new File(['x'], 'x.json', { type: 'application/json' })] })
  const share = async () => {
    const { file, count, now } = makeFile()
    try { await navigator.share({ files: [file], title: 'Singh Master Chess backup' }); done(now, count, 'shared') } catch (e) { if (e?.name !== 'AbortError') setMsg({ ok: false, text: 'Sharing failed - use Download instead.' }) }
  }

  const restore = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    let parsed
    try { parsed = JSON.parse(await f.text()) } catch { setMsg({ ok: false, text: 'That file isn\'t a backup (it couldn\'t be read).' }); return }
    if (parsed?.app !== APP || typeof parsed.data !== 'object') { setMsg({ ok: false, text: 'That file isn\'t a Singh Master Chess backup.' }); return }
    const entries = Object.entries(parsed.data).filter(([k, v]) => k.startsWith(PREFIX) && typeof v === 'string')
    const when = parsed.saved ? new Date(parsed.saved).toLocaleString() : 'an unknown date'
    if (!window.confirm(`Restore the backup from ${when}?\n\nThis replaces the progress currently on this device (${entries.length} saved items in the backup). It can't be undone - make a backup of this device first if you want to keep it.`)) return
    try {
      for (const k of Object.keys(collect())) localStorage.removeItem(k)
      for (const [k, v] of entries) localStorage.setItem(k, v)
    } catch { setMsg({ ok: false, text: 'Not enough space on this device to restore everything.' }); return }
    setMsg({ ok: true, text: `Restored ${entries.length} items. Reloading...` })
    setTimeout(() => window.location.reload(), 900)
  }

  const days = last ? Math.floor((Date.now() - new Date(last)) / 864e5) : null
  return (
    <section className="data-backup" aria-labelledby="backup-h">
      <h4 id="backup-h">Your data</h4>
      <p className="small muted">
        Your progress, XP, puzzles and settings are saved only on this device. Back them up to a file to keep them safe or move them to another phone or computer.
        {' '}{last ? `Last backup: ${days === 0 ? 'today' : `${days} day${days === 1 ? '' : 's'} ago`}.` : 'No backup yet.'}
      </p>
      <div className="backup-btns">
        <button className="secondary slim" onClick={download}>⬇ Back up to a file</button>
        {canShare && <button className="secondary slim" onClick={share}>📤 Send backup to...</button>}
        <button className="secondary slim" onClick={() => fileRef.current?.click()}>⬆ Restore from a file</button>
        <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={restore} />
      </div>
      {msg && <p className={`small ${msg.ok ? 'good-move' : 'bad-move'}`} role="status">{msg.text}</p>}
    </section>
  )
}
