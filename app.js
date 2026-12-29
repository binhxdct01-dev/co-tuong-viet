const PIECE_NAMES = {
  rK: "帥", rA: "仕", rE: "相", rH: "傌", rR: "俥", rC: "炮", rP: "兵",
  bK: "將", bA: "士", bE: "象", bH: "馬", bR: "車", bC: "砲", bP: "卒"
};

const INITIAL_BOARD = [
  ["bR","bH","bE","bA","bK","bA","bE","bH","bR"],
  [null,null,null,null,null,null,null,null,null],
  [null,"bC",null,null,null,null,null,"bC",null],
  ["bP",null,"bP",null,"bP",null,"bP",null,"bP"],
  [null,null,null,null,null,null,null,null,null],
  [null,null,null,null,null,null,null,null,null],
  ["rP",null,"rP",null,"rP",null,"rP",null,"rP"],
  [null,"rC",null,null,null,null,null,"rC",null],
  [null,null,null,null,null,null,null,null,null],
  ["rR","rH","rE","rA","rK","rA","rE","rH","rR"]
];

const SAVE_KEY = "cotuong_viet_save_v1";
const SETTINGS_KEY = "cotuong_viet_settings_v1";

let boardState = [];
let turn = "r";
let selected = null;
let flipped = false;
let historyStack = [];
let capturedByRed = [];
let capturedByBlack = [];
let gameOver = false;
let currentMode = "human";

let aiWorker = null;
let aiThinking = false;
let pendingRequestType = null; // "ai" | "hint"
let suggestedMove = null;

function cloneBoard(b) {
  return b.map(row => row.slice());
}

function getPlayerSide() {
  const el = document.getElementById("playerSide");
  return el ? el.value : "r";
}

function saveSettings() {
  const level = document.getElementById("aiLevel")?.value || "2";
  const playerSide = getPlayerSide();
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ level, playerSide }));
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    if (s.level && document.getElementById("aiLevel")) document.getElementById("aiLevel").value = s.level;
    if (s.playerSide && document.getElementById("playerSide")) document.getElementById("playerSide").value = s.playerSide;
  } catch (_) {}
}

function ensureWorker() {
  if (aiWorker || typeof Worker === "undefined") return;
  aiWorker = new Worker("ai-worker.js");
  aiWorker.onmessage = (e) => {
    const type = pendingRequestType;
    pendingRequestType = null;
    aiThinking = false;

    const m = e.data && e.data.move;
    if (!m) {
      renderBoard();
      return;
    }

    if (type === "hint") {
      suggestedMove = m;
      document.getElementById("message").textContent =
        `Gợi ý: (${m.fr + 1},${m.fc + 1}) → (${m.tr + 1},${m.tc + 1}) (điểm ${e.data.score ?? 0})`;
      renderBoard();
      return;
    }

    if (currentMode === "computer" && !gameOver) {
      executeMove(m.fr, m.fc, m.tr, m.tc);
    }
  };
  aiWorker.onerror = () => {
    pendingRequestType = null;
    aiThinking = false;
    document.getElementById("message").textContent = "Lỗi Web Worker AI. Kiểm tra lại ai-worker.js.";
  };
}

function maybeTriggerAI() {
  if (currentMode !== "computer" || gameOver || aiThinking) return;
  const aiSide = getPlayerSide() === "r" ? "b" : "r";
  if (turn !== aiSide) return;

  ensureWorker();
  if (!aiWorker) return;

  aiThinking = true;
  pendingRequestType = "ai";
  document.getElementById("status").textContent = "Máy đang suy nghĩ...";
  const level = Number(document.getElementById("aiLevel")?.value || 2);
  aiWorker.postMessage({
    board: cloneBoard(boardState),
    aiSide,
    level,
    hintOnly: false
  });
}

function requestHint() {
  if (gameOver || aiThinking) return;
  ensureWorker();
  if (!aiWorker) return;

  aiThinking = true;
  pendingRequestType = "hint";
  const level = Number(document.getElementById("aiLevel")?.value || 4);
  aiWorker.postMessage({
    board: cloneBoard(boardState),
    aiSide: turn,
    level,
    hintOnly: true
  });
}

function buildBoardSvg() {
  let lines = "";
  for (let r = 0; r < 10; r++) {
    const y = 5 + r * 10;
    lines += `<line x1="5" y1="${y}" x2="85" y2="${y}" stroke="#5c3a16" stroke-width="${r === 0 || r === 9 ? 0.9 : 0.55}" />`;
  }
  for (let c = 0; c < 9; c++) {
    const x = 5 + c * 10;
    if (c === 0 || c === 8) {
      lines += `<line x1="${x}" y1="5" x2="${x}" y2="95" stroke="#5c3a16" stroke-width="0.9" />`;
    } else {
      lines += `<line x1="${x}" y1="5" x2="${x}" y2="45" stroke="#5c3a16" stroke-width="0.55" />`;
      lines += `<line x1="${x}" y1="55" x2="${x}" y2="95" stroke="#5c3a16" stroke-width="0.55" />`;
    }
  }
  lines += `<line x1="35" y1="5" x2="55" y2="25" stroke="#5c3a16" stroke-width="0.55" />`;
  lines += `<line x1="55" y1="5" x2="35" y2="25" stroke="#5c3a16" stroke-width="0.55" />`;
  lines += `<line x1="35" y1="75" x2="55" y2="95" stroke="#5c3a16" stroke-width="0.55" />`;
  lines += `<line x1="55" y1="75" x2="35" y2="95" stroke="#5c3a16" stroke-width="0.55" />`;

  const riverText = `
    <text x="25" y="51.8" font-size="5" fill="#5c3a16" text-anchor="middle" font-family="serif">楚 河</text>
    <text x="65" y="51.8" font-size="5" fill="#5c3a16" text-anchor="middle" font-family="serif">漢 界</text>
  `;
  return `<svg class="board-grid-svg" viewBox="0 0 90 100" preserveAspectRatio="none">${lines}${riverText}</svg>`;
}

function renderBoard() {
  const boardEl = document.getElementById("board");
  boardEl.innerHTML = buildBoardSvg();

  const piecesLayer = document.createElement("div");
  piecesLayer.className = "board-pieces";

  const legalMoves = selected
    ? XiangqiRules.getLegalMoves(boardState, selected.r, selected.c)
    : [];
  const moveMap = new Set(legalMoves.map(m => `${m.r},${m.c}`));

  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const displayR = flipped ? 9 - r : r;
      const displayC = flipped ? 8 - c : c;

      const pt = document.createElement("div");
      pt.className = "point";
      pt.style.left = `${((5 + displayC * 10) / 90) * 100}%`;
      pt.style.top = `${((5 + displayR * 10) / 100) * 100}%`;

      if (selected && selected.r === r && selected.c === c) pt.classList.add("selected");
      if (suggestedMove && suggestedMove.fr === r && suggestedMove.fc === c) pt.classList.add("hint-from");
      if (suggestedMove && suggestedMove.tr === r && suggestedMove.tc === c) pt.classList.add("hint-to");

      const code = boardState[r][c];
      if (code) {
        pt.classList.add("has-piece");
        const pc = document.createElement("div");
        pc.className = `piece ${code[0] === "r" ? "red" : "black"}`;
        pc.textContent = PIECE_NAMES[code];
        pt.appendChild(pc);
      }

      if (moveMap.has(`${r},${c}`)) pt.classList.add("valid");
      pt.onclick = () => onSquareClick(r, c);
      piecesLayer.appendChild(pt);
    }
  }

  boardEl.appendChild(piecesLayer);

  const inCheck = XiangqiRules.isInCheck(boardState, turn);
  const canMove = XiangqiRules.hasAnyLegalMove(boardState, turn);
  const statusEl = document.getElementById("status");
  const msgEl = document.getElementById("message");

  if (!canMove) {
    gameOver = true;
    statusEl.textContent = turn === "r"
      ? "Quân Đen thắng (Chiếu bí / Hết nước)"
      : "Quân Đỏ thắng (Chiếu bí / Hết nước)";
    msgEl.textContent = "Ván cờ đã kết thúc. Bấm Chơi lại để bắt đầu ván mới.";
    return;
  }

  gameOver = false;
  const sideLabel = turn === "r" ? "Quân Đỏ" : "Quân Đen";
  if (!aiThinking) {
    statusEl.textContent = inCheck ? `CẢNH BÁO: ${sideLabel} đang bị chiếu!` : `Đến lượt ${sideLabel}`;
  }
  if (!suggestedMove) {
    msgEl.textContent =
      `Đỏ đã ăn: ${capturedByRed.map(k => PIECE_NAMES[k]).join(" ") || "—"} | ` +
      `Đen đã ăn: ${capturedByBlack.map(k => PIECE_NAMES[k]).join(" ") || "—"}`;
  }

  maybeTriggerAI();
}

function executeMove(fr, fc, tr, tc) {
  suggestedMove = null;
  historyStack.push({
    board: cloneBoard(boardState),
    turn,
    capturedByRed: capturedByRed.slice(),
    capturedByBlack: capturedByBlack.slice()
  });

  const { board: nextBoard, captured } = XiangqiRules.applyMove(boardState, fr, fc, tr, tc);
  if (captured) {
    if (turn === "r") capturedByRed.push(captured);
    else capturedByBlack.push(captured);
  }

  boardState = nextBoard;
  selected = null;
  turn = turn === "r" ? "b" : "r";
  renderBoard();
}

function onSquareClick(r, c) {
  if (gameOver || aiThinking) return;
  if (currentMode === "computer" && turn !== getPlayerSide()) return;

  const code = boardState[r][c];
  if (!selected) {
    if (code && code[0] === turn) {
      selected = { r, c };
      renderBoard();
    }
    return;
  }

  if (selected.r === r && selected.c === c) {
    selected = null;
    renderBoard();
    return;
  }

  if (code && code[0] === turn) {
    selected = { r, c };
    renderBoard();
    return;
  }

  const legalMoves = XiangqiRules.getLegalMoves(boardState, selected.r, selected.c);
  if (!legalMoves.some(m => m.r === r && m.c === c)) {
    document.getElementById("message").textContent =
      "Nước đi không hợp lệ (kiểm tra cản Mã, Pháo, chống chiếu hoặc 2 Tướng đối mặt).";
    return;
  }

  executeMove(selected.r, selected.c, r, c);
}

function newGame() {
  boardState = cloneBoard(INITIAL_BOARD);
  turn = "r";
  selected = null;
  suggestedMove = null;
  aiThinking = false;
  pendingRequestType = null;
  historyStack = [];
  capturedByRed = [];
  capturedByBlack = [];
  gameOver = false;
  flipped = (currentMode === "computer" && getPlayerSide() === "b");
  saveSettings();
  renderBoard();
}

function onPlayerSideChange() {
  saveSettings();
  newGame();
}

function undoMove() {
  if (!historyStack.length || aiThinking) return;
  let prev = historyStack.pop();
  if (currentMode === "computer" && historyStack.length > 0 && prev.turn !== getPlayerSide()) {
    prev = historyStack.pop();
  }
  boardState = prev.board;
  turn = prev.turn;
  capturedByRed = prev.capturedByRed;
  capturedByBlack = prev.capturedByBlack;
  selected = null;
  suggestedMove = null;
  gameOver = false;
  renderBoard();
}

function flipBoard() {
  flipped = !flipped;
  renderBoard();
}

function setMode(mode) {
  currentMode = mode;
  aiThinking = false;
  pendingRequestType = null;
  suggestedMove = null;

  const aiBar = document.getElementById("aiBar");
  if (aiBar) aiBar.style.display = mode === "computer" ? "flex" : "none";

  const titles = {
    human: "Hai người chơi",
    computer: "Đấu với máy",
    lesson: "Học chơi cờ",
    analysis: "Cờ thế"
  };
  document.getElementById("modeTitle").textContent = titles[mode] || "Hai người chơi";
  flipped = (mode === "computer" && getPlayerSide() === "b");
  renderBoard();
}

function saveGameLocal() {
  localStorage.setItem(SAVE_KEY, JSON.stringify({
    boardState, turn, capturedByRed, capturedByBlack, currentMode,
    playerSide: getPlayerSide(),
    level: document.getElementById("aiLevel")?.value || "2"
  }));
  document.getElementById("message").textContent = "Đã lưu ván cờ vào máy.";
}

function loadGameLocal() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return alert("Chưa có ván lưu.");
  const d = JSON.parse(raw);
  boardState = d.boardState;
  turn = d.turn;
  capturedByRed = d.capturedByRed || [];
  capturedByBlack = d.capturedByBlack || [];
  selected = null;
  suggestedMove = null;
  aiThinking = false;
  pendingRequestType = null;
  gameOver = false;
  if (d.playerSide && document.getElementById("playerSide")) document.getElementById("playerSide").value = d.playerSide;
  if (d.level && document.getElementById("aiLevel")) document.getElementById("aiLevel").value = d.level;
  setMode(d.currentMode || "computer");
}

loadSettings();
newGame();