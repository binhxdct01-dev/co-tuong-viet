const CDN_BASE = "https://cdn.jsdelivr.net/npm/fairy-stockfish-nnue.wasm/";

let engine = null;
let ready = false;
let pendingResolver = null;
let initTimer = null;

function finishPending(bestmove) {
  if (pendingResolver) {
    const resolve = pendingResolver;
    pendingResolver = null;
    resolve(bestmove || null);
  }
}

function handleEngineLine(line) {
  if (typeof line !== "string") return;
  const text = line.trim();
  if (!text) return;

  if (text === "uciok") {
    engine.postMessage("setoption name UCI_Variant value xiangqi");
    engine.postMessage("isready");
    return;
  }

  if (text === "readyok") {
    ready = true;
    clearTimeout(initTimer);
    self.postMessage({ type: "ready" });
    return;
  }

  if (text.startsWith("bestmove")) {
    const parts = text.split(/\s+/);
    const move = parts[1] && parts[1] !== "(none)" ? parts[1] : null;
    finishPending(move);
  }
}

function initEngine(nnueUrl) {
  clearTimeout(initTimer);
  initTimer = setTimeout(() => {
    if (!ready) {
      self.postMessage({ type: "error", reason: "WASM_INIT_TIMEOUT" });
    }
  }, 12000);

  try {
    importScripts(CDN_BASE + "stockfish.js");
    const factory = self.Stockfish || self.Module;
    if (typeof factory !== "function") {
      self.postMessage({ type: "error", reason: "NO_STOCKFISH_FACTORY" });
      return;
    }

    const maybePromise = factory({
      locateFile: (path) => CDN_BASE + path
    });

    Promise.resolve(maybePromise).then((instance) => {
      engine = instance;
      if (engine && typeof engine.addMessageListener === "function") {
        engine.addMessageListener(handleEngineLine);
      } else if (typeof self.onmessage === "function") {
        // Một số build gắn listener qua onmessage
      }
      engine.postMessage("uci");
      if (nnueUrl) {
        engine.postMessage(`setoption name EvalFile value ${nnueUrl}`);
      }
    }).catch((err) => {
      self.postMessage({ type: "error", reason: err?.message || "WASM_LOAD_FAILED" });
    });
  } catch (err) {
    self.postMessage({ type: "error", reason: err?.message || "IMPORT_FAILED" });
  }
}

self.onmessage = (e) => {
  const data = e.data || {};

  if (data.type === "init") {
    initEngine(data.nnueUrl || "");
    return;
  }

  if (data.type === "stop" && engine) {
    engine.postMessage("stop");
    return;
  }

  if (data.type === "search") {
    if (!engine || !ready) {
      self.postMessage({ type: "search_result", moveUci: null, fallback: true });
      return;
    }

    const { fen, movetime = 1200, depth = 12, multiPv = 1 } = data;
    pendingResolver = (moveUci) => {
      self.postMessage({ type: "search_result", moveUci, fallback: !moveUci });
    };

    engine.postMessage("stop");
    engine.postMessage("ucinewgame");
    engine.postMessage("setoption name UCI_Variant value xiangqi");
    if (multiPv > 1) {
      engine.postMessage(`setoption name MultiPV value ${multiPv}`);
    }
    engine.postMessage(`position fen ${fen}`);
    engine.postMessage(`go depth ${depth} movetime ${movetime}`);
  }
};
