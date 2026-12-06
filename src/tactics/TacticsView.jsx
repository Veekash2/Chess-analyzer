// Middlegame tactics course (study style: concept board, then Easy / Medium / Hard puzzles),
// plus the Intermediate and Advanced rules from Lichess Learn. Built by scripts/build-tactics.mjs.
import COURSE from './course.json'
import { CourseView } from '../endgames/EndgameView'

export default function TacticsView() {
  return (
    <CourseView course={COURSE} storageKey="smc-tactics-v1" back="All tactics" title="Middlegame tactics"
      intro={<>Learn each tactic the way good studies teach it: a short explanation with a board, then puzzles from real games that get harder - 🟢 Easy, 🟡 Medium, 🔴 Hard. Includes <strong>Attraction: the 20 best</strong> and the special-move rules (castling, en passant, stalemate, piece value, check in two).</>} />
  )
}
