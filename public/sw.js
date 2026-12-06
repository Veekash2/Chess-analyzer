// Service worker: makes the site installable and usable offline.
// - pages: network first (so you always get the latest version), cached copy when offline
// - built files (/assets/*-hash.js), the chess engine, icons and puzzles: cache first
// - anything from other sites (Chess.com, fonts...) is left alone
const CACHE = 'smc-v1'
const BASE = new URL('./', self.location).pathname

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([BASE, `${BASE}manifest.webmanifest`, `${BASE}icons/icon-192.png`])).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})

// "TrainView-AbC123.js" -> "TrainView": used to drop the old build of a file when a new one is cached
const stem = (path) => path.replace(/-[\w]{6,}(\.\w+)$/, '$1')

async function cacheFirst(req) {
  const cache = await caches.open(CACHE)
  const hit = await cache.match(req)
  if (hit) return hit
  const res = await fetch(req)
  if (res.ok && res.type === 'basic') {
    const path = new URL(req.url).pathname
    if (path.includes('/assets/')) {
      for (const old of await cache.keys()) {
        const p = new URL(old.url).pathname
        if (p !== path && p.includes('/assets/') && stem(p) === stem(path)) cache.delete(old)
      }
    }
    cache.put(req, res.clone())
  }
  return res
}

async function networkFirst(req) {
  const cache = await caches.open(CACHE)
  try {
    const res = await fetch(req)
    if (res.ok) cache.put(BASE, res.clone())
    return res
  } catch {
    return (await cache.match(BASE)) || Response.error()
  }
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return
  if (req.mode === 'navigate') { e.respondWith(networkFirst(req)); return }
  if (/\/(assets|engine|icons)\/|\.(png|svg|wasm|json|webmanifest)$/.test(url.pathname)) e.respondWith(cacheFirst(req))
})
