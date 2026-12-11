// The course map: chapters -> studies -> a path of tiles that unlock in order
// (Intro -> Learn/Drill each line -> Test), like a game level map.
import { useMemo, useState } from 'react'
import { buildPath, currentTile, getPathProgress, markTile } from './paths'
import { IDEAS } from './ideas'
import { addXp } from './fun'
import { GajaFace } from './Mascot'

const ICON = { intro: '▶', learn: '📖', drill: '🏋️', test: '🎓' }
const KIND = { intro: 'Intro', learn: 'Learn', drill: 'Drill', test: 'Test' }
const starsFor = (m) => (m === 0 ? 3 : m <= 2 ? 2 : 1)
// zig-zag layout of a study's tiles (x in columns, like a little island of hexes)
const X = [0, -1, 1, 0, -1, 1]

function Tile({ tile, state, here, onClick, x, y }) {
  const pal = state === 'done' ? ['#86e3f7', '#3fb3d0', '#2a90ad'] : state === 'here' ? ['#e9fbf7', '#2fa597', '#238275'] : ['#dfe4ec', '#a2abba', '#858fa1']
  return (
    <button className={`map-tile ${state}`} style={{ left: `calc(50% + ${x * 62}px - 52px)`, top: y }} onClick={onClick}
      aria-label={`${KIND[tile.kind]}${tile.kind === 'learn' || tile.kind === 'drill' ? ' a line' : ''} - ${state === 'locked' ? 'locked' : state === 'done' ? 'done' : 'start here'}`}>
      {here && <span className="you-are-here">YOU ARE HERE</span>}
      <svg width="104" height="84" viewBox="0 0 104 84" aria-hidden="true">
        <polygon points="52,6 98,30 52,54 6,30" fill={pal[0]} />
        <polygon points="6,30 52,54 52,68 6,44" fill={pal[1]} />
        <polygon points="98,30 52,54 52,68 98,44" fill={pal[2]} />
        <text x="52" y="37" textAnchor="middle" fontSize="20">{state === 'locked' ? '🔒' : ICON[tile.kind]}</text>
      </svg>
    </button>
  )
}

function StudyPath({ study, progress, here, onOpen }) {
  const h = study.tiles.length * 46 + 100
  return (
    <div className="map-island" style={{ height: h }}>
      {study.tiles.map((t, i) => {
        const done = !!progress[t.id]
        const isHere = here && here.id === t.id
        const state = done ? 'done' : isHere ? 'here' : 'locked'
        return <Tile key={t.id} tile={t} state={state} here={isHere} x={X[i % X.length]} y={i * 46 + 34} onClick={() => onOpen(t, state)} />
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ a tile being played */
function IntroTile({ course, tile, onDone, onBack }) {
  const s = tile.study
  const it = IDEAS[course.id]
  return (
    <section className="card intro-tile">
      <button className="secondary" onClick={onBack}>← Course map</button>
      <div className="intro-head">
        <GajaFace size={92} mood="happy" />
        <div>
          <span className="small muted">STUDY {s.index + 1}</span>
          <h3>{s.title}</h3>
          <p className="intro-question">{s.question}</p>
        </div>
      </div>
      {it && (
        <dl className="ideas compact">
          <dt>Set-up</dt><dd>{it.setup}</dd>
          <dt>Plan</dt><dd>{it.plan}</dd>
          {it.watch && <><dt>Watch out</dt><dd>{it.watch}</dd></>}
        </dl>
      )}
      <p className="small"><strong>In this study you'll learn {s.lines.length} line{s.lines.length === 1 ? '' : 's'}:</strong></p>
      <ul className="why-list small">{s.lines.map((li) => <li key={li}>{course.lines[li].name}</li>)}</ul>
      <button className="big-green" onClick={onDone}>Let's go ▶</button>
    </section>
  )
}

function TestTile(props) {
  const { course, tile, Trainer, onFinish, onBack, onPlayOut } = props
  const lines = tile.study.lines
  const [k, setK] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [result, setResult] = useState(null)
  if (result) {
    return (
      <section className="card intro-tile">
        <div className="intro-head">
          <GajaFace size={92} mood={result.stars === 3 ? 'wow' : 'happy'} />
          <div>
            <h3>🎓 Study complete!</h3>
            <p className="intro-question">{result.stars === 3 ? 'Perfect test - every line from memory!' : `Test passed with ${result.mistakes} mistake${result.mistakes === 1 ? '' : 's'}.`}</p>
            <span className="eg-stars">{'★'.repeat(result.stars)}{'☆'.repeat(3 - result.stars)}</span>
          </div>
        </div>
        <button className="big-green" onClick={() => onFinish(null)}>Continue ▶</button>
      </section>
    )
  }
  return (
    <Trainer key={`test-${k}`} course={course} mode="review" lineIdx={lines[k]} onBack={onBack} onPlayOut={onPlayOut}
      path={{
        noQuiz: true,
        hud: <span className="review-pos small"><strong>🎓 Test</strong> · line {k + 1} of {lines.length} · {mistakes} mistake{mistakes === 1 ? '' : 's'}</span>,
        onFinish: (m) => setMistakes((x) => x + m),
        nextLabel: k + 1 < lines.length ? 'Next line' : 'Finish test',
        onNext: () => {
          if (k + 1 < lines.length) { setK(k + 1); return }
          const stars = starsFor(mistakes)
          markTile(tile.id, stars); addXp(stars * 10)
          setResult({ stars, mistakes })
        },
      }} />
  )
}

/* ------------------------------------------------------------------ the map */
export default function CourseMap(props) {
  const { course, Trainer, onBack, onPlayOut, onPractice } = props
  const path = useMemo(() => buildPath(course), [course])
  const [progress, setProgress] = useState(getPathProgress)
  const here = currentTile(path, progress)
  const hereChapter = here ? path.chapters.findIndex((c) => c.studies.includes(here.study)) : 0
  const [chapter, setChapter] = useState(Math.max(0, hereChapter))
  const [open, setOpen] = useState(() => new Set(here ? [here.study.index] : [0]))
  const [playing, setPlaying] = useState(null)
  const [msg, setMsg] = useState(null)

  const finishTile = (tile, mistakes) => {
    if (mistakes != null) { const st = starsFor(mistakes); setProgress(markTile(tile.id, st)); addXp(st * 4) } else setProgress(getPathProgress())
  }
  const next = (tile) => {
    const p = getPathProgress()
    setProgress(p)
    const i = path.tiles.findIndex((t) => t.id === tile.id)
    const n = path.tiles[i + 1]
    if (n && (p[n.id] || currentTile(path, p)?.id === n.id)) { setPlaying(n); window.scrollTo({ top: 0 }) } else { setPlaying(null) }
  }
  const openTile = (t, state) => {
    if (state === 'locked') { setMsg(`Locked - finish the tiles before it first.`); setTimeout(() => setMsg(null), 2500); return }
    setPlaying(t); window.scrollTo({ top: 0 })
  }

  if (playing) {
    const t = playing
    const back = () => { setProgress(getPathProgress()); setPlaying(null) }
    const tileHud = <span className="review-pos small"><strong>{KIND[t.kind]}</strong> · Study {t.study.index + 1}: {t.study.title}</span>
    if (t.kind === 'intro') return <IntroTile course={course} tile={t} onBack={back} onDone={() => { setProgress(markTile(t.id, 3)); next(t) }} />
    if (t.kind === 'test') return <TestTile key={t.id} course={course} tile={t} Trainer={Trainer} onBack={back} onPlayOut={onPlayOut} onFinish={() => next(t)} />
    return (
      <Trainer key={t.id} course={course} mode={t.kind === 'learn' ? 'learn' : 'practice'} lineIdx={t.line} focus={t.kind === 'drill' ? t.line : null}
        onBack={back} onPlayOut={onPlayOut}
        path={{ hud: tileHud, noQuiz: t.kind === 'learn', onFinish: (m) => finishTile(t, m), nextLabel: 'Continue ▶', onNext: () => next(t) }} />
    )
  }

  const total = path.tiles.length
  const doneN = path.tiles.filter((t) => progress[t.id]).length
  const ch = path.chapters[chapter]
  return (
    <div className="course-map">
      <div className="map-top card">
        <button className="secondary" onClick={onBack}>← All openings</button>
        <div className="map-title">
          <span className={`map-badge side-${course.side}`}>{course.side === 'w' ? '♔' : '♚'}</span>
          <div>
            <strong>{course.name}</strong>
            <span className="small muted">{doneN} of {total} tiles · {Math.round((100 * doneN) / total)}%</span>
          </div>
        </div>
        <div className="map-btns">
          <button className="secondary" onClick={onPractice}>🔀 Practice</button>
          <button className="big-green slim" disabled={!here} onClick={() => here && openTile(here, 'here')}>{here ? 'Continue' : 'Completed ✓'}</button>
        </div>
      </div>

      <div className="map-panel">
        <div className="map-chapter-row">
          <button className="map-arrow" disabled={chapter === 0} onClick={() => setChapter(chapter - 1)} aria-label="Previous chapter">‹</button>
          <div className="map-chapter">
            <span>CHAPTER {chapter + 1}</span>
            <strong>{ch.title}</strong>
          </div>
          <button className="map-arrow" disabled={chapter === path.chapters.length - 1} onClick={() => setChapter(chapter + 1)} aria-label="Next chapter">›</button>
        </div>
        {msg && <p className="map-msg small">{msg}</p>}
        {ch.studies.map((s) => {
          const sDone = s.tiles.every((t) => progress[t.id])
          const isOpen = open.has(s.index)
          return (
            <div key={s.index} className="map-study">
              <button className={`map-study-head ${sDone ? 'done' : ''}`} onClick={() => { const o = new Set(open); if (o.has(s.index)) o.delete(s.index); else o.add(s.index); setOpen(o) }} aria-expanded={isOpen}>
                <span className="map-study-tag">📗 STUDY {s.index + 1}</span>
                <span className="map-study-title">{s.title}</span>
                <span className="map-study-state">{sDone ? '✔' : isOpen ? '−' : '+'}</span>
              </button>
              {isOpen && (
                <>
                  <p className="map-question small">❓ {s.question}</p>
                  <StudyPath study={s} progress={progress} here={here} onOpen={openTile} />
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
