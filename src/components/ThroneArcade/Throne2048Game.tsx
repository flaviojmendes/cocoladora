import React, { useCallback, useEffect, useRef, useState } from "react";
import { FaRedo, FaTrophy, FaUndo } from "react-icons/fa";
import { AudioService } from "../../utils/audio";
import { AchievementService } from "../../utils/achievements";
import { getCurrentLanguage, translate } from "../../languages/translator";

const BEST_KEY = "cocoladora_2048_best";
const SIZE = 4;

type Grid = number[][];
type Dir = "up" | "down" | "left" | "right";

interface Snapshot {
  grid: Grid;
  score: number;
}

interface Throne2048GameProps {
  onBestChange?: (best: number) => void;
}

function emptyGrid(): Grid {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

function cloneGrid(g: Grid): Grid {
  return g.map((row) => [...row]);
}

function addRandomTile(grid: Grid): Grid {
  const next = cloneGrid(grid);
  const empty: [number, number][] = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (next[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return next;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  next[r][c] = Math.random() < 0.88 ? 2 : 4;
  return next;
}

function initGrid(): Grid {
  return addRandomTile(addRandomTile(emptyGrid()));
}

function slideLine(line: number[]): { result: number[]; gained: number; merged: boolean } {
  const nonZero = line.filter((v) => v !== 0);
  const out: number[] = [];
  let gained = 0;
  let merged = false;

  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      out.push(val);
      gained += val;
      merged = true;
      i++;
    } else {
      out.push(nonZero[i]);
    }
  }
  while (out.length < SIZE) out.push(0);
  return { result: out, gained, merged };
}

function moveGrid(
  grid: Grid,
  dir: Dir
): { next: Grid; gained: number; moved: boolean; merged: boolean } {
  const next = cloneGrid(grid);
  let gained = 0;
  let moved = false;
  let merged = false;

  const process = (get: (i: number) => number, set: (i: number, v: number) => void) => {
    const line = [0, 1, 2, 3].map(get);
    const res = slideLine(line);
    gained += res.gained;
    if (res.merged) merged = true;
    for (let i = 0; i < SIZE; i++) {
      if (line[i] !== res.result[i]) moved = true;
      set(i, res.result[i]);
    }
  };

  if (dir === "left") {
    for (let r = 0; r < SIZE; r++) {
      process(
        (c) => next[r][c],
        (c, v) => (next[r][c] = v)
      );
    }
  } else if (dir === "right") {
    for (let r = 0; r < SIZE; r++) {
      process(
        (c) => next[r][SIZE - 1 - c],
        (c, v) => (next[r][SIZE - 1 - c] = v)
      );
    }
  } else if (dir === "up") {
    for (let c = 0; c < SIZE; c++) {
      process(
        (r) => next[r][c],
        (r, v) => (next[r][c] = v)
      );
    }
  } else {
    for (let c = 0; c < SIZE; c++) {
      process(
        (r) => next[SIZE - 1 - r][c],
        (r, v) => (next[SIZE - 1 - r][c] = v)
      );
    }
  }

  return { next, gained, moved, merged };
}

function hasMovesLeft(grid: Grid): boolean {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (grid[r][c] === 0) return true;
      if (c + 1 < SIZE && grid[r][c] === grid[r][c + 1]) return true;
      if (r + 1 < SIZE && grid[r][c] === grid[r + 1][c]) return true;
    }
  }
  return false;
}

function getTileMeta(val: number, isEn: boolean) {
  const map: Record<
    number,
    { emoji: string; rank: string; bg: string; fg: string }
  > = {
    2: { emoji: "🧻", rank: isEn ? "Intern" : "Estágio", bg: "bg-[#FFFDF7]", fg: "text-ink" },
    4: { emoji: "☕", rank: isEn ? "Junior" : "Júnior", bg: "bg-[#F5EBD0]", fg: "text-ink" },
    8: { emoji: "💻", rank: isEn ? "Mid" : "Pleno", bg: "bg-[#F3D899]", fg: "text-ink" },
    16: { emoji: "📊", rank: isEn ? "Senior" : "Sênior", bg: "bg-[#E0A229]", fg: "text-ink" },
    32: { emoji: "🧠", rank: "Lead", bg: "bg-[#D97736]", fg: "text-white" },
    64: { emoji: "💼", rank: isEn ? "Mgr" : "Gerente", bg: "bg-[#B85220]", fg: "text-white" },
    128: { emoji: "📈", rank: isEn ? "Dir" : "Diretor", bg: "bg-[#8A4519]", fg: "text-paper" },
    256: { emoji: "🥂", rank: "VP", bg: "bg-[#2E6699]", fg: "text-white" },
    512: { emoji: "💰", rank: "CFO", bg: "bg-[#2A7B4F]", fg: "text-white" },
    1024: { emoji: "👑", rank: "CEO", bg: "bg-[#C93B2B]", fg: "text-white" },
    2048: { emoji: "💩", rank: isEn ? "EMPEROR" : "IMPERADOR", bg: "bg-ink", fg: "text-gold-soft" },
  };
  return (
    map[val] || {
      emoji: "👑",
      rank: `${val}`,
      bg: "bg-ink",
      fg: "text-gold-soft",
    }
  );
}

export function Throne2048Game({ onBestChange }: Throne2048GameProps) {
  const [grid, setGrid] = useState<Grid>(() => initGrid());
  const [score, setScore] = useState(0);
  const [undosLeft, setUndosLeft] = useState(3);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [flushCharges, setFlushCharges] = useState(1);
  const [flushTargetMode, setFlushTargetMode] = useState(false);
  const [nextFlushAt, setNextFlushAt] = useState(250);
  const [lastGain, setLastGain] = useState<{ id: number; val: number } | null>(
    null
  );
  const [gameOver, setGameOver] = useState(false);
  const [best, setBest] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
    } catch {
      return 0;
    }
  });

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const resetGame = useCallback(() => {
    AudioService.playPop();
    setGrid(initGrid());
    setScore(0);
    setUndosLeft(3);
    setHistory([]);
    setFlushCharges(1);
    setFlushTargetMode(false);
    setNextFlushAt(250);
    setLastGain(null);
    setGameOver(false);
  }, []);

  const performMove = useCallback(
    (dir: Dir) => {
      if (gameOver) return;
      setFlushTargetMode(false);

      const { next, gained, moved, merged } = moveGrid(grid, dir);
      if (!moved) return;

      const spawned = addRandomTile(next);
      const nextScore = score + gained;

      setHistory((prev) => [...prev.slice(-4), { grid: cloneGrid(grid), score }]);
      setGrid(spawned);
      setScore(nextScore);

      if (gained > 0) {
        setLastGain({ id: Date.now(), val: gained });
        if (gained >= 32) AudioService.playCoin();
        else AudioService.playCombo(merged ? 2 : 1);
      } else {
        AudioService.playPop();
      }

      // Earn a Flush charge every 250 pts!
      if (nextScore >= nextFlushAt) {
        setFlushCharges((c) => Math.min(3, c + 1));
        setNextFlushAt((t) => t + 250);
      }

      // Check trophy (reached 256 tile!)
      let maxTile = 0;
      spawned.forEach((row) =>
        row.forEach((v) => {
          if (v > maxTile) maxTile = v;
        })
      );
      if (maxTile >= 256) {
        AchievementService.unlock("throne_2048");
      }

      if (nextScore > best) {
        setBest(nextScore);
        try {
          localStorage.setItem(BEST_KEY, String(nextScore));
        } catch {}
        onBestChange?.(nextScore);
      }

      if (!hasMovesLeft(spawned)) {
        setGameOver(true);
        AudioService.playGameOver();
      }
    },
    [grid, score, best, gameOver, nextFlushAt, onBestChange]
  );

  // Keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        performMove("up");
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        performMove("down");
      } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        performMove("left");
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        performMove("right");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [performMove]);

  const handleUndo = () => {
    if (undosLeft <= 0 || history.length === 0) return;
    AudioService.playPop();
    const prev = history[history.length - 1];
    setGrid(prev.grid);
    setScore(prev.score);
    setHistory((h) => h.slice(0, -1));
    setUndosLeft((u) => u - 1);
    setGameOver(false);
    setFlushTargetMode(false);
  };

  const handleFlushTile = (r: number, c: number) => {
    if (!flushTargetMode || flushCharges <= 0) return;
    const val = grid[r][c];
    if (val === 0 || val > 16) {
      AudioService.playHit();
      return;
    }
    const next = cloneGrid(grid);
    next[r][c] = 0;
    setGrid(next);
    setFlushCharges((ch) => ch - 1);
    setFlushTargetMode(false);
    setGameOver(false);
    AudioService.playFlush();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (flushTargetMode) return;
    touchStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || flushTargetMode) return;
    const dx = e.clientX - touchStartRef.current.x;
    const dy = e.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      performMove(dx > 0 ? "right" : "left");
    } else {
      performMove(dy > 0 ? "down" : "up");
    }
  };

  const isEn = getCurrentLanguage() === "en";

  return (
    <div className="flex flex-col items-center w-full">
      {/* Top Neo-Brutalist HUD */}
      <div className="w-full max-w-[420px] flex items-center justify-between gap-2 mb-3">
        <div className="relative flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-paper border-2 border-ink font-typewriter text-xs font-bold text-ink shadow-[2px_2px_0_#1E1814] tabular-nums">
            <span className="text-secondary-light uppercase">
              {translate("arcadeScore")}
            </span>
            <span className="text-primary text-sm">{score}</span>
          </span>
          {lastGain && (
            <span
              key={lastGain.id}
              className="font-typewriter text-xs font-bold text-emerald-700 animate-fade-in"
            >
              +{lastGain.val}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-paper border-2 border-ink text-xs font-typewriter font-bold text-ink shadow-[2px_2px_0_#1E1814] tabular-nums">
            <FaTrophy className="text-primary" size={11} />
            <span>{best}</span>
          </div>
          <button
            type="button"
            onClick={resetGame}
            aria-label={translate("arcadePlayAgain")}
            className="w-8 h-8 rounded-lg bg-paper hover:bg-gold border-2 border-ink flex items-center justify-center text-ink transition-colors"
          >
            <FaRedo size={11} />
          </button>
        </div>
      </div>

      {/* Swipeable 4x4 Neo-Brutalist Stamp Board */}
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          touchStartRef.current = null;
        }}
        className={`relative w-full max-w-[420px] aspect-square rounded-2xl p-2.5 sm:p-3 border-2 border-ink shadow-[5px_5px_0_#1E1814] select-none touch-none transition-colors ${
          flushTargetMode ? "bg-[#DCEBF7]" : "bg-[#E6D8B7]"
        }`}
      >
        <div className="grid grid-cols-4 grid-rows-4 gap-2 sm:gap-2.5 w-full h-full">
          {grid.map((row, r) =>
            row.map((val, c) => {
              if (val === 0) {
                return (
                  <div
                    key={`${r}-${c}`}
                    className="rounded-xl bg-paper/75 border-2 border-ink/15"
                  />
                );
              }
              const meta = getTileMeta(val, isEn);
              const flushable = flushTargetMode && val <= 16;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleFlushTile(r, c)}
                  className={`rounded-xl border-2 border-ink shadow-[2px_2px_0_#1E1814] flex flex-col items-center justify-center p-1 transition-transform duration-150 ${
                    meta.bg
                  } ${meta.fg} ${
                    flushable
                      ? "ring-2 ring-red-600 animate-pulse cursor-pointer scale-[0.97]"
                      : "cursor-default"
                  }`}
                >
                  <span className="text-base sm:text-xl leading-none">
                    {meta.emoji}
                  </span>
                  <span className="font-typewriter text-sm sm:text-base font-bold leading-tight tabular-nums mt-0.5">
                    {val}
                  </span>
                  <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-tight leading-none opacity-85 truncate max-w-full">
                    {meta.rank}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {gameOver && (
          <div className="absolute inset-0 rounded-2xl flex items-center justify-center bg-ink/40 backdrop-blur-[2px] p-4 animate-fade-in">
            <div className="bg-background border-2 border-ink rounded-2xl p-5 shadow-[5px_5px_0_#1E1814] text-center max-w-xs w-full">
              <span className="inline-block font-typewriter text-[10px] uppercase tracking-wider bg-red-600 text-white border-2 border-ink px-2.5 py-0.5 rounded font-bold">
                {translate("t2048GameOver")}
              </span>
              <div className="font-display text-5xl font-bold text-primary my-2 tabular-nums">
                {score}
              </div>
              <p className="text-xs text-secondary-light mb-4 font-typewriter font-bold">
                {translate("arcadeBest")}: {best}
              </p>
              <button
                type="button"
                onClick={resetGame}
                className="press-btn w-full py-2.5 px-5 rounded-xl bg-gold text-ink font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <FaRedo size={12} />
                <span>{translate("arcadePlayAgain")}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tactical Power-Ups Row: Undo & Flush Tile */}
      <div className="w-full max-w-[420px] grid grid-cols-2 gap-2.5 mt-3">
        <button
          type="button"
          disabled={undosLeft <= 0 || history.length === 0}
          onClick={handleUndo}
          className={`min-h-[44px] px-3 py-2 rounded-xl border-2 border-ink font-typewriter text-xs font-bold flex items-center justify-center gap-1.5 ${
            undosLeft > 0 && history.length > 0
              ? "press-btn bg-paper text-ink"
              : "bg-paper/60 text-secondary-light opacity-60 cursor-not-allowed"
          }`}
        >
          <FaUndo size={11} />
          <span>
            {translate("t2048Undo")} ({undosLeft})
          </span>
        </button>

        <button
          type="button"
          disabled={flushCharges <= 0}
          onClick={() => {
            AudioService.playPop();
            setFlushTargetMode((m) => !m);
          }}
          className={`min-h-[44px] px-3 py-2 rounded-xl border-2 border-ink font-typewriter text-xs font-bold flex items-center justify-center gap-1.5 ${
            flushTargetMode
              ? "bg-red-600 text-white shadow-[2px_2px_0_#1E1814]"
              : flushCharges > 0
              ? "press-btn bg-[#2E6699] text-white"
              : "bg-paper/60 text-secondary-light opacity-60 cursor-not-allowed"
          }`}
        >
          <span>🚽</span>
          <span>
            {flushTargetMode
              ? translate("t2048FlushPick")
              : `${translate("t2048FlushBtn")} (${flushCharges})`}
          </span>
        </button>
      </div>

      <p className="text-xs text-secondary-light mt-2.5 text-center max-w-md">
        {translate("t2048ControlTip")}
      </p>
    </div>
  );
}
