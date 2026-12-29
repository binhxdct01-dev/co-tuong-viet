const PIECE_VAL = { K: 10000, R: 900, C: 450, H: 400, E: 200, A: 200, P: 100 };

const LEVEL_CFG = {
  1: { maxDepth: 1, timeMs: 200,  noise: 0.55, topK: 6 },
  2: { maxDepth: 2, timeMs: 400,  noise: 0.35, topK: 4 },
  3: { maxDepth: 3, timeMs: 800,  noise: 0.18, topK: 3 },
  4: { maxDepth: 3, timeMs: 1500, noise: 0.08, topK: 2 },
  5: { maxDepth: 4, timeMs: 2500, noise: 0.03, topK: 2 },
  6: { maxDepth: 5, timeMs: 4500, noise: 0.0,  topK: 1 }
};

function inBounds(r, c) { return r >= 0 && r < 10 && c >= 0 && c < 9; }
function sideOf(p) { return p ? p[0] : null; }
function typeOf(p) { return p ? p[1] : null; }
function inPalace(side, r, c) { return c >= 3 && c <= 5 && (side === "r" ? r >= 7 && r <= 9 : r >= 0 && r <= 2); }

function findGeneral(board, side) {
  const t = side + "K";
  for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) if (board[r][c] === t) return { r, c };
  return null;
}

function generalsFacing(board) {
  const rK = findGeneral(board, "r"), bK = findGeneral(board, "b");
  if (!rK || !bK || rK.c !== bK.c) return false;
  for (let r = Math.min(rK.r, bK.r) + 1; r < Math.max(rK.r, bK.r); r++) if (board[r][rK.c]) return false;
  return true;
}

function pseudoMoves(board, r, c) {
  const p = board[r][c];
  if (!p) return [];
  const side = sideOf(p), type = typeOf(p), out = [];
  const push = (nr, nc) => {
    if (!inBounds(nr, nc)) return;
    const t = board[nr][nc];
    if (!t || sideOf(t) !== side) out.push({ fr: r, fc: c, tr: nr, tc: nc, cap: t ? PIECE_VAL[typeOf(t)] : 0 });
  };
  if (type === "K") {
    for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) if (inPalace(side, r+dr, c+dc)) push(r+dr, c+dc);
  } else if (type === "A") {
    for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) if (inPalace(side, r+dr, c+dc)) push(r+dr, c+dc);
  } else if (type === "E") {
    for (const [dr, dc] of [[-2,-2],[-2,2],[2,-2],[2,2]]) {
      const nr = r+dr, nc = c+dc, mr = r+dr/2, mc = c+dc/2;
      if (!inBounds(nr, nc) || board[mr][mc]) continue;
      if (!(side === "r" ? nr < 5 : nr > 4)) push(nr, nc);
    }
  } else if (type === "H") {
    for (const [dr, dc, br, bc] of [[-2,-1,-1,0],[-2,1,-1,0],[2,-1,1,0],[2,1,1,0],[-1,-2,0,-1],[1,-2,0,-1],[-1,2,0,1],[1,2,0,1]]) {
      if (inBounds(r+dr, c+dc) && !board[r+br][c+bc]) push(r+dr, c+dc);
    }
  } else if (type === "R") {
    for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      let nr = r+dr, nc = c+dc;
      while (inBounds(nr, nc)) {
        if (!board[nr][nc]) out.push({ fr: r, fc: c, tr: nr, tc: nc, cap: 0 });
        else { if (sideOf(board[nr][nc]) !== side) out.push({ fr: r, fc: c, tr: nr, tc: nc, cap: PIECE_VAL[typeOf(board[nr][nc])] }); break; }
        nr += dr; nc += dc;
      }
    }
  } else if (type === "C") {
    for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      let nr = r+dr, nc = c+dc, jumped = false;
      while (inBounds(nr, nc)) {
        const t = board[nr][nc];
        if (!jumped) { if (!t) out.push({ fr: r, fc: c, tr: nr, tc: nc, cap: 0 }); else jumped = true; }
        else if (t) { if (sideOf(t) !== side) out.push({ fr: r, fc: c, tr: nr, tc: nc, cap: PIECE_VAL[typeOf(t)] }); break; }
        nr += dr; nc += dc;
      }
    }
  } else if (type === "P") {
    const fwd = side === "r" ? -1 : 1;
    const crossed = side === "r" ? r <= 4 : r >= 5;
    push(r + fwd, c);
    if (crossed) { push(r, c - 1); push(r, c + 1); }
  }
  return out;
}

function isInCheck(board, side) {
  const enemy = side === "r" ? "b" : "r";
  const king = findGeneral(board, side);
  if (!king || generalsFacing(board)) return true;
  for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) {
    const p = board[r][c];
    if (p && sideOf(p) === enemy && pseudoMoves(board, r, c).some(m => m.tr === king.r && m.tc === king.c)) return true;
  }
  return false;
}

function allLegalMoves(board, side) {
  const moves = [];
  for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) {
    const p = board[r][c];
    if (!p || sideOf(p) !== side) continue;
    for (const m of pseudoMoves(board, r, c)) {
      const savedSrc = board[m.fr][m.fc], savedDst = board[m.tr][m.tc];
      board[m.tr][m.tc] = savedSrc; board[m.fr][m.fc] = null;
      const illegal = isInCheck(board, side);
      board[m.fr][m.fc] = savedSrc; board[m.tr][m.tc] = savedDst;
      if (!illegal) moves.push(m);
    }
  }
  return moves.sort((a, b) => b.cap - a.cap);
}

function evaluate(board, aiSide) {
  let score = 0;
  for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) {
    const p = board[r][c];
    if (!p) continue;
    const s = sideOf(p), t = typeOf(p);
    let v = PIECE_VAL[t];
    if (t === "P") {
      const crossed = s === "r" ? r <= 4 : r >= 5;
      if (crossed) v += 90;
      const adv = s === "r" ? (9 - r) : r;
      v += adv * 8;
    } else if (t === "R") {
      v += (4 - Math.abs(4 - c)) * 6;
    }
    score += (s === aiSide ? v : -v);
  }
  return score;
}

function search(board, depth, alpha, beta, maximizing, aiSide, deadline) {
  if (depth === 0 || Date.now() > deadline) return evaluate(board, aiSide);
  const side = maximizing ? aiSide : (aiSide === "r" ? "b" : "r");
  const moves = allLegalMoves(board, side);
  if (!moves.length) return maximizing ? -99999 : 99999;

  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      const savedSrc = board[m.fr][m.fc], savedDst = board[m.tr][m.tc];
      board[m.tr][m.tc] = savedSrc; board[m.fr][m.fc] = null;
      const val = search(board, depth - 1, alpha, beta, false, aiSide, deadline);
      board[m.fr][m.fc] = savedSrc; board[m.tr][m.tc] = savedDst;
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      const savedSrc = board[m.fr][m.fc], savedDst = board[m.tr][m.tc];
      board[m.tr][m.tc] = savedSrc; board[m.fr][m.fc] = null;
      const val = search(board, depth - 1, alpha, beta, true, aiSide, deadline);
      board[m.fr][m.fc] = savedSrc; board[m.tr][m.tc] = savedDst;
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

self.onmessage = (e) => {
  const { board, aiSide, level = 2, hintOnly = false } = e.data;
  const cfg = LEVEL_CFG[level] || LEVEL_CFG[2];
  const moves = allLegalMoves(board, aiSide);
  if (!moves.length) return self.postMessage({ move: null });

  const deadline = Date.now() + cfg.timeMs;
  const scored = [];
  for (const m of moves) {
    const copy = board.map(row => row.slice());
    copy[m.tr][m.tc] = copy[m.fr][m.fc];
    copy[m.fr][m.fc] = null;
    const score = search(copy, cfg.maxDepth - 1, -Infinity, Infinity, false, aiSide, deadline);
    scored.push({ move: m, score });
    if (Date.now() > deadline && scored.length >= 3) break;
  }

  scored.sort((a, b) => b.score - a.score);
  let chosen = scored[0].move;

  if (!hintOnly && Math.random() < cfg.noise) {
    const pool = scored.slice(0, Math.min(cfg.topK, scored.length));
    chosen = pool[Math.floor(Math.random() * pool.length)].move;
  }
  self.postMessage({ move: chosen, score: scored[0].score });
};