const XiangqiRules = (() => {
  function inBounds(r, c) {
    return r >= 0 && r < 10 && c >= 0 && c < 9;
  }

  function sideOf(piece) {
    return piece ? piece[0] : null;
  }

  function typeOf(piece) {
    return piece ? piece[1] : null;
  }

  function inPalace(side, r, c) {
    if (c < 3 || c > 5) return false;
    return side === "r" ? (r >= 7 && r <= 9) : (r >= 0 && r <= 2);
  }

  function findGeneral(board, side) {
    const target = side + "K";
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] === target) return { r, c };
      }
    }
    return null;
  }

  // Luật 2 Tướng không được đối mặt trực tiếp trên cùng 1 cột
  function generalsFacing(board) {
    const rK = findGeneral(board, "r");
    const bK = findGeneral(board, "b");
    if (!rK || !bK || rK.c !== bK.c) return false;
    for (let r = Math.min(rK.r, bK.r) + 1; r < Math.max(rK.r, bK.r); r++) {
      if (board[r][rK.c]) return false;
    }
    return true;
  }

  // Sinh nước đi giả lập (chưa lọc tự chiếu)
  function getPseudoMoves(board, r, c) {
    const piece = board[r][c];
    if (!piece) return [];
    const side = sideOf(piece);
    const type = typeOf(piece);
    const moves = [];

    const pushIfValidTarget = (nr, nc) => {
      if (!inBounds(nr, nc)) return;
      const target = board[nr][nc];
      if (!target || sideOf(target) !== side) {
        moves.push({ r: nr, c: nc, capture: Boolean(target) });
      }
    };

    if (type === "K") {
      const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (inPalace(side, nr, nc)) pushIfValidTarget(nr, nc);
      }
    } else if (type === "A") {
      const dirs = [[-1,-1],[-1,1],[1,-1],[1,1]];
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (inPalace(side, nr, nc)) pushIfValidTarget(nr, nc);
      }
    } else if (type === "E") {
      const dirs = [[-2,-2],[-2,2],[2,-2],[2,2]];
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        const mr = r + dr / 2, mc = c + dc / 2;
        if (!inBounds(nr, nc) || board[mr][mc]) continue; // Cản Tượng
        const crossRiver = side === "r" ? nr < 5 : nr > 4;
        if (!crossRiver) pushIfValidTarget(nr, nc);
      }
    } else if (type === "H") {
      const jumps = [
        [-2,-1,-1,0], [-2,1,-1,0],
        [2,-1,1,0],   [2,1,1,0],
        [-1,-2,0,-1], [1,-2,0,-1],
        [-1,2,0,1],   [1,2,0,1]
      ];
      for (const [dr, dc, br, bc] of jumps) {
        const legR = r + br, legC = c + bc;
        const nr = r + dr, nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        if (board[legR][legC]) continue; // Cản chân Mã
        pushIfValidTarget(nr, nc);
      }
    } else if (type === "R") {
      const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (inBounds(nr, nc)) {
          if (!board[nr][nc]) {
            moves.push({ r: nr, c: nc, capture: false });
          } else {
            if (sideOf(board[nr][nc]) !== side) {
              moves.push({ r: nr, c: nc, capture: true });
            }
            break;
          }
          nr += dr; nc += dc;
        }
      }
    } else if (type === "C") {
      const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        let jumped = false;
        while (inBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!jumped) {
            if (!target) {
              moves.push({ r: nr, c: nc, capture: false });
            } else {
              jumped = true;
            }
          } else {
            if (target) {
              if (sideOf(target) !== side) {
                moves.push({ r: nr, c: nc, capture: true });
              }
              break;
            }
          }
          nr += dr; nc += dc;
        }
      }
    } else if (type === "P") {
      const forward = side === "r" ? -1 : 1;
      const crossed = side === "r" ? r <= 4 : r >= 5;
      pushIfValidTarget(r + forward, c);
      if (crossed) {
        pushIfValidTarget(r, c - 1);
        pushIfValidTarget(r, c + 1);
      }
    }

    return moves;
  }

  function isInCheck(board, side) {
    const enemy = side === "r" ? "b" : "r";
    const king = findGeneral(board, side);
    if (!king) return true;

    if (generalsFacing(board)) return true;

    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = board[r][c];
        if (!p || sideOf(p) !== enemy) continue;
        const moves = getPseudoMoves(board, r, c);
        if (moves.some(m => m.r === king.r && m.c === king.c)) {
          return true;
        }
      }
    }
    return false;
  }

  function applyMove(board, fr, fc, tr, tc) {
    const next = board.map(row => row.slice());
    const captured = next[tr][tc] || null;
    next[tr][tc] = next[fr][fc];
    next[fr][fc] = null;
    return { board: next, captured };
  }

  // Nước đi hợp lệ cuối cùng (đã loại bỏ tự chiếu & đối mặt Tướng)
  function getLegalMoves(board, r, c) {
    const piece = board[r][c];
    if (!piece) return [];
    const side = sideOf(piece);
    return getPseudoMoves(board, r, c).filter(m => {
      const { board: next } = applyMove(board, r, c, m.r, m.c);
      return !isInCheck(next, side);
    });
  }

  function hasAnyLegalMove(board, side) {
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = board[r][c];
        if (p && sideOf(p) === side && getLegalMoves(board, r, c).length > 0) {
          return true;
        }
      }
    }
    return false;
  }

  return {
    sideOf,
    typeOf,
    getLegalMoves,
    applyMove,
    isInCheck,
    hasAnyLegalMove
  };
})();