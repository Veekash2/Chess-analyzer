// Singh Master Chess desktop app.
// It opens the hosted site, so every update you publish to the website shows up in the app
// automatically. The site's service worker caches it, so it also works offline after the first
// launch. If the very first launch is offline, a copy of the site bundled in the app is shown.
const { app, BrowserWindow, protocol, shell } = require('electron')
const path = require('node:path')
const fs = require('node:fs/promises')

const SITE = 'https://veekash2.github.io/Chess-analyzer/'
const BUNDLED = 'app://chess/'

// the bundled fallback copy is served from app://chess/ (a proper origin, so workers and fetch work)
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }])
const WEB = path.join(__dirname, 'web')
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
}

if (!app.requestSingleInstanceLock()) app.quit()

const isOurs = (url) => url.startsWith(SITE) || url.startsWith(BUNDLED)

// Your progress lives on this PC: in the app's storage, and also in a plain file that is written
// every time you close the app - Documents\Singh Master Chess\progress.json (previous copy kept).
// If the app ever starts with empty storage (reinstall, offline copy), it restores from that file.
const SAVE_DIR = () => path.join(app.getPath('documents'), 'Singh Master Chess')
const SAVE_FILE = () => path.join(SAVE_DIR(), 'progress.json')
const COLLECT = `(() => { const d = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('smc-') && k !== 'smc-selftest') d[k] = localStorage.getItem(k) } return d })()`
async function saveProgress(win) {
  try {
    const data = await win.webContents.executeJavaScript(COLLECT)
    if (!data || !Object.keys(data).length) return
    await fs.mkdir(SAVE_DIR(), { recursive: true })
    try { await fs.copyFile(SAVE_FILE(), path.join(SAVE_DIR(), 'progress-previous.json')) } catch { /* first save */ }
    await fs.writeFile(SAVE_FILE(), JSON.stringify({ app: 'singh-master-chess', version: 1, saved: new Date().toISOString(), data }, null, 1))
  } catch { /* never block closing */ }
}
async function restoreIfEmpty(win) {
  try {
    const have = await win.webContents.executeJavaScript(`Object.keys(localStorage).some((k) => k.startsWith('smc-') && k !== 'smc-theme')`)
    if (have) return
    const saved = JSON.parse(await fs.readFile(SAVE_FILE(), 'utf8'))
    const entries = Object.entries(saved.data || {}).filter(([k, v]) => k.startsWith('smc-') && typeof v === 'string')
    if (!entries.length) return
    await win.webContents.executeJavaScript(`(() => { const e = ${JSON.stringify(entries)}; for (const [k, v] of e) localStorage.setItem(k, v); location.reload() })()`)
  } catch { /* no save file yet */ }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1300, height: 880, minWidth: 380, minHeight: 500,
    backgroundColor: '#fbf3e4', title: 'Singh Master Chess', icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true },
  })
  // links to other sites (Chess.com games, Lichess...) open in your normal browser
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: 'deny' } })
  win.webContents.on('will-navigate', (e, url) => { if (!isOurs(url)) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url) } })
  // offline on the very first launch (nothing cached yet): use the bundled copy
  let fellBack = false
  win.webContents.on('did-fail-load', (e, code, desc, url, isMainFrame) => {
    if (isMainFrame && !fellBack && url.startsWith(SITE)) { fellBack = true; win.loadURL(BUNDLED) }
  })
  win.loadURL(process.env.SMC_BUNDLED ? BUNDLED : SITE)
  win.webContents.once('did-finish-load', () => { if (!process.env.SMC_SELFTEST) restoreIfEmpty(win) })
  // save to the progress file when closing (and every 5 minutes, in case of a crash)
  let saved = false
  win.on('close', (e) => { if (saved || process.env.SMC_SELFTEST) return; e.preventDefault(); saveProgress(win).finally(() => { saved = true; win.close() }) })
  const timer = setInterval(() => saveProgress(win), 5 * 60 * 1000)
  win.on('closed', () => clearInterval(timer))

  // self-test for the build: SMC_SELFTEST=<file> runs a few checks in the page, writes the result and quits
  if (process.env.SMC_SELFTEST) {
    win.webContents.once('did-finish-load', async () => {
      const r = await win.webContents.executeJavaScript(`(async () => {
        const base = location.pathname.replace(/[^/]*$/, '')
        const out = { title: document.title, url: location.href }
        out.puzzles = await fetch(base + 'puzzles.json').then((r) => r.json()).then((a) => a.length).catch((e) => 'ERR ' + e.message)
        localStorage.setItem('smc-selftest', 'ok'); out.storage = localStorage.getItem('smc-selftest'); localStorage.removeItem('smc-selftest')
        out.engine = await new Promise((res) => {
          const w = new Worker(base + 'engine/stockfish-17.1-lite-single-03e3232.js')
          const t = setTimeout(() => res('timeout'), 20000)
          w.onmessage = (e) => { const l = String(e.data)
            if (l.includes('uciok')) { w.postMessage('position startpos moves e2e4 e7e5 g1f3'); w.postMessage('go depth 12') }
            if (l.startsWith('bestmove')) { clearTimeout(t); res(l) } }
          w.onerror = (e) => { clearTimeout(t); res('ERR ' + e.message) }
          w.postMessage('uci')
        })
        out.buttons = document.querySelectorAll('button').length
        return out
      })()`)
      await fs.writeFile(process.env.SMC_SELFTEST, JSON.stringify(r, null, 1))
      app.quit()
    })
  }
  return win
}

app.whenReady().then(() => {
  protocol.handle('app', async (req) => {
    let p = decodeURIComponent(new URL(req.url).pathname)
    if (p === '/' || p === '') p = '/index.html'
    const file = path.normalize(path.join(WEB, p))
    if (!file.startsWith(WEB)) return new Response('Not found', { status: 404 })
    try {
      const body = await fs.readFile(file)
      return new Response(body, { headers: { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' } })
    } catch {
      return new Response('Not found', { status: 404 })
    }
  })
  createWindow()
  app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus() } })
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow() })
})
app.on('window-all-closed', () => app.quit())
