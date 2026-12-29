const initialBoard = [
  ["r","h","e","a","k","a","e","h","r"],
  [".",".",".",".",".",".",".",".","."],
  [".","c",".",".",".",".",".","c","."],
  ["p",".","p",".","p",".","p",".","p"],
  [".",".",".",".",".",".",".",".","."],
  [".",".",".",".",".",".",".",".","."],
  ["P",".","P",".","P",".","P",".","P"],
  [".","C",".",".",".",".",".","C","."],
  [".",".",".",".",".",".",".",".","."],
  ["R","H","E","A","K","A","E","H","R"]
];

let board = [];
let selected = null;
let turn = "red";
let history = [];
let flipped = false;
let gameOver = false;
let currentMode = "human";

const symbols = {
  R:"俥", H:"傌", E:"相", A:"仕",
  K:"帥", C:"炮", P:"兵",

  r:"車", h:"馬", e:"象", a:"士",
  k:"將", c:"砲", p:"卒"
};

function cloneBoard() {
  return board.map(row => [...row]);
}

function getColor(piece) {
  if (piece === ".") return null;
  return piece === piece.toUpperCase()
    ? "red"
    : "black";
}

function opponent(color) {
  return color === "red" ? "black" : "red";
}

function inside(x, y) {
  return x >= 0 && x < 9 && y >= 0 && y < 10;
}

function palace(x, y, color) {
  return x >= 3 && x <= 5 &&
    (color === "red"
      ? y >= 7 && y <= 9
      : y >= 0 && y <= 2);
}

function countBetween(x1, y1, x2, y2) {
  let count = 0;

  if (x1 === x2) {
    for (
      let y = Math.min(y1, y2) + 1;
      y < Math.max(y1, y2);
      y++
    ) {
      if (board[y][x1] !== ".") count++;
    }
  } else if (y1 === y2) {
    for (
      let x = Math.min(x1, x2) + 1;
      x < Math.max(x1, x2);
      x++
    ) {
      if (board[y1][x] !== ".") count++;
    }
  }

  return count;
}

function rawMove(x1, y1, x2, y2) {
  if (!inside(x2, y2)) return false;
  if (x1 === x2 && y1 === y2) return false;

  const piece = board[y1][x1];
  const target = board[y2][x2];

  if (piece === ".") return false;

  const color = getColor(piece);

  if (getColor(target) === color) {
    return false;
  }

  const type = piece.toLowerCase();
  const dx = x2 - x1;
  const dy = y2 - y1;
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);

  switch (type) {

    // Xe
    case "r":
      return (
        (dx === 0 || dy === 0) &&
        countBetween(x1,y1,x2,y2) === 0
      );

    // Pháo
    case "c": {
      if (dx !== 0 && dy !== 0) return false;

      const count = countBetween(
        x1,y1,x2,y2
      );

      return target === "."
        ? count === 0
        : count === 1;
    }

    // Mã
    case "h":
      if (ax === 2 && ay === 1) {
        return board[y1][x1 + dx / 2] === ".";
      }

      if (ax === 1 && ay === 2) {
        return board[y1 + dy / 2][x1] === ".";
      }

      return false;

    // Tượng
    case "e":
      if (ax !== 2 || ay !== 2) return false;

      if (color === "red" && y2 < 5) return false;
      if (color === "black" && y2 > 4) return false;

      return board[y1 + dy/2][x1 + dx/2] === ".";

    // Sĩ
    case "a":
      return ax === 1 &&
             ay === 1 &&
             palace(x2,y2,color);

    // Tướng
    case "k":
      return ax + ay === 1 &&
             palace(x2,y2,color);

    // Tốt
    case "p": {
      const forward = color === "red" ? -1 : 1;

      if (dx === 0 && dy === forward) {
        return true;
      }

      const crossed = color === "red"
        ? y1 <= 4
        : y1 >= 5;

      return crossed && ay === 0 && ax === 1;
    }
  }

  return false;
}

function findKing(color) {
  const king = color === "red" ? "K" : "k";

  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 9; x++) {
      if (board[y][x] === king) {
        return {x,y};
      }
    }
  }

  return null;
}

function kingsFacing() {
  const red = findKing("red");
  const black = findKing("black");

  if (!red || !black) return false;

  return red.x === black.x &&
    countBetween(
      red.x,red.y,black.x,black.y
    ) === 0;
}

function isCheck(color) {
  const king = findKing(color);

  if (!king) return true;

  if (kingsFacing()) return true;

  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 9; x++) {
      const piece = board[y][x];

      if (
        piece !== "." &&
        getColor(piece) !== color &&
        rawMove(x,y,king.x,king.y)
      ) {
        return true;
      }
    }
  }

  return false;
}

function isValidMove(x1,y1,x2,y2) {
  if (!rawMove(x1,y1,x2,y2)) {
    return false;
  }

  const piece = board[y1][x1];
  const target = board[y2][x2];
  const color = getColor(piece);

  board[y2][x2] = piece;
  board[y1][x1] = ".";

  const valid = !isCheck(color);

  board[y1][x1] = piece;
  board[y2][x2] = target;

  return valid;
}

function getLegalMoves(x,y) {
  const moves = [];

  for (let y2 = 0; y2 < 10; y2++) {
    for (let x2 = 0; x2 < 9; x2++) {
      if (isValidMove(x,y,x2,y2)) {
        moves.push({x:x2,y:y2});
      }
    }
  }

  return moves;
}

function hasLegalMoves(color) {
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 9; x++) {
      if (
        getColor(board[y][x]) === color &&
        getLegalMoves(x,y).length > 0
      ) {
        return true;
      }
    }
  }

  return false;
}

function movePiece(x1,y1,x2,y2) {
  history.push({
    board:cloneBoard(),
    turn:turn,
    gameOver:gameOver
  });

  board[y2][x2] = board[y1][x1];
  board[y1][x1] = ".";

  selected = null;
  turn = opponent(turn);

  const checked = isCheck(turn);
  const canMove = hasLegalMoves(turn);

  if (!canMove) {
    gameOver = true;

    const winner = turn === "red"
      ? "Đen"
      : "Đỏ";

    document.getElementById("status").textContent =
      checked
        ? `CHIẾU BÍ! Quân ${winner} thắng`
        : `HẾT NƯỚC ĐI! Quân ${winner} thắng`;

  } else {
    document.getElementById("status").textContent =
      `Đến lượt quân ${turn === "red" ? "Đỏ" : "Đen"}` +
      (checked ? " — ĐANG BỊ CHIẾU!" : "");
  }

  renderBoard();
}

function handleCell(x,y) {
  if (gameOver) return;

  if (currentMode !== "human") {
    document.getElementById("message").textContent =
      "Chế độ này sẽ được hoàn thiện ở bước tiếp theo.";
    return;
  }

  const piece = board[y][x];

  if (
    selected &&
    isValidMove(selected.x,selected.y,x,y)
  ) {
    movePiece(selected.x,selected.y,x,y);
    return;
  }

  if (getColor(piece) === turn) {
    selected = {x,y};
  } else {
    selected = null;
  }

  renderBoard();
}

function renderBoard() {
  const element = document.getElementById("board");

  element.innerHTML = "";

  const moves = selected
    ? getLegalMoves(selected.x,selected.y)
    : [];

  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 9; col++) {

      const x = flipped ? 8-col : col;
      const y = flipped ? 9-row : row;

      const cell = document.createElement("button");

      cell.className = "cell";

      const piece = board[y][x];

      if (piece !== ".") {
        const span = document.createElement("span");

        span.className =
          "piece " + getColor(piece);

        span.textContent = symbols[piece];

        if (
          selected &&
          selected.x === x &&
          selected.y === y
        ) {
          span.classList.add("selected");
        }

        cell.appendChild(span);
      }

      if (
        moves.some(m => m.x === x && m.y === y)
      ) {
        cell.classList.add("valid");
      }

      cell.onclick = () => handleCell(x,y);

      element.appendChild(cell);
    }
  }
}

function newGame() {
  board = initialBoard.map(row => [...row]);

  selected = null;
  turn = "red";
  history = [];
  gameOver = false;

  document.getElementById("status").textContent =
    "Quân Đỏ đi trước";

  document.getElementById("message").textContent = "";

  renderBoard();
}

function undoMove() {
  if (history.length === 0) return;

  const previous = history.pop();

  board = previous.board;
  turn = previous.turn;
  gameOver = previous.gameOver;
  selected = null;

  document.getElementById("status").textContent =
    `Đến lượt quân ${turn === "red" ? "Đỏ" : "Đen"}`;

  renderBoard();
}

function flipBoard() {
  flipped = !flipped;
  renderBoard();
}

function setMode(mode) {
  currentMode = mode;

  const titles = {
    human:"Hai người chơi",
    computer:"Đấu với máy",
    lesson:"Học chơi cờ",
    analysis:"Cờ thế"
  };

  document.getElementById("modeTitle").textContent =
    titles[mode];

  newGame();

  if (mode !== "human") {
    document.getElementById("message").textContent =
      "Chức năng đang được phát triển.";
  }
}

newGame();