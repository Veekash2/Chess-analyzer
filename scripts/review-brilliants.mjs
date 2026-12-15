// Prints how Game Review classifies a game: node scripts/review-brilliants.mjs <games.json> <url-part|last:N> [depth] [saveEvals.json]
import { spawn } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { createUciClient } from '../src/review/uci.js'
import { parsePgnText, reviewGame, fmtEval } from '../src/review/reviewCore.js'

const [, , IN, WHICH, DEPTH = '16', SAVE] = process.argv
const all = JSON.parse(readFileSync(IN, 'utf8')).games.filter((g) => g.rules === 'chess' && g.pgn)
const games = WHICH.startsWith('last:') ? all.slice(-WHICH.slice(5)) : all.filter((g) => g.url.includes(WHICH))
const openings = JSON.parse(readFileSync('src/data/openings.json', 'utf8'))
const proc = spawn(process.execPath, ['node_modules/stockfish/src/stockfish-17.1-lite-single-03e3232.js'])
const client = createUciClient((l) => proc.stdin.write(l + '\n'))
let buf = ''
proc.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (l) client.onLine(l) } })
await client.init({ multiPv: 2, hash: 32 })
const saved = []
for (const g of games) {
  const parsed = parsePgnText(g.pgn)[0]
  if (!parsed) continue
  const res = await reviewGame(parsed, (f, d) => client.evaluate(f, d), { depth: +DEPTH, openings })
  saved.push({ url: g.url, pgn: g.pgn, evals: res.evals })
  console.log(`\n${g.url} ${g.white.username} - ${g.black.username}`)
  for (const m of res.moves) {
    if (games.length > 1 && m.cls !== 'brilliant') continue
    console.log(`${Math.ceil(m.ply / 2)}${m.color === 'w' ? '.' : '...'}${m.san}`.padEnd(12), m.cls.padEnd(11), `win ${m.wBest.toFixed(0)}->${m.wAfter.toFixed(0)}`, fmtEval(m.evalAfter).padEnd(7), 'best', m.bestSan, '| reply', m.replyLine.join(' '))
  }
}
proc.kill()
if (SAVE) writeFileSync(SAVE, JSON.stringify(saved))
