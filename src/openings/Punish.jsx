// "Punish the mistake": the opponent leaves the book with a natural-looking mistake (from real
// course positions, checked with Stockfish - see scripts/gen-punish.mjs) and you must find the
// move that punishes it. Then the follow-up shows why it wins.
import { useEffect, useMemo, useState } from 'react'
import { Chessboard } from 'react-chessboard'
import { Chess } from 'chess.js'
import { COURSES } from './courses'
import { getSrs, srsKey } from './srs'
import { explainMove } from './explain'
import { XP, addXp } from './fun'
import { useWidth } from '../insights/Visuals'
import { useCustomPieces } from '../BoardPicker'
import { IconBulb, IconFlip, IconStar } from '../review/icons'

const KEY = 'smc-punish-v1'
const GREEN = 'rgba(80,160,60,0.9)'
const SIDE = { w: 'White', b: 'Black' }
const getState = () => { try { return { solved: {}, tried: {}, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { solved: {}, tried: {} } } }
const saveState = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } }

let dataPromise = null
const loadPuzzles = () => (dataPromise ||= fetch(`${import.meta.env.BASE_URL}punish.json`).then((r) => r.json()).catch(() => { dataPromise = null; return [] }))

const moveNo = (ply) => `${Math.floor(ply / 2) + 1}${ply % 2 ? '...' : '.'}`
const evalText = (p) => (p.mt ? `mate in ${p.mt}` : p.e >= 800 ? `+${(p.e / 100).toFixed(1)}: winning big (a rook or more)` : p.e >= 450 ? `+${(p.e / 100).toFixed(1)}: about a piece up` : p.e >= 250 ? `+${(p.e / 100).toFixed(1)}: clearly better` : `+${(p.e / 100).toFixed(1)}: a solid advantage`)
const lastVerbose = (moves) => { const g = new Chess(); let m = null; for (const x of moves) m = g.move(x); return m }

/* ------------------------------------------------------------------ setup / picker */
export function PunishCard({ onStart }) {
  const [counts, setCounts] = useState(null)
  useEffect(() => { loadPuzzles().then((d) => { const st = getState(); setCounts({ total: d.length, solved: Object.keys(st.solved).length }) }) }, [])
  return (
    <section className="card punish-card">
      <div>
        <h3>🎯 Punish the mistake</h3>
        <p className="small muted">Your opponent leaves the book with a natural-looking mistake. Find the move that makes them pay - the way you win games at your level.</p>
        {counts && <span className="small muted">{counts.solved} of {counts.total} solved</span>}
      </div>
      <button className="big-green slim" onClick={onStart}>Start</button>
    </section>
  )
}

export default function Punish({ onBack, onPlayOut }) {
  const [all, setAll] = useState(null)
  const [courseId, setCourseId] = useState('mix')
  const [level, setLevel] = useState('all')
  const [cur, setCur] = useState(null)
  const [n, setN] = useState(0)
  const [st, setSt] = useState(getState)
  useEffect(() => { loadPuzzles().then((d) => setAll(d.filter((p) => COURSES.some((c) => c.id === p.c)))) }, [])

  const pool = useMemo(() => {
    if (!all) return []
    let list = all
    if (courseId === 'mix') {
      const srs = getSrs()
      const started = new Set(COURSES.filter((c) => c.lines.some((l) => srs[srsKey(c.id, l.name)])).map((c) => c.id))
      if (started.size) list = list.filter((p) => started.has(p.c))
    } else list = list.filter((p) => p.c === courseId)
    if (level === 'easy') list = list.filter((p) => p.easy)
    if (level === 'tactic') list = list.filter((p) => !p.easy)
    return list
  }, [all, courseId, level])

  const next = () => {
    const unsolved = pool.filter((p) => !st.solved[p.id] && p.id !== cur?.id)
    const from = unsolved.length ? unsolved : pool.filter((p) => p.id !== cur?.id)
    if (!from.length) return
    // gentle ramp: easy ones first while you're new
    const solvedN = Object.keys(st.solved).length
    const easyFirst = level === 'all' && solvedN < 8 ? from.filter((p) => p.easy) : []
    const list = easyFirst.length ? easyFirst : from
    setCur(list[Math.floor(Math.random() * list.length)])
    setN((x) => x + 1)
  }

  if (!all) return <section className="card"><p className="muted">Loading puzzles...</p></section>
  if (!cur) {
    const withPuzzles = COURSES.filter((c) => all.some((p) => p.c === c.id))
    const solved = pool.filter((p) => st.solved[p.id]).length
    return (
      <section className="card rush-setup">
        <button className="secondary" onClick={onBack}>← All openings</button>
        <h3>🎯 Punish the mistake</h3>
        <p className="small">Each puzzle starts from a real position in one of the courses. Your opponent plays a tempting move that is actually a mistake - checked by Stockfish - and you find the punishment. You'll see why their move looked good, why it fails, and how your win continues.</p>
        <label className="small">Openings <select value={courseId} onChange={(e) => setCourseId(e.target.value)}>
          <option value="mix">The ones I'm learning</option>
          {withPuzzles.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.side === 'w' ? 'White' : 'Black'}) - {all.filter((p) => p.c === c.id).length}</option>)}
        </select></label>
        <div className="tabs chips small-chips" role="radiogroup" aria-label="Difficulty">
          {[['all', 'All'], ['easy', 'Free material'], ['tactic', 'Tactics']].map(([k, l]) => (
            <button key={k} role="radio" aria-checked={level === k} className={level === k ? 'tab active' : 'tab'} onClick={() => setLevel(k)}>{l}</button>
          ))}
        </div>
        <span className="small muted">{pool.length} puzzles · {solved} solved</span>
        <button className="big-green" disabled={!pool.length} onClick={next}>Start</button>
      </section>
    )
  }
  return <PunishPuzzle key={n} p={cur} solvedCount={Object.keys(st.solved).length} total={pool.length}
    onSolved={(firstTry) => { const s = getState(); if (firstTry) s.solved[cur.id] = 1; s.tried[cur.id] = 1; saveState(s); setSt(s) }}
    onNext={next} onBack={() => setCur(null)} onPlayOut={onPlayOut} />
}

/* ------------------------------------------------------------------ one puzzle */
function PunishPuzzle({ p, onSolved, onNext, onBack, onPlayOut, solvedCount, total }) {
  const course = COURSES.find((c) => c.id === p.c)
  const me = course.side
  const history = useMemo(() => (p.h ? p.h.split(' ') : []), [p.h])
  const before = useMemo(() => { const g = new Chess(); history.forEach((m) => g.move(m)); return g.fen() }, [history])
  const after = useMemo(() => { const g = new Chess(before); g.move(p.m); return g.fen() }, [before, p.m])
  const mistakeMv = useMemo(() => new Chess(before).move(p.m), [before, p.m])
  const tempting = useMemo(() => explainMove(before, p.m, lastVerbose(history)).reasons[0]?.text, [before, p.m, history])
  const best = useMemo(() => new Chess(after).move(p.pv[0]), [after, p.pv])

  const customPieces = useCustomPieces()
  const [wrap, W] = useWidth(520)
  const size = Math.max(260, Math.min(W, 560))
  const [fen, setFen] = useState(before)
  const [last, setLast] = useState(null)
  const [phase, setPhase] = useState('intro') // intro -> solve -> solved -> replay
  const [tries, setTries] = useState(0)
  const [hint, setHint] = useState(0)
  const [msg, setMsg] = useState(null)
  const [sel, setSel] = useState(null)
  const [flipped, setFlipped] = useState(me === 'b')
  const [step, setStep] = useState(0)

  // play the opponent's mistake on the board
  useEffect(() => {
    const t = setTimeout(() => { setFen(after); setLast({ from: mistakeMv.from, to: mistakeMv.to }); setPhase('solve') }, 700)
    return () => clearTimeout(t)
  }, [after, mistakeMv])

  const attempt = (from, to) => {
    if (phase !== 'solve') return false
    let mv
    try { mv = new Chess(after).move({ from, to, promotion: 'q' }) } catch { return false }
    setSel(null)
    if (p.a.includes(mv.san)) {
      const firstTry = tries === 0 && hint < 2
      onSolved(firstTry)
      if (firstTry) addXp(p.easy ? XP.quiz : XP.cleanLine)
      const g = new Chess(after); g.move(mv.san)
      setFen(g.fen()); setLast({ from: mv.from, to: mv.to }); setPhase('solved')
      const why = explainMove(after, mv.san, mistakeMv).reasons
      setMsg({ good: true, text: `${mv.san}! ${firstTry ? `Punished - +${p.easy ? XP.quiz : XP.cleanLine} XP.` : 'Found it.'} ${why.slice(0, 2).map((r) => r.text).join(' ')}` })
      return true
    }
    setTries((t) => t + 1)
    setHint((h) => Math.max(h, 1))
    setMsg({ good: false, text: `${mv.san} lets them off the hook. Look for a move that ${purposeHint()}.` })
    return false
  }
  // the hint is the PURPOSE of the punishing move, without naming squares
  function purposeHint() {
    const r = explainMove(after, best.san, mistakeMv).reasons[0]?.text
    return r ? r.replace(/ \(no [^)]*\)/, '').replace(/ (on|to|from) [a-h][1-8]/g, '').replace(/^./, (c) => c.toLowerCase()).replace(/\.$/, '') : 'wins material'
  }
  const pressHint = () => {
    if (hint === 0) setMsg({ good: false, text: `Hint: look for a move that ${purposeHint()}.` })
    setHint((h) => Math.min(3, h + 1))
  }
  const tap = (sq) => {
    if (phase !== 'solve') return
    const piece = new Chess(after).get(sq)
    if (sel && sel !== sq && !(piece && piece.color === me)) { attempt(sel, sq); return }
    setSel(piece && piece.color === me ? sq : null)
  }

  // step through the follow-up
  const pvFens = useMemo(() => { const g = new Chess(after); const out = []; for (const m of p.pv) { try { const mv = g.move(m); out.push({ fen: g.fen(), mv }) } catch { break } } return out }, [after, p.pv])
  useEffect(() => {
    if (phase !== 'replay') return
    if (step >= pvFens.length) return
    const t = setTimeout(() => { setFen(pvFens[step].fen); setLast({ from: pvFens[step].mv.from, to: pvFens[step].mv.to }); setStep((s) => s + 1) }, step === 0 ? 300 : 1100)
    return () => clearTimeout(t)
  }, [phase, step, pvFens])

  const styles = {}
  if (last) { styles[last.from] = { background: 'rgba(227,178,60,0.35)' }; styles[last.to] = { background: phase === 'solve' ? 'rgba(214,58,58,0.5)' : 'rgba(227,178,60,0.55)' } }
  if (phase === 'solve' && hint >= 2) styles[best.from] = { background: 'rgba(80,160,60,0.55)' }
  if (sel) styles[sel] = { background: 'rgba(255,214,102,0.6)' }
  const arrows = phase === 'solve' && hint >= 3 ? [[best.from, best.to, GREEN]] : []
  const them = me === 'w' ? 'b' : 'w'

  return (
    <div className="bot-game opening-trainer punish">
      <div className="solver-top">
        <button className="secondary" onClick={onBack}>← Puzzles</button>
        <span className="small muted">{solvedCount} of {total} solved</span>
      </div>
      <div className="solver-layout">
        <div className="solver-board" ref={wrap}>
          <div className="board-wrap" style={{ width: size, height: size }}>
            <Chessboard id="punish-board" position={fen} boardWidth={size} boardOrientation={flipped ? 'black' : 'white'}
              arePiecesDraggable={phase === 'solve'} isDraggablePiece={({ piece }) => piece[0] === me}
              onPieceDrop={(f, t) => attempt(f, t)} onSquareClick={tap} onPieceClick={(pc, sq) => tap(sq)} autoPromoteToQueen
              customSquareStyles={styles} customArrows={arrows} customPieces={customPieces}
              customDarkSquareStyle={{ backgroundColor: 'var(--rb-dark)', backgroundImage: 'var(--rb-dark-img, none)' }}
              customLightSquareStyle={{ backgroundColor: 'var(--rb-light)', backgroundImage: 'var(--rb-light-img, none)' }}
              animationDuration={220} />
          </div>
          <div className="player-bar"><strong>{course.name}</strong><span className="muted small">{p.l}</span>
            <span className="player-extra"><button className="icon-btn" onClick={() => setFlipped(!flipped)} aria-label="Flip board"><IconFlip /></button></span>
          </div>
        </div>
        <div className="solver-side card">
          <div className="course-title">
            <strong>🎯 Punish the mistake</strong>
            <span className="small muted">You play {SIDE[me]} · {p.easy ? 'Free material' : 'Tactic'}</span>
          </div>
          <div className="their-move small">
            <strong>{SIDE[them]} played {moveNo(history.length)}{p.m}?</strong>
            <ul className="why-list">
              {tempting && <li>Why it's tempting: {tempting.charAt(0).toLowerCase() + tempting.slice(1)}</li>}
              <li>The book move was {p.b.join(' or ')}.</li>
              {phase !== 'intro' && phase !== 'solve' && <li>Why it fails: after {best.san} you are {evalText(p)}.</li>}
            </ul>
          </div>
          {phase === 'solve' && !msg && <div className="solver-msg">Find the move that punishes it.</div>}
          {msg && <div className={`solver-msg ${msg.good ? 'good' : 'bad'}`} role="status">{msg.text}</div>}
          {phase === 'solve' ? (
            <div className="solver-actions">
              <button className="secondary" onClick={pressHint} disabled={hint >= 3}><IconBulb /> {hint === 0 ? 'Hint' : hint === 1 ? 'Show the piece' : 'Show the move'}</button>
              <button className="link-btn" onClick={onNext}>Skip</button>
            </div>
          ) : phase !== 'intro' && (
            <>
              {phase === 'replay' && <p className="small pv-line"><strong>The follow-up:</strong> {pvFens.slice(0, step).map((x) => x.mv.san).join(' ')}{step < pvFens.length ? ' ...' : ''}</p>}
              <div className="solver-actions end">
                <button className="big-green" onClick={onNext}><IconStar size={20} /> Next puzzle</button>
                {phase === 'solved' && <button className="secondary" onClick={() => { setFen(after); setStep(0); setPhase('replay') }}>Show how it continues</button>}
                <button className="secondary" onClick={() => onPlayOut({ moves: [...history, p.m], color: me, opening: `${course.name} - punish ${p.m}` })}>Play it out vs bot</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
