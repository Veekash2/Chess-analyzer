// Calculation trainer: stop rushing - see the whole line before you move.
//  1. Calculate the line: the board freezes; enter the WHOLE variation (your moves and their replies)
//     without the pieces moving, then check it. Depth 2-5+ moves, adaptive rating per depth.
//  2. Their best reply: you're about to play a move - find how the opponent punishes it.
// Puzzles: Lichess puzzle database (CC0) in public/puzzles.json.
import { useEffect, useMemo, useState } from 'react'
import { Chessboard } from 'react-chessboard'
import { Chess } from 'chess.js'
import { useCustomPieces } from '../BoardPicker'
import { useWidth } from '../insights/Visuals'
import { addXp } from '../openings/fun'
import { parseTyped } from '../train/notation'
import { IconBulb, IconFlip, IconRetry, IconStar } from '../review/icons'

const KEY = 'smc-calc-v1'
const SIDE = { w: 'White', b: 'Black' }
const DEPTHS = [[2, '2 moves'], [3, '3 moves'], [4, '4 moves'], [5, '5+ moves']]
const START = { 2: 900, 3: 1100, 4: 1400, 5: 1600, reply: 900 }
const getStats = () => { try { return { ratings: { ...START }, solved: {}, best: 0, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { ratings: { ...START }, solved: {}, best: 0 } } }
const saveStats = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } }
const own = (p) => Math.ceil((p.moves.length - 1) / 2)
const uci = (pos, u) => pos.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })

let dataPromise = null
const loadPuzzles = () => (dataPromise ||= fetch(`${import.meta.env.BASE_URL}puzzles.json`).then((r) => r.json()).then((rows) => rows.map(([id, fen, moves, rating, themes]) => ({ id, fen, moves: moves.split(' '), rating, themes }))).catch(() => { dataPromise = null; return [] }))

/** Puzzle closest to your rating at this depth, not seen recently. */
function choose(all, kind, depth, rating, recent) {
  const pool = all.filter((p) => (kind === 'reply' ? own(p) <= 2 && p.moves.length >= 2 : depth === 5 ? own(p) >= 5 : own(p) === depth) && !recent.includes(p.id))
  pool.sort((a, b) => Math.abs(a.rating - rating) - Math.abs(b.rating - rating))
  const top = pool.slice(0, 12)
  return top[Math.floor(Math.random() * top.length)] || null
}

function Board({ fen, orientation, onMove, styles = {}, arrows = [], draggable }) {
  const customPieces = useCustomPieces()
  const [wrap, W] = useWidth(520)
  const size = Math.max(260, Math.min(W, 540))
  const [sel, setSel] = useState(null)
  const [flipped, setFlipped] = useState(orientation === 'b')
  useEffect(() => setFlipped(orientation === 'b'), [orientation])
  const st = { ...styles }
  if (sel) st[sel] = { background: 'rgba(255,214,102,0.65)' }
  const tap = (sq) => {
    if (!draggable) return
    if (sel && sel !== sq) { onMove(sel, sq); setSel(null); return }
    setSel(sq === sel ? null : sq)
  }
  return (
    <div className="solver-board" ref={wrap}>
      <div className="board-wrap" style={{ width: size, height: size }}>
        <Chessboard id="calc-board" position={fen} boardWidth={size} boardOrientation={flipped ? 'black' : 'white'}
          arePiecesDraggable={draggable} onPieceDrop={(f, t) => onMove(f, t)} onSquareClick={tap} onPieceClick={(p, sq) => tap(sq)} autoPromoteToQueen
          customSquareStyles={st} customArrows={arrows} customPieces={customPieces}
          customDarkSquareStyle={{ backgroundColor: 'var(--rb-dark)', backgroundImage: 'var(--rb-dark-img, none)' }}
          customLightSquareStyle={{ backgroundColor: 'var(--rb-light)', backgroundImage: 'var(--rb-light-img, none)' }}
          animationDuration={250} />
      </div>
      <div className="player-bar"><span className="small muted">You play {SIDE[orientation]}</span>
        <span className="player-extra"><button className="icon-btn" onClick={() => setFlipped(!flipped)} aria-label="Flip board"><IconFlip /></button></span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ 1. calculate the whole line */
function LineDrill({ p, onDone, onNext }) {
  const setupFen = useMemo(() => { const g = new Chess(p.fen); uci(g, p.moves[0]); return g.fen() }, [p])
  const setupMv = useMemo(() => uci(new Chess(p.fen), p.moves[0]), [p])
  const me = new Chess(setupFen).turn()
  const solution = useMemo(() => { const g = new Chess(setupFen); return p.moves.slice(1).map((u) => uci(g, u)) }, [p, setupFen])
  const [shown, setShown] = useState(p.fen)
  const [phase, setPhase] = useState('intro') // intro -> enter -> checked -> replay
  const [entered, setEntered] = useState([]) // verbose moves (against the imagined position)
  const [text, setText] = useState('')
  const [msg, setMsg] = useState(null)
  const [peeks, setPeeks] = useState(0)
  const [peeking, setPeeking] = useState(false)
  const [result, setResult] = useState(null)
  const [step, setStep] = useState(0)
  useEffect(() => { const t = setTimeout(() => { setShown(setupFen); setPhase('enter') }, 900); return () => clearTimeout(t) }, [setupFen])

  const imagined = useMemo(() => { const g = new Chess(setupFen); for (const m of entered) g.move(m.san); return g }, [setupFen, entered])
  const need = solution.length
  const add = (mv) => {
    if (!mv) { setMsg({ bad: true, text: 'That move isn\'t legal in the position you are imagining. Picture the board after the moves you\'ve entered.' }); return false }
    const next = [...entered, mv]
    setEntered(next); setText(''); setMsg(null)
    return true
  }
  const fromBoard = (from, to) => {
    if (phase !== 'enter' || entered.length >= need) return false
    let mv = null
    try { mv = new Chess(imagined.fen()).move({ from, to, promotion: 'q' }) } catch { mv = null }
    add(mv)
    return false // the frozen board never moves
  }
  const fromText = (e) => { e.preventDefault(); if (phase === 'enter' && entered.length < need) add(parseTyped(imagined.fen(), text)) }
  const check = () => {
    let right = 0
    for (let i = 0; i < need; i++) {
      const a = entered[i], b = solution[i]
      if (!a) break
      const lastMate = i === need - 1 && (() => { const g = new Chess(setupFen); for (const m of entered.slice(0, i + 1)) g.move(m.san); return g.isCheckmate() })()
      if (a.san === b.san || lastMate) right++
      else break
    }
    const score = right / need
    setResult({ right, score, wrongAt: right < need ? right : null })
    setPhase('checked')
    onDone(score, peeks)
  }
  const replay = () => { setShown(setupFen); setStep(0); setPhase('replay') }
  useEffect(() => {
    if (phase !== 'replay' || step >= need) return
    const t = setTimeout(() => { const g = new Chess(setupFen); for (const m of solution.slice(0, step + 1)) g.move(m.san); setShown(g.fen()); setStep((s) => s + 1) }, step === 0 ? 400 : 1100)
    return () => clearTimeout(t)
  }, [phase, step, need, setupFen, solution])
  const peek = () => { setPeeks((n) => n + 1); setPeeking(true); setTimeout(() => setPeeking(false), 2500) }

  const boardFen = peeking ? imagined.fen() : shown
  const styles = {}
  if (phase === 'enter' || phase === 'intro') { styles[setupMv.from] = { background: 'rgba(227,178,60,0.35)' }; styles[setupMv.to] = { background: 'rgba(227,178,60,0.6)' } }
  const lastEntered = entered.at(-1)
  const arrows = phase === 'enter' && !peeking && lastEntered ? [[lastEntered.from, lastEntered.to, entered.length % 2 ? 'rgba(80,160,60,0.85)' : 'rgba(214,58,58,0.8)']] : []
  const label = (i) => { const n = Math.floor(i / 2) + 1; return i % 2 === 0 ? `${n}${me === 'w' ? '.' : '...'}` : '' }
  return (
    <div className="solver-layout">
      <Board fen={boardFen} orientation={me} onMove={fromBoard} draggable={phase === 'enter' && !peeking} styles={styles} arrows={arrows} />
      <div className="solver-side card calc-side">
        <div className="course-title"><strong>Calculate the line</strong><span className="small muted">{own(p)} of your moves · rated {p.rating}</span></div>
        {phase === 'intro' && <div className="solver-msg">{SIDE[me === 'w' ? 'b' : 'w']} is about to move...</div>}
        {phase === 'enter' && (
          <>
            <div className="solver-msg">
              {SIDE[me === 'w' ? 'b' : 'w']} played <strong>{setupMv.san}</strong>. The board is now <strong>frozen</strong>. Calculate the whole winning line - your {own(p)} move{own(p) === 1 ? '' : 's'} AND their best replies - and enter all {need} moves without the pieces moving.
            </div>
            <ol className="calc-line">
              {Array.from({ length: need }, (_, i) => (
                <li key={i} className={i % 2 === 0 ? 'mine' : 'theirs'}>
                  <span className="mv-no">{label(i)}</span>
                  <span className="calc-who">{i % 2 === 0 ? 'You' : 'They'}</span>
                  <strong>{entered[i]?.san || (i === entered.length ? '?' : '')}</strong>
                </li>
              ))}
            </ol>
            {entered.length < need ? (
              <form className="blind-input" onSubmit={fromText}>
                <input value={text} onChange={(e) => setText(e.target.value)} placeholder={entered.length % 2 === 0 ? 'Your move (or click it on the board)' : 'Their best reply'} aria-label="Next move of the line" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
                <button className="secondary slim" type="submit">Add</button>
              </form>
            ) : <button className="big-green" onClick={check}><IconStar size={18} /> Check my line</button>}
            {msg && <p className={`small ${msg.bad ? 'bad-move' : ''}`}>{msg.text}</p>}
            <div className="solver-actions">
              <button className="secondary" disabled={!entered.length} onClick={() => setEntered(entered.slice(0, -1))}>↶ Undo last</button>
              <button className="secondary" onClick={peek} disabled={!entered.length || peeking}>👁 Peek {peeks ? `(${peeks})` : ''}</button>
            </div>
            <p className="small muted">Tip: start with the most forcing move - checks, then captures, then threats. For each of their replies, ask: what is their most annoying answer?</p>
          </>
        )}
        {(phase === 'checked' || phase === 'replay') && result && (
          <>
            <div className={`solver-msg ${result.score === 1 ? 'good' : 'bad'}`} role="status">
              {result.score === 1 ? `🎯 You saw the whole line - ${need} moves deep!${peeks ? ` (${peeks} peek${peeks === 1 ? '' : 's'})` : ''}` : `You saw ${result.right} of ${need} moves correctly.`}
            </div>
            {result.wrongAt != null && (
              <p className="small">At move {result.wrongAt + 1} you {result.wrongAt % 2 === 0 ? 'played' : 'expected'} <strong className="bad-move">{entered[result.wrongAt]?.san || '-'}</strong>, but the line is <strong className="good-move">{solution[result.wrongAt].san}</strong>.{result.wrongAt % 2 === 1 ? ' Always look for their BEST defence, not the one you hope for.' : ''}</p>
            )}
            <p className="small calc-solution"><strong>Solution:</strong> {solution.map((m, i) => `${label(i)}${m.san}`).join(' ')}</p>
            {phase === 'replay' && <p className="small muted">Playing it out: {solution.slice(0, step).map((m) => m.san).join(' ')}</p>}
            <div className="solver-actions end">
              <button className="big-green" onClick={onNext}><IconStar size={18} /> Next line</button>
              <button className="secondary" onClick={replay}>▶ Watch the solution</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ 2. their best reply */
function ReplyDrill({ p, onDone, onNext }) {
  const blunderer = new Chess(p.fen).turn()
  const them = blunderer === 'w' ? 'b' : 'w'
  const cand = useMemo(() => uci(new Chess(p.fen), p.moves[0]), [p])
  const after = useMemo(() => { const g = new Chess(p.fen); uci(g, p.moves[0]); return g.fen() }, [p])
  const answer = useMemo(() => uci(new Chess(after), p.moves[1]), [after, p])
  const [fen, setFen] = useState(p.fen)
  const [phase, setPhase] = useState('show')
  const [tries, setTries] = useState(0)
  const [hint, setHint] = useState(0)
  const [msg, setMsg] = useState(null)
  useEffect(() => { const t = setTimeout(() => { setFen(after); setPhase('find') }, 900); return () => clearTimeout(t) }, [after])
  const move = (from, to) => {
    if (phase !== 'find') return false
    let mv
    try { mv = new Chess(after).move({ from, to, promotion: 'q' }) } catch { return false }
    const g = new Chess(after); g.move(mv.san)
    if (mv.from + mv.to === p.moves[1].slice(0, 4) || (g.isCheckmate() && p.moves.length === 2)) {
      setFen(g.fen()); setPhase('done')
      const ok = tries === 0 && hint === 0
      onDone(ok ? 1 : 0.4, 0)
      setMsg({ good: true, text: `${mv.san}! That's why ${cand.san} was a mistake.${p.moves.length > 2 ? ` The punishment continues: ${(() => { const h = new Chess(after); return p.moves.slice(1).map((u) => uci(h, u).san).join(' ') })()}.` : ''}` })
      return true
    }
    setTries((n) => n + 1)
    setMsg({ good: false, text: `${mv.san} isn't their best. Look for checks, captures and threats against the piece that just moved - and what it stopped guarding.` })
    return false
  }
  const styles = { [cand.from]: { background: 'rgba(227,178,60,0.35)' }, [cand.to]: { background: 'rgba(227,178,60,0.6)' } }
  if (phase === 'find' && hint >= 1) styles[answer.from] = { background: 'rgba(80,160,60,0.55)' }
  return (
    <div className="solver-layout">
      <Board fen={fen} orientation={blunderer} onMove={move} draggable={phase === 'find'} styles={styles} arrows={phase === 'find' && hint >= 2 ? [[answer.from, answer.to, 'rgba(80,160,60,0.9)']] : []} />
      <div className="solver-side card">
        <div className="course-title"><strong>Their best reply</strong><span className="small muted">rated {p.rating}</span></div>
        <div className="solver-msg">You're {SIDE[blunderer]} and you're about to play <strong>{cand.san}</strong>. Before you let go of the piece: <strong>what is {SIDE[them]}'s best reply?</strong> Play it for them.</div>
        {msg && <div className={`solver-msg ${msg.good ? 'good' : 'bad'}`} role="status">{msg.text}</div>}
        {phase === 'done' ? (
          <div className="solver-actions end"><button className="big-green" onClick={onNext}><IconStar size={18} /> Next</button></div>
        ) : (
          <div className="solver-actions"><button className="secondary" disabled={hint >= 2 || phase !== 'find'} onClick={() => setHint((h) => h + 1)}><IconBulb /> {hint === 0 ? 'Hint' : 'Show it'}</button></div>
        )}
        <p className="small muted">This is the check that stops most blunders: before every move, find your opponent's best answer to it.</p>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ page */
export default function CalcView() {
  const [all, setAll] = useState(null)
  const [mode, setMode] = useState('line')
  const [depth, setDepth] = useState(2)
  const [stats, setStats] = useState(getStats)
  const [cur, setCur] = useState(null)
  const [n, setN] = useState(0)
  const [recent, setRecent] = useState([])
  useEffect(() => { loadPuzzles().then(setAll) }, [])
  const kind = mode === 'reply' ? 'reply' : depth
  const rating = stats.ratings[kind] ?? START[kind]
  const next = () => {
    if (!all) return
    const p = choose(all, mode, depth, rating, recent)
    if (p) { setCur(p); setN((x) => x + 1); setRecent((r) => [...r.slice(-40), p.id]) }
  }
  const done = (score, peeks) => {
    const s = getStats()
    const r = s.ratings[kind] ?? START[kind]
    const exp = 1 / (1 + 10 ** ((cur.rating - r) / 400))
    const adj = Math.max(0, score - peeks * 0.15)
    s.ratings[kind] = Math.round(Math.max(400, r + 32 * (adj - exp)))
    if (score === 1) { s.solved[kind] = (s.solved[kind] || 0) + 1; if (mode === 'line') s.best = Math.max(s.best, cur.moves.length - 1) }
    saveStats(s); setStats(s)
    if (score === 1) addXp(mode === 'reply' ? 5 : 5 * depth)
  }
  if (!all) return <section className="card"><p className="muted">Loading positions...</p></section>
  return (
    <div className="calc">
      <section className="card">
        <h3>Calculation trainer</h3>
        <p className="small">Stop rushing: see the whole line before you move. Strong players don't calculate everything 10 moves deep - they calculate <strong>forcing lines</strong> (checks, captures, threats) all the way to the end, and they always look for the opponent's best reply. Build that up step by step.</p>
        <div className="tabs chips" role="tablist">
          {[['line', '🧠 Calculate the line'], ['reply', '🛡 Their best reply']].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={mode === k} className={mode === k ? 'tab active' : 'tab'} onClick={() => { setMode(k); setCur(null) }}>{l}</button>
          ))}
        </div>
        {mode === 'line' && (
          <div className="calc-depths">
            <span className="small muted">Depth:</span>
            {DEPTHS.map(([d, l]) => (
              <button key={d} className={`tc-btn ${depth === d ? 'on' : ''}`} onClick={() => { setDepth(d); setCur(null) }}>
                {l}<span className="small muted"> · {stats.ratings[d] ?? START[d]}</span>
              </button>
            ))}
          </div>
        )}
        <p className="small muted calc-stats">
          Your {mode === 'reply' ? 'blunder-check' : `${depth === 5 ? '5+' : depth}-move`} rating: <strong>{rating}</strong> · solved {stats.solved[kind] || 0}
          {stats.best ? ` · deepest line seen: ${stats.best} moves` : ''}. Also try: <strong>Think-first mode</strong> in Play bots, and Visualise in Notation &amp; Blindfold.
        </p>
        {!cur && <button className="big-green" onClick={next}><IconRetry /> Start</button>}
      </section>
      {cur && mode === 'line' && <LineDrill key={n} p={cur} onDone={done} onNext={next} />}
      {cur && mode === 'reply' && <ReplyDrill key={n} p={cur} onDone={done} onNext={next} />}
    </div>
  )
}
