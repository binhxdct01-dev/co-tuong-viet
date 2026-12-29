(() => {
  const FILES = ["a", "b", "c", "d", "e", "f", "g", "h", "i"];

  // Chuyển board (10x9, r=0 trên cùng, r=9 dưới cùng) sang FEN chuẩn cho engine
  function boardToUciFen(board, side) {
    const map = {
      rK: "K", rA: "A", rE: "B", rH: "N", rR: "R", rC: "C", rP: "P",
      bK: "k", bA: "a", bE: "b", bH: "n", bR: "r", bC: "c", bP: "p"
    };
    const rows = board.map((row) => {
      let empty = 0;
      let out = "";
      for (const cell of row) {
        if (!cell) {
          empty++;
        } else {
          if (empty) { out += empty; empty = 0; }
          out += map[cell] || "";
        }
      }
      if (empty) out += empty;
      return out;
    });
    const active = side === "b" ? "b" : "w";
    return `${rows.join("/")} ${active} - - 0 1`;
  }

  // UCI Xiangqi: cột a-i (0-8), hàng 0-9 (0 là đáy bàn cờ Đỏ, 9 là đỉnh bàn cờ Đen)
  function uciToMove(uci) {
    if (!uci || uci.length < 4) return null;
    const fc = FILES.indexOf(uci[0]);
    const frRank = Number(uci[1]);
    const tc = FILES.indexOf(uci[2]);
    const trRank = Number(uci[3]);

    if (fc < 0 || tc < 0 || Number.isNaN(frRank) || Number.isNaN(trRank)) return null;
    return {
      fr: 9 - frRank,
      fc,
      tr: 9 - trRank,
      tc
    };
  }

  const LEVEL_PARAMS = {
    1: { depth: 2, movetime: 180 },
    2: { depth: 4, movetime: 350 },
    3: { depth: 6, movetime: 700 },
    4: { depth: 9, movetime: 1200 },
    5: { depth: 12, movetime: 2000 },
    6: { depth: 16, movetime: 3200 }
  };

  let worker = null;
  let ready = false;
  let failed = false;
  let currentRequest = null;

  function init(options = {}) {
    if (worker || typeof Worker === "undefined") return;
    try {
      worker = new Worker("fs-worker.js");
      worker.onmessage = (e) => {
        const msg = e.data || {};
        if (msg.type === "ready") {
          ready = true;
          failed = false;
          return;
        }
        if (msg.type === "error") {
          ready = false;
          failed = true;
          if (currentRequest) {
            const { resolve } = currentRequest;
            currentRequest = null;
            resolve(null);
          }
          return;
        }
        if (msg.type === "search_result" && currentRequest) {
          const { resolve, timer } = currentRequest;
          clearTimeout(timer);
          currentRequest = null;
          resolve(msg.moveUci ? uciToMove(msg.moveUci) : null);
        }
      };
      worker.onerror = () => {
        ready = false;
        failed = true;
      };
      worker.postMessage({ type: "init", nnueUrl: options.nnueUrl || "" });
    } catch (_) {
      failed = true;
    }
  }

  function searchBestMove({ board, side, level = 5, hintOnly = false }) {
    return new Promise((resolve) => {
      if (!worker || !ready || failed || currentRequest) {
        resolve(null);
        return;
      }

      const cfg = LEVEL_PARAMS[Number(level)] || LEVEL_PARAMS[4];
      const depth = hintOnly ? Math.max(cfg.depth, 12) : cfg.depth;
      const movetime = hintOnly ? Math.max(cfg.movetime, 1800) : cfg.movetime;
      const fen = boardToUciFen(board, side);

      const timer = setTimeout(() => {
        if (currentRequest) {
          worker.postMessage({ type: "stop" });
          const r = currentRequest.resolve;
          currentRequest = null;
          r(null);
        }
      }, movetime + 2500);

      currentRequest = { resolve, timer };
      worker.postMessage({ type: "search", fen, depth, movetime });
    });
  }

  window.XiangqiFsEngine = {
    init,
    searchBestMove,
    isReady: () => ready && !failed
  };
})();
