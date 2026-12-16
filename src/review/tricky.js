// "Tricky": not the best move, but a hard one to meet.
//
// Chess.com describes theirs as a Good move or an Inaccuracy that makes a sacrifice or a tactical
// threat (a fork, a mate threat...) which most players at your rating would not play, when the best
// move is not the same kind of threat. Retreats and simple recaptures never count. They publish no
// numbers, and "most players at your rating" needs data we don't have, so that part is replaced by
// something we can measure: how much the opponent loses by missing the single best reply.
import { VAL, moveMotifs } from './motifs.js'

const THREATS = { fork: 'fork', discovered: 'discovered', doublecheck: 'discovered', skewer: 'skewer', trap: 'trap', mate: 'mate' }

/** Kinds of tactical threat a move makes: Map(kind -> description). */
export function threatKinds(fenBefore, san) {
  const out = new Map()
  for (const m of moveMotifs(fenBefore, san)) {
    const kind = THREATS[m.kind] || (m.kind === 'threat' && /[#]$/.test(m.text) ? 'mate' : null)
    if (kind && !out.has(kind)) out.set(kind, m.text)
  }
  return out
}

/** Win% the opponent must stand to lose by missing the best reply. Easier to earn at lower ratings. */
export const trickyGap = (rating) => {
  const r = rating > 0 ? rating : 1500
  return Math.max(8, Math.min(20, 8 + (r - 800) * 0.01))
}

const isRetreat = (m) => {
  const d = +m.to[1] - +m.from[1]
  return m.piece !== 'p' && (m.color === 'w' ? d < 0 : d > 0)
}

/**
 * @param m        chess.js verbose move
 * @param prevMove the opponent's move before it
 * @param sacrifice result of sacrificeKind() for this move, or null
 * @param bestSan / bestSacrifice the engine's move and whether that was a sacrifice
 * @param reply    the opponent's best reply (verbose move)
 * @param replyGap win% between the opponent's best and second-best reply
 */
export function trickyKind(m, { prevMove, sacrifice, bestSan, bestSacrifice, reply, replyGap, replies, rating }) {
  if (m.piece === 'k' || isRetreat(m)) return null
  if (m.captured && prevMove?.captured && prevMove.to === m.to) return null // simple recapture
  if (replies < 2 || replyGap == null || replyGap < trickyGap(rating)) return null
  // ...nor is a threat that ends in an easy trade (the piece making it is taken by an equal or smaller one)
  if (reply?.captured && reply.to === m.to && VAL[reply.piece] <= VAL[reply.captured]) return null
  // a piece that should simply be taken is no problem to solve, so only offers best declined count
  if (sacrifice?.kind === 'offered' && !bestSacrifice) return { kind: 'sacrifice', piece: sacrifice.piece }
  const mine = threatKinds(m.before, m.san)
  if (!mine.size) return null
  const best = bestSan ? threatKinds(m.before, bestSan) : new Map()
  for (const [kind, text] of mine) if (!best.has(kind)) return { kind, text }
  return null
}
