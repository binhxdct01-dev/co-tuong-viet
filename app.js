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

let aiWorker = null;
let aiThinking = false;
let pendingRequestType = null; // "ai" | "hint" | "puzzle"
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

    if (type === "hint" || type === "puzzle") {
      suggestedMove = m;
      const msgEl = document.getElementById("message");
      if (msgEl) {
        msgEl.textContent =
          `Gợi ý: (${m.fr + 1},${m.fc + 1}) → (${m.tr + 1},${m.tc + 1}) (điểm ${e.data.score ?? 0})`;
      }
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
    const msgEl = document.getElementById("message");
    if (msgEl) msgEl.textContent = "Lỗi Web Worker AI. Kiểm tra lại ai-worker.js.";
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
  const statusEl = document.getElementById("status");
  if (statusEl) statusEl.textContent = "Máy đang suy nghĩ...";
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
      stroke="#f59e0b" stroke-width="2.1" stroke-linecap="round"
      opacity="0.92" marker-end="url(#arrowHead)" />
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
  renderHintArrow(boardEl);

  const inCheck = XiangqiRules.isInCheck(boardState, turn);
  const canMove = XiangqiRules.hasAnyLegalMove(boardState, turn);
  const statusEl = document.getElementById("status");
  const msgEl = document.getElementById("message");

  if (!canMove) {
    gameOver = currentMode !== "analysis";
    if (statusEl) {
      statusEl.textContent = turn === "r"
        ? "Quân Đen thắng (Chiếu bí / Hết nước)"
        : "Quân Đỏ thắng (Chiếu bí / Hết nước)";
    }
    if (msgEl && currentMode !== "analysis") {
      msgEl.textContent = "Ván cờ đã kết thúc. Bấm Chơi lại để bắt đầu ván mới.";
    }
    if (currentMode === "analysis") syncFenBox();
    return;
  }

  gameOver = false;
  const sideLabel = turn === "r" ? "Quân Đỏ" : "Quân Đen";
  if (statusEl && !aiThinking) {
    statusEl.textContent = inCheck ? `CẢNH BÁO: ${sideLabel} đang bị chiếu!` : `Đến lượt ${sideLabel}`;
  }
  if (msgEl && !suggestedMove && currentMode !== "analysis") {
    msgEl.textContent =
      `Đỏ đã ăn: ${capturedByRed.map(k => PIECE_NAMES[k]).join(" ") || "—"} | ` +
      `Đen đã ăn: ${capturedByBlack.map(k => PIECE_NAMES[k]).join(" ") || "—"}`;
  }

  if (currentMode === "analysis") {
    syncFenBox();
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

  // Chế độ Cờ thế: đặt/xóa quân trực tiếp lên bàn cờ
  if (currentMode === "analysis") {
    const toolEl = document.getElementById("puzzleTool");
    const tool = toolEl ? toolEl.value : "move";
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
      const msgEl = document.getElementById("message");
      if (msgEl) {
        msgEl.textContent = tool === "erase"
          ? `Đã xóa quân tại (${r + 1}, ${c + 1}).`
          : `Đã đặt ${PIECE_NAMES[tool] || tool} tại (${r + 1}, ${c + 1}).`;
      }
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
    const msgEl = document.getElementById("message");
    if (msgEl) {
      msgEl.textContent =
        "Nước đi không hợp lệ (kiểm tra cản Mã, Pháo, chống chiếu hoặc 2 Tướng đối mặt).";
    }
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
  selected = null;

  const aiBar = document.getElementById("aiBar");
  const puzzleBar = document.getElementById("puzzleBar");
  const lessonBar = document.getElementById("lessonBar");
  if (aiBar) aiBar.style.display = mode === "computer" ? "flex" : "none";
  if (puzzleBar) puzzleBar.style.display = mode === "analysis" ? "flex" : "none";
  if (lessonBar) lessonBar.style.display = mode === "lesson" ? "flex" : "none";

  const titles = {
    human: "Hai người chơi",
    computer: "Đấu với máy",
    lesson: "Học chơi cờ",
    analysis: "Cờ thế"
  };
  const titleEl = document.getElementById("modeTitle");
  if (titleEl) titleEl.textContent = titles[mode] || "Hai người chơi";
  flipped = (mode === "computer" && getPlayerSide() === "b");

  if (mode === "analysis") {
    refreshPuzzleLibrarySelect();
    syncFenBox();
    renderBoard();
    const msgEl = document.getElementById("message");
    if (msgEl) msgEl.textContent = "Chọn quân ở ô 'Di chuyển / Chơi' để đặt/xóa quân trực tiếp lên bàn cờ.";
    return;
  }

  if (mode === "lesson") {
    populateLessonSelect();
    selectLesson(currentLessonId);
    return;
  }

  renderBoard();
}

function saveGameLocal() {
  localStorage.setItem(SAVE_KEY, JSON.stringify({
    boardState, turn, capturedByRed, capturedByBlack, currentMode,
    playerSide: getPlayerSide(),
    level: document.getElementById("aiLevel")?.value || "2"
  }));
  const msgEl = document.getElementById("message");
  if (msgEl) msgEl.textContent = "Đã lưu ván cờ vào máy.";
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

/* ====== CỜ THẾ / FEN / THƯ VIỆN ====== */
function boardToFen(board, side) {
  const map = {
    rK: "K", rA: "A", rE: "B", rH: "N", rR: "R", rC: "C", rP: "P",
    bK: "k", bA: "a", bE: "b", bH: "n", bR: "r", bC: "c", bP: "p"
  };
  const rows = board.map(row => {
    let empty = 0, out = "";
    for (const cell of row) {
      if (!cell) empty++;
      else {
        if (empty) { out += empty; empty = 0; }
        out += map[cell] || "";
      }
    }
    if (empty) out += empty;
    return out;
  });
  return `${rows.join("/")} ${side}`;
}

function fenToBoard(fenStr) {
  const parts = String(fenStr || "").trim().split(/\s+/);
  const rows = parts[0].split("/");
  if (rows.length !== 10) throw new Error("FEN cần đủ 10 hàng.");
  const rev = {
    K: "rK", A: "rA", B: "rE", N: "rH", R: "rR", C: "rC", P: "rP",
    k: "bK", a: "bA", b: "bE", n: "bH", r: "bR", c: "bC", p: "bP"
  };
  const grid = rows.map(rStr => {
    const row = [];
    for (const ch of rStr) {
      if (/[1-9]/.test(ch)) {
        const n = Number(ch);
        for (let i = 0; i < n; i++) row.push(null);
      } else if (rev[ch]) {
        row.push(rev[ch]);
      } else {
        throw new Error(`Ký tự FEN không hợp lệ: ${ch}`);
      }
    }
    if (row.length !== 9) throw new Error("Mỗi hàng FEN cần đúng 9 cột.");
    return row;
  });
  const side = parts[1] === "b" ? "b" : "r";
  return { board: grid, turn: side };
}

function syncFenBox() {
  const el = document.getElementById("fenInput");
  if (el) el.value = boardToFen(boardState, turn);
}

function clearPuzzleBoard() {
  boardState = Array.from({ length: 10 }, () => Array(9).fill(null));
  selected = null;
  suggestedMove = null;
  historyStack = [];
  gameOver = false;
  renderBoard();
}

function loadDefaultPuzzle() {
  const parsed = fenToBoard(SAMPLE_PUZZLE_FEN);
  boardState = parsed.board;
  turn = parsed.turn;
  selected = null;
  suggestedMove = null;
  historyStack = [];
  gameOver = false;
  renderBoard();
}

function syncPuzzleTurn() {
  turn = document.getElementById("puzzleTurn")?.value || "r";
  suggestedMove = null;
  renderBoard();
}

function applyFenInput() {
  try {
    const raw = document.getElementById("fenInput")?.value || "";
    const parsed = fenToBoard(raw);
    boardState = parsed.board;
    turn = parsed.turn;
    selected = null;
    suggestedMove = null;
    historyStack = [];
    gameOver = false;
    renderBoard();
    const msgEl = document.getElementById("message");
    if (msgEl) msgEl.textContent = "Đã nạp thế cờ từ FEN.";
  } catch (err) {
    alert(err.message || "FEN không hợp lệ.");
  }
}

function copyFen() {
  const fen = boardToFen(boardState, turn);
  if (document.getElementById("fenInput")) document.getElementById("fenInput").value = fen;
  navigator.clipboard?.writeText(fen).catch(() => {});
  const msgEl = document.getElementById("message");
  if (msgEl) msgEl.textContent = "Đã xuất FEN: " + fen;
}

function validatePuzzlePosition() {
  let rKings = 0, bKings = 0;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      if (boardState[r][c] === "rK") rKings++;
      if (boardState[r][c] === "bK") bKings++;
    }
  }
  if (rKings !== 1 || bKings !== 1) return "Thế cờ cần có đúng 1 Tướng Đỏ và 1 Tướng Đen.";
  if (XiangqiRules.isInCheck(boardState, turn === "r" ? "b" : "r")) {
    return "Bên vừa đi không thể đang để lộ Tướng bị ăn.";
  }
  return null;
}

function analyzePuzzle() {
  if (aiThinking) return;
  const err = validatePuzzlePosition();
  const msgEl = document.getElementById("message");
  if (err) {
    if (msgEl) msgEl.textContent = err;
    return;
  }
  ensureWorker();
  if (!aiWorker) return;
  aiThinking = true;
  pendingRequestType = "puzzle";
  const statusEl = document.getElementById("status");
  if (statusEl) statusEl.textContent = "Đang phân tích thế cờ...";
  aiWorker.postMessage({
    board: cloneBoard(boardState),
    aiSide: turn,
    level: 5,
    hintOnly: true
  });
}

function applySuggestedMove() {
  const msgEl = document.getElementById("message");
  if (!suggestedMove || aiThinking) {
    if (msgEl) msgEl.textContent = "Hãy bấm 'Phân tích thế cờ' trước.";
    return;
  }
  const m = suggestedMove;
  executeMove(m.fr, m.fc, m.tr, m.tc);
  analyzePuzzle();
}

function refreshPuzzleLibrarySelect() {
  const sel = document.getElementById("puzzleLibrary");
  if (!sel) return;
  const list = JSON.parse(localStorage.getItem(PUZZLE_LIB_KEY) || "[]");
  sel.innerHTML = `<option value="">-- Thư viện thế cờ (${list.length}) --</option>` +
    list.map((p, i) => `<option value="${i}">${p.name}</option>`).join("");
}

function savePuzzleToLibrary() {
  const fen = boardToFen(boardState, turn);
  const name = prompt("Đặt tên thế cờ:", `Thế cờ #${Date.now().toString().slice(-4)}`);
  if (!name) return;
  const list = JSON.parse(localStorage.getItem(PUZZLE_LIB_KEY) || "[]");
  list.unshift({ name, fen });
  localStorage.setItem(PUZZLE_LIB_KEY, JSON.stringify(list.slice(0, 30)));
  refreshPuzzleLibrarySelect();
  const msgEl = document.getElementById("message");
  if (msgEl) msgEl.textContent = `Đã lưu "${name}".`;
}

function loadSavedPuzzle() {
  const sel = document.getElementById("puzzleLibrary");
  if (!sel || sel.value === "") return;
  const list = JSON.parse(localStorage.getItem(PUZZLE_LIB_KEY) || "[]");
  const item = list[Number(sel.value)];
  if (!item) return;
  document.getElementById("fenInput").value = item.fen;
  applyFenInput();
}

/* ====== HỌC CHƠI CỜ (12 BÀI) ====== */
function populateLessonSelect() {
  const sel = document.getElementById("lessonSelect");
  if (!sel || typeof XiangqiLessons === "undefined") return;
  const done = new Set(XiangqiLessons.loadProgress());
  sel.innerHTML = XiangqiLessons.all.map(l =>
    `<option value="${l.id}">${done.has(l.id) ? "✓ " : ""}${l.title}</option>`
  ).join("");
  sel.value = String(currentLessonId);
  updateLessonProgressBadge();
}

function updateLessonProgressBadge() {
  const badge = document.getElementById("lessonProgress");
  if (!badge || typeof XiangqiLessons === "undefined") return;
  const doneCount = XiangqiLessons.loadProgress().length;
  badge.textContent = `${doneCount}/${XiangqiLessons.all.length} hoàn thành`;
}

function renderLessonQuiz(lesson) {
  const box = document.getElementById("lessonQuiz");
  if (!box || !lesson.quiz) return;
  const done = new Set(XiangqiLessons.loadProgress()).has(lesson.id);

  box.innerHTML = `
    <div><strong>Kiểm tra nhanh:</strong> ${lesson.quiz.question} ${done ? '<span style="color:#34d399;">(Đã qua)</span>' : ""}</div>
    <div class="lesson-quiz-options">
      ${lesson.quiz.options.map((opt, idx) =>
        `<button type="button" onclick="answerLessonQuiz(${lesson.id}, ${idx})">${opt}</button>`
      ).join("")}
    </div>
    <div id="lessonQuizResult" style="font-size:12.5px;color:#ffd56b;"></div>
  `;
}

function answerLessonQuiz(lessonId, choiceIdx) {
  const lesson = XiangqiLessons.getLesson(lessonId);
  const res = document.getElementById("lessonQuizResult");
  if (!res) return;

  if (choiceIdx === lesson.quiz.answer) {
    XiangqiLessons.markCompleted(lessonId);
    populateLessonSelect();
    renderLessonQuiz(lesson);
    const updatedRes = document.getElementById("lessonQuizResult");
    if (updatedRes) updatedRes.textContent = "Chính xác! Tiến độ bài học đã được lưu.";
  } else {
    res.textContent = "Chưa đúng, hãy xem lại hướng dẫn trên bàn cờ và thử lại.";
  }
}

function selectLesson(id) {
  currentLessonId = Number(id) || 1;
  const lesson = XiangqiLessons.getLesson(currentLessonId);
  const parsed = fenToBoard(lesson.fen);

  boardState = parsed.board;
  turn = parsed.turn;
  selected = lesson.focus ? { r: lesson.focus.r, c: lesson.focus.c } : null;
  suggestedMove = null;
  historyStack = [];
  capturedByRed = [];
  capturedByBlack = [];
  gameOver = false;

  const guide = document.getElementById("lessonGuide");
  if (guide) guide.textContent = lesson.guide;
  renderLessonQuiz(lesson);
  renderBoard();
}

loadSettings();
newGame();
