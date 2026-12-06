// Checks every endgame course position with Stockfish and writes the answers:
//   node scripts/check-endgames.mjs <shard> <shards> <out.json>     (then merge into src/endgames/solutions.json)
// find steps: every legal move is evaluated; the accepted moves are the ones that keep the goal
//   (win: still winning, draw: not losing, mate: checkmate now, best: mate as fast as the best move +1)
// play steps: the start is evaluated so we know it really is a win / draw.
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { Chess } from 'chess.js'
import { allSteps } from '../src/endgames/course.js'
import { createUciClient } from '../src/review/uci.js'

const [, , SHARD = '0', SHARDS = '1', OUT = 'eg.json'] = process.argv
const DEPTH = 20
const proc = spawn(process.execPath, ['node_modules/stockfish/src/stockfish-17.1-lite-single-03e3232.js'])
const c = createUciClient((l) => proc.stdin.write(l + '\n'))
let buf = ''
proc.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (l) c.onLine(l) } })
await c.init({ multiPv: 1, hash: 64 })
const cp = (l) => (l.mate != null ? (l.mate > 0 ? 10000 - l.mate : -10000 - l.mate) : l.cp)
async function scoreAfter(fen, san) { // from the mover's side, after `san`
  const g = new Chess(fen); g.move(san)
  if (g.isCheckmate()) return 10000
  if (g.isDraw()) return 0
  const l = (await c.evaluate(g.fen(), DEPTH)).lines.find((x) => x.pv?.length)
  return l ? -cp(l) : 0
}
const steps = allSteps().filter((s) => s.fen && s.t !== 'puzzle').filter((_, i) => i % +SHARDS === +SHARD)
const out = {}
for (const s of steps) {
  let g
  try { g = new Chess(s.fen) } catch (e) { out[s.id] = { error: `bad fen: ${e.message}` }; continue }
  if (s.t === 'text') { out[s.id] = { ok: true }; continue }
  if (s.side !== g.turn()) { out[s.id] = { error: `side ${s.side} but ${g.turn()} to move` }; continue }
  if (s.t === 'find') {
    const scores = {}
    for (const m of g.moves()) scores[m] = s.goal === 'mate' ? (new Chess(s.fen).move(m) && (() => { const x = new Chess(s.fen); x.move(m); return x.isCheckmate() ? 10000 : 0 })()) : await scoreAfter(s.fen, m)
    const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0]
    let accept
    if (s.goal === 'mate') accept = Object.keys(scores).filter((m) => scores[m] === 10000)
    else if (s.goal === 'win') accept = Object.keys(scores).filter((m) => scores[m] >= 300)
    else if (s.goal === 'draw') accept = Object.keys(scores).filter((m) => scores[m] >= -60)
    else accept = Object.keys(scores).filter((m) => scores[m] >= 9000 ? scores[m] >= best[1] - 2 : scores[m] >= best[1] - 30)
    out[s.id] = { accept, best: best[0], total: Object.keys(scores).length, scores }
  } else {
    const l = (await c.evaluate(s.fen, DEPTH)).lines.find((x) => x.pv?.length)
    out[s.id] = { start: cp(l), mate: l.mate ?? null, pv: l.pv.slice(0, 6) }
  }
  process.stdout.write('.')
}
proc.kill()
writeFileSync(OUT, JSON.stringify(out))
console.log(`\nshard ${SHARD}: ${steps.length} steps`)
