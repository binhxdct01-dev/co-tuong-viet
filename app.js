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
const PUZZLE_LIB_KEY = "cotuong_viet_puzzles_v1";
const SAMPLE_PUZZLE_FEN = "4k4/9/9/9/9/9/9/4R4/4R4/3K5 r";

let boardState = [];
let turn = "r";
let selected = null;
let flipped = false;
let historyStack = [];
let capturedByRed = [];
let capturedByBlack = [];
let gameOver = false;
let currentMode = "human";
let currentLessonId = 1;
let currentFen = "";

let aiWorker = null;
let aiThinking = false;
let pendingRequestType = null; // "ai" | "hint" | "puzzle"
let suggestedMove = null;

function cloneBoard(b) {
  return b.map(row => row.slice());
}

function getPlayerSide() {
  return document.getElementById("playerSide")?.value || "r";
}

function saveSettings() {
  const level = document.getElementById("aiLevel")?.value || "2";
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ level, playerSide: getPlayerSide() }));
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

function setMessage(text) {
  const el = document.getElementById("message");
  if (el) el.textContent = text;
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

    if (type === "hint" || type === "puzzle") {
      suggestedMove = m;
      const prefix = type === "puzzle" ? "Gợi ý thế cờ" : "Gợi ý";
      setMessage(`${prefix}: (${m.fr + 1},${m.fc + 1}) → (${m.tr + 1},${m.tc + 1})`);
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
    setMessage("Lỗi Web Worker AI.");
  };
}

function finishEngineMove(type, move, sourceLabel) {
  pendingRequestType = null;
  aiThinking = false;

  if (!move) {
    renderBoard();
    return;
  }

  if (type === "hint" || type === "puzzle") {
    suggestedMove = move;
    const prefix = type === "puzzle" ? `${sourceLabel} thế cờ` : `${sourceLabel} gợi ý`;
    setMessage(`${prefix}: (${move.fr + 1},${move.fc + 1}) → (${move.tr + 1},${move.tc + 1})`);
    renderBoard();
    return;
  }

  if (currentMode === "computer" && !gameOver) {
    executeMove(move.fr, move.fc, move.tr, move.tc);
  }
}

async function runEngineMove({ requestType, sideForSearch, level, hintOnly, statusText }) {
  if (gameOver && requestType !== "puzzle") return;
  if (aiThinking) return;

  aiThinking = true;
  pendingRequestType = requestType;

  const statusEl = document.getElementById("status");
  if (statusEl && statusText) statusEl.textContent = statusText;

  const snapshot = cloneBoard(boardState);

  // 1. Ưu tiên Fairy-Stockfish WASM (+ NNUE) nếu đã sẵn sàng
  if (window.XiangqiFsEngine && window.XiangqiFsEngine.isReady()) {
    try {
      const fsMove = await window.XiangqiFsEngine.searchBestMove({
        board: snapshot,
        side: sideForSearch,
        level,
        hintOnly
      });
      if (fsMove) {
        finishEngineMove(requestType, fsMove, "NNUE");
        return;
      }
    } catch (_) {
      // Rơi xuống fallback JS Worker bên dưới
    }
  }

  // 2. Fallback về ai-worker.js
  ensureWorker();
  if (!aiWorker) {
    pendingRequestType = null;
    aiThinking = false;
    setMessage("Không thể khởi tạo bộ máy AI.");
    return;
  }

  aiWorker.postMessage({
    board: snapshot,
    aiSide: sideForSearch,
    level,
    hintOnly
  });
}

function maybeTriggerAI() {
  if (currentMode !== "computer" || gameOver || aiThinking) return;
  const aiSide = getPlayerSide() === "r" ? "b" : "r";
  if (turn !== aiSide) return;

  const level = Number(document.getElementById("aiLevel")?.value || 2);
  runEngineMove({
    requestType: "ai",
    sideForSearch: aiSide,
    level,
    hintOnly: false,
    statusText: "Máy nghĩ..."
  });
}

function requestHint() {
  if (gameOver || aiThinking) return;
  const level = Number(document.getElementById("aiLevel")?.value || 4);
  runEngineMove({
    requestType: "hint",
    sideForSearch: turn,
    level,
    hintOnly: true,
    statusText: "Đang tìm gợi ý..."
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

function renderHintArrow(boardEl) {
  if (!suggestedMove) return;
  const fr = flipped ? 9 - suggestedMove.fr : suggestedMove.fr;
  const fc = flipped ? 8 - suggestedMove.fc : suggestedMove.fc;
  const tr = flipped ? 9 - suggestedMove.tr : suggestedMove.tr;
  const tc = flipped ? 8 - suggestedMove.tc : suggestedMove.tc;

  const x1 = 5 + fc * 10;
  const y1 = 5 + fr * 10;
  const x2 = 5 + tc * 10;
  const y2 = 5 + tr * 10;

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "board-arrow-svg");
  svg.setAttribute("viewBox", "0 0 90 100");
  svg.innerHTML = `
    <defs>
      <marker id="arrowHead" markerWidth="4.5" markerHeight="4.5" refX="3.2" refY="2.25" orient="auto">
        <polygon points="0 0, 4.5 2.25, 0 4.5" fill="#f59e0b" />
      </marker>
    </defs>
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
      stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"
      opacity="0.95" marker-end="url(#arrowHead)" />
  `;
  boardEl.appendChild(svg);
}

function renderBoard() {
  const boardEl = document.getElementById("board");
  if (!boardEl) return;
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
  renderHintArrow(boardEl);

  const inCheck = XiangqiRules.isInCheck(boardState, turn);
  const canMove = XiangqiRules.hasAnyLegalMove(boardState, turn);
  const statusEl = document.getElementById("status");

  if (!canMove) {
    gameOver = currentMode !== "analysis";
    if (statusEl) statusEl.textContent = turn === "r" ? "Đen thắng" : "Đỏ thắng";
    if (currentMode === "analysis") syncFenState();
    return;
  }

  gameOver = false;
  const sideLabel = turn === "r" ? "Đỏ" : "Đen";
  if (statusEl && !aiThinking) {
    statusEl.textContent = inCheck ? `Chiếu ${sideLabel}!` : `Lượt ${sideLabel}`;
  }

  if (currentMode === "analysis") {
    syncFenState();
    const turnSel = document.getElementById("puzzleTurn");
    if (turnSel) turnSel.value = turn;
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
  if (aiThinking) return;

  if (currentMode === "analysis") {
    const tool = document.getElementById("puzzleTool")?.value || "move";
    if (tool !== "move") {
      historyStack.push({
        board: cloneBoard(boardState),
        turn,
        capturedByRed: capturedByRed.slice(),
        capturedByBlack: capturedByBlack.slice()
      });
      boardState[r][c] = tool === "erase" ? null : tool;
      selected = null;
      suggestedMove = null;
      gameOver = false;
      renderBoard();
      return;
    }
  }

  if (gameOver && currentMode !== "analysis") return;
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
    setMessage("Nước đi không hợp lệ.");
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
  setMessage("");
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
  if (currentMode === "computer" && history
