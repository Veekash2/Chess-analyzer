// Works out what an opening move is FOR, from the position itself - so every move in every course
// gets an explanation, for both sides: develops a piece, claims the centre, opens a line, attacks
// or pins something, defends, stops an enemy idea (h3 vs ...Bg4), prepares castling or a pawn
// break, offers a gambit... Returns the reasons most important first.
import { Chess } from 'chess.js'

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }
const NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }
const CENTRE = ['d4', 'e4', 'd5', 'e5']
const BIG_CENTRE = ['c3', 'd3', 'e3', 'f3', 'c4', 'd4', 'e4', 'f4', 'c5', 'd5', 'e5', 'f5', 'c6', 'd6', 'e6', 'f6']
const HOME = { w: { n: ['b1', 'g1'], b: ['c1', 'f1'], q: ['d1'] }, b: { n: ['b8', 'g8'], b: ['c8', 'f8'], q: ['d8'] } }
const SIDE = { w: 'White', b: 'Black' }
const other = (c) => (c === 'w' ? 'b' : 'w')

/** A position with `color` to move (for "what could this side do / attack here"). */
function asTurn(fen, color) {
  const f = fen.split(' ')
  f[1] = color; f[3] = '-'
  try { return new Chess(f.join(' ')) } catch { return null }
}
/** Squares the piece on `sq` attacks (captures included, own-piece squares excluded). */
function attacksFrom(fen, sq) {
  const g = new Chess(fen)
  const p = g.get(sq)
  if (!p) return []
  if (p.type === 'p') {
    const f = sq.charCodeAt(0), r = +sq[1] + (p.color === 'w' ? 1 : -1)
    return [f - 1, f + 1].filter((x) => x >= 97 && x <= 104 && r >= 1 && r <= 8).map((x) => String.fromCharCode(x) + r)
  }
  const t = asTurn(fen, p.color)
  if (!t) return []
  // pseudo-legal is fine for "attacks": use moves() which may miss pinned pieces, so also use attackers()
  const out = []
  for (let f = 0; f < 8; f++) for (let r = 1; r <= 8; r++) {
    const s = String.fromCharCode(97 + f) + r
    if (s !== sq && t.attackers(s, p.color).includes(sq)) out.push(s)
  }
  return out
}
const pieceAt = (fen, sq) => new Chess(fen).get(sq)
const attackers = (fen, sq, color) => new Chess(fen).attackers(sq, color)
const mobility = (fen, sq) => attacksFrom(fen, sq).filter((s) => { const p = pieceAt(fen, s); return !p || p.color !== pieceAt(fen, sq).color }).length

/** Is the piece on sq in danger (attacked by something cheaper, or attacked and undefended)? */
function inDanger(fen, sq) {
  const p = pieceAt(fen, sq)
  if (!p || p.type === 'k') return false
  const att = attackers(fen, sq, other(p.color))
  if (!att.length) return false
  const cheapest = Math.min(...att.map((s) => VAL[pieceAt(fen, s).type]))
  return cheapest < VAL[p.type] || !attackers(fen, sq, p.color).length
}

/**
 * Explain `san` played from `fen`. `prev` = the move just before it (verbose, optional), used to
 * spot recaptures. Returns { reasons: [{ key, text }], threat: string|null }.
 */
export function explainMove(fen, san, prev = null) {
  const g = new Chess(fen)
  let mv
  try { mv = g.move(san) } catch { return { reasons: [], threat: null } }
  const after = g.fen()
  const me = mv.color, them = other(me)
  const P = NAME[mv.piece]
  const reasons = []
  const add = (key, text, w) => reasons.push({ key, text, w })

  // --- castling
  if (mv.flags.includes('k') || mv.flags.includes('q')) {
    add('castle', `Castles ${mv.flags.includes('k') ? 'kingside' : 'queenside'}: the king tucks away safely and the rook comes into the game.`, 100)
  }
  // --- check
  if (g.isCheck()) add('check', 'Gives check, so the opponent has to deal with it right away.', 40)

  // --- captures
  if (mv.captured) {
    const cap = NAME[mv.captured]
    const wasDefended = attackers(fen, mv.to, them).length > 0
    if (prev && prev.to === mv.to && prev.captured) add('recapture', `Takes back on ${mv.to}, so material stays level.`, 90)
    else if (VAL[mv.captured] > VAL[mv.piece] || !wasDefended) add('win', `Wins the ${cap} on ${mv.to}${VAL[mv.captured] > VAL[mv.piece] ? '' : ' - it was not defended'}.`, 95)
    else if (mv.captured === mv.piece) add('trade', `Takes the ${cap} on ${mv.to} - if it's taken back, it's an even swap.`, 60)
    else add('capture', `Takes the ${cap} on ${mv.to}.`, 60)
    if (mv.piece === 'p' && mv.captured === 'p' && BIG_CENTRE.includes(mv.to) && !CENTRE.includes(mv.from)) add('capture-centre', 'Captures towards the centre.', 20)
  }

  // --- moving out of danger
  if (!mv.captured && inDanger(fen, mv.from) && !inDanger(after, mv.to)) add('escape', mv.piece === 'p' ? `Pushes the attacked pawn forward out of harm's way, gaining space.` : `Moves the attacked ${P} to safety.`, 85)
  else if (!mv.captured && mv.piece !== 'p' && mv.piece !== 'k') {
    const eq = attackers(fen, mv.from, them).map((x) => ({ x, p: pieceAt(fen, x) })).find((a) => a.p.type === mv.piece || VAL[a.p.type] === VAL[mv.piece])
    if (eq && !attackers(after, mv.to, them).some((x) => x === eq.x)) add('sidestep', `Sidesteps the swap offered by the ${NAME[eq.p.type]} on ${eq.x} and keeps the ${P}.`, 55)
    else if (eq && attackers(after, mv.to, me).length) add('sidestep', `Answers the ${NAME[eq.p.type]} on ${eq.x}: the ${P} steps back to a defended square, so a swap there doesn't hurt you.`, 55)
  }

  // --- development
  const home = HOME[me][mv.piece]
  if (home?.includes(mv.from) && mv.piece !== 'q') {
    const towards = BIG_CENTRE.includes(mv.to) ? ' towards the centre' : mv.piece === 'b' && /[bg][27]/.test(mv.to) ? ' to the long diagonal' : ''
    add('develop', `Develops the ${P}${towards}${mv.piece === 'n' || mv.piece === 'b' ? ` - minor pieces out before moving anything twice` : ''}.`, 55)
  }
  if (mv.piece === 'b' && /^[bg][27]$/.test(mv.to)) add('fianchetto', 'Fianchetto: from here the bishop sweeps the whole long diagonal.', 50)
  if (mv.piece === 'q' && HOME[me].q.includes(mv.from) && !mv.captured) add('queen', 'Brings the queen into play.', 15)
  if (mv.piece === 'r' && !mv.captured) {
    const file = mv.to[0]
    const ownPawns = [1, 2, 3, 4, 5, 6, 7, 8].filter((r) => { const p = pieceAt(after, file + r); return p && p.type === 'p' && p.color === me }).length
    const theirPawns = [1, 2, 3, 4, 5, 6, 7, 8].filter((r) => { const p = pieceAt(after, file + r); return p && p.type === 'p' && p.color === them }).length
    if (!ownPawns) add('rook-file', `Puts the rook on the ${theirPawns ? 'half-open' : 'open'} ${file}-file, where it can do work.`, 45)
    else if (file === 'e' || file === 'd') add('rook-centre', `Rook to the ${file}-file, backing up the centre.`, 30)
  }

  // --- centre
  if (mv.piece === 'p') {
    if (CENTRE.includes(mv.to)) add('centre', `Takes space in the centre with a pawn on ${mv.to}.`, 60)
    else if (['c4', 'c5', 'f4', 'f5'].includes(mv.to) && !mv.captured) add('centre-side', `Fights for the centre from the side - ${mv.to} hits ${me === 'w' ? (mv.to[0] === 'c' ? 'd5' : 'e5') : (mv.to[0] === 'c' ? 'd4' : 'e4')}.`, 45)
  }
  const hitsCentre = attacksFrom(after, mv.to).filter((s) => CENTRE.includes(s))
  if (mv.piece !== 'p' && mv.piece !== 'k' && hitsCentre.length >= 2) add('control', `Controls the central squares ${hitsCentre.join(' and ')}.`, 25)

  // --- opening lines for other pieces (pawn moves, or pieces getting out of the way)
  const opened = []
  for (const row of g.board()) for (const p of row) {
    if (!p || p.color !== me || !'bqr'.includes(p.type) || p.square === mv.to) continue
    const before = pieceAt(fen, p.square) ? mobility(fen, p.square) : 0
    const now = mobility(after, p.square)
    if (now - before >= 2) opened.push(p)
  }
  if (opened.length && !mv.captured) {
    const rank = (p) => (p.type === 'b' ? 0 : p.type === 'q' ? 1 : 2)
    const two = opened.sort((a, b) => rank(a) - rank(b)).slice(0, 2)
    add('opens', `Opens ${two.length > 1 ? 'lines' : 'a line'} for the ${two.map((p) => `${NAME[p.type]} on ${p.square}`).join(' and the ')}.`, mv.piece === 'p' ? 40 : 20)
  }

  // --- fianchetto preparation
  if (mv.piece === 'p' && /^[bg][36]$/.test(mv.to) && pieceAt(after, (mv.to[0] === 'g' ? 'f' : 'c') + (me === 'w' ? 1 : 8))?.type === 'b') {
    add('pre-fianchetto', `Makes room for the bishop to go to ${mv.to[0]}${me === 'w' ? 2 : 7} (a fianchetto).`, 45)
  }

  // --- attacks / threats created by the moved piece
  const threats = []
  for (const s of attacksFrom(after, mv.to)) {
    const t = pieceAt(after, s)
    if (!t || t.color !== them || t.type === 'k') continue
    const defended = attackers(after, s, them).length > 0
    if (VAL[t.type] > VAL[mv.piece] || !defended) threats.push({ sq: s, t, defended })
  }
  if (threats.length) {
    const t = threats.sort((a, b) => VAL[b.t.type] - VAL[a.t.type])[0]
    const kick = mv.piece === 'p' && VAL[t.t.type] > 1
    add('attack', kick ? `Kicks the ${NAME[t.t.type]} on ${t.sq} - it has to move.` : `Attacks the ${NAME[t.t.type]} on ${t.sq}${!t.defended ? ', which is not defended' : ''}.`, kick ? 70 : 65)
    if (threats.length >= 2) add('fork', `Hits two things at once (${threats.map((x) => `${NAME[x.t.type]} on ${x.sq}`).join(' and ')}).`, 80)
  }
  // pressure: piling up on something
  for (const s of attacksFrom(after, mv.to)) {
    const t = pieceAt(after, s)
    if (!t || t.color !== them || t.type === 'k') continue
    const a = attackers(after, s, me).length, d = attackers(after, s, them).length
    if (a > d && d > 0 && a >= 2) { add('pressure', `Attacks the ${NAME[t.type]} on ${s} ${a === 2 ? 'twice' : `${a} times`} - it's only defended ${d === 1 ? 'once' : `${d} times`}, so it may fall.`, 72); break }
    if (a >= 2 && a === d && (t.type === 'p') && BIG_CENTRE.includes(s)) { add('pressure', `Piles up on the ${s} pawn: ${a} attackers now.`, 42); break }
  }
  // backing up our own centre
  if (mv.piece === 'p') {
    const backed = attacksFrom(after, mv.to).find((s) => { const t = pieceAt(after, s); return t && t.color === me && t.type === 'p' && CENTRE.includes(s) })
    if (backed && !reasons.some((r) => r.key === 'defend' && r.text.includes(backed))) add('support', `Backs up the pawn on ${backed}, making your centre solid.`, 38)
  }
  // knight heading for an outpost (a square enemy pawns can never attack)
  if (mv.piece === 'n') {
    const fwd = (r) => (me === 'w' ? r >= 4 : r <= 5)
    const safe = (s) => {
      const f = s.charCodeAt(0), r = +s[1]
      for (const ff of [f - 1, f + 1]) {
        if (ff < 97 || ff > 104) continue
        for (let rr = 1; rr <= 8; rr++) {
          const p = pieceAt(after, String.fromCharCode(ff) + rr)
          if (p && p.type === 'p' && p.color === them && (them === 'w' ? rr < r : rr > r)) return false
        }
      }
      return true
    }
    const post = attacksFrom(after, mv.to).find((s) => fwd(+s[1]) && safe(s) && !pieceAt(after, s))
    if (post) add('outpost', `Heads for ${post} - a strong square ${SIDE[them]}'s pawns can never chase it from.`, 40)
  }
  // rook behind a pawn to support its advance
  if (mv.piece === 'r' && !mv.captured) {
    const file = mv.to[0], step = me === 'w' ? 1 : -1
    for (let r = +mv.to[1] + step; r >= 1 && r <= 8; r += step) {
      const p = pieceAt(after, file + r)
      if (!p) continue
      if (p.type === 'p' && p.color === me) add('rook-push', `Puts the rook behind the ${file}-pawn to support ${file}${r + step * (r === (me === 'w' ? 2 : 7) ? 2 : 1)}${file === 'b' || file === 'a' ? ' and play on the queenside' : ''}.`, 40)
      break
    }
  }
  if (mv.piece === 'q') {
    const bp = them === 'w' ? 'b2' : 'b7'
    if (attacksFrom(after, mv.to).includes(bp) && pieceAt(after, bp)?.type === 'p' && pieceAt(after, bp).color === them) add('b-pawn', `Eyes the ${bp} pawn, so ${SIDE[them]} has to keep it defended.`, 44)
  }
  // weak f7/f2 square
  const weak = them === 'b' ? 'f7' : 'f2'
  const theirKing = them === 'b' ? 'e8' : 'e1'
  if ('bqn'.includes(mv.piece) && attacksFrom(after, mv.to).includes(weak) && pieceAt(after, theirKing)?.type === 'k') {
    add('f7', `Aims at ${weak}, the weak spot next to ${SIDE[them]}'s king (only the king defends it).`, 50)
  }

  // --- pins (bishop/rook/queen lined up: enemy piece, then their king or queen behind it)
  if ('bqr'.includes(mv.piece)) {
    const dirs = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] }
    const ds = mv.piece === 'q' ? [...dirs.b, ...dirs.r] : dirs[mv.piece]
    for (const [df, dr] of ds) {
      let f = mv.to.charCodeAt(0) - 97, r = +mv.to[1]
      const seen = []
      for (;;) {
        f += df; r += dr
        if (f < 0 || f > 7 || r < 1 || r > 8) break
        const s = String.fromCharCode(97 + f) + r
        const p = pieceAt(after, s)
        if (!p) continue
        seen.push({ s, p })
        if (seen.length === 2) break
      }
      if (seen.length === 2 && seen[0].p.color === me && seen[0].p.type === 'p' && seen[1].p.color === them && BIG_CENTRE.includes(seen[1].s)) {
        add('battery', `Lines up behind the ${seen[0].s} pawn to add pressure on ${seen[1].s}.`, 48)
      }
      if (seen.length === 2 && seen.every((x) => x.p.color === them) && seen[0].p.type !== 'p' && VAL[seen[1].p.type] > VAL[seen[0].p.type] && (seen[1].p.type === 'k' || VAL[seen[1].p.type] > VAL[mv.piece])) {
        add('pin', `Pins the ${NAME[seen[0].p.type]} on ${seen[0].s} to the ${NAME[seen[1].p.type]}${seen[1].p.type === 'k' ? ' - it can\'t move' : ''}.`, 75)
        break
      }
    }
  }

  // --- defending something that was in trouble
  for (const row of new Chess(fen).board()) for (const p of row) {
    if (!p || p.color !== me || p.square === mv.from) continue
    if (inDanger(fen, p.square) && !inDanger(after, p.square)) { add('defend', `Defends the ${NAME[p.type]} on ${p.square}.`, 70); break }
  }

  // --- stopping an enemy idea: squares this pawn now covers that their pieces wanted
  if (mv.piece === 'p' && !mv.captured) {
    const t = asTurn(fen, them)
    const covered = attacksFrom(after, mv.to)
    const stopped = (t ? t.moves({ verbose: true }) : []).filter((m) => 'nb'.includes(m.piece) && !m.captured && covered.includes(m.to))
    if (stopped.length) {
      const m = stopped.sort((a, b) => VAL[b.piece] - VAL[a.piece])[0]
      const pin = m.piece === 'b' && /[gb][45]/.test(m.to)
      add('prevent', `Takes the ${m.to} square away from ${SIDE[them]}'s ${NAME[m.piece]} (no ${them === 'b' ? '...' : ''}${m.san.replace(/[+#]/, '')}${pin ? ' pin' : ''}).`, 50)
    }
  }

  // --- preparing a central pawn push (c3 for d4, f3/Nc3 for e4...)
  for (const target of me === 'w' ? ['d4', 'e4'] : ['d5', 'e5']) {
    const t = asTurn(after, me)
    const push = t?.moves({ verbose: true }).find((m) => m.piece === 'p' && m.to === target && !m.captured)
    if (!push || mv.to === target) continue
    if (mv.piece === 'p' && attacksFrom(after, mv.to).includes(target)) {
      add('prepare', `Prepares ${target}: if ${SIDE[them]} ever takes on ${target}, you take back with this pawn and keep a pawn in the centre.`, 62); break
    }
    const support = (f) => attackers(f, target, me).length - attackers(f, target, them).length
    if (support(after) > support(fen) && support(after) >= 0 && support(fen) < 0) { add('prepare', `Prepares ${target}: now that pawn push is supported.`, 50); break }
  }

  // --- clearing the way to castle
  const rights = (f) => f.split(' ')[2]
  for (const [side, files, right] of [['kingside', ['f', 'g'], me === 'w' ? 'K' : 'k'], ['queenside', ['b', 'c', 'd'], me === 'w' ? 'Q' : 'q']]) {
    if (!rights(after).includes(right)) continue
    const rank = me === 'w' ? 1 : 8
    const clear = (f) => files.every((x) => !pieceAt(f, x + rank))
    if (!clear(fen) && clear(after)) { add('ready-castle', `Clears the last piece out of the way - ready to castle ${side}.`, 45); break }
  }

  // --- gambit: a pawn left en prise on purpose
  if (!mv.captured) {
    const t = new Chess(after)
    const free = t.moves({ verbose: true }).find((m) => m.captured === 'p' && !attackers(after, m.to, me).length)
    if (free && (mv.piece === 'p' || free.to === mv.to)) add('gambit', `Offers the pawn on ${free.to} (a gambit): if it's taken, you get quick development and open lines.`, 58)
  }

  // --- fallback
  if (!reasons.length) {
    const gain = mobility(after, mv.to) - mobility(fen, mv.from)
    add('improve', gain > 0 ? `Puts the ${P} on a better square, where it does more.` : `A useful waiting/improving move for the ${P}.`, 5)
  }

  // the opponent's most dangerous idea now (shown to you when it's the opponent who moved)
  let threat = null
  const best = threats.sort((a, b) => VAL[b.t.type] - VAL[a.t.type])[0]
  if (g.isCheck()) threat = 'You are in check.'
  else if (best) threat = `The ${NAME[best.t.type]} on ${best.sq} is attacked${best.defended ? '' : ' and undefended'}.`

  // "defends the pawn on e4" already says "backs up e4"
  const def = reasons.find((r) => r.key === 'defend')
  if (def) for (let i = reasons.length - 1; i >= 0; i--) if (reasons[i].key === 'support' && def.text.includes(reasons[i].text.match(/on (\w\d)/)?.[1])) reasons.splice(i, 1)
  reasons.sort((a, b) => b.w - a.w)
  const seen = new Set()
  return { reasons: reasons.filter((r) => !seen.has(r.key) && seen.add(r.key)).slice(0, 3), threat }
}

/** One-line summary: the main reason, plus a second one if it adds something. */
export function explainLine(fen, san, prev) {
  const { reasons } = explainMove(fen, san, prev)
  return reasons.slice(0, 2).map((r) => r.text).join(' ')
}
