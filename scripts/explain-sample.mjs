import { Chess } from 'chess.js'
import { COURSES } from '../src/openings/courses.js'
import { explainMove } from '../src/openings/explain.js'
const show = (id, li) => {
  const c = COURSES.find((x) => x.id === id); const l = c.lines[li]
  console.log(`\n== ${c.name}: ${l.name}`)
  const g = new Chess(); let prev = null
  for (const san of l.moves) {
    const fen = g.fen(); const e = explainMove(fen, san, prev)
    console.log(`${g.turn() === 'w' ? Math.floor(g.history().length / 2) + 1 + '.' : '   ...'} ${san.padEnd(6)} ${e.reasons.map((r) => r.text).join(' | ')}`)
    prev = g.move(san)
  }
}
show('italian', 0); show('italian', 2); show('london', 0); show('french', 0); show('scandi', 0)
let n = 0, fb = 0, t0 = Date.now()
for (const c of COURSES) for (const l of c.lines) { const g = new Chess(); let prev = null; for (const san of l.moves) { const e = explainMove(g.fen(), san, prev); n++; if (e.reasons[0]?.key === 'improve') fb++; prev = g.move(san) } }
console.log(`\nmoves ${n}, fallback-only ${fb} (${Math.round(100 * fb / n)}%), ${((Date.now() - t0) / n).toFixed(1)} ms/move`)
