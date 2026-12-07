// Generates "Punish the mistake" positions: in every course, at the opponent's turn in the first
// 16 plies, find natural-looking moves that are real mistakes, and the move(s) that punish them.
// Bundle + run in shards (courses.js imports without extensions):
//   npx esbuild scripts/gen-punish.mjs --bundle --platform=node --format=esm --outfile=<tmp>/gp.mjs
//   node <tmp>/gp.mjs <shard> <shards> <out.json>      then   node scripts/merge-punish.mjs
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { Chess } from 'chess.js'
import { COURSES } from '../src/openings/courses.js'
import { explainMove } from '../src/openings/explain.js'
import { createUciClient } from '../src/review/uci.js'

const [, , SHARD = '0', SHARDS = '1', OUT = 'punish-0.json'] = process.argv
const MAX_PLY = 16, QUICK = 10, DEEP = 16

function engine(multiPv) {
  const proc = spawn(process.execPath, ['node_modules/stockfish/src/stockfish-17.1-lite-single-03e3232.js'])
  const c = createUciClient((l) => proc.stdin.write(l + '\n'))
  let buf = ''
  proc.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (l) c.onLine(l) } })
  return { c, proc, ready: c.init({ multiPv, hash: 32 }) }
}
const quick = engine(1), deep = engine(4)
await quick.ready; await deep.ready
const cp = (l) => (l.mate != null ? (l.mate > 0 ? 10000 - l.mate * 10 : -10000 - l.mate * 10) : l.cp)
const evalFor = async (e, fen, d) => { const g = new Chess(fen); if (g.isCheckmate()) return -10000; if (g.isDraw()) return 0; const l = (await e.c.evaluate(fen, d)).lines.find((x) => x.pv?.length); return l ? cp(l) : 0 }

// positions where it's the opponent's move, with every book move there (from any line of the course)
const pos = new Map()
const ONLY = process.env.PUNISH_ONLY ? process.env.PUNISH_ONLY.split(',') : null
for (const c of COURSES.filter((x) => !ONLY || ONLY.includes(x.id))) for (const l of c.lines) {
  const g = new Chess()
  for (let i = 0; i < Math.min(l.moves.length, MAX_PLY); i++) {
    if (g.turn() !== c.side) {
      const key = `${c.id}|${g.fen()}`
      const p = pos.get(key) || { course: c.id, line: l.name, history: l.moves.slice(0, i), fen: g.fen(), book: new Set() }
      p.book.add(l.moves[i])
      pos.set(key, p)
    }
    g.move(l.moves[i])
  }
}
// any move that is book in ANY course here isn't a mistake
const bookAnywhere = new Map()
for (const p of pos.values()) { const s = bookAnywhere.get(p.fen) || new Set(); p.book.forEach((m) => s.add(m)); bookAnywhere.set(p.fen, s) }

const all = [...pos.values()].filter((_, i) => i % +SHARDS === +SHARD)
const out = []
for (const p of all) {
  const g = new Chess(p.fen)
  const book = [...p.book]
  const bookFen = (() => { const b = new Chess(p.fen); b.move(book[0]); return b.fen() })()
  const sBook = await evalFor(quick, bookFen, QUICK) // from OUR side (we're to move after their move)
  const prev = (() => { if (!p.history.length) return null; const h = new Chess(); let m; for (const x of p.history) m = h.move(x); return m })()
  const cands = []
  for (const m of g.moves({ verbose: true })) {
    if (bookAnywhere.get(p.fen).has(m.san)) continue
    if (m.piece === 'k' && !m.san.startsWith('O')) continue
    // too obvious to be a realistic mistake: a non-capture that drops the moved piece where it can
    // simply be taken (by something cheaper, or for free). Greedy captures that lose stay in.
    if (!m.captured && m.piece !== 'p') {
      const a = new Chess(p.fen); a.move(m.san)
      const att = a.attackers(m.to, a.turn())
      const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9 }
      if (att.length && (Math.min(...att.map((x) => VAL[a.get(x).type] ?? 99)) < VAL[m.piece] || !a.attackers(m.to, m.color).length)) continue
    }
    const why = explainMove(p.fen, m.san, prev).reasons
    if (!why.length || why[0].key === 'improve') continue // looks pointless: not a natural mistake
    const after = new Chess(p.fen); after.move(m.san)
    const s = await evalFor(quick, after.fen(), QUICK)
    if (s >= 150 && s - sBook >= 150) cands.push({ m, s, natural: why[0].w, why: why[0].text })
  }
  // the most natural-looking mistakes first, at most 2 per position
  cands.sort((a, b) => b.natural - a.natural || a.s - b.s)
  for (const c of cands.slice(0, 2)) {
    const after = new Chess(p.fen); after.move(c.m.san)
    const res = await deep.c.evaluate(after.fen(), DEEP)
    const lines = res.lines.filter((l) => l.pv?.length)
    if (!lines.length) continue
    const best = cp(lines[0])
    if (best < 150) continue // not a real mistake after all
    const toSan = (fen, uci) => { try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san } catch { return null } }
    const accept = lines.filter((l) => cp(l) >= best - 60 && cp(l) >= 150).map((l) => toSan(after.fen(), l.pv[0])).filter(Boolean)
    const pvSan = []
    const t = new Chess(after.fen())
    for (const u of lines[0].pv.slice(0, 6)) { try { pvSan.push(t.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san) } catch { break } }
    const easy = pvSan[0] && new Chess(after.fen()).move(pvSan[0]).to === c.m.to
    out.push({
      course: p.course, line: p.line, history: p.history, book, mistake: c.m.san, looksLike: c.why,
      accept: [...new Set(accept)], pv: pvSan, eval: lines[0].mate != null ? null : best, mate: lines[0].mate ?? null, bookEval: sBook, easy,
    })
  }
  process.stdout.write('.')
}
quick.proc.kill(); deep.proc.kill()
writeFileSync(OUT, JSON.stringify(out))
console.log(`\nshard ${SHARD}: positions ${all.length}, puzzles ${out.length}`)
