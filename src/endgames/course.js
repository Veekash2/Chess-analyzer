// The endgame course. Each lesson is a list of steps:
//   text  - an explanation with a board (fen, optional arrows and highlighted squares)
//   find  - find ONE move that keeps the result (goal 'win' / 'draw'), mates ('mate'), or is the
//           most efficient ('best'). The accepted moves come from Stockfish:
//           scripts/check-endgames.mjs -> src/endgames/solutions.json
//   play  - play the position out against Stockfish. goal: 'mate' (checkmate it), 'promote'
//           (queen the pawn and keep the win), 'win' (mate, or reduce to a bare king), or 'draw'
//           (hold it for `moves` of your moves, or reach a draw). Throwing the result away stops
//           the game so you can try again.
// Every step needs a unique id (progress and solutions are keyed by it).

import PAWN_PUZZLES from './pawnPuzzles.json'

export const ENDGAME_COURSE = [
  {
    id: 'mates', title: 'Basic checkmates', icon: '♛',
    blurb: 'If you win the opponent\'s last pieces you still have to mate. These three must be automatic.',
    lessons: [
      {
        id: 'kq', title: 'Queen and king vs king',
        steps: [
          { id: 'kq-1', t: 'text', title: 'The plan in three stages', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1',
            body: 'The queen can\'t mate alone - your king has to help.\n1. SHRINK THE BOX: put the queen a knight\'s move away from the enemy king. Every time the king moves, follow it with the queen (again a knight\'s move away). The box gets smaller each move.\n2. When the king is stuck on the edge (only two squares to shuffle between), STOP moving the queen and walk your king up.\n3. MATE on the edge: the queen gives check on the edge while your king covers the escape squares (or protects the queen).' },
          { id: 'kq-2', t: 'text', title: 'The one big danger: stalemate', fen: 'k7/8/1Q6/8/8/8/8/6K1 b - - 0 1', squares: ['a7', 'b7', 'b8'],
            body: 'Black to move - and Black has NO legal move but is not in check. That is stalemate, and the game is a draw. This throws away more queen endings than anything else. When the king is in the corner, always count: does it still have a square? If not, you must give check now.' },
          { id: 'kq-3', t: 'find', goal: 'mate', side: 'w', fen: 'k7/8/1K6/8/8/8/8/2Q5 w - - 0 1', prompt: 'Mate in one.',
            explain: 'The queen checks along the 8th rank and your king covers a7 and b7 - mate.' },
          { id: 'kq-4', t: 'find', goal: 'mate', side: 'w', fen: 'k7/8/2K5/8/8/8/1Q6/8 w - - 0 1', prompt: 'Mate in one - careful, one natural queen move here is stalemate!',
            explain: 'Qb7 is mate because your king protects the queen. Qb6?? would be stalemate - always check the king has a square or is in check.' },
          { id: 'kq-5', t: 'play', goal: 'mate', side: 'w', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', moves: 30, prompt: 'Checkmate the king. Box it in with the queen, bring your king, and don\'t stalemate!',
            tips: ['Keep the queen a knight\'s move away from the enemy king.', 'Once it\'s on the edge, move your KING, not the queen.', 'Before every queen move: does Black still have a legal move?'] },
        ],
      },
      {
        id: 'kr', title: 'Rook and king vs king',
        steps: [
          { id: 'kr-1', t: 'text', title: 'The rook builds a fence', fen: '8/8/8/3k4/R7/8/8/4K3 w - - 0 1', arrows: [['a4', 'h4']],
            body: 'The rook cuts the enemy king off: here it can\'t cross the 4th rank. You shrink that fence one rank at a time, but the rook can\'t do it alone - your king must come up to support it, because the enemy king will attack the rook. If it does, move the rook to the far side of the board along the same rank.' },
          { id: 'kr-2', t: 'text', title: 'How the mate happens', fen: '3k4/8/3K4/8/8/8/8/R7 w - - 0 1', arrows: [['a1', 'a8']],
            body: 'The kings face each other with one square between them (the "opposition"). Now a rook check along the edge is mate: Ra8#. If the kings are NOT facing each other, make a waiting rook move along the fence - the enemy king has to step back into the opposition, and then you check.' },
          { id: 'kr-3', t: 'find', goal: 'mate', side: 'w', fen: '4k3/R7/4K3/8/8/8/8/8 w - - 0 1', prompt: 'Mate in one.',
            explain: 'Ra8# - the kings face each other, so the black king can\'t escape to d7, e7 or f7.' },
          { id: 'kr-4', t: 'text', title: 'When the kings aren\'t facing', fen: '3k4/7R/4K3/8/8/8/8/8 w - - 0 1', arrows: [['e6', 'd6']],
            body: 'Here a check would just let the king run. Either take the opposition yourself (Kd6 - then ...Kc8 or ...Ke8 is met by Rh8 mate), or make a waiting rook move along the 7th rank so the black king has to step in front of yours. Both force mate in a couple of moves; checking too early only lets the king escape.' },
          { id: 'kr-5', t: 'play', goal: 'mate', side: 'w', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', moves: 40, prompt: 'Checkmate with king and rook.',
            tips: ['Use the rook to cut the king off along a rank or file.', 'Bring your king up next to the rook so it can\'t be attacked.', 'Check only when the kings face each other; otherwise make a waiting move with the rook.'] },
        ],
      },
      {
        id: 'rr', title: 'Two rooks: the ladder',
        steps: [
          { id: 'rr-1', t: 'text', title: 'The rolling ladder', fen: '8/8/8/3k4/8/8/R7/1R4K1 w - - 0 1', arrows: [['a2', 'a5'], ['b1', 'b6']],
            body: 'Two rooks mate on their own: one rook guards a rank, the other checks on the next rank, then they take turns - like climbing a ladder - until the king is pushed onto the edge. If the king walks towards a rook, move that rook to the far side of the same rank.' },
          { id: 'rr-2', t: 'find', goal: 'mate', side: 'w', fen: '6k1/R7/1R6/8/8/8/8/K7 w - - 0 1', prompt: 'Mate in one.', explain: 'Rb8# - the rook on a7 guards the 7th rank, the other mates on the 8th.' },
          { id: 'rr-3', t: 'play', goal: 'mate', side: 'w', fen: '8/8/4k3/8/8/8/8/RR4K1 w - - 0 1', moves: 15, prompt: 'Mate with the two rooks - no king needed.',
            tips: ['One rook cuts off a rank, the other checks one rank further.', 'If the king attacks a rook, move it to the opposite side of the board on the same rank.'] },
        ],
      },
    ],
  },
  {
    id: 'pawns', title: 'King and pawn endings', icon: '♙',
    blurb: 'Every endgame can turn into one of these. Learn the square, the opposition and key squares and you\'ll know when a pawn queens.',
    lessons: [
      {
        id: 'square', title: 'The rule of the square',
        steps: [
          { id: 'sq-1', t: 'text', title: 'Can the king catch the pawn?', fen: '7k/8/8/p7/8/8/5K2/8 w - - 0 1',
            squares: ['a1', 'b1', 'c1', 'd1', 'e1', 'a2', 'b2', 'c2', 'd2', 'e2', 'a3', 'b3', 'c3', 'd3', 'e3', 'a4', 'b4', 'c4', 'd4', 'e4', 'a5', 'b5', 'c5', 'd5', 'e5'],
            body: 'Draw a square from the pawn to its queening square (here a5-a1, so the square is a1-e5). If the defending king can step INSIDE the square, it catches the pawn - no counting needed. Two details: if it\'s the pawn\'s turn, shrink the square by one rank; and a pawn on its starting rank can jump two squares, so draw the square from one rank further on.' },
          { id: 'sq-2', t: 'find', goal: 'draw', side: 'w', fen: '7k/8/8/p7/8/8/5K2/8 w - - 0 1', prompt: 'Your king is just outside the square. Step in and save the game.',
            explain: 'Any move into the square (the e-file) catches the pawn in time. Kf3?? or Kg3?? and the pawn runs.' },
          { id: 'sq-3', t: 'play', goal: 'draw', side: 'w', fen: '7k/1p6/8/8/8/8/6K1/8 w - - 0 1', moves: 12, prompt: 'Catch the b-pawn. Remember: from b7 it can jump two squares.',
            tips: ['Draw the square from b6 (the pawn can jump), so it reaches the g-file.', 'Head straight for the pawn\'s path - diagonal king moves count as one move.'] },
        ],
      },
      {
        id: 'opposition', title: 'The opposition',
        steps: [
          { id: 'op-1', t: 'text', title: 'Kings face to face', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', squares: ['e6', 'e8'],
            body: 'When two kings stand on the same file (or rank) with one square between them, they block each other. The side that does NOT have to move "has the opposition": the other king must step aside and let it through. In king and pawn endings this single idea decides most games.' },
          { id: 'op-2', t: 'find', goal: 'win', side: 'w', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', prompt: 'King on the 6th in front of its pawn. Find a winning move.',
            explain: 'Step to the side. The black king must give way, and your pawn walks up. With your king on the 6th rank in front of the pawn, it is always a win (except with a rook pawn).' },
          { id: 'op-3', t: 'find', goal: 'draw', side: 'b', fen: '8/4k3/8/3K4/4P3/8/8/8 b - - 0 1', prompt: 'You\'re defending. Take the opposition to hold the draw.',
            explain: '...Kd7 faces the white king. It can\'t get in front of its pawn, and the game is a draw.' },
          { id: 'op-4', t: 'play', goal: 'promote', side: 'w', fen: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', moves: 25, prompt: 'Win this: walk your king in front of the pawn and queen it.',
            tips: ['King first, pawn later - get your king in front of the pawn.', 'Your spare pawn moves are tempo moves: use one to win the opposition.', 'King on the 6th rank in front of the pawn = win.'] },
          { id: 'op-5', t: 'play', goal: 'draw', side: 'b', fen: '4k3/8/8/8/4P3/4K3/8/8 b - - 0 1', moves: 15, prompt: 'Defend with Black. Stay in front of the pawn and keep the opposition.',
            tips: ['Keep your king directly in front of the pawn.', 'When the white king comes to the 5th, face it on the 7th (opposition).', 'If you\'re pushed to the back rank, go straight back - not to the side.'] },
        ],
      },
      {
        id: 'keysq', title: 'Key squares',
        steps: [
          { id: 'ks-1', t: 'text', title: 'Where your king needs to be', fen: '8/8/8/8/4P3/3K4/8/7k w - - 0 1', squares: ['d6', 'e6', 'f6'],
            body: 'For a pawn on the 2nd-4th rank, the key squares are the three squares TWO ranks in front of it (e4 pawn: d6, e6, f6). If your king reaches any key square, the pawn queens whatever the defence. So in a pawn ending, don\'t push the pawn - race your king to a key square.' },
          { id: 'ks-2', t: 'find', goal: 'win', side: 'w', fen: '8/8/4k3/8/8/4K3/4P3/8 w - - 0 1', prompt: 'Find the winning plan: which move starts it?',
            explain: 'Head for the key squares in front of the pawn (d4/e4/f4 first, aiming at the 5th rank) and keep the pawn back as a spare tempo.' },
          { id: 'ks-3', t: 'play', goal: 'promote', side: 'w', fen: '8/8/4k3/8/8/4K3/4P3/8 w - - 0 1', moves: 25, prompt: 'Now win it all the way: reach a key square, then queen.',
            tips: ['The key squares for the e2 pawn are on the 4th rank: d4, e4, f4.', 'Use a pawn move (e3) as a waiting move to win the opposition.'] },
        ],
      },
      {
        id: 'rookpawn', title: 'The rook pawn and the outside passer',
        steps: [
          { id: 'rp-1', t: 'text', title: 'The rook pawn is special', fen: '7k/8/6KP/8/8/8/8/8 b - - 0 1', squares: ['h8'],
            body: 'With an a- or h-pawn, the defender just needs to reach the corner in front of the pawn. The attacking king can\'t get in front, and pushing the pawn gives stalemate. A king and rook pawn against a king in the corner is a draw.' },
          { id: 'rp-2', t: 'play', goal: 'draw', side: 'b', fen: '8/5k2/8/8/7P/8/6K1/8 b - - 0 1', moves: 15, prompt: 'Defend: get to the corner and stay there.',
            tips: ['Run to h8 (g8/h8/g7 are your squares).', 'Once you\'re there, shuffle between h8 and g8 - you can\'t be driven out.'] },
          { id: 'rp-3', t: 'text', title: 'The outside passed pawn', fen: '8/5kpp/8/8/P7/8/5KPP/8 w - - 0 1', arrows: [['a4', 'a8']],
            body: 'A passed pawn far away from the other pawns is a huge weapon. Push it: the enemy king has to run over to stop it, and while it\'s busy, your king walks over to the other side and eats the pawns there.' },
          { id: 'rp-4', t: 'play', goal: 'win', side: 'w', fen: '8/5kpp/8/8/P7/8/5KPP/8 w - - 0 1', moves: 40, prompt: 'Use the outside passed pawn to win.',
            tips: ['Push the a-pawn to drag the black king away.', 'Then march your king to the kingside pawns.', 'Don\'t rush the kingside pawns - your king does the work.'] },
        ],
      },
      {
        id: 'breakthrough', title: 'The pawn breakthrough',
        steps: [
          { id: 'bt-1', t: 'text', title: 'Three against three', fen: '6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1', arrows: [['b5', 'b6']],
            body: 'When pawns face each other and the kings are far away, a sacrifice can force a pawn through. The trick: push the MIDDLE pawn. Whatever Black takes with, one of your other pawns becomes a passed pawn that runs to queen.' },
          { id: 'bt-2', t: 'find', goal: 'win', side: 'w', fen: '6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1', prompt: 'Break through and make a queen.',
            explain: 'b6! After ...axb6 c6! bxc6 a6, or ...cxb6 a6! bxa6 c6 - a pawn always gets through.' },
          { id: 'bt-3', t: 'play', goal: 'promote', side: 'w', fen: '6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1', moves: 8, prompt: 'Play the breakthrough to the end.', tips: ['b6 first.', 'Then sacrifice again so the third pawn runs.'] },
        ],
      },
    ],
  },
  {
    id: 'pawnstudy', title: 'Pawn endgames you need to know', icon: '♟',
    blurb: 'The six ideas behind almost every pawn ending - the square, the wandering square, shouldering, opposition, triangulation and self-stalemate - each with puzzles from easy to hard.',
    lessons: [
      {
        id: 'ps-square', title: 'Rule of the square: both sides',
        steps: [
          { id: 'pss-1', t: 'text', title: 'Use the square to attack, too', fen: '8/6k1/8/8/8/8/P7/5K2 w - - 0 1', arrows: [['a2', 'a4']],
            body: 'The square tells the defender whether he can catch a pawn - and it tells YOU whether pushing your pawn wins the race. A pawn on its starting square can jump two, so its square is drawn from one rank further up. Here, pushing two squares puts the pawn out of the black king\'s reach.' },
          { id: 'pss-2', t: 'find', level: 'easy', goal: 'win', side: 'w', fen: '8/6k1/8/8/8/8/P7/5K2 w - - 0 1', prompt: 'Win the race: which move puts your pawn out of the king\'s square?',
            explain: 'a4! The square of the a4 pawn is a4-e4-e8-a8 - the black king on g7 can\'t get in. a3? would let it in.' },
          { id: 'pss-3', t: 'find', level: 'medium', goal: 'draw', side: 'w', fen: '7k/p7/8/8/8/8/6K1/8 w - - 0 1', prompt: 'Defend: can you still catch the a-pawn? Careful - it hasn\'t moved yet.',
            explain: 'The a7 pawn can jump to a5, so draw its square from a6 (a6-f6-f1-a1). Only Kf1, Kf2 or Kf3 step into it.' },
        ],
      },
      {
        id: 'ps-wander', title: 'The wandering square',
        steps: [
          { id: 'psw-1', t: 'text', title: 'Two pawns that guard each other', fen: '8/2k5/8/3P4/1P6/8/8/6K1 w - - 0 1', squares: ['b4', 'd5'],
            body: 'Two passed pawns a little apart can hold off a lone king without help: if the king takes one, the other is outside its square and runs to queen. The king has to stay inside both pawns\' squares at once - a square that "wanders" as the pawns advance. Push the right pawn and the king can\'t keep up with both.' },
          { id: 'psw-2', t: 'find', level: 'easy', goal: 'win', side: 'w', fen: '8/2k5/8/3P4/1P6/8/8/6K1 w - - 0 1', prompt: 'Your king is far away. Which pawn move wins on its own?',
            explain: 'b5! Now if the king takes d5, the b-pawn is out of its square; if it goes after b5, d5 runs. The pawns protect each other.' },
          { id: 'psw-3', t: 'find', level: 'medium', goal: 'win', side: 'w', fen: '8/8/3k4/8/2P1P3/8/8/7K w - - 0 1', prompt: 'Don\'t rush! Find a move that keeps the win.',
            explain: 'The pawns hold themselves for now - bring your king (Kg1/Kg2/Kh2). c5+? lets the king catch them.' },
          { id: 'psw-4', t: 'find', level: 'medium', goal: 'draw', side: 'b', fen: '8/8/8/4k3/2P2P2/8/8/K7 b - - 0 1', prompt: 'You\'re the king. Which pawn can you take without the other one running away?',
            explain: '...Kxf4! You stay inside the c-pawn\'s square, so you can catch it next.' },
        ],
      },
      {
        id: 'ps-shoulder', title: 'Shouldering and king races',
        steps: [
          { id: 'pssh-1', t: 'text', title: 'Use your king as a wall', fen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1', arrows: [['h8', 'g7'], ['g7', 'f6'], ['f6', 'e5']],
            body: 'Kings fight each other too. "Shouldering" means walking your king so that it blocks the enemy king\'s path - like a body check. And a king moving diagonally can chase two goals at once: in Réti\'s famous study (1921), the white king looks hopelessly far from both pawns, but by walking down the diagonal it heads for the h-pawn AND for its own c-pawn at the same time.' },
          { id: 'pssh-2', t: 'find', level: 'hard', goal: 'draw', side: 'w', fen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1', prompt: 'Réti\'s study: both pawns look lost. Find the only drawing move.',
            explain: 'Kg7! Down the diagonal: if Black runs the h-pawn, your king reaches its square; if Black takes the c-pawn, you catch the h-pawn. Two goals with one king.' },
          { id: 'pssh-3', t: 'find', level: 'easy', goal: 'win', side: 'w', fen: '8/8/8/3p4/3P4/4K3/8/4k3 w - - 0 1', prompt: 'King race: both kings want the other\'s pawn. Only one route wins - find it.',
            explain: 'Kf4! Heading for e5 to win d5, while staying in the way of the black king.' },
          { id: 'pssh-4', t: 'find', level: 'medium', goal: 'win', side: 'w', fen: '8/8/8/1p6/1P6/2K5/8/2k5 w - - 0 1', prompt: 'Only one king move wins. Which way do you go?',
            explain: 'Kd4! towards c5 and the b5 pawn. Kb3? or Kd3? and the race fails.' },
          { id: 'pssh-5', t: 'find', level: 'medium', goal: 'win', side: 'w', fen: '8/8/3p1K2/3P4/5k2/8/8/8 w - - 0 1', prompt: 'Race to the pawns - find the only winning king move.',
            explain: 'Ke6! straight at d6, and the black king is one tempo short.' },
          { id: 'pssh-6', t: 'find', level: 'hard', goal: 'win', side: 'w', fen: '8/2k5/3p4/K2P4/8/8/8/8 w - - 0 1', prompt: 'Only one move wins here - and it isn\'t the obvious one.',
            explain: 'Ka6! The only winning route: towards b7, taking key squares away from the black king.' },
        ],
      },
      {
        id: 'ps-opposition', title: 'Opposition puzzles',
        steps: [
          { id: 'pso-1', t: 'text', title: 'Distant opposition', fen: '3k4/8/8/8/8/8/3P4/3K4 w - - 0 1', squares: ['d1', 'd8'],
            body: 'The opposition also works at a distance: kings on the same file with an odd number of squares between them. Whoever has to move must give way. With a pawn far back, your king goes first - in front of the pawn - and the pawn moves only when you need a spare tempo.' },
          { id: 'pso-2', t: 'find', level: 'easy', goal: 'win', side: 'w', fen: '3k4/8/8/8/8/8/3P4/3K4 w - - 0 1', prompt: 'King or pawn first? Find a winning move.',
            explain: 'King first: Kc2 or Ke2, walking up in front of the pawn. Pushing the pawn now only draws.' },
          { id: 'pso-3', t: 'find', level: 'medium', goal: 'win', side: 'w', fen: '8/8/8/8/2p2K2/2P5/5k2/8 w - - 0 1', prompt: 'Both pawns are blocked. Find the only winning king move.',
            explain: 'Ke4! Towards d4 and the c4 pawn, while keeping the black king out.' },
          { id: 'pso-4', t: 'find', level: 'hard', goal: 'win', side: 'w', fen: '8/8/8/1p2K3/1P6/4k3/8/8 w - - 0 1', prompt: 'Only one move wins.',
            explain: 'Kd5! Heading for c5 to win b5 - one tempo ahead of the black king.' },
        ],
      },
      {
        id: 'ps-triangle', title: 'Triangulation',
        steps: [
          { id: 'pst-1', t: 'text', title: 'Losing a move on purpose', fen: null,
            body: 'Sometimes you reach the perfect position - but it\'s YOUR move, and any move spoils it. If it were the opponent\'s move, they\'d have to give way (zugzwang). Pawns can\'t help (they\'re blocked), so you use the king: walk it around a small triangle of three squares and come back to the same square. The opponent\'s king has only two squares to shuffle between, so after your three moves it\'s the same position - with THEM to move.' },
          { id: 'pst-2', t: 'text', title: 'How to spot it', fen: null,
            body: '1) You\'ve found a position where you\'d win if it were their move. 2) Your pawns can\'t make a waiting move. 3) Your king has room to make a triangle near the key squares, while their king is stuck between two squares (it must stay near its weak pawn). Then: three king moves around the triangle, and you\'ve passed the move to them.' },
        ],
      },
      {
        id: 'ps-stalemate', title: 'Self-stalemate',
        steps: [
          { id: 'pss2-1', t: 'text', title: 'Saving a lost ending', fen: '5k2/8/5PK1/8/8/8/8/8 b - - 0 1', squares: ['f8', 'g8'],
            body: 'When you\'re losing, stalemate is your friend. Run your king into the corner or in front of the pawn, so that the attacker can only make progress by taking away your last square - which is stalemate. With extra pieces, look for a "desperado": a piece that keeps checking or offering itself, because taking it leaves your king with no moves.' },
          { id: 'pss2-2', t: 'find', level: 'easy', goal: 'draw', side: 'b', fen: '5k2/8/5PK1/8/8/8/8/8 b - - 0 1', prompt: 'Where does your king go to save the draw?',
            explain: '...Kg8! In front of the pawn and next to the corner. After f7+ Kf8 White must give stalemate or let the pawn go.' },
          { id: 'pss2-3', t: 'find', level: 'hard', goal: 'draw', side: 'b', fen: '7k/5Q2/5K2/8/8/8/8/6r1 b - - 0 1', prompt: 'A whole queen down - but your king has no moves. Find the draw.',
            explain: '...Rg6+! (or ...Rf1+). The desperado rook: if it\'s taken, it\'s stalemate; if not, it keeps checking.' },
        ],
      },
      {
        id: 'ps-puzzles', title: 'Pawn endgame puzzles',
        steps: [
          { id: 'psp-1', t: 'text', title: 'Real games', fen: null,
            body: 'Nine pawn endgames from real games, from easy to hard. Use everything from this chapter: count the race, find the square, take the opposition - and watch for stalemate.' },
          ...PAWN_PUZZLES,
        ],
      },
    ],
  },
  {
    id: 'queenpawn', title: 'Queen vs pawn', icon: '♕',
    blurb: 'You queened first - but their pawn is on the 7th. Here\'s how to win it, and when you can\'t.',
    lessons: [
      {
        id: 'qvp', title: 'Stopping a pawn on the 7th',
        steps: [
          { id: 'qp-1', t: 'text', title: 'Check, check, block', fen: 'Q6K/8/8/8/8/8/3pk3/8 w - - 0 1',
            body: 'Against a centre or knight pawn on the 7th, the queen wins: use checks (and pins) to force the enemy king IN FRONT of its own pawn. That blocks the pawn for one move - and you use that move to bring your king one step closer. Repeat until your king arrives and wins the pawn.\nWith a bishop or rook pawn it\'s usually a draw: the king hides in the corner and taking the pawn would be stalemate.' },
          { id: 'qp-2', t: 'play', goal: 'win', side: 'w', fen: 'Q6K/8/8/8/8/8/3pk3/8 w - - 0 1', moves: 30, prompt: 'Win the pawn (and then the game).',
            tips: ['Check or pin until the king has to stand on d1, in front of its pawn.', 'Then make one king move closer.', 'Never let the pawn queen with the king protecting it.'] },
        ],
      },
    ],
  },
  {
    id: 'rooks', title: 'Rook endgames', icon: '♜',
    blurb: 'The most common endgame of all. Two positions - Lucena and Philidor - tell you how to win and how to draw.',
    lessons: [
      {
        id: 'lucena', title: 'Lucena: building a bridge',
        steps: [
          { id: 'lu-1', t: 'text', title: 'The winning position', fen: '3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 0 1', arrows: [['e1', 'e4']],
            body: 'Your pawn is on the 7th, your king is in front of it, and the enemy king is cut off. The problem: your king can\'t come out, because the black rook checks it from the side. The solution is to build a "bridge": put your rook on the 4th rank, walk your king out, and when the checks come, block them with the rook.' },
          { id: 'lu-2', t: 'find', goal: 'win', side: 'w', hint: 'Re4', fen: '3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 0 1', prompt: 'Your king can\'t get out yet (e7 is covered). Find a move that keeps the win - the textbook plan starts with the rook.',
            explain: 'Re4! (or first Rf1+ to push the black king further away). Next the king walks out, and the rook blocks the checks on the 4th rank - the bridge.' },
          { id: 'lu-3', t: 'play', goal: 'promote', side: 'w', fen: '3K4/3P1k2/8/8/8/8/2r5/4R3 w - - 0 1', moves: 20, prompt: 'Win the Lucena position.',
            tips: ['Rook to the 4th rank (Re4).', 'King out: Ke7, then towards the rook when the checks start.', 'Block the last check with the rook on d4/e4 - the bridge.'] },
        ],
      },
      {
        id: 'philidor', title: 'Philidor: the drawing wall',
        steps: [
          { id: 'ph-1', t: 'text', title: 'The defence everyone should know', fen: '4k3/8/8/3PK3/8/8/7R/r7 b - - 0 1', arrows: [['a1', 'a6']],
            body: 'Your king is in front of the pawn. Put your rook on your 3rd rank (the 6th, seen from White): the white king can\'t step up to it. If the pawn advances to that rank to make room for its king, your rook swings to the back rank and checks from behind - the king has nowhere to hide.' },
          { id: 'ph-3', t: 'play', goal: 'draw', side: 'b', fen: '4k3/8/8/3PK3/8/8/7R/r7 b - - 0 1', moves: 15, prompt: 'Hold the draw with the Philidor defence.',
            tips: ['Rook on the 6th rank until the pawn arrives there.', 'When the pawn reaches the 6th: rook to the 1st rank, then check from behind.', 'Keep your king in front of the pawn.'] },
        ],
      },
      {
        id: 'rookrules', title: 'Rook endgame rules of thumb',
        steps: [
          { id: 'rr-r1', t: 'text', title: 'Rooks belong behind passed pawns', fen: '8/8/8/P7/8/5k2/8/R5Kr w - - 0 1', arrows: [['a1', 'a5']],
            body: 'Put your rook BEHIND a passed pawn - yours or theirs. Behind your own pawn, the rook gets stronger with every step the pawn takes. Behind the enemy pawn, it stops the pawn and stays active. In front of a pawn a rook is passive.' },
          { id: 'rr-r2', t: 'text', title: 'An active rook is worth a pawn', fen: '6k1/5ppp/8/8/8/8/r4PPP/1R4K1 w - - 0 1', squares: ['a2'],
            body: 'A rook attacking pawns from the 7th rank, or cutting off the enemy king, is often worth more than a pawn. When defending, don\'t tie your rook to passively guarding a pawn - counter-attack instead.' },
          { id: 'rr-r3', t: 'text', title: 'Cut the king off', fen: '8/8/8/8/2k5/8/4PK2/3R3r w - - 0 1', arrows: [['d1', 'd8']],
            body: 'With rook and pawn against rook, use your rook to cut the defending king off from your pawn along a file. The more files it\'s cut off, the easier the win.' },
        ],
      },
    ],
  },
  {
    id: 'minor', title: 'Bishops and knights', icon: '♝',
    blurb: 'Why some endings a piece up are still draws, and why some a pawn down are easy to hold.',
    lessons: [
      {
        id: 'wrongbishop', title: 'The wrong bishop',
        steps: [
          { id: 'wb-1', t: 'text', title: 'Rook pawn + wrong-coloured bishop', fen: '7k/8/6K1/7P/8/8/8/5B2 w - - 0 1', squares: ['h8'],
            body: 'The h-pawn queens on h8, a dark square. A light-squared bishop can never control h8, so if the defending king reaches the corner, it can\'t be driven out - a draw, a whole bishop up. With the right bishop (one that controls the queening square) it\'s a win.' },
          { id: 'wb-2', t: 'play', goal: 'draw', side: 'b', fen: '8/8/4k3/8/7P/8/5K2/5B2 b - - 0 1', moves: 15, prompt: 'You\'re a bishop and pawn down. Get to the corner and draw.',
            tips: ['Run for h8: Kf7-g8-h8.', 'Once you\'re there, shuffle between h8 and g8.'] },
        ],
      },
      {
        id: 'ocb', title: 'Opposite-coloured bishops',
        steps: [
          { id: 'oc-1', t: 'text', title: 'The great drawing weapon', fen: '8/8/4kb2/8/3PK3/2P5/2B5/8 w - - 0 1',
            body: 'When each side has one bishop and they move on different colours, the defender can often draw even two pawns down: put the bishop on a diagonal that stops the pawns and the king on the other colour in front of them. The attacker\'s bishop can never challenge yours.' },
          { id: 'oc-2', t: 'play', goal: 'draw', side: 'b', fen: '8/8/4kb2/8/3PK3/2P5/2B5/8 b - - 0 1', moves: 15, prompt: 'Two pawns down - hold the draw with your bishop and king.',
            tips: ['Keep your king on the light squares in front of the pawns.', 'Your bishop guards d4/e5 - keep it on the long diagonal.'] },
        ],
      },
    ],
  },
  {
    id: 'principles', title: 'Endgame principles', icon: '♔',
    blurb: 'The rules strong players follow without thinking.',
    lessons: [
      {
        id: 'rules', title: 'Ten rules for every endgame',
        steps: [
          { id: 'pr-1', t: 'text', title: '1. Activate your king', fen: '8/p4pk1/6p1/8/8/6P1/P4PK1/8 w - - 0 1', arrows: [['g2', 'f3'], ['f3', 'e4']],
            body: 'With the queens off, the king is a strong fighting piece. Bring it to the centre - it supports your pawns and attacks theirs. The side with the more active king usually wins.' },
          { id: 'pr-2', t: 'text', title: '2. Passed pawns must be pushed', fen: null,
            body: 'A passed pawn ties down the enemy pieces. Push it (with support) - every step forward makes it more dangerous.' },
          { id: 'pr-3', t: 'text', title: '3. When you\'re ahead, trade pieces - not pawns', fen: null,
            body: 'A piece up? Swap the other pieces off: the fewer pieces, the bigger your advantage. Keep the pawns, because without pawns you may not be able to mate (a lone knight or bishop can\'t).' },
          { id: 'pr-4', t: 'text', title: '4. When you\'re behind, trade pawns - not pieces', fen: null,
            body: 'Defending? Swap pawns. Many endings with all pawns gone are draws (rook vs rook + bishop, a piece up with no pawns...).' },
          { id: 'pr-5', t: 'text', title: '5. Rooks behind passed pawns, and active', fen: null,
            body: 'Your rook behind your passed pawn, or behind theirs. Active rooks beat passive rooks.' },
          { id: 'pr-6', t: 'text', title: '6. Don\'t rush', fen: null,
            body: 'In the endgame there\'s usually no hurry. Improve your king and pieces first, then make the decisive move. "Do not hurry" is a famous endgame rule.' },
          { id: 'pr-7', t: 'text', title: '7. Count before a pawn race', fen: null,
            body: 'Before you go for a race, count how many moves each pawn needs to queen - and whether the new queen will give check or be taken straight away.' },
          { id: 'pr-8', t: 'text', title: '8. Know the drawn endings', fen: null,
            body: 'Rook pawn with the defender in the corner, wrong-coloured bishop, opposite-coloured bishops, the Philidor position, knight against bishop with few pawns: when you\'re worse, aim for one of these.' },
          { id: 'pr-9', t: 'text', title: '9. Watch for stalemate', fen: null,
            body: 'When the defender has only a king (and maybe blocked pawns), check every move: does the king still have a legal move? Stalemate is a draw.' },
          { id: 'pr-10', t: 'text', title: '10. Two weaknesses', fen: null,
            body: 'One weakness can usually be defended. Create a second one on the other side of the board, and the defender can\'t cover both.' },
        ],
      },
    ],
  },
]

export const allSteps = () => ENDGAME_COURSE.flatMap((c) => c.lessons.flatMap((l) => l.steps.map((s) => ({ ...s, chapter: c.id, lesson: l.id }))))
