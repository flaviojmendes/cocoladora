import React, { useCallback, useEffect, useRef, useState } from "react";
import { FaPlay, FaRedo, FaTrophy } from "react-icons/fa";
import { AudioService } from "../../utils/audio";
import { AchievementService } from "../../utils/achievements";
import { translate } from "../../languages/translator";

const BEST_KEY = "cocoladora_flappy_best";
const LOGIC_W = 360;
const LOGIC_H = 440;

interface Pipe {
  x: number;
  gapY: number;
  gapH: number;
  passed: boolean;
  coinY?: number;
  coinTaken?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface FlappyCacoGameProps {
  onBestChange?: (best: number) => void;
}

export function FlappyCacoGame({ onBestChange }: FlappyCacoGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cacoImgRef = useRef<HTMLImageElement | null>(null);

  const [phase, setPhase] = useState<"idle" | "playing" | "gameover">("idle");
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
    } catch {
      return 0;
    }
  });

  const stateRef = useRef({
    phase: "idle" as "idle" | "playing" | "gameover",
    y: LOGIC_H * 0.45,
    vy: 0,
    score: 0,
    frame: 0,
    scrollX: 0,
    pipes: [] as Pipe[],
    particles: [] as Particle[],
    flashAlpha: 0,
  });

  useEffect(() => {
    const img = new Image();
    img.src = "/caco.webp";
    img.onload = () => {
      cacoImgRef.current = img;
    };
  }, []);

  const spawnBurst = (x: number, y: number, color: string, count = 8) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.2 + Math.random() * 2.5;
      stateRef.current.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 1,
        color,
        size: 3 + Math.random() * 3,
      });
    }
  };

  const resetAndFlap = useCallback(() => {
    const s = stateRef.current;
    if (s.phase === "idle" || s.phase === "gameover") {
      s.phase = "playing";
      s.y = LOGIC_H * 0.44;
      s.vy = -6.3;
      s.score = 0;
      s.frame = 0;
      s.pipes = [];
      s.particles = [];
      s.flashAlpha = 0;
      setScore(0);
      setPhase("playing");
      AudioService.playJump();
      spawnBurst(92, s.y + 8, "#f0c475", 6);
      return;
    }
    s.vy = -6.3;
    AudioService.playJump();
    spawnBurst(86, s.y + 10, "#fcf9ea", 5);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.code === "Space" || e.code === "ArrowUp") &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        if (stateRef.current.phase === "playing") {
          e.preventDefault();
          resetAndFlap();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [resetAndFlap]);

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

    const triggerGameOver = () => {
      const s = stateRef.current;
      if (s.phase === "gameover") return;
      s.phase = "gameover";
      s.flashAlpha = 0.55;
      setPhase("gameover");
      AudioService.playHit();
      setTimeout(() => AudioService.playGameOver(), 110);
      spawnBurst(96, s.y, "#ef4444", 14);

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
    };

    const tick = (now: number) => {
      const dt = Math.min(1.6, (now - lastTime) / 16.6667);
      lastTime = now;
      const s = stateRef.current;
      s.frame += dt;

      // Physics
      const speed = Math.min(3.8, 2.35 + s.score * 0.045);
      if (s.phase === "playing") {
        s.scrollX = (s.scrollX + speed * dt) % 48;
        s.vy += 0.34 * dt;
        s.y += s.vy * dt;

        // Spawn pipes
        const lastPipe = s.pipes[s.pipes.length - 1];
        if (!lastPipe || lastPipe.x < LOGIC_W - 188) {
          const gapH = Math.max(114, 142 - s.score * 0.8);
          const minY = 76;
          const maxY = LOGIC_H - 96 - gapH;
          const gapY = minY + Math.random() * (maxY - minY);
          s.pipes.push({
            x: LOGIC_W + 36,
            gapY,
            gapH,
            passed: false,
            coinY: Math.random() > 0.35 ? gapY + gapH / 2 : undefined,
            coinTaken: false,
          });
        }

        const cacoX = 96;
        const cacoR = 14;

        for (let i = s.pipes.length - 1; i >= 0; i--) {
          const p = s.pipes[i];
          p.x -= speed * dt;

          // Score pass
          if (!p.passed && p.x + 50 < cacoX) {
            p.passed = true;
            s.score += 1;
            setScore(s.score);
            AudioService.playPop();
            if (s.score >= 10) {
              AchievementService.unlock("flappy_pro");
            }
          }

          // Bonus coin check
          if (p.coinY && !p.coinTaken) {
            const dx = cacoX - (p.x + 25);
            const dy = s.y - p.coinY;
            if (dx * dx + dy * dy < 24 * 24) {
              p.coinTaken = true;
              s.score += 2;
              setScore(s.score);
              AudioService.playCoin();
              spawnBurst(p.x + 25, p.coinY, "#f0c475", 10);
              if (s.score >= 10) {
                AchievementService.unlock("flappy_pro");
              }
            }
          }

          // Collision with pipes
          if (cacoX + cacoR > p.x + 3 && cacoX - cacoR < p.x + 47) {
            if (s.y - cacoR < p.gapY || s.y + cacoR > p.gapY + p.gapH) {
              triggerGameOver();
            }
          }

          if (p.x < -70) {
            s.pipes.splice(i, 1);
          }
        }

        // Floor / ceiling
        if (s.y + cacoR > LOGIC_H - 36 || s.y - cacoR < 6) {
          s.y = Math.min(LOGIC_H - 36 - cacoR, Math.max(6 + cacoR, s.y));
          triggerGameOver();
        }
      } else if (s.phase === "idle") {
        s.scrollX = (s.scrollX + 0.9 * dt) % 48;
        s.y = LOGIC_H * 0.44 + Math.sin(s.frame * 0.08) * 9;
      }

      // Particles
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= 0.035 * dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      if (s.flashAlpha > 0) s.flashAlpha = Math.max(0, s.flashAlpha - 0.04 * dt);

      // --- DRAW ---
      // Warm ceramic bathroom wall background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, LOGIC_H);
      bgGrad.addColorStop(0, "#241d18");
      bgGrad.addColorStop(1, "#352a22");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, LOGIC_W, LOGIC_H);

      // Parallax bathroom tile grid
      ctx.strokeStyle = "rgba(252, 249, 234, 0.055)";
      ctx.lineWidth = 1;
      for (let x = -s.scrollX; x < LOGIC_W; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, LOGIC_H - 36);
        ctx.stroke();
      }
      for (let y = 0; y < LOGIC_H - 36; y += 48) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(LOGIC_W, y);
        ctx.stroke();
      }

      // Pipes (styled as stacked luxury toilet-paper / brass columns)
      s.pipes.forEach((p) => {
        const drawColumn = (x: number, y: number, w: number, h: number, isTop: boolean) => {
          if (h <= 0) return;
          const grad = ctx.createLinearGradient(x, 0, x + w, 0);
          grad.addColorStop(0, "#c89b52");
          grad.addColorStop(0.35, "#f5e6c8");
          grad.addColorStop(0.75, "#d99b38");
          grad.addColorStop(1, "#8c5429");
          ctx.fillStyle = grad;
          ctx.fillRect(x, y, w, h);

          // Cap rim
          const capY = isTop ? y + h - 18 : y;
          ctx.fillStyle = "#8c5429";
          ctx.fillRect(x - 4, capY, w + 8, 18);
          ctx.fillStyle = "#f0c475";
          ctx.fillRect(x - 2, capY + 2, w + 4, 4);
        };

        drawColumn(p.x, 0, 50, p.gapY, true);
        drawColumn(p.x, p.gapY + p.gapH, 50, LOGIC_H - 36 - (p.gapY + p.gapH), false);

        // Bonus Gold Coin
        if (p.coinY && !p.coinTaken) {
          const bob = Math.sin(s.frame * 0.14 + p.x) * 4;
          ctx.save();
          ctx.translate(p.x + 25, p.coinY + bob);
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.fillStyle = "#d99b38";
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = "#fcf9ea";
          ctx.stroke();
          ctx.fillStyle = "#1c1714";
          ctx.font = "bold 12px 'JetBrains Mono', monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("$", 0, 1);
          ctx.restore();
        }
      });

      // Floor strip
      ctx.fillStyle = "#1a1410";
      ctx.fillRect(0, LOGIC_H - 36, LOGIC_W, 36);
      ctx.fillStyle = "#d99b38";
      ctx.fillRect(0, LOGIC_H - 36, LOGIC_W, 3);
      ctx.fillStyle = "rgba(252,249,234,0.08)";
      for (let x = -s.scrollX; x < LOGIC_W; x += 24) {
        ctx.fillRect(x, LOGIC_H - 28, 12, 18);
      }

      // Particles
      s.particles.forEach((pt) => {
        ctx.globalAlpha = Math.max(0, pt.life);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Mascot Caco
      ctx.save();
      ctx.translate(96, s.y);
      const tilt = Math.max(-0.45, Math.min(0.65, s.vy * 0.08));
      ctx.rotate(tilt);
      if (cacoImgRef.current) {
        ctx.drawImage(cacoImgRef.current, -20, -20, 40, 40);
      } else {
        ctx.font = "30px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("💩", 0, 2);
      }
      ctx.restore();

      // Hit flash
      if (s.flashAlpha > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${s.flashAlpha})`;
        ctx.fillRect(0, 0, LOGIC_W, LOGIC_H);
      }

      // Live score watermark on canvas
      if (s.phase === "playing") {
        ctx.fillStyle = "rgba(252, 249, 234, 0.92)";
        ctx.font = "bold 34px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText(String(s.score), LOGIC_W / 2, 54);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [onBestChange]);

  const getMedal = (pts: number) => {
    if (pts >= 35) return "🏆 Platina do Trono";
    if (pts >= 20) return "🥇 Ouro";
    if (pts >= 10) return "🥈 Prata";
    if (pts >= 5) return "🥉 Bronze";
    return "🧻 Aquecendo";
  };

  return (
    <div className="flex flex-col items-center w-full">
      {/* Compact Score Header */}
      <div className="w-full max-w-[360px] flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-typewriter uppercase tracking-wider text-secondary-light">
            {translate("arcadeScore")}
          </span>
          <span className="font-typewriter text-lg font-bold text-primary tabular-nums">
            {score}
          </span>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-background-dark border border-primary/15 text-xs font-typewriter font-bold text-primary-dark tabular-nums">
          <FaTrophy className="text-gold" size={11} />
          <span>
            {translate("arcadeBest")}: {best}
          </span>
        </div>
      </div>

      {/* Interactive Game Canvas Stage */}
      <div className="relative w-full max-w-[360px] rounded-[1.5rem] overflow-hidden border-2 border-primary/40 shadow-2xl bg-espresso select-none touch-manipulation">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            e.preventDefault();
            resetAndFlap();
          }}
          className="block w-full h-auto cursor-pointer"
          style={{ aspectRatio: `${LOGIC_W} / ${LOGIC_H}` }}
        />

        {phase === "idle" && (
          <button
            type="button"
            onClick={resetAndFlap}
            className="absolute inset-0 flex flex-col items-center justify-center bg-espresso/45 backdrop-blur-[2px] p-5 text-center text-background cursor-pointer"
          >
            <span className="px-3 py-1 rounded-full bg-gold/20 border border-gold/40 text-[10px] font-typewriter uppercase tracking-[0.2em] text-gold-soft mb-2">
              ARCADE 01
            </span>
            <h3 className="font-display text-3xl font-bold text-background">
              {translate("arcadeFlappy")}
            </h3>
            <p className="text-xs sm:text-sm text-background/80 mt-1.5 max-w-[240px]">
              {translate("arcadeTapToStart")}
            </p>
            <span className="mt-5 inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gold text-espresso font-bold text-sm shadow-lg">
              <FaPlay size={11} />
              <span>{translate("arcadePlay")}</span>
            </span>
          </button>
        )}

        {phase === "gameover" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-espresso/80 backdrop-blur-sm p-6 text-center text-background animate-fade-in">
            <span className="text-xs font-typewriter uppercase tracking-widest text-gold-soft font-bold">
              {getMedal(score)}
            </span>
            <div className="font-display text-5xl font-bold text-background my-2 tabular-nums">
              {score}
            </div>
            <p className="text-xs text-background/70 mb-5 font-typewriter">
              {translate("arcadeBest")}: {best} pts
            </p>
            <button
              type="button"
              onClick={resetAndFlap}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gold hover:bg-gold-soft text-espresso font-bold text-sm shadow-lg active:scale-95 transition-transform"
            >
              <FaRedo size={12} />
              <span>{translate("arcadePlayAgain")}</span>
            </button>
          </div>
        )}
      </div>

      <p className="text-xs text-secondary-light mt-3 text-center max-w-xs">
        Pegue as moedas douradas (<strong className="text-primary">+2</strong>) entre as torres para subir o placar mais rápido.
      </p>
    </div>
  );
}
