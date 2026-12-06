// The game layer on top of the opening trainer: XP, ranks, a daily streak and Opening Rush
// high scores, kept in this browser.
const KEY = 'smc-openings-fun-v1'

export const RANKS = [
  [0, 'Pawn', '♙'], [100, 'Knight', '♘'], [300, 'Bishop', '♗'], [700, 'Rook', '♖'],
  [1500, 'Queen', '♕'], [3000, 'King', '♔'], [6000, 'Grandmaster', '👑'],
]
export const XP = { move: 2, learnMove: 1, line: 10, cleanLine: 25, quiz: 5, rushPoint: 1 }

const day = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` }

export function getFun() {
  let f
  try { f = JSON.parse(localStorage.getItem(KEY) || '{}') } catch { f = {} }
  f = { xp: 0, streak: 0, lastDay: null, bestRush: 0, quizRight: 0, quizTotal: 0, ...f }
  // a streak survives until the end of the day after your last practice
  if (f.lastDay && f.lastDay !== day() && f.lastDay !== day(Date.now() - 864e5)) f.streak = 0
  return f
}
function save(f) { try { localStorage.setItem(KEY, JSON.stringify(f)) } catch { /* private mode */ } }

export function rankFor(xp) {
  let i = 0
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++
  const [from, name, icon] = RANKS[i]
  const next = RANKS[i + 1]
  return { name, icon, from, next: next ? { xp: next[0], name: next[1], icon: next[2] } : null, pct: next ? (xp - from) / (next[0] - from) : 1 }
}

/** Add XP (and count today for the streak). Returns { xp, gained, rankUp: rank|null, streak }. */
export function addXp(n) {
  const f = getFun()
  const before = rankFor(f.xp).name
  f.xp += n
  const today = day()
  if (f.lastDay !== today) { f.streak = f.lastDay === day(Date.now() - 864e5) ? f.streak + 1 : 1; f.lastDay = today }
  save(f)
  const r = rankFor(f.xp)
  return { xp: f.xp, gained: n, rankUp: r.name !== before ? r : null, streak: f.streak }
}

export function recordQuiz(right) {
  const f = getFun()
  f.quizTotal++; if (right) f.quizRight++
  save(f)
}

export function saveRush(score) {
  const f = getFun()
  const best = score > f.bestRush
  if (best) { f.bestRush = score; save(f) }
  return best
}
