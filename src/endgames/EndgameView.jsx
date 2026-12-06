// Course player (used by Endgames and Tactics): chapters -> lessons -> steps:
// text (explanation), find (one move), play (play it out vs Stockfish), puzzle (a multi-move puzzle line).
import { useEffect, useMemo, useRef, useState } from 'react'
import { Chessboard } from 'react-chessboard'
import { Chess } from 'chess.js'
import { ENDGAME_COURSE } from './course'
import SOLUTIONS from './solutions.json'
import { getEngine } from '../review/engine'
import { addXp } from '../openings/fun'
import { useWidth } from '../insights/Visuals'
import { useCustomPieces } from '../BoardPicker'
import { IconBulb, IconFlip, IconRetry, IconStar } from '../review/icons'

// the course on screen: its progress key and Stockfish answers (one course view is shown at a time)
const cfg = { key: 'smc-endgames-v1', solutions: SOLUTIONS, back: 'All endgames' }
const getProgress = () => { try { return JSON.parse(localStorage.getItem(cfg.key) || '{}') } catch { return {} } }
const saveStep = (id, stars) => {
  const p = getProgress()
  if (!(p[id] >= stars)) { p[id] = stars; try { localStorage.setItem(cfg.key, JSON.stringify(p)) } catch { /* ignore */ } }
  return p
}
const LEVEL = { easy: ['🟢', 'Easy'], medium: ['🟡', 'Medium'], hard: ['🔴', 'Hard'] }
const Level = ({ l }) => (l && LEVEL[l] ? <span className={`lvl-badge lvl-${l}`}>{LEVEL[l][0]} {LEVEL[l][1]}</span> : null)
const SIDE = { w: 'White', b: 'Black' }
const GREEN = 'rgba(80,160,60,0.9)'
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
const cp = (l) => (l.mate != null ? (l.mate > 0 ? 10000 - l.mate : -10000 - l.mate) : l.cp)
const depthFor = (fen) => { const n = fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length; return n <= 4 ? 20 : n <= 6 ? 18 : 15 }
const lessonSteps = (l) => l.steps
const lessonDone = (p, l) => l.steps.filter((s) => p[s.id]).length
const starsOf = (p, l) => { const scored = l.steps.filter((s) => s.t !== 'text'); return scored.length ? Math.round(scored.reduce((a, s) => a + (p[s.id] || 0), 0) / scored.length * 10) / 10 : null }
const evalWords = (s, goal) => {
  if (s >= 9000) return 'a forced mate for you'
  if (s <= -9000) return 'a forced mate against you'
  if (s >= 300) return `winning for you (+${(s / 100).toFixed(1)})`
  if (s <= -300) return `lost for you (${(s / 100).toFixed(1)})`
  return goal === 'draw' ? 'still a draw' : `only a draw (${s >= 0 ? '+' : ''}${(s / 100).toFixed(1)})`
}

/* ------------------------------------------------------------------ shared board */
function Board({ fen, side, onMove, styles = {}, arrows = [], draggable = false }) {
  const customPieces = useCustomPieces()
  const [wrap, W] = useWidth(520)
  const size = Math.max(260, Math.min(W, 540))
  const [sel, setSel] = useState(null)
  const [flipped, setFlipped] = useState(side === 'b')
  useEffect(() => setFlipped(side === 'b'), [side])
  useEffect(() => setSel(null), [fen])
  const g = useMemo(() => { try { return new Chess(fen) } catch { return null } }, [fen])
  const targets = sel && g ? g.moves({ square: sel, verbose: true }) : []
  const tap = (sq) => {
    if (!draggable || !g) return
    if (sel && targets.some((t) => t.to === sq)) { onMove(sel, sq); setSel(null); return }
    const p = g.get(sq)
    setSel(p && p.color === g.turn() && sq !== sel ? sq : null)
  }
  const st = { ...styles }
  if (sel) st[sel] = { background: 'rgba(255,214,102,0.6)' }
  for (const t of targets) st[t.to] = t.captured ? { background: 'radial-gradient(circle, transparent 58%, rgba(20,20,20,0.35) 60%)' } : { background: 'radial-gradient(circle, rgba(20,20,20,0.32) 22%, transparent 24%)' }
  return (
    <div className="solver-board" ref={wrap}>
      <div className="board-wrap" style={{ width: size, height: size }}>
        <Chessboard id="endgame-board" position={fen} boardWidth={size} boardOrientation={flipped ? 'black' : 'white'}
          arePiecesDraggable={draggable} isDraggablePiece={({ piece }) => g && piece[0] === g.turn()}
          onPieceDrop={(f, t) => onMove(f, t)} onSquareClick={tap} onPieceClick={(pc, sq) => tap(sq)} autoPromoteToQueen
          customSquareStyles={st} customArrows={arrows} customPieces={customPieces}
          customDarkSquareStyle={{ backgroundColor: 'var(--rb-dark)', backgroundImage: 'var(--rb-dark-img, none)' }}
          customLightSquareStyle={{ backgroundColor: 'var(--rb-light)', backgroundImage: 'var(--rb-light-img, none)' }}
          animationDuration={200} />
      </div>
      <div className="player-bar"><span className="muted small">{g ? `${SIDE[g.turn()]} to move` : ''}</span>
        <span className="player-extra"><button className="icon-btn" onClick={() => setFlipped(!flipped)} aria-label="Flip board"><IconFlip /></button></span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ step: explanation */
function TextStep({ s }) {
  const styles = {}
  for (const q of s.squares || []) styles[q] = { background: 'rgba(80,160,60,0.4)' }
  return (
    <div className={s.fen ? 'solver-layout' : ''}>
      {s.fen && <Board fen={s.fen} side={s.fen.split(' ')[1]} styles={styles} arrows={(s.arrows || []).map(([a, b]) => [a, b, GREEN])} />}
      <div className="solver-side card eg-text">
        <h4><span className="coach-face" aria-hidden="true">🧑‍🏫</span> {s.title}</h4>
        {s.body.split('\n').map((para, i) => <p key={i}>{para}</p>)}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ step: find the move */
function FindStep({ s, onDone }) {
  const sol = s.accept ? { accept: s.accept, best: s.accept[0] } : cfg.solutions[s.id] || { accept: [], best: null }
  const [fen, setFen] = useState(s.fen)
  const [msg, setMsg] = useState(null)
  const [tries, setTries] = useState(0)
  const [hint, setHint] = useState(0)
  const [solved, setSolved] = useState(false)
  const best = useMemo(() => { const san = s.hint || sol.best; return san ? new Chess(s.fen).move(san) : null }, [s.fen, s.hint, sol.best])
  const move = (from, to) => {
    if (solved) return false
    let mv
    try { mv = new Chess(s.fen).move({ from, to, promotion: 'q' }) } catch { return false }
    if (sol.accept.includes(mv.san)) {
      const g = new Chess(s.fen); g.move(mv.san); setFen(g.fen()); setSolved(true)
      const stars = tries === 0 && hint === 0 ? 3 : tries + hint <= 2 ? 2 : 1
      if (stars === 3) addXp(5)
      setMsg({ good: true, text: `${mv.san}${s.goal === 'mate' ? '' : ' - correct!'} ${s.explain || ''}` })
      onDone(stars)
      return true
    }
    setTries((t) => t + 1)
    const after = new Chess(s.fen); after.move(mv.san)
    const why = after.isStalemate() ? `${mv.san}?? is STALEMATE - the king has no legal move and isn't in check, so it's a draw!` : s.goal === 'mate' ? 'That isn\'t mate.' : s.goal === 'exact' ? `${mv.san} isn't what we're looking for.` : s.goal === 'draw' ? `${mv.san} loses - Stockfish can now force a win.` : s.goal === 'win' ? `${mv.san} lets the win slip - it's a draw (or worse) after that.` : `${mv.san} works, but there's a faster way.`
    setMsg({ good: false, text: `${why} Try again${tries >= 1 ? ' - or use a hint' : ''}.` })
    return false
  }
  const styles = {}
  if (!solved && hint >= 1 && best) styles[best.from] = { background: 'rgba(80,160,60,0.55)' }
  return (
    <div className="solver-layout">
      <Board fen={fen} side={s.side} onMove={move} draggable={!solved} styles={styles} arrows={!solved && hint >= 2 && best ? [[best.from, best.to, GREEN]] : []} />
      <div className="solver-side card">
        <div className="course-title"><strong>Find the move <Level l={s.level} /></strong><span className="small muted">You play {SIDE[s.side]} · goal: {s.goal === 'exact' ? 'follow the task' : s.goal === 'mate' ? 'checkmate' : s.goal === 'draw' ? 'save the draw' : s.goal === 'win' ? 'keep the win' : 'the fastest win'}</span></div>
        <div className="solver-msg">{s.prompt}</div>
        {msg && <div className={`solver-msg ${msg.good ? 'good' : 'bad'}`} role="status">{msg.text}</div>}
        {!solved && <div className="solver-actions"><button className="secondary" disabled={hint >= 2} onClick={() => setHint((h) => h + 1)}><IconBulb /> {hint === 0 ? 'Hint' : 'Show the move'}</button></div>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ step: play it out vs Stockfish */
function PlayStep({ s, onDone }) {
  const [fen, setFen] = useState(s.fen)
  const [hist, setHist] = useState([]) // SAN moves played
  const [last, setLast] = useState(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState({ good: null, text: s.prompt })
  const [mistakes, setMistakes] = useState(0)
  const [hints, setHints] = useState(0)
  const [hintMv, setHintMv] = useState(null)
  const [hintLvl, setHintLvl] = useState(0)
  const [result, setResult] = useState(null) // { ok, text, stars }
  const [round, setRound] = useState(0)
  const live = useRef(0)
  const g = useMemo(() => new Chess(fen), [fen])
  const myTurn = g.turn() === s.side && !result && !busy

  useEffect(() => { live.current++; setFen(s.fen); setHist([]); setLast(null); setBusy(false); setMistakes(0); setHints(0); setHintMv(null); setHintLvl(0); setResult(null); setMsg({ good: null, text: s.prompt }) }, [round, s])

  const finish = (ok, text) => {
    const stars = ok ? (mistakes === 0 && hints === 0 ? 3 : mistakes + hints <= 2 ? 2 : 1) : 0
    setResult({ ok, text, stars })
    if (ok) { onDone(stars); addXp(stars * 8) }
  }
  const bareKing = (pos, color) => pos.board().flat().filter((p) => p && p.color === color && p.type !== 'k').length === 0
  const material = (pos, color) => pos.board().flat().filter((p) => p && p.color === color).reduce((a, p) => a + VAL[p.type], 0)
  const cantWin = (pos, color) => { const ps = pos.board().flat().filter((p) => p && p.color === color && p.type !== 'k'); return ps.length === 0 || (ps.length === 1 && 'nb'.includes(ps[0].type)) }

  const move = async (from, to) => {
    if (!myTurn) return false
    const pos = new Chess(fen)
    let mv
    try { mv = pos.move({ from, to, promotion: 'q' }) } catch { return false }
    const id = ++live.current
    setHintMv(null); setHintLvl(0)
    setFen(pos.fen()); setLast({ from: mv.from, to: mv.to }); setHist((h) => [...h, mv.san])
    const opp = s.side === 'w' ? 'b' : 'w'
    // the game may already be over
    if (pos.isCheckmate()) { finish(true, s.goal === 'draw' ? 'Checkmate - even better than a draw!' : `Checkmate! ${mv.san}#`); return true }
    if (pos.isStalemate()) {
      if (s.goal === 'draw') finish(true, 'Stalemate - a draw. Saved!')
      else { setMistakes((m) => m + 1); setMsg({ good: false, text: `${mv.san} is STALEMATE - the king has no move and isn't in check, so it's a draw. Take it back and give the king a square.` }); setResult({ ok: false, undo: true, text: 'Stalemate!' }) }
      return true
    }
    if (pos.isDraw()) { if (s.goal === 'draw') finish(true, 'Draw! You held it.'); else finish(false, 'The game is drawn - try again.'); return true }
    if (s.goal === 'draw' && cantWin(pos, opp)) { finish(true, 'Your opponent can\'t win any more - draw secured!'); return true }
    // ask Stockfish how the position looks now, and for its best reply
    setBusy(true)
    const engine = await getEngine()
    const res = await engine.evaluate(pos.fen(), depthFor(pos.fen()))
    if (id !== live.current) return true
    const line = res.lines.find((l) => l.pv?.length)
    const score = line ? -cp(line) : 0 // from your side
    const spoiled = s.goal === 'draw' ? score <= -200 : score < 200
    if (spoiled) {
      setMistakes((m) => m + 1)
      setBusy(false)
      setMsg({ good: false, text: `${mv.san}? That throws it away - Stockfish says it's now ${evalWords(score, s.goal)}. ${s.tips?.[0] ? `Remember: ${s.tips[0]}` : ''}` })
      setResult({ ok: false, undo: true, text: 'Mistake' })
      return true
    }
    if ((s.goal === 'promote' || (s.goal === 'win' && score >= 500)) && mv.promotion) { setBusy(false); finish(true, `You queened and it's still ${evalWords(score, s.goal)}. Well done!`); return true }
    if (s.goal === 'win' && bareKing(pos, opp) && material(pos, s.side) >= 5) { setBusy(false); finish(true, 'Only their king is left and you have enough to mate - that\'s a won game. Well played!'); return true }
    // Stockfish replies
    const reply = line ? pos.move({ from: line.pv[0].slice(0, 2), to: line.pv[0].slice(2, 4), promotion: line.pv[0][4] }) : null
    await new Promise((r) => setTimeout(r, 350))
    if (id !== live.current) return true
    setBusy(false)
    if (reply) { setFen(pos.fen()); setLast({ from: reply.from, to: reply.to }); setHist((h) => [...h, reply.san]) }
    if (pos.isCheckmate()) { finish(false, 'You were checkmated.'); return true }
    if (pos.isDraw()) { if (s.goal === 'draw') finish(true, 'Draw! You held it.'); else finish(false, 'That\'s a draw - the win slipped away.'); return true }
    const mine = Math.ceil((hist.length + 2) / 2)
    if (s.goal === 'draw' && mine >= s.moves) { finish(true, `You held the position for ${s.moves} moves - that's a draw. Saved!`); return true }
    if (s.goal !== 'draw' && mine >= s.moves) { finish(false, `You've used all ${s.moves} moves. Still winning, but too slow - try a more direct plan.`); return true }
    setMsg({ good: true, text: `${reply ? `Stockfish played ${reply.san}. ` : ''}Your move${s.goal === 'draw' ? ` - hold on (${s.moves - mine} more)` : ` (${s.moves - mine} moves left)`}.` })
    return true
  }
  const undo = () => {
    // take back your last (bad) move
    const pos = new Chess(s.fen)
    const h = hist.slice(0, -1)
    for (const m of h) pos.move(m)
    live.current++
    setHist(h); setFen(pos.fen()); setLast(null); setResult(null); setBusy(false)
    setMsg({ good: null, text: 'Try a different move.' })
  }
  const askHint = async () => {
    if (!myTurn) return
    setHints((n) => n + 1)
    if (hintMv) { setHintLvl(2); return }
    const engine = await getEngine()
    const res = await engine.evaluate(fen, depthFor(fen))
    const l = res.lines.find((x) => x.pv?.length)
    if (l) { setHintMv({ from: l.pv[0].slice(0, 2), to: l.pv[0].slice(2, 4) }); setHintLvl(1) }
  }
  const styles = {}
  if (last) { styles[last.from] = { background: 'rgba(227,178,60,0.35)' }; styles[last.to] = { background: 'rgba(227,178,60,0.55)' } }
  if (hintMv && hintLvl >= 1) styles[hintMv.from] = { background: 'rgba(80,160,60,0.55)' }
  const rows = []
  for (let i = 0; i < hist.length; i += 2) rows.push([hist[i], hist[i + 1]])
  return (
    <div className="solver-layout">
      <Board fen={fen} side={s.side} onMove={move} draggable={myTurn} styles={styles} arrows={hintMv && hintLvl >= 2 ? [[hintMv.from, hintMv.to, GREEN]] : []} />
      <div className="solver-side card">
        <div className="course-title">
          <strong>Play it out vs Stockfish</strong>
          <span className="small muted">You play {SIDE[s.side]} · {s.goal === 'mate' ? `mate within ${s.moves} moves` : s.goal === 'promote' ? 'queen the pawn' : s.goal === 'win' ? 'win it' : `hold the draw for ${s.moves} moves`} · {mistakes} mistake{mistakes === 1 ? '' : 's'}</span>
        </div>
        {result && !result.undo ? (
          <div className={`solver-msg ${result.ok ? 'good' : 'bad'}`} role="status">
            {result.text} {result.ok && <span className="eg-stars" aria-label={`${result.stars} stars`}>{'★'.repeat(result.stars)}{'☆'.repeat(3 - result.stars)}</span>}
          </div>
        ) : <div className={`solver-msg ${msg.good === false ? 'bad' : msg.good ? 'good' : ''}`} role="status">{busy ? 'Stockfish is thinking...' : msg.text}</div>}
        {s.tips && (
          <details className="ideas-box" open>
            <summary><IconBulb /> How to do it</summary>
            <ul className="why-list small">{s.tips.map((t) => <li key={t}>{t}</li>)}</ul>
          </details>
        )}
        <div className="bot-moves">{rows.length ? rows.map(([a, b], i) => <div key={i} className="mv-row"><span className="mv-no">{i + 1}.</span><span className="mv">{a}</span><span className="mv">{b || ''}</span></div>) : <p className="small muted">Make your first move.</p>}</div>
        <div className="solver-actions">
          {result?.undo ? <button className="big-green slim" onClick={undo}><IconRetry /> Take back and try again</button>
            : !result && <button className="secondary" onClick={askHint} disabled={!myTurn || hintLvl >= 2}><IconBulb /> {hintLvl === 0 ? 'Hint' : 'Show the move'}</button>}
          <button className="secondary" onClick={() => setRound((r) => r + 1)}><IconRetry /> Restart</button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ step: puzzle (a fixed line, like Lichess puzzles) */
// moves are UCI; the first one is the opponent's move that sets the puzzle up. Any mate counts on your last move.
function PuzzleStep({ s, onDone }) {
  const me = useMemo(() => (new Chess(s.fen).turn() === 'w' ? 'b' : 'w'), [s.fen])
  const [fen, setFen] = useState(s.fen)
  const [idx, setIdx] = useState(0)
  const [last, setLast] = useState(null)
  const [msg, setMsg] = useState(null)
  const [mistakes, setMistakes] = useState(0)
  const [hint, setHint] = useState(0)
  const [hintsUsed, setHintsUsed] = useState(0)
  const [solved, setSolved] = useState(null)
  const [round, setRound] = useState(0)
  const played = useRef([])
  useEffect(() => { setFen(s.fen); setIdx(0); setLast(null); setMsg(null); setMistakes(0); setHint(0); setHintsUsed(0); setSolved(null); played.current = [] }, [round, s])
  const uciMove = (pos, u) => pos.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
  // the opponent's moves
  useEffect(() => {
    if (solved || idx >= s.moves.length || new Chess(fen).turn() === me) return
    const t = setTimeout(() => {
      const g = new Chess(fen)
      const mv = uciMove(g, s.moves[idx])
      played.current.push(mv.san)
      setFen(g.fen()); setLast({ from: mv.from, to: mv.to }); setIdx(idx + 1)
      if (idx > 0) setMsg({ good: true, text: `${SIDE[mv.color]} replied ${mv.san}. Keep going!` })
    }, idx === 0 ? 800 : 500)
    return () => clearTimeout(t)
  }, [fen, idx, solved, me, s.moves])
  const move = (from, to) => {
    if (solved || idx >= s.moves.length) return false
    const g = new Chess(fen)
    if (g.turn() !== me) return false
    let mv
    try { mv = g.move({ from, to, promotion: s.moves[idx][4] || 'q' }) } catch { return false }
    const want = s.moves[idx]
    const ok = `${mv.from}${mv.to}` === want.slice(0, 4) || (g.isCheckmate() && idx === s.moves.length - 1)
    if (!ok) {
      setMistakes((m) => m + 1)
      setMsg({ good: false, text: `${mv.san} isn't the move. ${g.isCheckmate() ? '' : 'Look for checks, captures and threats.'} Try again.` })
      return false
    }
    played.current.push(mv.san)
    setFen(g.fen()); setLast({ from: mv.from, to: mv.to }); setHint(0)
    const next = idx + 1
    setIdx(next)
    if (next >= s.moves.length || g.isCheckmate()) {
      const stars = mistakes === 0 && hintsUsed === 0 ? 3 : mistakes + hintsUsed <= 2 ? 2 : 1
      setSolved({ stars })
      if (stars === 3) addXp(s.level === 'hard' ? 15 : s.level === 'medium' ? 10 : 5)
      onDone(stars)
      setMsg({ good: true, text: `${mv.san}${g.isCheckmate() ? '' : '!'} Solved! ${s.explain || ''}` })
    } else setMsg({ good: true, text: `${mv.san} - correct!` })
    return true
  }
  const want = idx < s.moves.length ? s.moves[idx] : null
  const styles = {}
  if (last) { styles[last.from] = { background: 'rgba(227,178,60,0.35)' }; styles[last.to] = { background: 'rgba(227,178,60,0.55)' } }
  if (!solved && want && hint >= 1 && new Chess(fen).turn() === me) styles[want.slice(0, 2)] = { background: 'rgba(80,160,60,0.55)' }
  const myTurn = !solved && new Chess(fen).turn() === me
  return (
    <div className="solver-layout">
      <Board fen={fen} side={me} onMove={move} draggable={myTurn} styles={styles} arrows={!solved && want && hint >= 2 && myTurn ? [[want.slice(0, 2), want.slice(2, 4), GREEN]] : []} />
      <div className="solver-side card">
        <div className="course-title">
          <strong>Puzzle <Level l={s.level} /></strong>
          <span className="small muted">You play {SIDE[me]}{s.rating ? ` · rated ${s.rating}` : ''}{s.src ? ' · from a real game' : ''}</span>
        </div>
        <div className="solver-msg">{idx === 0 ? `${SIDE[me === 'w' ? 'b' : 'w']} is about to move...` : s.prompt || 'Your turn: find the best move.'}</div>
        {s.coach && !solved && <p className="coach-tip small"><span aria-hidden="true">🧑‍🏫</span> {s.coach}</p>}
        {msg && <div className={`solver-msg ${msg.good ? 'good' : 'bad'}`} role="status">{msg.text} {solved && <span className="eg-stars">{'★'.repeat(solved.stars)}{'☆'.repeat(3 - solved.stars)}</span>}</div>}
        {solved && <p className="small muted">Solution: {played.current.slice(1).join(' ')}</p>}
        <div className="solver-actions">
          {!solved && <button className="secondary" disabled={!myTurn || hint >= 2} onClick={() => { setHint((h) => h + 1); setHintsUsed((n) => n + 1) }}><IconBulb /> {hint === 0 ? 'Hint' : 'Show the move'}</button>}
          <button className="secondary" onClick={() => setRound((r) => r + 1)}><IconRetry /> {solved ? 'Try again' : 'Restart'}</button>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ step: check in two (opponent stands still) */
function TwoStep({ s, onDone }) {
  const me = useMemo(() => new Chess(s.fen).turn(), [s.fen])
  const pass = (fen) => { const f = fen.split(' '); f[1] = me; f[3] = '-'; return f.join(' ') }
  const [fen, setFen] = useState(s.fen)
  const [n, setN] = useState(0) // moves made
  const [msg, setMsg] = useState(null)
  const [tries, setTries] = useState(0)
  const [solved, setSolved] = useState(false)
  const [last, setLast] = useState(null)
  const reset = () => { setFen(s.fen); setN(0); setLast(null) }
  const move = (from, to) => {
    if (solved) return false
    const g = new Chess(fen)
    let mv
    try { mv = g.move({ from, to, promotion: 'q' }) } catch { return false }
    if (n === 0) {
      if (g.inCheck()) { setTries((t) => t + 1); setMsg({ good: false, text: `${mv.san} is already check - the first move has to PREPARE the check. Try again.` }); return false }
      let next
      try { next = pass(g.fen()); new Chess(next) } catch { return false }
      setFen(next); setN(1); setLast({ from: mv.from, to: mv.to })
      setMsg({ good: true, text: `${mv.san}. Now give check!` })
      return true
    }
    if (!g.inCheck()) {
      setTries((t) => t + 1)
      setMsg({ good: false, text: `${mv.san} isn't check. Your first move went back - try a different plan.` })
      setTimeout(reset, 900)
      setFen(g.fen()); setLast({ from: mv.from, to: mv.to })
      return true
    }
    setFen(g.fen()); setLast({ from: mv.from, to: mv.to }); setSolved(true)
    const stars = tries === 0 ? 3 : tries <= 2 ? 2 : 1
    if (stars === 3) addXp(5)
    onDone(stars)
    setMsg({ good: true, text: `${mv.san} - check in two!` })
    return true
  }
  const styles = {}
  if (last) { styles[last.from] = { background: 'rgba(227,178,60,0.35)' }; styles[last.to] = { background: 'rgba(227,178,60,0.55)' } }
  return (
    <div className="solver-layout">
      <Board fen={fen} side={me} onMove={move} draggable={!solved} styles={styles} />
      <div className="solver-side card">
        <div className="course-title"><strong>Check in two</strong><span className="small muted">Move {Math.min(n + 1, 2)} of 2 · your opponent stands still</span></div>
        <div className="solver-msg">{s.prompt}</div>
        {msg && <div className={`solver-msg ${msg.good ? 'good' : 'bad'}`} role="status">{msg.text}</div>}
        <div className="solver-actions"><button className="secondary" onClick={() => { reset(); setSolved(false); setMsg(null) }}><IconRetry /> Restart</button></div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ lesson player */
function Lesson({ chapter, lesson, onBack, onNextLesson }) {
  const [i, setI] = useState(() => { const p = getProgress(); const f = lesson.steps.findIndex((s) => !p[s.id]); return f < 0 ? 0 : f })
  const [prog, setProg] = useState(getProgress)
  const s = lesson.steps[i]
  useEffect(() => { if (s.t === 'text') setProg(saveStep(s.id, 1)) }, [s])
  const done = (stars) => setProg(saveStep(s.id, stars))
  const last = i === lesson.steps.length - 1
  return (
    <div className="eg-lesson">
      <div className="solver-top">
        <button className="secondary" onClick={onBack}>← {cfg.back}</button>
        <span className="small muted">{chapter.icon} {chapter.title} · <strong>{lesson.title}</strong></span>
      </div>
      <div className="eg-dots" role="tablist" aria-label="Steps">
        {lesson.steps.map((st, k) => (
          <button key={st.id} role="tab" aria-selected={k === i} title={st.t === 'text' ? st.title : st.t === 'find' ? 'Find the move' : st.t === 'puzzle' ? `Puzzle${st.level ? ` (${st.level})` : ''}` : 'Play it out'}
            className={`eg-dot ${k === i ? 'on' : ''} ${prog[st.id] ? 'done' : ''} t-${st.t} ${st.level ? `lvl-${st.level}` : ''}`} onClick={() => setI(k)}>
            {st.t === 'text' ? '📖' : st.t === 'find' ? '🎯' : st.t === 'puzzle' ? '🧩' : st.t === 'two' ? '✌️' : '♟'}
          </button>
        ))}
      </div>
      {s.t === 'text' && <TextStep key={s.id} s={s} />}
      {s.t === 'find' && <FindStep key={s.id} s={s} onDone={done} />}
      {s.t === 'play' && <PlayStep key={s.id} s={s} onDone={done} />}
      {s.t === 'puzzle' && <PuzzleStep key={s.id} s={s} onDone={done} />}
      {s.t === 'two' && <TwoStep key={s.id} s={s} onDone={done} />}
      <div className="eg-nav">
        <button className="secondary" disabled={i === 0} onClick={() => setI(i - 1)}>← Back</button>
        <span className="small muted">Step {i + 1} of {lesson.steps.length}</span>
        {last ? <button className="big-green slim" onClick={onNextLesson}><IconStar size={18} /> Next lesson</button>
          : <button className={s.t === 'text' || prog[s.id] ? 'big-green slim' : 'secondary'} onClick={() => setI(i + 1)}>{s.t === 'text' || prog[s.id] ? 'Next →' : 'Skip →'}</button>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ course overview */
export default function EndgameView() {
  return (
    <CourseView course={ENDGAME_COURSE} solutions={SOLUTIONS} storageKey="smc-endgames-v1" back="All endgames" title="Endgame course"
      intro={<>From the basic checkmates to Lucena and Philidor, plus the pawn endgames you need to know. Every lesson explains the idea, asks you to find the key move, then makes you <strong>play it out against Stockfish</strong>, which defends perfectly and stops you the moment you throw away the win (or the draw).</>} />
  )
}

export function CourseView({ course, solutions = {}, storageKey, back, title, intro }) {
  cfg.key = storageKey; cfg.solutions = solutions; cfg.back = back
  const [open, setOpen] = useState(null) // { c, l }
  const [, bump] = useState(0)
  const flat = course.flatMap((c) => c.lessons.map((l) => ({ c, l })))
  if (open) {
    const idx = flat.findIndex((x) => x.l.id === open.l.id)
    return <Lesson key={open.l.id} chapter={open.c} lesson={open.l} onBack={() => { setOpen(null); bump((n) => n + 1); window.scrollTo({ top: 0 }) }}
      onNextLesson={() => { const n = flat[idx + 1]; setOpen(n || null); window.scrollTo({ top: 0 }) }} />
  }
  const p = getProgress()
  const total = flat.reduce((a, x) => a + x.l.steps.length, 0)
  const doneAll = flat.reduce((a, x) => a + lessonDone(p, x.l), 0)
  const next = flat.find((x) => lessonDone(p, x.l) < x.l.steps.length)
  return (
    <div className="eg-course">
      <section className="card eg-hero">
        <div>
          <h3>{title}</h3>
          <p className="small">{intro}</p>
          <div className="course-progress" aria-label={`${doneAll} of ${total} steps done`}><span style={{ width: `${(doneAll / total) * 100}%` }} /></div>
          <span className="small muted">{doneAll} of {total} steps done</span>
        </div>
        {next && <button className="big-green" onClick={() => setOpen(next)}>{doneAll ? 'Continue' : 'Start'}: {next.l.title}</button>}
      </section>
      {course.map((c, ci) => (
        <section key={c.id} className="card eg-chapter">
          <h3><span aria-hidden="true">{c.icon}</span> {ci + 1}. {c.title}</h3>
          <p className="small muted">{c.blurb}</p>
          <div className="eg-lessons">
            {c.lessons.map((l) => {
              const d = lessonDone(p, l), st = starsOf(p, l)
              const kinds = { text: 0, find: 0, play: 0, puzzle: 0 }; for (const s of lessonSteps(l)) kinds[s.t]++
              return (
                <button key={l.id} className={`eg-lesson-card ${d === l.steps.length ? 'complete' : ''}`} onClick={() => setOpen({ c, l })}>
                  <strong>{l.title}</strong>
                  <span className="small muted">{kinds.text ? `📖 ${kinds.text}` : ''} {kinds.find ? `🎯 ${kinds.find}` : ''} {kinds.puzzle ? `🧩 ${kinds.puzzle}` : ''} {kinds.play ? `♟ ${kinds.play} vs Stockfish` : ''}</span>
                  <span className="course-progress"><span style={{ width: `${(d / l.steps.length) * 100}%` }} /></span>
                  <span className="small">{d === l.steps.length ? '✓ Done' : `${d}/${l.steps.length}`}{st ? ` · ${'★'.repeat(Math.round(st))}${'☆'.repeat(3 - Math.round(st))}` : ''}</span>
                </button>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
