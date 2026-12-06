// Builds src/tactics/course.json from scripts/tactics-spec.mjs:
// - checks every concept FEN is legal
// - works out the accepted moves of rule steps (castling, en passant, stalemate, mate, best capture)
// - fills each lesson with real puzzles of its theme from public/puzzles.json (Lichess, CC0),
//   graded Easy / Medium / Hard by rating, never reusing a puzzle.
// Also writes src/endgames/pawnPuzzles.json (graded pawn-endgame puzzles for the endgame course).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { Chess } from 'chess.js'
import { SPEC, LEVELS } from './tactics-spec.mjs'

const puzzles = JSON.parse(readFileSync('public/puzzles.json', 'utf8')).map(([id, fen, moves, rating, themes]) => ({ id, fen, moves: moves.split(' '), rating, themes: themes.split(' ') }))
const used = new Set()
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

function pick({ themes, prefer = [], ...counts }, level) {
  const [lo, hi] = LEVELS[level]
  let pool = puzzles.filter((p) => !used.has(p.id) && p.rating >= lo && p.rating < hi && p.themes.some((t) => themes.includes(t)))
  // valid puzzles only: the line replays legally
  pool = pool.filter((p) => { try { const g = new Chess(p.fen); for (const u of p.moves) g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); return true } catch { return false } })
  const score = (p) => prefer.filter((t) => p.themes.includes(t)).length
  pool.sort((a, b) => score(b) - score(a) || a.rating - b.rating)
  // take evenly across the band (so a level isn't all 600s), preferred themes first
  const n = counts[level] || 0
  const best = pool.filter((p) => score(p) === score(pool[0] || { themes: [] }))
  const src = best.length >= n ? best : pool
  const out = []
  for (let i = 0; i < n && src.length; i++) {
    const p = src[Math.floor(((i + 0.5) * src.length) / n)]
    if (!p || used.has(p.id)) continue
    used.add(p.id); out.push(p)
  }
  return out.sort((a, b) => a.rating - b.rating)
}

function acceptFor(fen, goal) {
  const g = new Chess(fen)
  const moves = g.moves({ verbose: true })
  const after = (m) => { const a = new Chess(fen); a.move(m.san); return a }
  switch (goal) {
    case 'castle-k': return moves.filter((m) => m.san.startsWith('O-O') && !m.san.startsWith('O-O-O')).map((m) => m.san)
    case 'castle-q': return moves.filter((m) => m.san.startsWith('O-O-O')).map((m) => m.san)
    case 'castle-any': return moves.filter((m) => m.san.startsWith('O-O')).map((m) => m.san)
    case 'ep': return moves.filter((m) => m.flags.includes('e')).map((m) => m.san)
    case 'stalemate': return moves.filter((m) => after(m).isStalemate()).map((m) => m.san)
    case 'mate': return moves.filter((m) => after(m).isCheckmate()).map((m) => m.san)
    case 'bestcapture': {
      // free captures only (not defended), the most valuable one(s)
      const free = moves.filter((m) => m.captured && !after(m).attackers(m.to, g.turn() === 'w' ? 'b' : 'w').length)
      const top = Math.max(...free.map((m) => VAL[m.captured]))
      return free.filter((m) => VAL[m.captured] === top).map((m) => m.san)
    }
    default: throw new Error(`unknown goal ${goal}`)
  }
}

const course = []
let nPuzzles = 0
for (const ch of SPEC) {
  const lessons = []
  for (const l of ch.lessons) {
    const steps = []
    l.steps.forEach((s, i) => {
      const id = `${l.id}-${i + 1}`
      if (s.fen) new Chess(s.fen) // throws on an illegal FEN
      if (s.t === 'find') {
        const accept = acceptFor(s.fen, s.goal)
        if (!accept.length) throw new Error(`${id}: no move satisfies ${s.goal}`)
        steps.push({ id, t: 'find', goal: s.goal === 'mate' ? 'mate' : 'exact', side: new Chess(s.fen).turn(), fen: s.fen, prompt: s.prompt, explain: s.explain, accept })
      } else if (s.t === 'two') {
        // prove it's solvable: a first move that is NOT check, then a second move that IS check
        const me = new Chess(s.fen).turn()
        const pass = (fen) => { const f = fen.split(' '); f[1] = me; f[3] = '-'; return f.join(' ') }
        let ways = 0
        for (const m1 of new Chess(s.fen).moves({ verbose: true })) {
          const a = new Chess(s.fen); a.move(m1.san)
          if (a.inCheck()) continue
          let b
          try { b = new Chess(pass(a.fen())) } catch { continue }
          if (b.moves().some((m2) => m2.includes('+') || m2.includes('#'))) ways++
        }
        if (!ways) throw new Error(`${id}: check in two is impossible`)
        steps.push({ id, ...s, ways })
      } else steps.push({ id, ...s })
    })
    if (l.pick) {
      for (const level of ['easy', 'medium', 'hard']) {
        for (const p of pick(l.pick, level)) {
          steps.push({ id: `${l.id}-pz-${p.id}`, t: 'puzzle', level, fen: p.fen, moves: p.moves, rating: p.rating, src: p.id, coach: l.coach })
          nPuzzles++
        }
      }
    }
    lessons.push({ id: l.id, title: l.title, steps })
  }
  course.push({ id: ch.id, title: ch.title, icon: ch.icon, blurb: ch.blurb, lessons })
}
mkdirSync('src/tactics', { recursive: true })
writeFileSync('src/tactics/course.json', JSON.stringify(course))
const counts = course.map((c) => `${c.title}: ${c.lessons.map((l) => `${l.title} (${l.steps.filter((s) => s.t === 'puzzle').length}🧩)`).join(', ')}`)
console.log(counts.join('\n'))

// graded pawn-endgame puzzles for the endgame course
const pawn = []
for (const level of ['easy', 'medium', 'hard']) for (const p of pick({ themes: ['pawnEndgame'], easy: 3, medium: 3, hard: 3 }, level)) pawn.push({ id: `pe-pz-${p.id}`, t: 'puzzle', level, fen: p.fen, moves: p.moves, rating: p.rating, src: p.id, coach: 'Count the moves: who queens first? Can a king get in front, or take the opposition?' })
writeFileSync('src/endgames/pawnPuzzles.json', JSON.stringify(pawn))
console.log(`\ntactics puzzles ${nPuzzles}, pawn-endgame puzzles ${pawn.length}`)
