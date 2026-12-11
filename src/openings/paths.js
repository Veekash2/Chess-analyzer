// Course maps (Chessly-style): each course is split into chapters, each chapter into studies, and
// each study is a path of tiles: Intro (the study's question + key ideas), then Learn / Drill for
// every line, then a Test of all the study's lines. Tiles unlock in order.
// Main courses are grouped by hand (with a question that opens each study); the rest automatically.

const S = (title, question, lines) => ({ title, question, lines })
export const CURATED = {
  vienna: [
    { title: 'Vienna Gambit: the main line 3...d5', studies: [
      S('The main line 6.Qe2', 'After 3.f4 d5 4.fxe5 Nxe4, Black\'s knight sits proudly on e4. How do we chase it and get our attack going?', ['Gambit 3...d5: main line 6.Qe2', 'Gambit 3...d5: 5...Be7 6.d4 set-up']),
      S('Black\'s other 5th moves', 'Black develops differently on move 5 - with ...Bg4 or ...Nc6. What changes for us?', ['Gambit 3...d5: 5...Bg4', 'Gambit 3...d5: 5...Nc6']),
      S('The cheeky 4...Ng4', 'Black ignores our centre and jumps ...Ng4 at the e5 pawn. How do we punish it?', ['Gambit 3...d5: 4...Ng4?! hits e5']),
    ] },
    { title: 'Vienna Gambit: other replies', studies: [
      S('The gambit accepted', 'Black grabs the f-pawn with 3...exf4. Is the pawn worth it - and how do we show it isn\'t?', ['Gambit 3...exf4: push e5', 'Gambit 3...exf4 4...Qe7']),
      S('Solid 3...d6', 'Black just defends e5 with ...d6. What is our plan now?', ['Gambit 3...d6', 'Gambit 3...d6 4...exf4']),
    ] },
    { title: 'When Black avoids 2...Nf6', studies: [
      S('2...Nc6', 'Black plays the natural 2...Nc6. How do we still get our f-pawn attack in?', ['2...Nc6: Bc4 and f4', '2...Nc6 3...Bc5: Qg4 trick']),
      S('2...Bc5, 2...d6 and 2...Bb4', 'Black brings a bishop out or plays ...d6 on move 2. How do we take over the centre?', ['2...Bc5: Nf3 and d4', '2...d6: f4 again', '2...Bb4: develop and castle']),
    ] },
  ],
  sicvienna: [
    { title: '2...Nc6: the main line', studies: [
      S('Bishop to c4', 'Black plays 2...Nc6 and ...g6. Where does our bishop go - and when do we push f5?', ['2...Nc6: Bc4 and the f5 push', '2...Nc6: Bc4 vs ...d6']),
      S('Bishop to b5', 'Our bishop goes to b5 and Black jumps ...Nd4 at it. Do we retreat, or give it up?', ['2...Nc6: Bb5 vs ...Nd4', '2...Nc6: Bb5, Bxc6 and Qe1-h4', '2...Nc6 3...e6: Bb5']),
    ] },
    { title: '2...d6 and 2...e6', studies: [
      S('2...d6', 'Black chooses ...d6 and ...g6. Which bishop set-up works best?', ['2...d6: Bc4 set-up', '2...d6 3...Nc6: Bb5']),
      S('2...e6 and ...d5', 'Black hits back in the centre with ...e6 and ...d5. How do we keep the initiative?', ['2...e6 3...d5: 4...d4', '2...e6 3...d5: 4...dxe4', '2...e6 3...Nc6']),
    ] },
    { title: 'Sidelines', studies: [
      S('2...a6 and 2...g6', 'Black plays a waiting move or fianchettoes first. Do we still go f4?', ['2...a6: closed set-up', '2...g6']),
    ] },
  ],
  caro2n: [
    { title: '3...Bg4: the pin', studies: [
      S('Taking the bishop pair', 'Black pins our knight with ...Bg4. We ask "take or retreat?" with h3 - what if Black takes?', ['3...Bg4 4.h3 Bxf3: bishop pair', '3...Bg4 4.h3 Bxf3: 5...Nf6']),
      S('4...Bh5: keeping the pin', 'Black keeps the pin with ...Bh5. How do we punish the bishop?', ['3...Bg4 4.h3 Bh5: Bb5+ and g4']),
    ] },
    { title: '3...dxe4 4.Nxe4', studies: [
      S('4...Bf5', 'Black develops the bishop to f5 with tempo. How do we gain time against it?', ['4...Bf5 5.Ng3: chase the bishop']),
      S('4...Nd7 and the smothered mate', 'Black plays the solid 4...Nd7. After 5.Qe2 - can you spot the trap?', ['4...Nd7 TRAP: 5.Qe2 Ngf6?? 6.Nd6#', '4...Nd7 5.Qe2 Ndf6']),
      S('4...Nf6', 'Black offers a knight swap with ...Nf6. What do we get after either recapture?', ['4...Nf6 5.Nxf6+ exf6', '4...Nf6 5.Nxf6+ gxf6']),
    ] },
    { title: 'Other moves', studies: [
      S('3...Nf6, 3...e6 and 2...g6', 'Black doesn\'t play the main lines. How do we use our space?', ['3...Nf6 4.e5', '3...e6 (French-like)', '2...g6']),
    ] },
  ],
  scandi: [
    { title: '3...Qa5: the main line', studies: [
      S('The main line', 'After 3.Nc3 our queen goes to a5. How do we develop everything safely?', ['3...Qa5: main line Bc4', '3...Qa5: 5.Bd2 and Nd5 trick']),
      S('White\'s 6th-move tries', 'White tries Ne5 or Bd2 on move 6. Where are the traps for our queen?', ['3...Qa5: 6.Ne5', '3...Qa5: 6.Bd2 Bf5']),
      S('Early Bc4, and Nf3 + d3', 'White develops quickly and skips d4. How do we set up?', ['3...Qa5: early Bc4', '3...Qa5: Nf3 and d3']),
    ] },
    { title: '3...Qd6 and White\'s 3rd-move alternatives', studies: [
      S('3...Qd6', 'Our queen goes to d6 instead. How does our set-up change?', ['3...Qd6: 6.g3', '3...Qd6: 6.Bc4']),
      S('3.Nf3 and 3.d4', 'White doesn\'t chase our queen with Nc3. How do we use the time?', ['3.Nf3: pin with Bg4', '3.d4: Nf6 and Bg4']),
    ] },
    { title: 'White avoids 2.exd5', studies: [
      S('2.e5, 2.Nc3 and 2.d3', 'White doesn\'t take on d5. Where do our pieces go?', ['2.e5 Advance', '2.Nc3 d4', '2.d3: trade queens']),
    ] },
  ],
  french: [
    { title: 'Advance 3.e5', studies: [
      S('The main lines', 'White locks the centre with 3.e5. How do we attack the pawn chain?', ['Advance: 6.a3 c4', 'Advance: 6.Be2']),
      S('White\'s gambits', 'White gives up d4 for quick development. Is the pawn safe to take?', ['Advance: Milner-Barry 6.Bd3', 'Advance: 4.Nf3']),
    ] },
    { title: 'Winawer 3.Nc3 Bb4', studies: [
      S('3.e5 c5', 'We pin the knight and White closes the centre. What happens on the kingside?', ['Winawer: 7.Qg4 Qc7', 'Winawer: 7.Nf3']),
      S('4.exd5 and 4.a3', 'White doesn\'t allow the main line. How do we react?', ['Winawer: 4.exd5', 'Winawer: 4.a3']),
    ] },
    { title: 'Tarrasch, Exchange and sidelines', studies: [
      S('Tarrasch 3.Nd2', 'White avoids the pin with 3.Nd2. How do we free our position?', ['Tarrasch: 4.exd5 Qxd5', 'Tarrasch: 4.Ngf3']),
      S('Exchange, KIA and 2.Nf3', 'White plays quietly. How do we get an active game?', ['Exchange 3.exd5', 'King\'s Indian Attack 2.d3', '2.Nf3 d5 3.Nc3']),
    ] },
  ],
}

const tilesFor = (courseId, si, lines) => {
  const t = [{ id: `${courseId}:${si}:intro`, kind: 'intro' }]
  for (const li of lines) t.push({ id: `${courseId}:${si}:learn:${li}`, kind: 'learn', line: li }, { id: `${courseId}:${si}:drill:${li}`, kind: 'drill', line: li })
  t.push({ id: `${courseId}:${si}:test`, kind: 'test' })
  return t
}

/** The course map: chapters -> studies -> tiles, with every study's line indexes. */
export function buildPath(course) {
  const byName = new Map(course.lines.map((l, i) => [l.name, i]))
  let chapters
  if (CURATED[course.id]) {
    chapters = CURATED[course.id].map((ch) => ({ title: ch.title, studies: ch.studies.map((s) => ({ ...s, lines: s.lines.map((n) => byName.get(n)).filter((i) => i != null) })) }))
    // any line not placed by hand goes into a final study, so nothing is lost
    const placed = new Set(chapters.flatMap((c) => c.studies.flatMap((s) => s.lines)))
    const rest = course.lines.map((_, i) => i).filter((i) => !placed.has(i))
    if (rest.length) chapters.push({ title: 'More lines', studies: [{ title: 'More lines', question: 'A few more lines to know.', lines: rest }] })
  } else {
    chapters = [{ title: course.name, studies: course.lines.map((l, i) => ({ title: l.name, question: `How do you play the ${l.name}?`, lines: [i] })) }]
  }
  let si = 0
  for (const ch of chapters) for (const s of ch.studies) { s.index = si; s.tiles = tilesFor(course.id, si, s.lines).map((t) => ({ ...t, study: s })); si++ }
  const tiles = chapters.flatMap((c) => c.studies.flatMap((s) => s.tiles))
  return { chapters, tiles }
}

// progress: which tiles are done (and with how many stars)
const KEY = 'smc-path-v1'
export function getPathProgress() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} } }
export function markTile(id, stars) {
  const p = getPathProgress()
  if (!(p[id] >= stars)) { p[id] = stars; try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* ignore */ } }
  return p
}
/** The first tile not done yet ("you are here"); tiles after it are locked. */
export function currentTile(path, progress) {
  return path.tiles.find((t) => !progress[t.id]) || null
}
