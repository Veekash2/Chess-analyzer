// Drill Shuffle: choose a course and its chapters, then drill every variation from memory in a
// random order ("Drill 3 of 31").
import { useMemo, useState } from 'react'
import { buildPath } from './paths'
import { addXp } from './fun'
import { GajaFace } from './Mascot'

const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

export default function DrillShuffle(props) {
  const { courses, Trainer, preset = null, onBack, onPlayOut } = props
  const [course, setCourse] = useState(preset)
  const path = useMemo(() => (course ? buildPath(course) : null), [course])
  const [picked, setPicked] = useState(() => new Set(preset ? buildPath(preset).chapters.map((_, i) => i) : [])) // all chapters ticked to start
  const [run, setRun] = useState(null) // { queue: [lineIdx], pos, mistakes, perfect }
  const [done, setDone] = useState(null)

  // 1. pick a course
  if (!course) {
    return (
      <section className="card shuffle-setup">
        <button className="secondary" onClick={onBack}>← All openings</button>
        <h3>🔀 Drill Shuffle</h3>
        <p className="small">Which course do you want to drill? Every variation comes up in a random order, from memory.</p>
        {[['w', 'White courses'], ['b', 'Black courses']].map(([side, label]) => (
          <div key={side}>
            <h5>{label}</h5>
            <div className="shuffle-courses">
              {courses.filter((c) => c.side === side).map((c) => (
                <button key={c.id} className="shuffle-course" onClick={() => { setCourse(c); setPicked(new Set(buildPath(c).chapters.map((_, i) => i))) }}>
                  <span className={`map-badge side-${c.side}`}>{c.side === 'w' ? '♔' : '♚'}</span>
                  <span><strong>{c.name}</strong><span className="small muted">{c.lines.length} variations</span></span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>
    )
  }

  const chapterLines = (i) => path.chapters[i].studies.flatMap((s) => s.lines)
  const count = [...picked].reduce((a, i) => a + chapterLines(i).length, 0)

  // 3. finished
  if (done) {
    return (
      <section className="card intro-tile">
        <div className="intro-head">
          <GajaFace size={92} mood={done.perfect === done.total ? 'wow' : 'happy'} />
          <div>
            <h3>Drill Shuffle complete!</h3>
            <p className="intro-question">{done.perfect} of {done.total} variations perfect · {done.mistakes} mistake{done.mistakes === 1 ? '' : 's'} · +{done.perfect * 5} XP</p>
          </div>
        </div>
        <div className="solver-actions">
          <button className="big-green" onClick={() => { setDone(null); setRun({ queue: shuffle(run.queue), pos: 0, mistakes: 0, perfect: 0 }) }}>Shuffle again</button>
          <button className="secondary" onClick={() => { setDone(null); setRun(null) }}>Change chapters</button>
          <button className="secondary" onClick={onBack}>Done</button>
        </div>
      </section>
    )
  }

  // 2b. drilling
  if (run) {
    const li = run.queue[run.pos]
    return (
      <Trainer key={`shuffle-${run.pos}-${li}`} course={course} mode="review" lineIdx={li} onBack={() => setRun(null)} onPlayOut={onPlayOut}
        path={{
          backLabel: 'Stop drilling',
          noQuiz: true,
          hud: (
            <span className="shuffle-hud">
              <strong>🔀 Drill {run.pos + 1} of {run.queue.length}</strong>
              <span className="shuffle-bar"><span style={{ width: `${(run.pos / run.queue.length) * 100}%` }} /></span>
            </span>
          ),
          onFinish: (m) => setRun((r) => ({ ...r, mistakes: r.mistakes + m, perfect: r.perfect + (m === 0 ? 1 : 0) })),
          nextLabel: run.pos + 1 < run.queue.length ? 'Next drill ▶' : 'Finish',
          onNext: () => {
            if (run.pos + 1 < run.queue.length) setRun({ ...run, pos: run.pos + 1 })
            else { addXp(run.perfect * 5); setDone({ total: run.queue.length, mistakes: run.mistakes, perfect: run.perfect }) }
          },
        }} />
    )
  }

  // 2a. pick chapters
  return (
    <section className="card shuffle-setup">
      <button className="secondary" onClick={() => (preset ? onBack() : setCourse(null))}>← Back</button>
      <h3>Drill setup</h3>
      <div className="shuffle-course static">
        <span className={`map-badge side-${course.side}`}>{course.side === 'w' ? '♔' : '♚'}</span>
        <strong>{course.name}</strong>
      </div>
      <h5>Chapters in this course</h5>
      <label className="check small">
        <input type="checkbox" checked={picked.size === path.chapters.length} onChange={(e) => setPicked(e.target.checked ? new Set(path.chapters.map((_, i) => i)) : new Set())} />
        Select all chapters <span className="muted">· {course.lines.length} variations</span>
      </label>
      <div className="shuffle-chapters">
        {path.chapters.map((c, i) => (
          <label key={i} className={`shuffle-chapter ${picked.has(i) ? 'on' : ''}`}>
            <input type="checkbox" checked={picked.has(i)} onChange={() => { const p = new Set(picked); if (p.has(i)) p.delete(i); else p.add(i); setPicked(p) }} />
            <span><strong>Chapter {i + 1}: {c.title}</strong> <span className="muted small">{chapterLines(i).length} variations</span></span>
          </label>
        ))}
      </div>
      <button className="big-green" disabled={!count} onClick={() => setRun({ queue: shuffle([...picked].flatMap(chapterLines)), pos: 0, mistakes: 0, perfect: 0 })}>
        Start Drill Shuffle ({count})
      </button>
    </section>
  )
}
