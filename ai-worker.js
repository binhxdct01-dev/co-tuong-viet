const PIECE_VALUE = {
  K: 10000,
  R: 900,
  C: 450,
  H: 400,
  E: 200,
  A: 200,
  P: 100
};

// Bảng thưởng vị trí theo góc nhìn quân Đỏ (r=0 trên cùng, r=9 dưới cùng)
const PST_RED = {
  P: [
    [9, 9, 9, 11, 13, 11, 9, 9, 9],
    [19, 24, 34, 42, 44, 42, 34, 24, 19],
    [19, 24, 32, 37, 37, 37, 32, 24, 19],
    [18, 22, 26, 30, 32, 30, 26, 22, 18],
    [16, 20, 24, 28, 30, 28, 24, 20, 16],
    [4, 0, 8, 0, 12, 0, 8, 0, 4],
    [2, 0, 4, 0, 8, 0, 4, 0, 2],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0]
  ],
  R: [
    [14, 14, 12, 18, 16, 18, 12, 14, 14],
    [16, 20, 18, 24, 26, 24, 18, 20, 16],
    [12, 12, 12, 18, 18, 18, 12, 12, 12],
    [12, 18, 16, 22, 22, 22, 16, 18, 12],
    [12, 14, 12, 18, 18, 18, 12, 14, 12],
    [12, 16, 14, 20, 20, 20, 14, 16, 12],
    [6, 10, 8, 14, 14, 14, 8, 10, 6],
    [4, 8, 6, 14, 12, 14, 6, 8, 4],
    [8, 4, 8, 16, 8, 16, 8, 4, 8],
    [-2, 10, 6, 14, 12, 14, 6, 10, -2]
  ],
  C: [
    [6, 4, 0, -10, -12, -10, 0, 4, 6],
    [2, 2, 0, -4, -14, -4, 0, 2, 2],
    [2, 2, 0, -10, -8, -10, 0, 2, 2],
    [0, 0, -2, 4, 10, 4, -2, 0, 0],
    [0, 0, 0, 2, 8, 2, 0, 0, 0],
    [-2, 0, 4, 2, 6, 2, 4, 0, -2],
    [0, 0, 2, 6, 6, 6, 2, 0, 0],
    [0, 2, 4, 6, 6, 6, 4, 2, 0],
    [4, 0, 8, 6, 10, 6, 8, 0, 4],
    [0, 2, 1, 1, 0, 1, 1, 2, 0]
  ],
  H: [
    [4, 8, 16, 12, 4, 12, 16, 8, 4],
    [4, 10, 28, 16, 8, 16, 28, 10, 4],
    [12, 14, 16, 20, 18, 20, 16, 14, 12],
    [8, 24, 18, 24, 20, 24, 18, 24, 8],
    [6, 16, 14, 18, 16, 18, 14, 16, 6],
    [4, 12, 16, 14, 12, 14, 16, 12, 4],
    [2, 6, 8, 6, 10, 6, 8, 6, 2],
    [4, 2, 8, 8, 4, 8, 8, 2, 4],
    [0, 2, 4, 4, -2, 4, 4, 2, 0],
    [2, -4, 4, 0, -4, 0, 4, -4, 2]
  ],
  E: [
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 2, 0, 0, 0, 2, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [-2, 0, 0, 0, 3, 0, 0, 0, -2],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, -2, 0, 0, 0, -2, 0, 0]
  ],
  A: [
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 2, 0, 2, 0, 0, 0],
    [0, 0, 0, 0, 4, 0, 0, 0, 0],
    [0, 0, 0, 2, 0, 2, 0, 0, 0]
  ],
  K: [
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, -2, -4, -2, 0, 0, 0],
    [0, 0, 0, -2, -4, -2, 0, 0, 0],
    [0, 0, 0, 1, 2, 1, 0, 0, 0]
  ]
};

const LEVEL_CONFIG = {
  1: { maxDepth: 1, timeMs: 120, noise: 180 },
  2: { maxDepth: 2, timeMs: 250, noise: 90 },
  3: { maxDepth: 3, timeMs: 550, noise: 35 },
  4: { maxDepth: 3, timeMs: 1000, noise: 10 },
  5: { maxDepth: 4, timeMs: 1800, noise: 0 },
  6: { maxDepth: 5, timeMs: 2800, noise: 0 }
};

let searchDeadline = 0;
let timeAborted = false;
let tt = new Map();

function inBounds(r, c) {
  return r >= 0 && r < 10 && c >= 0 && c < 9;
}

function inPalace(side, r, c) {
  if (c < 3 || c > 5) return false;
  return side === "r" ? (r >= 7 && r <= 9) : (r >= 0 && r <= 2);
}

function boardKey(board, side) {
  return side + "|" + board.map(row => row.map(v => v || ".").join("")).join("/");
}

function findKing(board, side) {
  const target = side + "K";
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === target) return { r, c };
    }
  }
  return null;
}

function isKingFacing(board) {
  const rk = findKing(board, "r");
  const bk = findKing(board, "b");
  if (!rk || !bk || rk.c !== bk.c) return false;
  const c = rk.c;
  const minR = Math.min(rk.r, bk.r);
  const maxR = Math.max(rk.r, bk.r);
  for (let r = minR + 1; r < maxR; r++) {
    if (board[r][c]) return false;
  }
  return true;
}

function getPseudoMovesForPiece(board, r, c) {
  const code = board[r][c];
  if (!code) return [];
  const side = code[0];
  const type = code[1];
  const moves = [];

  const pushIfValid = (tr, tc) => {
    if (!inBounds(tr, tc)) return;
    const dst = board[tr][tc];
    if (!dst || dst[0] !== side) moves.push({ fr: r, fc: c, tr, tc, cap: dst || null });
  };

  if (type === "K") {
    for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nr = r + dr, nc = c + dc;
      if (inPalace(side, nr, nc)) pushIfValid(nr, nc);
    }
  } else if (type === "A") {
    for (const [dr, dc] of [[1,1],[1,-1],[-1,1],[-1,-1]]) {
      const nr = r + dr, nc = c + dc;
      if (inPalace(side, nr, nc)) pushIfValid(nr, nc);
    }
  } else if (type === "E") {
    for (const [dr, dc] of [[2,2],[2,-2],[-2,2],[-2,-2]]) {
      const nr = r + dr, nc = c + dc;
      const mr = r + dr / 2, mc = c + dc / 2;
      if (!inBounds(nr, nc) || board[mr][mc]) continue;
      if (side === "r" && nr < 5) continue;
      if (side === "b" && nr > 4) continue;
      pushIfValid(nr, nc);
    }
  } else if (type === "H") {
    const jumps = [
      [-2,-1,-1,0],[-2,1,-1,0],[2,-1,1,0],[2,1,1,0],
      [-1,-2,0,-1],[1,-2,0,-1],[-1,2,0,1],[1,2,0,1]
    ];
    for (const [dr, dc, br, bc] of jumps) {
      const nr = r + dr, nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      if (board[r + br][c + bc]) continue;
      pushIfValid(nr, nc);
    }
  } else if (type === "R") {
    for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      let nr = r + dr, nc = c + dc;
      while (inBounds(nr, nc)) {
        const dst = board[nr][nc];
        if (!dst) {
          moves.push({ fr: r, fc: c, tr: nr, tc: nc, cap: null });
        } else {
          if (dst[0] !== side) moves.push({ fr: r, fc: c, tr: nr, tc: nc, cap: dst });
          break;
        }
        nr += dr; nc += dc;
      }
    }
  } else if (type === "C") {
    for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      let nr = r + dr, nc = c + dc;
      let jumped = false;
      while (inBounds(nr, nc)) {
        const dst = board[nr][nc];
        if (!jumped) {
          if (!dst) moves.push({ fr: r, fc: c, tr: nr, tc: nc, cap: null });
          else jumped = true;
        } else if (dst) {
          if (dst[0] !== side) moves.push({ fr: r, fc: c, tr: nr, tc: nc, cap: dst });
          break;
        }
        nr += dr; nc += dc;
      }
    }
  } else if (type === "P") {
    const dir = side === "r" ? -1 : 1;
    pushIfValid(r + dir, c);
    const crossed = side === "r" ? r <= 4 : r >= 5;
    if (crossed) {
      pushIfValid(r, c - 1);
      pushIfValid(r, c + 1);
    }
  }

  return moves;
}

function isInCheck(board, side) {
  const king = findKing(board, side);
  if (!king) return true;
  const enemy = side === "r" ? "b" : "r";
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const code = board[r][c];
      if (!code || code[0] !== enemy) continue;
      const ms = getPseudoMovesForPiece(board, r, c);
      for (let i = 0; i < ms.length; i++) {
        if (ms[i].tr === king.r && ms[i].tc === king.c) return true;
      }
    }
  }
  return false;
}

function generateLegalMoves(board, side, capturesOnly = false) {
  const legal = [];
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const code = board[r][c];
      if (!code || code[0] !== side) continue;
      const pseudo = getPseudoMovesForPiece(board, r, c);
      for (let i = 0; i < pseudo.length; i++) {
        const m = pseudo[i];
        if (capturesOnly && !m.cap) continue;
        const savedSrc = board[m.fr][m.fc];
        const savedDst = board[m.tr][m.tc];
        board[m.tr][m.tc] = savedSrc;
        board[m.fr][m.fc] = null;
        const illegal = isKingFacing(board) || isInCheck(board, side);
        board[m.fr][m.fc] = savedSrc;
        board[m.tr][m.tc] = savedDst;
        if (!illegal) legal.push(m);
      }
    }
  }
  return legal;
}

function evaluateBoard(board, aiSide) {
  let scoreRed = 0;
  let scoreBlack = 0;

  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const code = board[r][c];
      if (!code) continue;
      const side = code[0];
      const type = code[1];
      const base = PIECE_VALUE[type] || 0;
      const pstRow = side === "r" ? PST_RED[type][r] : PST_RED[type][9 - r];
      const total = base + (pstRow ? pstRow[c] : 0);
      if (side === "r") scoreRed += total;
      else scoreBlack += total;
    }
  }

  return aiSide === "r" ? (scoreRed - scoreBlack) : (scoreBlack - scoreRed);
}

function orderMoves(board, moves) {
  return moves.sort((a, b) => {
    let sa = 0, sb = 0;
    if (a.cap) sa += (PIECE_VALUE[a.cap[1]] || 0) * 10 - (PIECE_VALUE[board[a.fr][a.fc][1]] || 0);
    if (b.cap) sb += (PIECE_VALUE[b.cap[1]] || 0) * 10 - (PIECE_VALUE[board[b.fr][b.fc][1]] || 0);
    return sb - sa;
  });
}

function quiescence(board, turnSide, aiSide, alpha, beta, depth) {
  if (Date.now() >= searchDeadline) {
    timeAborted = true;
    return evaluateBoard(board, aiSide);
  }

  const standPat = evaluateBoard(board, aiSide);
  if (depth <= 0) return standPat;

  const maximizing = turnSide === aiSide;
  if (maximizing) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
  }

  const caps = orderMoves(board, generateLegalMoves(board, turnSide, true));
  if (!caps.length) return standPat;

  const nextSide = turnSide === "r" ? "b" : "r";
  if (maximizing) {
    let best = standPat;
    for (let i = 0; i < caps.length; i++) {
      const m = caps[i];
      const savedSrc = board[m.fr][m.fc];
      const savedDst = board[m.tr][m.tc];
      board[m.tr][m.tc] = savedSrc;
      board[m.fr][m.fc] = null;

      const val = quiescence(board, nextSide, aiSide, alpha, beta, depth - 1);

      board[m.fr][m.fc] = savedSrc;
      board[m.tr][m.tc] = savedDst;
      if (timeAborted) return best;

      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  } else {
    let best = standPat;
    for (let i = 0; i < caps.length; i++) {
      const m = caps[i];
      const savedSrc = board[m.fr][m.fc];
      const savedDst = board[m.tr][m.tc];
      board[m.tr][m.tc] = savedSrc;
      board[m.fr][m.fc] = null;

      const val = quiescence(board, nextSide, aiSide, alpha, beta, depth - 1);

      board[m.fr][m.fc] = savedSrc;
      board[m.tr][m.tc] = savedDst;
      if (timeAborted) return best;

      if (val < best) best = val;
      if (best < beta) beta = best;
      if (alpha >= beta) break;
    }
    return best;
  }
}

function alphaBeta(board, depth, turnSide, aiSide, alpha, beta, ply) {
  if (Date.now() >= searchDeadline) {
    timeAborted = true;
    return evaluateBoard(board, aiSide);
  }

  const key = boardKey(board, turnSide);
  const cached = tt.get(key);
  if (cached && cached.depth >= depth) {
    if (cached.flag === "EXACT") return cached.score;
    if (cached.flag === "LOWER" && cached.score > alpha) alpha = cached.score;
    if (cached.flag === "UPPER" && cached.score < beta) beta = cached.score;
    if (alpha >= beta) return cached.score;
  }

  const moves = generateLegalMoves(board, turnSide, false);
  if (!moves.length) {
    const mateScore = turnSide === aiSide ? (-90000 - ply * 100) : (90000 + ply * 100);
    return mateScore;
  }

  if (depth <= 0) {
    return quiescence(board, turnSide, aiSide, alpha, beta, 4);
  }

  orderMoves(board, moves);
  const maximizing = turnSide === aiSide;
  const nextSide = turnSide === "r" ? "b" : "r";
  const origAlpha = alpha;
  const origBeta = beta;

  let bestScore = maximizing ? -Infinity : Infinity;
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const savedSrc = board[m.fr][m.fc];
    const savedDst = board[m.tr][m.tc];
    board[m.tr][m.tc] = savedSrc;
    board[m.fr][m.fc] = null;

    const score = alphaBeta(board, depth - 1, nextSide, aiSide, alpha, beta, ply + 1);

    board[m.fr][m.fc] = savedSrc;
    board[m.tr][m.tc] = savedDst;
    if (timeAborted) return bestScore;

    if (maximizing) {
      if (score > bestScore) bestScore = score;
      if (bestScore > alpha) alpha = bestScore;
    } else {
      if (score < bestScore) bestScore = score;
      if (bestScore < beta) beta = bestScore;
    }
    if (alpha >= beta) break;
  }

  if (tt.size > 120000) tt.clear();
  let flag = "EXACT";
  if (bestScore <= origAlpha) flag = "UPPER";
  else if (bestScore >= origBeta) flag = "LOWER";
  tt.set(key, { depth, score: bestScore, flag });

  return bestScore;
}

self.onmessage = (e) => {
  const { board, aiSide, level = 2, hintOnly = false } = e.data || {};
  const cfg = LEVEL_CONFIG[Number(level)] || LEVEL_CONFIG[2];
  const rootMoves = generateLegalMoves(board, aiSide, false);

  if (!rootMoves.length) {
    self.postMessage({ move: null, score: 0 });
    return;
  }

  orderMoves(board, rootMoves);
  const nextSide = aiSide === "r" ? "b" : "r";
  const effectiveMaxDepth = hintOnly ? Math.max(cfg.maxDepth, 4) : cfg.maxDepth;
  const effectiveTimeMs = hintOnly ? Math.max(cfg.timeMs, 1600) : cfg.timeMs;

  searchDeadline = Date.now() + effectiveTimeMs;
  timeAborted = false;
  tt.clear();

  let bestOverallMove = rootMoves[0];
  let bestOverallScore = -Infinity;

  for (let depth = 1; depth <= effectiveMaxDepth; depth++) {
    let alpha = -Infinity;
    const beta = Infinity;
    let bestMoveAtDepth = null;
    let bestScoreAtDepth = -Infinity;
    const scoredList = [];

    for (let i = 0; i < rootMoves.length; i++) {
      const m = rootMoves[i];
      const savedSrc = board[m.fr][m.fc];
      const savedDst = board[m.tr][m.tc];
      board[m.tr][m.tc] = savedSrc;
      board[m.fr][m.fc] = null;

      let score = alphaBeta(board, depth - 1, nextSide, aiSide, alpha, beta, 1);

      board[m.fr][m.fc] = savedSrc;
      board[m.tr][m.tc] = savedDst;

      if (!hintOnly && cfg.noise > 0) {
        score += (Math.random() * 2 - 1) * cfg.noise;
      }

      scoredList.push({ move: m, score });
      if (score > bestScoreAtDepth) {
        bestScoreAtDepth = score;
        bestMoveAtDepth = m;
      }
      if (score > alpha) alpha = score;

      if (timeAborted && depth > 1) break;
    }

    if (!timeAborted || depth === 1) {
      bestOverallMove = bestMoveAtDepth || bestOverallMove;
      bestOverallScore = bestScoreAtDepth;
      scoredList.sort((a, b) => b.score - a.score);
      for (let i = 0; i < scoredList.length; i++) rootMoves[i] = scoredList[i].move;
    } else {
      break;
    }
  }

  self.postMessage({
    move: {
      fr: bestOverallMove.fr,
      fc: bestOverallMove.fc,
      tr: bestOverallMove.tr,
      tc: bestOverallMove.tc
    },
    score: Math.round(bestOverallScore)
  });
};
