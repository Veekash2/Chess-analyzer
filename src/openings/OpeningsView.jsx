// Opening practice, like Chess.com's: pick an opening, LEARN the moves with arrows and
// explanations, then PRACTISE them from memory while the opponent varies its replies.
// Remembering them: DAILY REVIEW (spaced repetition), KEY IDEAS cards, and WHERE YOU LEFT THE BOOK
// in your own games.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Chessboard } from 'react-chessboard'
import { Chess } from 'chess.js'
import { COURSES, COMMON_NOTES, getProgress, markLine, mastered } from './courses'
import { IDEAS } from './ideas'
import { boxLabel, dueLines, getSrs, srsDueNow, srsKey, srsLearned, srsRecord, srsStats, whenText } from './srs'
import { findLeaks, moveLabel } from './bookLeaks'
import { useWidth } from '../insights/Visuals'
import { useCustomPieces } from '../BoardPicker'
import { IconBulb, IconFlip, IconRetry, IconStar } from '../review/icons'
import { explainMove } from './explain'
import { XP, addXp, getFun, rankFor, recordQuiz, saveRush } from './fun'
import Punish, { PunishCard } from './Punish'
import Mascot from './Mascot'
import CourseMap from './CourseMap'
import DrillShuffle from './DrillShuffle'

const GREEN = 'rgba(80,160,60,0.9)'
const pick = (a) => a[Math.floor(Math.random() * a.length)]

/* ------------------------------------------------------------------ key ideas */
function Ideas({ id, compact }) {
  const it = IDEAS[id]
  if (!it) return null
  return (
    <dl className={`ideas ${compact ? 'compact' : ''}`}>
      <dt>Set-up</dt><dd>{it.setup}</dd>
      <dt>Plan</dt><dd>{it.plan}</dd>
      <dt>Pawn break</dt><dd>{it.break}</dd>
      <dt>Watch out</dt><dd>{it.watch}</dd>
    </dl>
  )
}

/* ------------------------------------------------------------------ daily review card */
function DailyReview({ onStart }) {
  const st = srsStats(COURSES)
  return (
    <section className="card review-due">
      <div className="due-head">
        <div>
          <h3>Daily review</h3>
          <p className="small muted">
            Lines come back just before you'd forget them: tomorrow, then in 3 days, a week, a month. Get one wrong and it comes back in 10 minutes.
          </p>
        </div>
        <div className="due-count" aria-label={`${st.due} lines due`}><strong>{st.due}</strong><span className="small muted">due now</span></div>
      </div>
      {st.tracked === 0 ? (
        <p className="small">Learn or practise any line below and it gets scheduled here automatically.</p>
      ) : (
        <p className="small muted">{st.tracked} line{st.tracked === 1 ? '' : 's'} in your review · {st.learned} strong{st.due === 0 && st.next ? ` · next one due ${whenText(st.next)}` : ''}</p>
      )}
      <button className="big-green slim" disabled={!st.due} onClick={onStart}>{st.due ? `Review ${st.due} line${st.due === 1 ? '' : 's'}` : 'Nothing due - well done!'}</button>
    </section>
  )
}

/* ------------------------------------------------------------------ where you left the book */
function BookLeaks({ rows, username, onDrill }) {
  const [showAll, setShowAll] = useState(false)
  const games = useMemo(() => (rows || []).filter((r) => r.pgn && r.rules === 'chess'), [rows])
  const res = useMemo(() => (games.length ? findLeaks(games, COURSES) : null), [games])
  if (!games.length) {
    return (
      <section className="card leaks">
        <h3>Where you left the book</h3>
        <p className="small muted">Load your Chess.com games (username box at the top) and this shows the exact moves where your real games go off the lines you're learning - so you drill those first.</p>
      </section>
    )
  }
  const list = showAll ? res.leaks : res.leaks.slice(0, 6)
  const courseStats = Object.entries(res.courses).sort((a, b) => b[1].games - a[1].games)
  return (
    <section className="card leaks">
      <h3>Where you left the book</h3>
      <p className="small muted">
        {res.matched ? `${res.matched} of ${username ? `${username}'s` : 'your'} ${games.length} games follow one of these courses.` : `None of your ${games.length} games follow these courses yet - pick one below and start playing it.`}
        {res.leaks.length > 0 && ' Here is where YOU went off the line first (your opponent going off-book isn\'t counted):'}
      </p>
      {list.length > 0 && (
        <ol className="leak-list">
          {list.map((l) => (
            <li key={`${l.course.id}-${l.ply}-${l.expected.join()}`}>
              <div className="leak-main">
                <strong>{l.course.name}</strong>
                <span className="small">On move {moveLabel(l.ply)} you played <b className="bad-move">{l.playedTop[0]}</b>{l.playedTop.length > 1 ? ` (or ${l.playedTop.slice(1, 3).join(', ')})` : ''}; the book move is <b className="good-move">{l.expected.join(' or ')}</b>.</span>
                <span className="small muted">{l.count} game{l.count === 1 ? '' : 's'}{l.losses ? `, ${l.losses} lost` : ''}{l.last ? ` · last ${l.last.toLocaleDateString()}` : ''}</span>
              </div>
              <button className="secondary slim" onClick={() => onDrill(l)}>Drill it</button>
            </li>
          ))}
        </ol>
      )}
      {res.leaks.length > 6 && <button className="link-btn" onClick={() => setShowAll(!showAll)}>{showAll ? 'Show fewer' : `Show all ${res.leaks.length}`}</button>}
      {courseStats.length > 0 && (
        <div className="leak-courses small muted">
          {courseStats.map(([id, s]) => {
            const c = COURSES.find((x) => x.id === id)
            return <span key={id} className="leak-chip">{c.name}: {s.games} game{s.games === 1 ? '' : 's'}, you left first in {s.youLeft}</span>
          })}
        </div>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ course list */
function CourseList({ onOpen, onMap }) {
  const progress = getProgress()
  const srs = getSrs()
  const now = Date.now()
  const [openIdeas, setOpenIdeas] = useState(null)
  return (
    <div className="openings-list">
      {[['w', 'Openings for White'], ['b', 'Openings for Black']].map(([side, title]) => (
        <section key={side} className="card">
          <h3>{title}</h3>
          <div className="course-grid">
            {COURSES.filter((c) => c.side === side).sort((a, b) => (b.full ? 2 : b.yours ? 1 : 0) - (a.full ? 2 : a.yours ? 1 : 0)).map((c) => {
              const done = mastered(progress, c)
              const due = c.lines.filter((l) => srs[srsKey(c.id, l.name)]?.due <= now).length
              return (
                <div key={c.id} className={`course-card ${c.yours || c.full ? 'yours' : ''}`}>
                  {c.full ? <span className="yours-tag full-tag">Full course · {c.lines.length} lines</span> : c.yours && <span className="yours-tag">From your games</span>}
                  <div className="course-head">
                    <strong>{c.name}</strong>
                    {due > 0 && <span className="due-badge" title="Lines due for review">{due} due</span>}
                    <span className={`lvl lvl-${c.level.toLowerCase()}`}>{c.level}</span>
                  </div>
                  <p className="small muted">{c.blurb}</p>
                  <div className="course-progress" aria-label={`${done} of ${c.lines.length} lines practised`}>
                    <span style={{ width: `${(done / c.lines.length) * 100}%` }} />
                  </div>
                  <span className="small muted">{done}/{c.lines.length} lines mastered</span>
                  {IDEAS[c.id] && (
                    <button className="link-btn ideas-toggle" aria-expanded={openIdeas === c.id} onClick={() => setOpenIdeas(openIdeas === c.id ? null : c.id)}>
                      <IconBulb /> {openIdeas === c.id ? 'Hide key ideas' : 'Key ideas'}
                    </button>
                  )}
                  {openIdeas === c.id && <Ideas id={c.id} compact />}
                  <div className="course-btns">
                    <button className="big-green slim" onClick={() => onMap(c)}>Open course ▶</button>
                    <button className="secondary" onClick={() => onOpen({ course: c, mode: 'practice' })}>Free practice</button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ explanations + quiz helpers */
const SIDE_NAME = { w: 'White', b: 'Black' }
/** The last move of a SAN list as a verbose move (for spotting recaptures). */
function lastVerbose(history) {
  if (!history.length) return null
  const g = new Chess()
  let mv = null
  for (const m of history) mv = g.move(m)
  return mv
}
/** "Why did you play X?" - the right purpose plus purposes of other moves you could have played. */
function makeQuiz(fen, san, prev) {
  const right = explainMove(fen, san, prev).reasons
  if (!right.length || right[0].key === 'improve') return null
  const keys = new Set(right.map((r) => r.key))
  const others = new Chess(fen).moves().filter((m) => m !== san).sort(() => Math.random() - 0.5).slice(0, 14)
  const wrong = []
  for (const m of others) {
    const r = explainMove(fen, m, prev).reasons.find((x) => !keys.has(x.key) && x.key !== 'improve' && !wrong.some((w) => w.key === x.key))
    if (r) wrong.push(r)
    if (wrong.length === 2) break
  }
  if (wrong.length < 2) return null
  return { san, answer: right[0].text, all: right, options: [right[0], ...wrong].map((r) => r.text).sort(() => Math.random() - 0.5), picked: null }
}
function Reasons({ list }) {
  return <ul className="why-list">{list.map((r) => <li key={r.key}>{r.text}</li>)}</ul>
}

/* ------------------------------------------------------------------ trainer */
// mode: 'learn' (arrows), 'practice' (from memory, any line), 'review' (one scheduled line, from memory)
// focus: practise just this line (from "Drill it"); leak: what you played in your games
export function Trainer({ course, mode: startMode, lineIdx: startLine = 0, focus: startFocus = null, leak = null, review = null, rush = null, path = null, onBack, onPlayOut }) {
  const [coach, setCoach] = useState(null) // Gaja the mascot: { text, mood, id }
  const say = (text, mood = 'happy', ms) => setCoach({ text, mood, ms, id: Date.now() })
  const [focus, setFocus] = useState(startFocus) // practise one chosen line (null = mix them all)
  const me = course.side
  const customPieces = useCustomPieces()
  const [wrap, W] = useWidth(520)
  const size = Math.max(260, Math.min(W, 560))
  const [mode, setMode] = useState(startMode)
  const [lineIdx, setLineIdx] = useState(startLine) // learn mode walks the lines in order
  const [history, setHistory] = useState([])
  const [msg, setMsg] = useState(null) // { kind: 'good'|'bad'|'info', text }
  const [mistakes, setMistakes] = useState(0)
  const [hintLevel, setHintLevel] = useState(0)
  const [done, setDone] = useState(null) // finished line
  const [flipped, setFlipped] = useState(me === 'b')
  const [sel, setSel] = useState(null)
  const [lastMove, setLastMove] = useState(null)
  const [round, setRound] = useState(0)
  const [their, setTheir] = useState(null) // the opponent's last move explained: { san, reasons, threat }
  const [quiz, setQuiz] = useState(null)
  const [combo, setCombo] = useState(0)
  const [toast, setToast] = useState(null) // "+25 XP" / rank up
  const [quizOn, setQuizOn] = useState(() => { try { return localStorage.getItem('smc-why-quiz') !== 'off' } catch { return true } })
  const gain = (n, label) => {
    const r = addXp(n)
    setToast({ text: r.rankUp ? `${r.rankUp.icon} Rank up: ${r.rankUp.name}!` : `+${n} XP${label ? ` · ${label}` : ''}`, big: !!r.rankUp, id: Date.now() })
  }
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), toast.big ? 2600 : 1300); return () => clearTimeout(t) }, [toast])
  const fen = useMemo(() => { const g = new Chess(); for (const m of history) g.move(m); return g.fen() }, [history])
  const turn = fen.split(' ')[1]
  const drill = mode !== 'learn' // playing from memory

  // lines still consistent with the game so far
  const pool = mode === 'learn' || mode === 'review' ? [course.lines[lineIdx]] : focus != null ? [course.lines[focus]] : course.lines
  const matching = pool.filter((l) => l.moves.length > history.length && history.every((m, i) => l.moves[i] === m))
  const expected = [...new Set(matching.map((l) => l.moves[history.length]))]
  const lineName = matching[0]?.name || done?.name || ''

  // restart a line
  useEffect(() => {
    setHistory([]); setMistakes(0); setHintLevel(0); setDone(null); setLastMove(null); setSel(null); setTheir(null); setQuiz(null)
    const l = course.lines[lineIdx]
    setMsg({
      kind: 'info',
      text: rush ? `⚡ ${course.name}: ${l.name}. Go!` : mode === 'learn' ? `Learn: ${l.name}. Follow the green arrows.`
        : mode === 'review' ? `Review: ${l.name}. Play it from memory.`
          : leak ? `In your games you went wrong on move ${moveLabel(leak.ply)}: you played ${leak.playedTop[0]}, the book move is ${leak.expected.join(' or ')}. Play the line from memory.`
            : focus != null ? `Practice: ${course.lines[focus].name}, from memory.`
              : `Practice: play ${course.name} from memory. The opponent will mix up its replies.`,
    })
  }, [mode, lineIdx, round, course]) // eslint-disable-line react-hooks/exhaustive-deps

  // finished? (no line continues from here)
  useEffect(() => {
    if (done || !history.length) return
    const cont = pool.some((l) => l.moves.length > history.length && history.every((m, i) => l.moves[i] === m))
    if (cont) return
    const line = pool.find((l) => history.every((m, i) => l.moves[i] === m)) || pool[0]
    const clean = drill && mistakes === 0
    let next = null
    if (rush) { setDone({ name: line.name, clean }); rush.onDone(clean); return }
    if (path) { if (drill) { markLine(course.id, line.name, clean); srsRecord(course.id, line.name, clean) } else srsLearned(course.id, line.name); setDone({ name: line.name, clean }); setMsg({ kind: 'good', text: mistakes === 0 ? `🎉 ${drill ? 'Perfect - the whole line from memory!' : 'Line learned!'}` : `Line complete with ${mistakes} mistake${mistakes === 1 ? '' : 's'}.` }); say(mistakes === 0 ? pick(['Shabash! Perfect!', 'Brilliant - not a single slip!', 'You know this line!']) : 'Done! Drill it again and it will stick.', mistakes === 0 ? 'wow' : 'happy'); path.onFinish(mistakes); return }
    if (drill) { markLine(course.id, line.name, clean); next = srsRecord(course.id, line.name, clean) } else srsLearned(course.id, line.name)
    setDone({ name: line.name, clean })
    if (clean) say(pick(['Shabash! Perfect line!', 'Not a single slip - brilliant!']), 'wow')
    gain(clean ? XP.cleanLine : XP.line, clean ? 'perfect line!' : 'line complete')
    const when = next ? ` Next review ${whenText(next.due)} (${boxLabel(next.box).toLowerCase()}).` : ''
    setMsg({ kind: 'good', text: clean ? `🎉 Perfect! You played the whole line from memory.${when}` : mode === 'learn' ? 'Line complete! It will come up in your daily review - or try it in Practice now.' : `Line complete with ${mistakes} mistake${mistakes === 1 ? '' : 's'}. It will come back soon so it sticks.${when}` })
  }, [history]) // eslint-disable-line react-hooks/exhaustive-deps

  // opponent's reply from the book
  useEffect(() => {
    if (done || turn === me || !expected.length || (quiz && !quiz.picked)) return
    const t = setTimeout(() => {
      const san = expected[Math.floor(Math.random() * expected.length)]
      const g = new Chess(fen)
      const e = explainMove(fen, san, lastVerbose(history))
      const mv = g.move(san)
      setLastMove({ from: mv.from, to: mv.to })
      setTheir({ san, reasons: e.reasons, threat: e.threat, ply: history.length })
      setHistory((h) => [...h, san])
    }, history.length ? (quiz ? 900 : 550) : 350)
    return () => clearTimeout(t)
  }, [fen, done, quiz]) // eslint-disable-line react-hooks/exhaustive-deps

  const noteFor = (san) => course.notes[san] || COMMON_NOTES[san] || null

  const tryMove = (from, to) => {
    if (done || turn !== me) return false
    const g = new Chess(fen)
    let mv
    try { mv = g.move({ from, to, promotion: 'q' }) } catch { return false }
    setSel(null)
    if (expected.includes(mv.san)) {
      const note = noteFor(mv.san)
      const prev = lastVerbose(history)
      const why = explainMove(fen, mv.san, prev).reasons
      const c = combo + 1
      setCombo(c)
      setMsg({ kind: 'good', text: `${mv.san} - correct!${c >= 3 ? ` 🔥 x${c}` : ''} ${note || why[0]?.text || ''}` })
      if (rush) rush.onMove()
      else { addXp(drill ? XP.move : XP.learnMove); if (c > 0 && c % 10 === 0) gain(10, `${c} in a row!`) }
      if (drill && !rush && quizOn && history.length >= 2 && Math.random() < 0.4) setQuiz(makeQuiz(fen, mv.san, prev))
      setLastMove({ from, to })
      setHintLevel(0)
      setHistory((h) => [...h, mv.san])
      return true
    }
    setMistakes((m) => m + 1)
    setCombo(0)
    if (rush) { rush.onMistake(); setHintLevel(2) } else setHintLevel((h) => Math.max(h, drill && mistakes >= 1 ? 2 : 1))
    // the hint is the PURPOSE of the book move, so you can work it out
    // ...without naming squares, so you still work the move out yourself
    const purpose = expected.length ? explainMove(fen, expected[0], lastVerbose(history)).reasons[0]?.text.replace(/ \(no [^)]*\)/, '').replace(/ (on|to|from) [a-h][1-8]/g, '').replace(/^./, (c) => c.toLowerCase()) : null
    setMsg({ kind: 'bad', text: `${mv.san} is not the book move here.${purpose ? ` Look for a move that does this: ${purpose.replace(/\.$/, '')}.` : ''}${mistakes >= 1 && !rush ? ' The hint shows the piece.' : ''}` })
    say(purpose ? `Not ${mv.san}! Think: which move ${purpose.charAt(0).toLowerCase() + purpose.slice(1).replace(/\.$/, '')}?` : `Not ${mv.san} - try again!`, 'oops', 6000)
    return false
  }

  // hint: learn mode always shows the arrow; practice hints get stronger each press
  const target = expected.length ? new Chess(fen).move(expected[0]) : null
  const showArrow = target && turn === me && !done && (mode === 'learn' || hintLevel >= 2)
  const showPiece = target && turn === me && !done && drill && hintLevel === 1

  const targets = useMemo(() => (sel && turn === me && !done ? new Chess(fen).moves({ square: sel, verbose: true }) : []), [sel, fen, turn, me, done])
  const lastTap = useRef({ sq: null, t: 0 })
  const tap = (sq) => {
    const now = performance.now()
    if (lastTap.current.sq === sq && now - lastTap.current.t < 250) return
    lastTap.current = { sq, t: now }
    if (done || turn !== me) return
    if (sel && targets.some((t) => t.to === sq)) { tryMove(sel, sq); return }
    const p = new Chess(fen).get(sq)
    setSel(p && p.color === me && sq !== sel ? sq : null)
  }

  const styles = {}
  if (lastMove) { styles[lastMove.from] = { background: 'rgba(227,178,60,0.35)' }; styles[lastMove.to] = { background: 'rgba(227,178,60,0.55)' } }
  if (showPiece) styles[target.from] = { background: 'rgba(80,160,60,0.55)' }
  if (sel) styles[sel] = { background: 'rgba(255,214,102,0.6)' }
  for (const t of targets) styles[t.to] = t.captured ? { background: 'radial-gradient(circle, transparent 58%, rgba(20,20,20,0.35) 60%)' } : { background: 'radial-gradient(circle, rgba(20,20,20,0.32) 22%, transparent 24%)' }

  const rows = []
  for (let i = 0; i < history.length; i += 2) rows.push([history[i], history[i + 1]])
  const nextLine = () => { if (mode === 'learn') setLineIdx((i) => (i + 1) % course.lines.length); setRound((r) => r + 1) }

  return (
    <div className="bot-game opening-trainer">
      <div className="solver-top">
        <button className="secondary" onClick={onBack}>← {path ? path.backLabel || 'Course map' : rush ? 'Stop Rush' : review ? 'Stop review' : 'All openings'}</button>
        {path ? path.hud : rush ? rush.hud : review ? (
          <span className="review-pos small"><strong>Daily review</strong> · line {review.pos + 1} of {review.total}</span>
        ) : (
          <div className="tabs chips small-chips" role="radiogroup" aria-label="Mode">
            {[['learn', 'Learn'], ['practice', 'Practice']].map(([k, label]) => (
              <button key={k} role="radio" aria-checked={mode === k} className={mode === k ? 'tab active' : 'tab'} onClick={() => setMode(k)}>{label}</button>
            ))}
          </div>
        )}
      </div>
      <div className="solver-layout">
        <div className="solver-board" ref={wrap}>
          <div className="board-wrap" style={{ width: size, height: size }}>
            <Chessboard
              id="opening-board" position={fen} boardWidth={size}
              boardOrientation={flipped ? 'black' : 'white'}
              arePiecesDraggable={!done && turn === me}
              isDraggablePiece={({ piece }) => piece[0] === me}
              onPieceDrop={(f, t) => tryMove(f, t)} autoPromoteToQueen
              onSquareClick={tap} onPieceClick={(p, sq) => tap(sq)}
              onPieceDragBegin={(p, sq) => { if (p[0] === me) setSel(sq) }} onPieceDragEnd={() => setSel(null)}
              customSquareStyles={styles}
              customArrows={showArrow ? [[target.from, target.to, GREEN]] : []}
              customPieces={customPieces}
              customDarkSquareStyle={{ backgroundColor: 'var(--rb-dark)', backgroundImage: 'var(--rb-dark-img, none)' }}
              customLightSquareStyle={{ backgroundColor: 'var(--rb-light)', backgroundImage: 'var(--rb-light-img, none)' }}
              animationDuration={200}
            />
          </div>
          <div className="player-bar"><strong>{course.name}</strong><span className="muted small">{lineName}</span>
            <span className="player-extra"><button className="icon-btn" onClick={() => setFlipped(!flipped)} title="Flip board" aria-label="Flip board"><IconFlip /></button></span>
          </div>
        </div>

        <div className="solver-side card">
          {toast && <div key={toast.id} className={`xp-toast ${toast.big ? 'big' : ''}`} role="status">{toast.text}</div>}
          <Mascot say={coach} />
          <div className="course-title">
            <strong>{course.name}</strong>
            <span className="small muted">You play {me === 'w' ? 'White' : 'Black'} · {mode === 'learn' ? `Line ${lineIdx + 1} of ${course.lines.length}` : `${mistakes} mistake${mistakes === 1 ? '' : 's'}`}</span>
          </div>
          {msg && <div className={`solver-msg ${msg.kind === 'good' ? 'good' : msg.kind === 'bad' ? 'bad' : ''}`} role="status">{msg.text}</div>}
          {their && !done && (
            <div className="their-move small">
              <strong>{SIDE_NAME[me === 'w' ? 'b' : 'w']} played {their.ply % 2 ? '' : `${Math.floor(their.ply / 2) + 1}.`}{their.ply % 2 ? `${Math.floor(their.ply / 2) + 1}...` : ''}{their.san} - their idea:</strong>
              <Reasons list={their.reasons.slice(0, 2)} />
              {their.threat && <p className="threat">⚠ Watch out: {their.threat}</p>}
            </div>
          )}
          {!done && turn === me && mode === 'learn' && target && (() => {
            const why = explainMove(fen, target.san, lastVerbose(history)).reasons
            return (
              <div className="opening-why small">
                <strong>Your move: {target.san} - why?</strong>
                {noteFor(target.san) && <p className="why-note">{noteFor(target.san)}</p>}
                <Reasons list={why} />
              </div>
            )
          })()}
          {quiz && (
            <div className="why-quiz">
              <strong>🧠 Quick question: why did you play {quiz.san}?</strong>
              <div className="quiz-options">
                {quiz.options.map((o) => (
                  <button key={o} disabled={!!quiz.picked}
                    className={`secondary ${quiz.picked && o === quiz.answer ? 'right' : quiz.picked === o ? 'wrong' : ''}`}
                    onClick={() => { const ok = o === quiz.answer; recordQuiz(ok); if (ok) gain(XP.quiz, 'knew why!'); setQuiz({ ...quiz, picked: o }) }}>{o}</button>
                ))}
              </div>
              {quiz.picked && (
                <div className="small">
                  {quiz.picked === quiz.answer ? <span className="good-move">✓ Right!</span> : <span className="bad-move">Not quite - the main idea is the green one.</span>}
                  {quiz.all.length > 1 && <> It also: {quiz.all.slice(1).map((r) => r.text.charAt(0).toLowerCase() + r.text.slice(1)).join(' ')}</>}
                  <button className="link-btn" onClick={() => setQuiz(null)}>Continue →</button>
                </div>
              )}
            </div>
          )}
          {IDEAS[course.id] && (
            <details className="ideas-box" open={mode === 'learn' && history.length < 2}>
              <summary><IconBulb /> Key ideas</summary>
              <Ideas id={course.id} />
            </details>
          )}
          {!rush && !review && !path && (
            <label className="line-pick small">
              <span>{mode === 'learn' ? 'Learn line' : 'Practise'}</span>
              <select value={mode === 'learn' ? lineIdx : focus ?? 'all'}
                onChange={(e) => {
                  const v = e.target.value
                  if (mode === 'learn') setLineIdx(+v)
                  else setFocus(v === 'all' ? null : +v)
                  setRound((r) => r + 1)
                }}>
                {mode !== 'learn' && <option value="all">All lines (mixed)</option>}
                {course.lines.map((l, i) => <option key={l.name} value={i}>{i + 1}. {l.name}</option>)}
              </select>
            </label>
          )}
          <div className="bot-moves">
            {rows.length ? rows.map(([a, b], i) => (
              <div key={i} className="mv-row"><span className="mv-no">{i + 1}.</span><span className="mv">{a}</span><span className="mv">{b || ''}</span></div>
            )) : <p className="muted small">{me === 'w' ? 'You move first.' : 'Waiting for White\'s first move...'}</p>}
          </div>
          {drill && !rush && !review && !path?.noQuiz && (
            <label className="check small"><input type="checkbox" checked={quizOn} onChange={(e) => { setQuizOn(e.target.checked); try { localStorage.setItem('smc-why-quiz', e.target.checked ? 'on' : 'off') } catch { /* ignore */ } }} /> "Why?" questions while I practise</label>
          )}
          {rush ? null : done && path ? (
            <div className="solver-actions end">
              <button className="big-green" onClick={path.onNext}><IconStar size={20} /> {path.nextLabel || 'Continue'}</button>
              <button className="secondary" onClick={() => setRound((r) => r + 1)}>Try again</button>
            </div>
          ) : !done ? (
            <div className="solver-actions">
              {drill && <button className="secondary" onClick={() => { if (hintLevel === 0 && expected.length) { const w = explainMove(fen, expected[0], lastVerbose(history)).reasons[0]?.text; say(w ? `Hint: look for a move that ${w.charAt(0).toLowerCase() + w.slice(1).replace(/ (on|to|from) [a-h][1-8]/g, '').replace(/\.$/, '')}.` : 'Hint: the green square shows the piece to move.', 'happy', 7000) } setHintLevel((h) => Math.min(2, h + 1)) }} disabled={turn !== me}><IconBulb /> {hintLevel === 0 ? 'Hint' : 'Show move'}</button>}
              <button className="secondary" onClick={() => setRound((r) => r + 1)}><IconRetry /> Restart line</button>
            </div>
          ) : review ? (
            <div className="solver-actions end">
              <button className="big-green" onClick={review.onNext}><IconStar size={20} /> {review.pos + 1 < review.total ? 'Next line' : 'Finish review'}</button>
              <button className="secondary" onClick={() => onPlayOut({ moves: history, color: me, opening: `${course.name} (${done.name})` })}>Play it out vs bot</button>
            </div>
          ) : (
            <div className="solver-actions end">
              <button className="big-green" onClick={nextLine}><IconStar size={20} /> {focus != null ? 'Again' : 'Next line'}</button>
              <button className="secondary" onClick={() => setRound((r) => r + 1)}>Try again</button>
              <button className="secondary" onClick={() => onPlayOut({ moves: history, color: me, opening: `${course.name} (${done.name})` })}>Play it out vs bot</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ rank, XP, streak */
function FunBar({ onRush, onShuffle }) {
  const f = getFun()
  const r = rankFor(f.xp)
  return (
    <section className="card fun-bar">
      <div className="fun-rank">
        <span className="rank-icon" aria-hidden="true">{r.icon}</span>
        <div>
          <strong>{r.name}</strong>
          <div className="xp-bar" aria-label={`${f.xp} XP`}><span style={{ width: `${Math.round(r.pct * 100)}%` }} /></div>
          <span className="small muted">{f.xp} XP{r.next ? ` · ${r.next.xp - f.xp} to ${r.next.icon} ${r.next.name}` : ' · top rank!'}</span>
        </div>
      </div>
      <div className="fun-stats">
        <span title="Days in a row you've practised"><b>🔥 {f.streak}</b><span className="small muted">day streak</span></span>
        <span title="Best Opening Rush score"><b>⚡ {f.bestRush}</b><span className="small muted">Rush best</span></span>
        {f.quizTotal > 0 && <span title="'Why?' questions answered right"><b>🧠 {Math.round((100 * f.quizRight) / f.quizTotal)}%</b><span className="small muted">know why</span></span>}
      </div>
      <div className="fun-btns">
        <button className="big-green slim rush-btn" onClick={onShuffle}>🔀 Drill Shuffle</button>
        <button className="secondary slim rush-btn" onClick={onRush}>⚡ Opening Rush</button>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ Opening Rush */
const RUSH_SECONDS = 180
function rushPool(courseId) {
  if (courseId !== 'mix') { const c = COURSES.find((x) => x.id === courseId); return c.lines.map((_, i) => ({ course: c, lineIdx: i })) }
  const srs = getSrs()
  const started = COURSES.flatMap((c) => c.lines.map((l, i) => ({ course: c, lineIdx: i, k: srsKey(c.id, l.name) }))).filter((x) => srs[x.k])
  return started.length >= 3 ? started : COURSES.filter((c) => c.level === 'Beginner').flatMap((c) => c.lines.map((_, i) => ({ course: c, lineIdx: i })))
}
function Rush({ onBack, onPlayOut }) {
  const [courseId, setCourseId] = useState('mix')
  const [run, setRun] = useState(null) // { item, n, score, lives, end, lines, over }
  const [, tick] = useState(0)
  useEffect(() => { if (!run || run.over) return; const t = setInterval(() => tick((n) => n + 1), 250); return () => clearInterval(t) }, [run])
  const left = run ? Math.max(0, Math.ceil((run.end - Date.now()) / 1000)) : RUSH_SECONDS
  const pickNext = (prev) => { const pool = rushPool(courseId); let x; do x = pool[Math.floor(Math.random() * pool.length)]; while (pool.length > 1 && prev && x.course.id === prev.course.id && x.lineIdx === prev.lineIdx); return x }
  const finish = (r) => { const best = saveRush(r.score); addXp(r.score); return { ...r, over: true, best } }
  useEffect(() => { if (run && !run.over && left === 0) setRun(finish(run)) }, [left]) // eslint-disable-line react-hooks/exhaustive-deps
  const start = () => setRun({ item: pickNext(null), n: 0, score: 0, lives: 3, lines: 0, end: Date.now() + RUSH_SECONDS * 1000 })

  if (!run || run.over) {
    const best = getFun().bestRush
    return (
      <section className="card rush-setup">
        <button className="secondary" onClick={onBack}>← All openings</button>
        <h3>⚡ Opening Rush</h3>
        {run?.over ? (
          <div className="rush-result">
            <strong className="rush-score">{run.score}</strong>
            <span>{run.best ? '🏆 New best score!' : `Best: ${best}`}</span>
            <span className="small muted">{run.lines} line{run.lines === 1 ? '' : 's'} finished · {run.stopped ? 'stopped' : run.lives > 0 ? 'time up' : 'out of lives'} · +{run.score} XP</span>
          </div>
        ) : (
          <p className="small">Play as many lines from memory as you can in <strong>3 minutes</strong>. Every right move is 1 point, every finished line +5 (+10 if perfect). Wrong moves cost a life - you have 3. Best so far: <strong>{best}</strong>.</p>
        )}
        <label className="small">Lines from <select value={courseId} onChange={(e) => setCourseId(e.target.value)}>
          <option value="mix">Everything I have started</option>
          {COURSES.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.side === 'w' ? 'White' : 'Black'})</option>)}
        </select></label>
        <button className="big-green" onClick={start}>{run?.over ? 'Play again' : 'Start'}</button>
      </section>
    )
  }
  const hud = (
    <div className="rush-hud" aria-live="polite">
      <span className={left <= 20 ? 'bad-move' : ''}>⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
      <span aria-label={`${run.lives} lives`}>{'❤️'.repeat(run.lives)}{'🤍'.repeat(3 - run.lives)}</span>
      <strong>⚡ {run.score}</strong>
    </div>
  )
  return (
    <Trainer key={`rush-${run.n}`} course={run.item.course} mode="review" lineIdx={run.item.lineIdx} onBack={() => setRun(finish({ ...run, stopped: true }))} onPlayOut={onPlayOut}
      rush={{
        hud,
        onMove: () => setRun((r) => ({ ...r, score: r.score + 1 })),
        onMistake: () => setRun((r) => { const lives = r.lives - 1; return lives <= 0 ? finish({ ...r, lives: 0 }) : { ...r, lives } }),
        onDone: (clean) => {
          setRun((r) => ({ ...r, score: r.score + (clean ? 10 : 5), lines: r.lines + 1 }))
          setTimeout(() => setRun((r) => (r.over ? r : { ...r, item: pickNext(r.item), n: r.n + 1 })), 700)
        },
      }} />
  )
}

/* ------------------------------------------------------------------ page */
export default function OpeningsView({ onPlayOut, rows, username }) {
  const [open, setOpen] = useState(null) // { course, mode, lineIdx?, focus?, leak? }
  const [session, setSession] = useState(null) // daily review: { queue: [{course, lineIdx}], pos }
  const [rushing, setRushing] = useState(false)
  const [punishing, setPunishing] = useState(false)
  const [mapCourse, setMapCourse] = useState(null)
  const [shuffling, setShuffling] = useState(null) // { preset: course | null }
  const [, refresh] = useState(0)
  const home = () => { setOpen(null); setSession(null); setRushing(false); setPunishing(false); setMapCourse(null); setShuffling(null); refresh((n) => n + 1); window.scrollTo({ top: 0 }) }

  if (rushing) return <Rush onBack={home} onPlayOut={onPlayOut} />
  if (punishing) return <Punish onBack={home} onPlayOut={onPlayOut} />
  if (shuffling) return <DrillShuffle courses={COURSES} Trainer={Trainer} preset={shuffling.preset} onBack={() => { if (shuffling.preset) { setShuffling(null); setMapCourse(shuffling.preset) } else home() }} onPlayOut={onPlayOut} />
  if (mapCourse && !open) return <CourseMap key={mapCourse.id} course={mapCourse} Trainer={Trainer} onBack={home} onPlayOut={onPlayOut} onPractice={() => { setShuffling({ preset: mapCourse }); setMapCourse(null); window.scrollTo({ top: 0 }) }} />

  if (session) {
    const item = session.queue[session.pos]
    return (
      <Trainer key={`review-${session.pos}`} course={item.course} mode="review" lineIdx={item.lineIdx} onBack={home} onPlayOut={onPlayOut}
        review={{ pos: session.pos, total: session.queue.length, onNext: () => (session.pos + 1 < session.queue.length ? setSession({ ...session, pos: session.pos + 1 }) : home()) }} />
    )
  }
  if (open) {
    return <Trainer key={`${open.course.id}-${open.mode}-${open.focus ?? ''}`} {...open} onBack={home} onPlayOut={onPlayOut} />
  }
  return (
    <>
      <FunBar onRush={() => { setRushing(true); window.scrollTo({ top: 0 }) }} onShuffle={() => { setShuffling({ preset: null }); window.scrollTo({ top: 0 }) }} />
      <PunishCard onStart={() => { setPunishing(true); window.scrollTo({ top: 0 }) }} />
      <div className="openings-dash">
        <DailyReview onStart={() => { const q = dueLines(COURSES); if (q.length) setSession({ queue: q, pos: 0 }) }} />
        <BookLeaks rows={rows} username={username} onDrill={(l) => {
          srsDueNow(l.course.id, l.course.lines[l.lineIdx].name)
          setOpen({ course: l.course, mode: 'practice', focus: l.lineIdx, lineIdx: l.lineIdx, leak: l })
        }} />
      </div>
      <CourseList onOpen={setOpen} onMap={(c) => { setMapCourse(c); window.scrollTo({ top: 0 }) }} />
    </>
  )
}
