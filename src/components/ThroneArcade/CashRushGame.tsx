import React, { useCallback, useEffect, useRef, useState } from "react";
import { FaBolt, FaPlay, FaRedo, FaTrophy } from "react-icons/fa";
import { AudioService } from "../../utils/audio";
import { AchievementService } from "../../utils/achievements";
import { translate } from "../../languages/translator";

const BEST_KEY = "cocoladora_reflex_best";
const GAME_SECONDS = 30;

type TileItemKind = "poop" | "bag" | "time" | "boss" | "meeting";

interface TileOccupant {
  id: number;
  kind: TileItemKind;
  emoji: string;
  label: string;
  points: number;
  bad: boolean;
}

interface TilePop {
  id: number;
  text: string;
  positive: boolean;
}

interface CashRushGameProps {
  onBestChange?: (best: number) => void;
}

export function CashRushGame({ onBestChange }: CashRushGameProps) {
  const [phase, setPhase] = useState<"idle" | "playing" | "gameover">("idle");
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_SECONDS);
  const [tiles, setTiles] = useState<(TileOccupant | null)[]>(Array(9).fill(null));
  const [pops, setPops] = useState<Record<number, TilePop>>({});
  const [best, setBest] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
    } catch {
      return 0;
    }
  });

  const nextIdRef = useRef(1);
  const scoreRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  const clearAllTileTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const startGame = useCallback(() => {
    clearAllTileTimers();
    scoreRef.current = 0;
    setScore(0);
    setCombo(0);
    setTimeLeft(GAME_SECONDS);
    setTiles(Array(9).fill(null));
    setPops({});
    setPhase("playing");
    AudioService.playPop();
  }, [clearAllTileTimers]);

  // Countdown timer
  useEffect(() => {
    if (phase !== "playing") return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearAllTileTimers();
          setTiles(Array(9).fill(null));
          setPhase("gameover");
          AudioService.playTada();
          setBest((currBest) => {
            const nextBest = Math.max(currBest, scoreRef.current);
            if (nextBest > currBest) {
              try {
                localStorage.setItem(BEST_KEY, String(nextBest));
              } catch {}
              onBestChange?.(nextBest);
            }
            return nextBest;
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase, clearAllTileTimers, onBestChange]);

  // Spawner loop
  useEffect(() => {
    if (phase !== "playing") return;

    const spawn = () => {
      setTiles((prev) => {
        const emptyIndices = prev
          .map((item, idx) => (item === null ? idx : -1))
          .filter((idx) => idx !== -1);
        if (emptyIndices.length === 0) return prev;

        const targetIdx =
          emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
        const roll = Math.random();
        let occ: TileOccupant;
        const id = nextIdRef.current++;

        if (roll < 0.42) {
          occ = { id, kind: "poop", emoji: "💩", label: "+10", points: 10, bad: false };
        } else if (roll < 0.64) {
          occ = { id, kind: "bag", emoji: "💰", label: "+25", points: 25, bad: false };
        } else if (roll < 0.72) {
          occ = { id, kind: "time", emoji: "🧻", label: "+3s", points: 10, bad: false };
        } else if (roll < 0.88) {
          occ = { id, kind: "boss", emoji: "👔", label: "-15", points: -15, bad: true };
        } else {
          occ = { id, kind: "meeting", emoji: "📅", label: "-10", points: -10, bad: true };
        }

        const next = [...prev];
        next[targetIdx] = occ;

        // Auto-despawn duration scales faster as time runs down
        const stayMs = occ.kind === "bag" || occ.kind === "time" ? 900 : 1250;
        const tId = window.setTimeout(() => {
          setTiles((curr) =>
            curr[targetIdx]?.id === id
              ? curr.map((item, idx) => (idx === targetIdx ? null : item))
              : curr
          );
        }, stayMs);
        timersRef.current.push(tId);

        return next;
      });
    };

    spawn();
    const spawnInterval = window.setInterval(spawn, 520);
    return () => {
      window.clearInterval(spawnInterval);
      clearAllTileTimers();
    };
  }, [phase, clearAllTileTimers]);

  const handleTileTap = (idx: number) => {
    if (phase !== "playing") return;
    const item = tiles[idx];
    if (!item) return;

    // Clear tile immediately
    setTiles((prev) => prev.map((it, i) => (i === idx ? null : it)));

    const popId = nextIdRef.current++;

    if (item.bad) {
      AudioService.playHit();
      setCombo(0);
      scoreRef.current = Math.max(0, scoreRef.current + item.points);
      setScore(scoreRef.current);
      setPops((prev) => ({
        ...prev,
        [idx]: { id: popId, text: `${item.points}`, positive: false },
      }));
    } else {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      const mult = nextCombo >= 8 ? 3 : nextCombo >= 4 ? 2 : 1;
      const gained = item.points * mult;
      scoreRef.current += gained;
      setScore(scoreRef.current);

      if (item.kind === "time") {
        setTimeLeft((t) => Math.min(35, t + 3));
        AudioService.playCoin();
      } else {
        AudioService.playCombo(mult);
      }

      if (scoreRef.current >= 200) {
        AchievementService.unlock("reflex_king");
      }

      setPops((prev) => ({
        ...prev,
        [idx]: {
          id: popId,
          text: item.kind === "time" ? `+3s!` : `+${gained}`,
          positive: true,
        },
      }));
    }

    window.setTimeout(() => {
      setPops((prev) => {
        if (prev[idx]?.id !== popId) return prev;
        const copy = { ...prev };
        delete copy[idx];
        return copy;
      });
    }, 620);
  };

  const multiplier = combo >= 8 ? 3 : combo >= 4 ? 2 : 1;
  const pct = Math.min(100, (timeLeft / GAME_SECONDS) * 100);

  return (
    <div className="flex flex-col items-center w-full">
      {/* HUD */}
      <div className="w-full max-w-[360px] flex items-center justify-between gap-2 mb-2 px-1">
        <div className="flex items-center gap-2">
          <span className="font-typewriter text-lg font-bold text-primary tabular-nums">
            {score}
          </span>
          {multiplier > 1 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gold/25 text-primary-dark font-typewriter text-[11px] font-bold animate-pulse">
              <FaBolt size={9} /> x{multiplier}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={`font-typewriter text-sm font-bold tabular-nums ${
              timeLeft <= 5 && phase === "playing"
                ? "text-red-600 animate-pulse"
                : "text-secondary"
            }`}
          >
            {timeLeft}s
          </span>
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-background-dark border border-primary/15 text-[11px] font-typewriter font-bold text-primary-dark tabular-nums">
            <FaTrophy className="text-gold" size={10} />
            <span>{best}</span>
          </div>
        </div>
      </div>

      {/* Countdown Progress Bar */}
      <div className="w-full max-w-[360px] h-2 bg-background-dark rounded-full overflow-hidden mb-3 border border-primary/15">
        <div
          className={`h-full transition-all duration-300 rounded-full ${
            timeLeft <= 5 ? "bg-red-500" : "bg-gradient-to-r from-primary via-gold to-gold-soft"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* 3x3 Ceramic Bathroom Tile Grid */}
      <div className="relative w-full max-w-[360px] rounded-[1.5rem] p-3.5 bg-espresso border-2 border-primary/40 shadow-2xl select-none">
        <div className="grid grid-cols-3 gap-2.5">
          {tiles.map((item, idx) => {
            const pop = pops[idx];
            return (
              <button
                key={idx}
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleTileTap(idx);
                }}
                className={`relative aspect-square rounded-2xl border flex items-center justify-center transition-all duration-150 active:scale-95 touch-manipulation ${
                  item
                    ? item.bad
                      ? "bg-red-950/60 border-red-400/50 shadow-inner"
                      : "bg-espresso-card border-gold/55 shadow-[0_0_20px_-6px_rgba(217,155,56,0.5)]"
                    : "bg-background/[0.04] border-background/10"
                }`}
              >
                {item && (
                  <div className="animate-tile-pop flex flex-col items-center">
                    <span className="text-3xl sm:text-4xl leading-none">
                      {item.emoji}
                    </span>
                    <span
                      className={`font-typewriter text-[10px] font-bold mt-1 ${
                        item.bad ? "text-red-300" : "text-gold-soft"
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                )}

                {pop && (
                  <span
                    className={`pointer-events-none absolute top-2 font-typewriter text-xs font-bold animate-score-float ${
                      pop.positive ? "text-gold-soft" : "text-red-400"
                    }`}
                  >
                    {pop.text}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {phase === "idle" && (
          <button
            type="button"
            onClick={startGame}
            className="absolute inset-0 rounded-[1.4rem] flex flex-col items-center justify-center bg-espresso/70 backdrop-blur-[2px] p-5 text-center text-background cursor-pointer"
          >
            <span className="px-3 py-1 rounded-full bg-gold/20 border border-gold/40 text-[10px] font-typewriter uppercase tracking-[0.2em] text-gold-soft mb-2">
              ARCADE 03
            </span>
            <h3 className="font-display text-3xl font-bold text-background">
              {translate("arcadeReflex")}
            </h3>
            <p className="text-xs sm:text-sm text-background/80 mt-1.5 max-w-[260px]">
              {translate("arcadeReflexHint")}
            </p>
            <span className="mt-5 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gold text-espresso font-bold text-sm shadow-lg">
              <FaPlay size={11} />
              <span>{translate("arcadePlay")}</span>
            </span>
          </button>
        )}

        {phase === "gameover" && (
          <div className="absolute inset-0 rounded-[1.4rem] flex flex-col items-center justify-center bg-espresso/85 backdrop-blur-sm p-6 text-center text-background animate-fade-in">
            <span className="text-xs font-typewriter uppercase tracking-widest text-gold-soft font-bold">
              TEMPO ESGOTADO! ⏱️
            </span>
            <div className="font-display text-5xl font-bold text-background my-2 tabular-nums">
              {score}
            </div>
            <p className="text-xs text-background/70 mb-5 font-typewriter">
              {translate("arcadeBest")}: {best} pts
            </p>
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gold hover:bg-gold-soft text-espresso font-bold text-sm shadow-lg active:scale-95 transition-transform"
            >
              <FaRedo size={12} />
              <span>{translate("arcadePlayAgain")}</span>
            </button>
          </div>
        )}
      </div>

      <p className="text-xs text-secondary-light mt-3 text-center max-w-xs">
        Acerte em sequência para ativar combo <strong className="text-primary">x2 / x3</strong>. Toque em 🧻 para ganhar <strong className="text-primary">+3s</strong>!
      </p>
    </div>
  );
}
