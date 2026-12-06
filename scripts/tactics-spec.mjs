// Source for the Tactics course (built by scripts/build-tactics.mjs into src/tactics/course.json).
// Concept boards and all explanations are written for this site. Puzzles come from the Lichess
// puzzle database (CC0) in public/puzzles.json, picked by theme and rating.
// pick: { themes: [...], easy: n, medium: n, hard: n, prefer: [...] }

export const LEVELS = { easy: [600, 1100], medium: [1100, 1500], hard: [1500, 2000] }

export const SPEC = [
  {
    id: 'rules', title: 'Rules every player must know', icon: '♔',
    blurb: 'The special moves and ideas from Lichess Learn\'s Intermediate and Advanced lessons: castling, en passant, stalemate, piece values and check in two.',
    lessons: [
      {
        id: 'castling', title: 'Castling',
        steps: [
          { t: 'text', title: 'The special king move', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', arrows: [['e1', 'g1'], ['h1', 'f1'], ['e1', 'c1'], ['a1', 'd1']],
            body: 'Castling moves the king two squares towards a rook, and the rook jumps over to the square next to it. Kingside (O-O): king to g1, rook to f1. Queenside (O-O-O): king to c1, rook to d1.\nYou can only castle if: neither the king nor that rook has moved yet, the squares between them are empty, the king is not in check, and the king does not pass through or land on an attacked square.' },
          { t: 'find', goal: 'castle-k', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', prompt: 'Castle kingside (move the king two squares to g1).', explain: 'O-O: the king is tucked away on g1 and the rook comes to f1.' },
          { t: 'find', goal: 'castle-q', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', prompt: 'Now castle queenside (king to c1).', explain: 'O-O-O: king to c1, rook to d1 - the rook lands on the open d-file.' },
          { t: 'find', goal: 'castle-any', fen: 'r3k2r/pppppppp/b7/8/4P3/8/PPPP1PPP/R3K2R w KQkq - 0 1', prompt: 'You want to castle, but one side is not allowed here. Castle the legal way.', explain: 'The bishop on a6 attacks f1, so the king can\'t pass through it - kingside castling is illegal. Queenside is fine.' },
          { t: 'find', goal: 'castle-any', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R b KQkq - 0 1', prompt: 'Your turn with Black: castle either way.', explain: 'Black castles the same way: ...O-O puts the king on g8, ...O-O-O on c8.' },
        ],
      },
      {
        id: 'enpassant', title: 'En passant',
        steps: [
          { t: 'text', title: 'The special pawn capture', fen: '7k/8/8/3pP3/8/8/8/4K3 w - d6 0 1', arrows: [['e5', 'd6']], squares: ['d6'],
            body: 'When a pawn jumps two squares from its start and lands right next to an enemy pawn, that enemy pawn may capture it as if it had moved only one square. Here Black just played ...d7-d5, and White can take exd6 "en passant" (in passing). You may only do it on the very next move - after that the chance is gone.' },
          { t: 'find', goal: 'ep', fen: '7k/8/8/3pP3/8/8/8/4K3 w - d6 0 1', prompt: 'Black just played ...d5. Capture it en passant.', explain: 'exd6 e.p. - your pawn lands on d6 and the d5 pawn disappears.' },
          { t: 'find', goal: 'ep', fen: '4k3/8/8/8/3Pp3/8/8/7K b - d3 0 1', prompt: 'White just played d2-d4. Take it en passant with Black.', explain: '...exd3 e.p. - it works for Black too.' },
          { t: 'find', goal: 'ep', fen: '4k3/8/8/1pP5/8/8/8/4K3 w - b6 0 1', prompt: 'One more: capture en passant.', explain: 'cxb6 e.p.' },
        ],
      },
      {
        id: 'stalemate', title: 'Stalemate',
        steps: [
          { t: 'text', title: 'No legal move, but not in check', fen: 'k7/2Q5/1K6/8/8/8/8/8 b - - 0 1', squares: ['a8', 'a7', 'b8', 'b7'],
            body: 'If the side to move has no legal move and is NOT in check, it is stalemate - the game is a draw. Here Black is to move: every king move walks into check, but Black isn\'t in check now. Draw!\nWhen you\'re winning, always leave the enemy king a square until you can mate. When you\'re losing, look for a stalemate trick.' },
          { t: 'find', goal: 'stalemate', fen: 'k7/8/1K6/8/8/8/8/2Q5 w - - 0 1', prompt: 'To understand it, cause a stalemate on purpose: make a move that leaves Black with no legal move and no check.', explain: 'That\'s stalemate - a draw. In a real game you\'d play Qc8 mate instead!' },
          { t: 'find', goal: 'mate', fen: 'k7/8/1K6/8/8/8/8/2Q5 w - - 0 1', prompt: 'Now do it properly: checkmate in one.', explain: 'Qc8 is mate - same squares covered, but now with check.' },
          { t: 'find', goal: 'mate', fen: '7k/8/6K1/8/8/8/8/5R2 w - - 0 1', prompt: 'Mate in one - one rook move here is stalemate!', explain: 'Rf8 is mate. Rf7?? would take away every square without check: stalemate.' },
        ],
      },
      {
        id: 'value', title: 'Piece value',
        steps: [
          { t: 'text', title: 'What the pieces are worth', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
            body: 'Count material with these values: pawn 1, knight 3, bishop 3, rook 5, queen 9. The king is priceless - you can\'t trade it. Before every capture or trade, add it up: giving a rook (5) for a knight (3) loses 2 points; a knight and a bishop (6) for a rook and a pawn (6) is even.' },
          { t: 'find', goal: 'bestcapture', fen: '4k3/r2n2b1/8/8/3Q4/8/8/4K3 w - - 0 1', prompt: 'Your queen can take three pieces. Take the most valuable one that is safe to take.', explain: 'Qxa7 wins a whole rook for free. The knight is defended by the king, and the bishop is only worth 3.' },
          { t: 'find', goal: 'bestcapture', fen: '6k1/5ppp/2q5/8/3N4/8/5PPP/1R4K1 w - - 0 1', prompt: 'Find the most valuable free capture.', explain: 'Nxc6 takes the queen - 9 points!' },
          { t: 'find', goal: 'bestcapture', fen: 'r3k3/8/8/1n6/8/8/1R6/4K3 w - - 0 1', prompt: 'Take something - but only what is really free.', explain: 'Rxb5 wins a knight (3). Taking on a8 is impossible and the knight wasn\'t defended.' },
        ],
      },
      {
        id: 'check2', title: 'Check in two',
        steps: [
          { t: 'text', title: 'Two moves to give check', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', arrows: [['a1', 'a7'], ['a7', 'e7']],
            body: 'Like on Lichess Learn: your opponent will stand still, and you get two moves in a row. The first move must NOT give check - it prepares - and the second one must give check. It trains you to see how one move sets up the next.' },
          { t: 'two', fen: '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', prompt: 'Give check in two moves (the first move must not be a check).' },
          { t: 'two', fen: '6k1/8/8/8/8/8/8/4KB2 w - - 0 1', prompt: 'Check in two with the bishop. (Tip: a bishop can only ever check a king standing on its own colour.)' },
          { t: 'two', fen: '3k4/8/8/8/8/8/4N3/4K3 w - - 0 1', prompt: 'Check in two with the knight.' },
          { t: 'two', fen: '7k/8/8/8/8/8/8/3QK3 w - - 0 1', prompt: 'Check in two with the queen - find a quiet first move.' },
        ],
      },
    ],
  },
  {
    id: 'material', title: 'Winning material', icon: '♞',
    blurb: 'The tactics that win pieces: forks, pins, skewers, discovered attacks and double checks.',
    lessons: [
      {
        id: 'fork', title: 'The fork',
        coach: 'Look for one square where a single piece attacks two things - especially the king and something valuable.',
        steps: [
          { t: 'text', title: 'One piece, two targets', fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1', arrows: [['d5', 'c7'], ['c7', 'e8'], ['c7', 'a8']],
            body: 'A fork attacks two (or more) pieces at once. The opponent can only save one. Knights are the best forkers because their attack can\'t be blocked - here Nc7+ checks the king and hits the rook. Queens, pawns and even kings can fork too.\nHow to spot one: look at the enemy king and undefended pieces, and ask "is there one square that attacks two of them?"' },
        ],
        pick: { themes: ['fork'], easy: 3, medium: 3, hard: 2, prefer: ['middlegame'] },
      },
      {
        id: 'pin', title: 'The pin',
        coach: 'A pinned piece can\'t (or shouldn\'t) move. Attack it again, or use the fact that it isn\'t really defending.',
        steps: [
          { t: 'text', title: 'Frozen to the spot', fen: '4k3/8/2n5/1B6/8/8/8/4K3 w - - 0 1', arrows: [['b5', 'e8']], squares: ['c6'],
            body: 'A pin is an attack on a piece that has a more valuable piece behind it on the same line. Against the king the pin is absolute: the knight on c6 is not allowed to move. Against a queen or rook, moving the pinned piece loses the bigger piece.\nTwo ways to cash in: attack the pinned piece again (a pawn is ideal - it can\'t run), or notice that a pinned piece isn\'t really guarding anything.' },
        ],
        pick: { themes: ['pin'], easy: 3, medium: 3, hard: 2, prefer: ['middlegame'] },
      },
      {
        id: 'skewer', title: 'The skewer',
        coach: 'Check or attack the big piece first - when it moves, take what\'s behind it.',
        steps: [
          { t: 'text', title: 'A pin in reverse', fen: '2q5/8/8/2k5/8/8/8/6RK w - - 0 1', arrows: [['g1', 'c1'], ['c1', 'c8']],
            body: 'A skewer attacks a valuable piece with something weaker behind it on the same line. The valuable piece must move and the piece behind falls. Here Rc1+ checks the king, the king steps aside, and Rxc8 wins the queen. Skewers come from rooks, bishops and queens along open lines.' },
        ],
        pick: { themes: ['skewer'], easy: 3, medium: 2, hard: 2 },
      },
      {
        id: 'discovered', title: 'Discovered attacks and checks',
        coach: 'Which of your pieces is hiding behind another? Move the front one with a threat.',
        steps: [
          { t: 'text', title: 'Move one piece, attack with another', fen: '2q1k3/8/8/8/2B5/8/8/2R1K3 w - - 0 1', arrows: [['c4', 'b5'], ['c1', 'c8']],
            body: 'When a piece moves out of the way, the piece behind it suddenly attacks. If the piece that moves ALSO makes a threat, the opponent faces two threats at once. Here Bb5+ checks the king and uncovers the rook on the queen - after the king moves, Rxc8. A discovered CHECK is the strongest kind: the moving piece can go almost anywhere, even capture something defended.' },
        ],
        pick: { themes: ['discoveredAttack', 'discoveredCheck'], easy: 3, medium: 3, hard: 2, prefer: ['middlegame'] },
      },
      {
        id: 'doublecheck', title: 'Double check',
        coach: 'In a double check the king MUST move - nothing can block or capture both checkers.',
        steps: [
          { t: 'text', title: 'Two checks at once', fen: '4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1', arrows: [['e4', 'd6'], ['e1', 'e8']],
            body: 'A discovered check where the moving piece also gives check: Nd6+ checks with the knight AND opens the rook\'s line to e8. You can\'t block two lines or capture two pieces at once, so the king has to move - which often means mate, even if the checking pieces are hanging.' },
        ],
        pick: { themes: ['doubleCheck'], easy: 2, medium: 2, hard: 2 },
      },
    ],
  },
  {
    id: 'defenders', title: 'Overloading the defence', icon: '♝',
    blurb: 'When one enemy piece is doing an important job, take it away, chase it away, or lure it to a bad square.',
    lessons: [
      {
        id: 'removedefender', title: 'Remove the defender',
        coach: 'Find the piece that holds everything together - and capture it.',
        steps: [
          { t: 'text', title: 'Take away the guard', fen: '5rk1/5ppp/5n2/6B1/7Q/8/5PPP/6K1 w - - 0 1', arrows: [['g5', 'f6'], ['f6', 'h7']], squares: ['f6', 'h7'],
            body: 'Before you attack something, ask what defends it. The knight on f6 is the only piece guarding h7 and the king\'s cover. If you capture the defender (even giving up material to do it), what it was guarding becomes weak. "Remove the defender" often means a capture that looks like a simple trade - until you see what falls next.' },
        ],
        pick: { themes: ['capturingDefender'], easy: 2, medium: 3, hard: 2 },
      },
      {
        id: 'deflection', title: 'Deflection',
        coach: 'Which enemy piece has an important job? Give it something else to do.',
        steps: [
          { t: 'text', title: 'Lure the guard away', fen: '3q2k1/5ppp/8/8/8/8/1Q3PPP/3R2K1 w - - 0 1', arrows: [['d8', 'd1']], squares: ['d8'],
            body: 'Deflection forces a defender to leave its post - usually with a check or a capture it must answer. Here Black\'s queen is the only piece guarding the back rank (d8). Any move that drags the queen off the back rank makes Rd8 possible. Look for overloaded pieces: one defender guarding two things can\'t do both.' },
        ],
        pick: { themes: ['deflection'], easy: 3, medium: 3, hard: 2, prefer: ['middlegame'] },
      },
      {
        id: 'attraction', title: 'Attraction: the 20 best',
        coach: 'Attraction = a sacrifice that LURES an enemy piece (often the king) onto a square where it gets hit.',
        steps: [
          { t: 'text', title: 'Luring a piece to its doom', fen: 'r5rk/6pp/7N/8/8/1Q6/8/6K1 w - - 0 1', arrows: [['b3', 'g8'], ['h6', 'f7']],
            body: 'Attraction is a sacrifice that forces an enemy piece onto a particular square - where a fork, a pin or a mate is waiting. The classic: Qg8+! The rook has to take (Rxg8), and that rook now blocks its own king\'s last square: Nf7 is smothered mate.\nAsk: "If their king (or queen) stood on THAT square, would I have a knockout?" Then look for a sacrifice that drags it there. These 20 puzzles get harder as you go.' },
        ],
        pick: { themes: ['attraction'], easy: 5, medium: 8, hard: 7, prefer: ['sacrifice', 'middlegame'] },
      },
    ],
  },
  {
    id: 'king', title: 'Attacking the king', icon: '♚',
    blurb: 'Mating patterns that come up again and again.',
    lessons: [
      {
        id: 'backrank', title: 'Back-rank mates',
        coach: 'Is their king stuck behind its own pawns? Check along the back rank - and see who can block.',
        steps: [
          { t: 'text', title: 'Trapped by its own pawns', fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', arrows: [['a1', 'a8']],
            body: 'A castled king behind three unmoved pawns has no escape square. A rook or queen on the back rank is mate - Ra8# here. Often you first have to deflect or remove the piece guarding the back rank. In your own games, give your king "luft" (a pawn move like h3) before it becomes a problem.' },
        ],
        pick: { themes: ['backRankMate'], easy: 3, medium: 3, hard: 2 },
      },
      {
        id: 'mating', title: 'Mating attacks',
        coach: 'Checks first - especially sacrifices. Where can the king go after each one?',
        steps: [
          { t: 'text', title: 'Checks, captures, threats', fen: null,
            body: 'When the enemy king is exposed, look at every check first - including ones that sacrifice material. For each check ask: where can the king go, and can I check it again there? Mate in two and three is mostly about forcing moves: checks that leave the king fewer and fewer squares.' },
        ],
        pick: { themes: ['mateIn2', 'mateIn3', 'smotheredMate'], easy: 3, medium: 3, hard: 2, prefer: ['middlegame'] },
      },
    ],
  },
  {
    id: 'subtle', title: 'Subtle tactics', icon: '♜',
    blurb: 'The less obvious ideas that separate good players from great ones.',
    lessons: [
      {
        id: 'trapped', title: 'Hanging and trapped pieces',
        coach: 'Is anything of theirs undefended? Is any piece of theirs short of squares?',
        steps: [
          { t: 'text', title: 'Count, then trap', fen: 'r3k3/Bp6/8/8/8/8/8/4K3 b - - 0 1', arrows: [['b7', 'b6']], squares: ['a7'],
            body: 'Before every move, check two things: is anything of mine hanging, and is anything of theirs? A piece with no safe squares can be trapped: here the white bishop grabbed a7, and ...b6 shuts it in - the rook wins it next. Bishops and knights on the edge are the usual victims.' },
        ],
        pick: { themes: ['hangingPiece', 'trappedPiece'], easy: 3, medium: 3, hard: 2, prefer: ['middlegame'] },
      },
      {
        id: 'intermezzo', title: 'The in-between move',
        coach: 'Before you recapture automatically - is there a check or a bigger threat first?',
        steps: [
          { t: 'text', title: 'Zwischenzug', fen: null,
            body: 'An in-between move (zwischenzug) is an unexpected move played instead of the "obvious" reply - usually instead of recapturing. A check or a bigger threat first, and THEN you take back. Your opponent\'s whole calculation was based on you recapturing straight away.' },
        ],
        pick: { themes: ['intermezzo'], easy: 2, medium: 3, hard: 2 },
      },
      {
        id: 'clearance', title: 'Clearance, interference and x-rays',
        coach: 'Is one of your own pieces in the way? Can you cut their defenders off from each other?',
        steps: [
          { t: 'text', title: 'Lines and squares', fen: null,
            body: 'Clearance: move (or sacrifice) your own piece to open a line or free a square for another piece. Interference: put a piece between an enemy defender and what it defends, cutting the connection. X-ray: a piece attacks through another piece - e.g. a rook "sees" through the enemy rook in front of it to the square behind.' },
        ],
        pick: { themes: ['clearance', 'interference', 'xRayAttack'], easy: 2, medium: 3, hard: 2 },
      },
    ],
  },
  {
    id: 'test', title: 'Test yourself', icon: '🏆',
    blurb: 'Mixed tactics - no theme given, just like in a real game.',
    lessons: [
      {
        id: 'mixed', title: 'Mixed tactics test',
        coach: 'No hint this time: checks, captures, threats - in that order.',
        steps: [
          { t: 'text', title: 'Like a real game', fen: null, body: 'In a game nobody tells you which tactic is there. These ten puzzles mix every theme from the course. Before each move: what are ALL their checks, captures and threats - and all of yours?' },
        ],
        pick: { themes: ['fork', 'pin', 'skewer', 'discoveredAttack', 'deflection', 'attraction', 'backRankMate', 'hangingPiece', 'intermezzo', 'mateIn2', 'kingsideAttack'], easy: 3, medium: 4, hard: 3, prefer: ['middlegame'] },
      },
    ],
  },
]
