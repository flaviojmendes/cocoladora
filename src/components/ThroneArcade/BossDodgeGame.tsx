import React, { useCallback, useEffect, useRef, useState } from "react";
import { FaHeart, FaPlay, FaRedo, FaShieldAlt, FaTrophy } from "react-icons/fa";
import { AudioService } from "../../utils/audio";
import { AchievementService } from "../../utils/achievements";
import { translate } from "../../languages/translator";

const BEST_KEY = "cocoladora_dodge_best";
const LOGIC_W = 360;
const LOGIC_H = 440;
const LANES = 4;
const LANE_W = LOGIC_W / LANES;

type FallingKind = "cash" | "coffee" | "bag" | "shield" | "boss" | "meeting" | "slack";

interface FallingItem {
  id: number;
  lane: number;
  y: number;
  speed: number;
  kind: FallingKind;
  emoji: string;
  points: number;
  bad: boolean;
}

interface FloatingPop {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface BossDodgeGameProps {
  onBestChange?: (best: number) => void;
}

export function BossDodgeGame({ onBestChange }: BossDodgeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cacoImgRef = useRef<HTMLImageElement | null>(null);

  const [phase, setPhase] = useState<"idle" | "playing" | "gameover">("idle");
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [combo, setCombo] = useState(1);
  const [hasShield, setHasShield] = useState(false);
  const [best, setBest] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
    } catch {
      return 0;
    }
  });

  const stateRef = useRef({
    phase: "idle" as "idle" | "playing" | "gameover",
    playerX: LOGIC_W / 2,
    targetX: LOGIC_W / 2,
    score: 0,
    lives: 3,
    combo: 1,
    streak: 0,
    shield: false,
    invulnFrames: 0,
    shakeFrames: 0,
    spawnTimer: 0,
    nextId: 1,
    items: [] as FallingItem[],
    pops: [] as FloatingPop[],
    scrollY: 0,
  });

  useEffect(() => {
    const img = new Image();
    img.src = "/caco.webp";
    img.onload = () => {
      cacoImgRef.current = img;
    };
  }, []);

  const startGame = useCallback(() => {
    const s = stateRef.current;
    s.phase = "playing";
    s.playerX = LOGIC_W / 2;
    s.targetX = LOGIC_W / 2;
    s.score = 0;
    s.lives = 3;
    s.combo = 1;
    s.streak = 0;
    s.shield = false;
    s.invulnFrames = 0;
    s.shakeFrames = 0;
    s.spawnTimer = 15;
    s.items = [];
    s.pops = [];
    setScore(0);
    setLives(3);
    setCombo(1);
    setHasShield(false);
    setPhase("playing");
    AudioService.playPop();
  }, []);

  const moveByStep = useCallback((dir: -1 | 1) => {
    const s = stateRef.current;
    if (s.phase !== "playing") return;
    const currentLane = Math.floor(s.targetX / LANE_W);
    const nextLane = Math.max(0, Math.min(LANES - 1, currentLane + dir));
    s.targetX = nextLane * LANE_W + LANE_W / 2;
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (stateRef.current.phase !== "playing") return;
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        moveByStep(-1);
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        moveByStep(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moveByStep]);

  const handlePointerToX = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || stateRef.current.phase !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * LOGIC_W;
    stateRef.current.targetX = Math.max(28, Math.min(LOGIC_W - 28, relX));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGIC_W * dpr;
    canvas.height = LOGIC_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let lastTime = performance.now();

    const spawnItem = () => {
      const s = stateRef.current;
      const lane = Math.floor(Math.random() * LANES);
      const roll = Math.random();
      const baseSpeed = Math.min(6.4, 2.9 + s.score * 0.0085);

      let kind: FallingKind = "cash";
      let emoji = "💸";
      let points = 10;
      let bad = false;

      if (roll < 0.36) {
        kind = "boss";
        emoji = "👔";
        points = 0;
        bad = true;
      } else if (roll < 0.52) {
        kind = "meeting";
        emoji = "📅";
        points = 0;
        bad = true;
      } else if (roll < 0.62) {
        kind = "slack";
        emoji = "🔔";
        points = 0;
        bad = true;
      } else if (roll < 0.68 && !s.shield) {
        kind = "shield";
        emoji = "🧻";
        points = 15;
        bad = false;
      } else if (roll < 0.78) {
        kind = "bag";
        emoji = "💰";
        points = 25;
        bad = false;
      } else if (roll < 0.88) {
        kind = "coffee";
        emoji = "☕";
        points = 15;
        bad = false;
      }

      s.items.push({
        id: s.nextId++,
        lane,
        y: -26,
        speed: baseSpeed + Math.random() * 0.9,
        kind,
        emoji,
        points,
        bad,
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(1.6, (now - lastTime) / 16.6667);
      lastTime = now;
      const s = stateRef.current;

      if (s.phase === "playing") {
        s.scrollY = (s.scrollY + 3.2 * dt) % 44;
        s.playerX += (s.targetX - s.playerX) * Math.min(1, 0.28 * dt);
        if (s.invulnFrames > 0) s.invulnFrames = Math.max(0, s.invulnFrames - dt);
        if (s.shakeFrames > 0) s.shakeFrames = Math.max(0, s.shakeFrames - dt);

        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          spawnItem();
          s.spawnTimer = Math.max(17, 36 - s.score * 0.055);
        }

        const playerY = LOGIC_H - 54;

        for (let i = s.items.length - 1; i >= 0; i--) {
          const item = s.items[i];
          item.y += item.speed * dt;
          const itemX = item.lane * LANE_W + LANE_W / 2;

          const dx = itemX - s.playerX;
          const dy = item.y - playerY;
          if (dx * dx + dy * dy < 32 * 32) {
            s.items.splice(i, 1);

            if (item.bad) {
              if (s.shield) {
                s.shield = false;
                setHasShield(false);
                s.invulnFrames = 30;
                AudioService.playPaperTear();
                s.pops.push({
                  x: itemX,
                  y: playerY - 18,
                  text: "BLOQUEOU!",
                  color: "#60a5fa",
                  life: 1,
                });
              } else if (s.invulnFrames <= 0) {
                s.lives -= 1;
                s.streak = 0;
                s.combo = 1;
                s.invulnFrames = 55;
                s.shakeFrames = 14;
                setLives(s.lives);
                setCombo(1);
                AudioService.playHit();
                s.pops.push({
                  x: itemX,
                  y: playerY - 18,
                  text: "FLAGRADO!",
                  color: "#f87171",
                  life: 1,
                });

                if (s.lives <= 0) {
                  s.phase = "gameover";
                  setPhase("gameover");
                  setTimeout(() => AudioService.playGameOver(), 100);
                  setBest((prev) => {
                    const nextBest = Math.max(prev, s.score);
                    if (nextBest > prev) {
                      try {
                        localStorage.setItem(BEST_KEY, String(nextBest));
                      } catch {}
                      onBestChange?.(nextBest);
                    }
                    return nextBest;
                  });
                }
              }
            } else {
              if (item.kind === "shield") {
                s.shield = true;
                setHasShield(true);
              }
              s.streak += 1;
              s.combo = s.streak >= 10 ? 5 : s.streak >= 6 ? 3 : s.streak >= 3 ? 2 : 1;
              const gained = item.points * s.combo;
              s.score += gained;
              setScore(s.score);
              setCombo(s.combo);
              AudioService.playCombo(s.combo);
              s.pops.push({
                x: itemX,
                y: playerY - 22,
                text: item.kind === "shield" ? "ESCUDO 🧻" : `+${gained}`,
                color: "#f0c475",
                life: 1,
              });
              if (s.score >= 150) {
                AchievementService.unlock("boss_dodger");
              }
            }
            continue;
          }

          if (item.y > LOGIC_H + 30) {
            s.items.splice(i, 1);
          }
        }
      } else {
        s.scrollY = (s.scrollY + 1.1 * dt) % 44;
      }

      for (let i = s.pops.length - 1; i >= 0; i--) {
        const pop = s.pops[i];
        pop.y -= 1.2 * dt;
        pop.life -= 0.03 * dt;
        if (pop.life <= 0) s.pops.splice(i, 1);
      }

      // --- DRAW ---
      ctx.save();
      if (s.shakeFrames > 0) {
        const mag = (s.shakeFrames / 14) * 6;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      const bg = ctx.createLinearGradient(0, 0, 0, LOGIC_H);
      bg.addColorStop(0, "#1d1713");
      bg.addColorStop(1, "#2f251e");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, LOGIC_W, LOGIC_H);

      // Lane dividers
      ctx.strokeStyle = "rgba(252, 249, 234, 0.08)";
      ctx.setLineDash([12, 16]);
      ctx.lineDashOffset = -s.scrollY;
      ctx.lineWidth = 1.5;
      for (let l = 1; l < LANES; l++) {
        ctx.beginPath();
        ctx.moveTo(l * LANE_W, 0);
        ctx.lineTo(l * LANE_W, LOGIC_H);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Falling items
      s.items.forEach((item) => {
        const x = item.lane * LANE_W + LANE_W / 2;
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, item.y, 20, 0, Math.PI * 2);
        ctx.fillStyle = item.bad
          ? "rgba(239, 68, 68, 0.2)"
          : item.kind === "shield"
          ? "rgba(96, 165, 250, 0.25)"
          : "rgba(217, 155, 56, 0.2)";
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = item.bad
          ? "rgba(248, 113, 113, 0.65)"
          : item.kind === "shield"
          ? "rgba(147, 197, 253, 0.75)"
          : "rgba(240, 196, 117, 0.65)";
        ctx.stroke();
        ctx.font = "22px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.emoji, x, item.y + 1);
        ctx.restore();
      });

      // Player Caco
      const playerY = LOGIC_H - 54;
      const blinkSkip = s.invulnFrames > 0 && Math.floor(s.invulnFrames / 5) % 2 === 0;
      if (!blinkSkip) {
        ctx.save();
        ctx.translate(s.playerX, playerY);

        if (s.shield) {
          ctx.beginPath();
          ctx.arc(0, 0, 27, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(96, 165, 250, 0.16)";
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = "#93c5fd";
          ctx.stroke();
        }

        if (cacoImgRef.current) {
          ctx.drawImage(cacoImgRef.current, -22, -22, 44, 44);
        } else {
          ctx.font = "34px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("💩", 0, 2);
        }
        ctx.restore();
      }

      // Floating pops
      s.pops.forEach((pop) => {
        ctx.globalAlpha = Math.max(0, pop.life);
        ctx.fillStyle = pop.color;
        ctx.font = "bold 14px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText(pop.text, pop.x, pop.y);
      });
      ctx.globalAlpha = 1;
      ctx.restore();

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [onBestChange]);

  return (
    <div className="flex flex-col items-center w-full">
      {/* HUD Strip */}
      <div className="w-full max-w-[360px] flex items-center justify-between gap-2 mb-3 px-1">
        <div className="flex items-center gap-2">
          <span className="font-typewriter text-lg font-bold text-primary tabular-nums">
            {score}
          </span>
          {combo > 1 && (
            <span className="px-2 py-0.5 rounded-full bg-gold/20 text-primary-dark font-typewriter text-[11px] font-bold animate-pulse">
              x{combo}
            </span>
          )}
          {hasShield && (
            <span className="text-blue-600" title="Escudo de Papel ativo">
              <FaShieldAlt size={13} />
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            {[0, 1, 2].map((idx) => (
              <FaHeart
                key={idx}
                size={13}
                className={idx < lives ? "text-red-500" : "text-[#d9ceb8]"}
              />
            ))}
          </div>
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-background-dark border border-primary/15 text-[11px] font-typewriter font-bold text-primary-dark tabular-nums">
            <FaTrophy className="text-gold" size={10} />
            <span>{best}</span>
          </div>
        </div>
      </div>

      {/* Canvas Stage */}
      <div className="relative w-full max-w-[360px] rounded-[1.5rem] overflow-hidden border-2 border-primary/40 shadow-2xl bg-espresso select-none touch-none">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerToX}
          onPointerMove={(e) => {
            if (e.buttons > 0 || e.pointerType === "touch") {
              handlePointerToX(e);
            }
          }}
          className="block w-full h-auto cursor-ew-resize"
          style={{ aspectRatio: `${LOGIC_W} / ${LOGIC_H}` }}
        />

        {phase === "idle" && (
          <button
            type="button"
            onClick={startGame}
            className="absolute inset-0 flex flex-col items-center justify-center bg-espresso/55 backdrop-blur-[2px] p-5 text-center text-background cursor-pointer"
          >
            <span className="px-3 py-1 rounded-full bg-gold/20 border border-gold/40 text-[10px] font-typewriter uppercase tracking-[0.2em] text-gold-soft mb-2">
              ARCADE 02
            </span>
            <h3 className="font-display text-3xl font-bold text-background">
              {translate("arcadeDodge")}
            </h3>
            <p className="text-xs sm:text-sm text-background/80 mt-1.5 max-w-[260px]">
              {translate("arcadeDodgeHint")}
            </p>
            <span className="mt-5 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gold text-espresso font-bold text-sm shadow-lg">
              <FaPlay size={11} />
              <span>{translate("arcadePlay")}</span>
            </span>
          </button>
        )}

        {phase === "gameover" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-espresso/85 backdrop-blur-sm p-6 text-center text-background animate-fade-in">
            <span className="text-xs font-typewriter uppercase tracking-widest text-red-300 font-bold">
              O RH TE ENCONTROU 👔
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
        Arraste o dedo na tela (ou use ← →). Pegue 🧻 para ganhar escudo contra o chefe!
      </p>
    </div>
  );
}
