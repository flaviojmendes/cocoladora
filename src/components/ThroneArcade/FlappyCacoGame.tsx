import React, { useCallback, useEffect, useRef, useState } from "react";
import { FaBolt, FaMagnet, FaPlay, FaRedo, FaTrophy } from "react-icons/fa";
import { AudioService } from "../../utils/audio";
import { AchievementService } from "../../utils/achievements";
import { translate } from "../../languages/translator";

const BEST_KEY = "cocoladora_flappy_best";
const LOGIC_W = 440;
const LOGIC_H = 380;
const FLOOR_H = 38;

interface Pillar {
  x: number;
  baseGapY: number;
  gapY: number;
  gapH: number;
  passed: boolean;
  oscAmp: number;
  oscPhase: number;
  oscSpeed: number;
  item?: {
    kind: "coin" | "magnet" | "turbo";
    x: number;
    y: number;
    taken: boolean;
  };
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
  outlined?: boolean;
}

interface FloatingLabel {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface FlappyCacoGameProps {
  onBestChange?: (best: number) => void;
}

export function FlappyCacoGame({ onBestChange }: FlappyCacoGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cacoImgRef = useRef<HTMLImageElement | null>(null);

  const [phase, setPhase] = useState<"idle" | "playing" | "gameover">("idle");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [magnetSec, setMagnetSec] = useState(0);
  const [turboSec, setTurboSec] = useState(0);
  const [best, setBest] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
    } catch {
      return 0;
    }
  });

  const stateRef = useRef({
    phase: "idle" as "idle" | "playing" | "gameover",
    y: LOGIC_H * 0.44,
    vy: 0,
    score: 0,
    streak: 0,
    frame: 0,
    scrollFloor: 0,
    scrollSkyline: 0,
    scrollClouds: 0,
    magnetTimer: 0,
    turboTimer: 0,
    shakeFrames: 0,
    pillars: [] as Pillar[],
    particles: [] as Particle[],
    labels: [] as FloatingLabel[],
    trail: [] as { x: number; y: number; alpha: number }[],
  });

  useEffect(() => {
    const img = new Image();
    img.src = "/caco.webp";
    img.onload = () => {
      cacoImgRef.current = img;
    };
  }, []);

  const spawnBurst = (
    x: number,
    y: number,
    color: string,
    count = 8,
    outlined = true
  ) => {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const spd = 1.4 + Math.random() * 2.8;
      stateRef.current.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 1,
        color,
        size: 3.5 + Math.random() * 3.5,
        outlined,
      });
    }
  };

  const resetAndFlap = useCallback(() => {
    const s = stateRef.current;
    if (s.phase === "idle" || s.phase === "gameover") {
      s.phase = "playing";
      s.y = LOGIC_H * 0.44;
      s.vy = -5.9;
      s.score = 0;
      s.streak = 0;
      s.frame = 0;
      s.magnetTimer = 0;
      s.turboTimer = 0;
      s.shakeFrames = 0;
      s.pillars = [];
      s.particles = [];
      s.labels = [];
      s.trail = [];
      setScore(0);
      setStreak(0);
      setMagnetSec(0);
      setTurboSec(0);
      setPhase("playing");
      AudioService.playJump();
      spawnBurst(104, s.y + 10, "#FFFDF7", 7, true);
      return;
    }
    s.vy = -5.9;
    AudioService.playJump();
    spawnBurst(96, s.y + 11, "#FFFDF7", 5, true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") &&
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
    let lastHudSync = 0;

    const triggerGameOver = () => {
      const s = stateRef.current;
      if (s.phase === "gameover") return;
      s.phase = "gameover";
      s.shakeFrames = 14;
      setPhase("gameover");
      setMagnetSec(0);
      setTurboSec(0);
      AudioService.playHit();
      setTimeout(() => AudioService.playGameOver(), 110);
      spawnBurst(110, s.y, "#C93B2B", 16, true);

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

    const drawRoundRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    const drawCloud = (x: number, y: number, scale: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);
      ctx.fillStyle = "#FFFDF7";
      ctx.strokeStyle = "#1E1814";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, 10);
      ctx.lineTo(28, 10);
      ctx.arc(28, 0, 10, Math.PI * 0.5, -Math.PI * 0.5, true);
      ctx.arc(10, -8, 15, 0, Math.PI, true);
      ctx.arc(-14, -2, 12, -Math.PI * 0.4, Math.PI * 0.5, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(1.6, (now - lastTime) / 16.6667);
      lastTime = now;
      const s = stateRef.current;
      s.frame += dt;

      const isTurbo = s.turboTimer > 0;
      const baseSpeed = Math.min(4.2, 2.55 + s.score * 0.035);
      const speed = isTurbo ? baseSpeed * 1.55 : baseSpeed;

      if (s.phase === "playing") {
        s.scrollFloor = (s.scrollFloor + speed * dt) % 28;
        s.scrollSkyline = (s.scrollSkyline + speed * 0.35 * dt) % 440;
        s.scrollClouds = (s.scrollClouds + speed * 0.16 * dt) % 520;

        if (s.magnetTimer > 0) s.magnetTimer = Math.max(0, s.magnetTimer - dt / 60);
        if (s.turboTimer > 0) s.turboTimer = Math.max(0, s.turboTimer - dt / 60);
        if (s.shakeFrames > 0) s.shakeFrames = Math.max(0, s.shakeFrames - dt);

        if (now - lastHudSync > 120) {
          lastHudSync = now;
          setMagnetSec(Math.ceil(s.magnetTimer));
          setTurboSec(Math.ceil(s.turboTimer));
        }

        s.vy += (isTurbo ? 0.2 : 0.33) * dt;
        s.y += s.vy * dt;

        // Turbo trail
        if (isTurbo && Math.floor(s.frame) % 2 === 0) {
          s.trail.push({ x: 110, y: s.y, alpha: 0.75 });
        }
        for (let i = s.trail.length - 1; i >= 0; i--) {
          s.trail[i].x -= speed * dt;
          s.trail[i].alpha -= 0.06 * dt;
          if (s.trail[i].alpha <= 0) s.trail.splice(i, 1);
        }

        // Spawn pillars
        const lastPillar = s.pillars[s.pillars.length - 1];
        if (!lastPillar || lastPillar.x < LOGIC_W - 196) {
          const gapH = Math.max(106, 134 - s.score * 0.65);
          const minY = 58;
          const maxY = LOGIC_H - FLOOR_H - 58 - gapH;
          const baseGapY = minY + Math.random() * Math.max(10, maxY - minY);
          const canMove = s.score >= 6 && Math.random() < 0.45;
          const roll = Math.random();
          let itemKind: "coin" | "magnet" | "turbo" | null = "coin";
          if (roll < 0.13) itemKind = "turbo";
          else if (roll < 0.25) itemKind = "magnet";
          else if (roll > 0.85) itemKind = null;

          s.pillars.push({
            x: LOGIC_W + 40,
            baseGapY,
            gapY: baseGapY,
            gapH,
            passed: false,
            oscAmp: canMove ? 18 + Math.random() * 14 : 0,
            oscPhase: Math.random() * Math.PI * 2,
            oscSpeed: 0.032 + Math.random() * 0.015,
            item: itemKind
              ? {
                  kind: itemKind,
                  x: LOGIC_W + 67,
                  y: baseGapY + gapH / 2,
                  taken: false,
                }
              : undefined,
          });
        }

        const cacoX = 110;
        const cacoR = 14;

        for (let i = s.pillars.length - 1; i >= 0; i--) {
          const p = s.pillars[i];
          p.x -= speed * dt;
          if (p.oscAmp > 0) {
            p.gapY =
              p.baseGapY + Math.sin(s.frame * p.oscSpeed + p.oscPhase) * p.oscAmp;
          }

          if (p.item && !p.item.taken) {
            p.item.x -= speed * dt;
            if (p.oscAmp > 0 && p.item.kind !== "coin") {
              p.item.y = p.gapY + p.gapH / 2;
            }
            // Magnet pulls coins smoothly toward Caco
            if (s.magnetTimer > 0 && p.item.kind === "coin") {
              const dx = cacoX - p.item.x;
              const dy = s.y - p.item.y;
              const dist = Math.hypot(dx, dy);
              if (dist < 175 && dist > 1) {
                p.item.x += (dx / dist) * 6.5 * dt;
                p.item.y += (dy / dist) * 6.5 * dt;
              }
            }

            const dx = cacoX - p.item.x;
            const dy = s.y - p.item.y;
            const hitR = p.item.kind === "turbo" ? 30 : 25;
            if (dx * dx + dy * dy < hitR * hitR) {
              p.item.taken = true;
              if (p.item.kind === "coin") {
                s.streak += 1;
                setStreak(s.streak);
                const mult = s.streak >= 6 ? 3 : s.streak >= 3 ? 2 : 1;
                const pts = 2 * mult;
                s.score += pts;
                setScore(s.score);
                AudioService.playCombo(mult);
                spawnBurst(p.item.x, p.item.y, "#E0A229", 10, true);
                s.labels.push({
                  x: p.item.x,
                  y: p.item.y - 10,
                  text: mult > 1 ? `+${pts} x${mult}!` : `+${pts}`,
                  color: "#8A4519",
                  life: 1,
                });
              } else if (p.item.kind === "magnet") {
                s.magnetTimer = 6.5;
                setMagnetSec(7);
                s.score += 2;
                setScore(s.score);
                AudioService.playPaperTear();
                spawnBurst(p.item.x, p.item.y, "#2E6699", 12, true);
                s.labels.push({
                  x: p.item.x,
                  y: p.item.y - 10,
                  text: translate("flappyMagnetLabel"),
                  color: "#2E6699",
                  life: 1,
                });
              } else if (p.item.kind === "turbo") {
                s.turboTimer = 2.4;
                setTurboSec(3);
                s.score += 4;
                setScore(s.score);
                AudioService.playCoin();
                spawnBurst(p.item.x, p.item.y, "#E0A229", 14, true);
                s.labels.push({
                  x: p.item.x,
                  y: p.item.y - 12,
                  text: translate("flappyTurboLabel"),
                  color: "#8A4519",
                  life: 1,
                });
              }
              if (s.score >= 10) AchievementService.unlock("flappy_pro");
            }
          }

          // Pass pillar
          if (!p.passed && p.x + 54 < cacoX) {
            p.passed = true;
            s.score += 1;
            setScore(s.score);
            if (p.item && !p.item.taken && p.item.kind === "coin") {
              s.streak = 0;
              setStreak(0);
            }
            AudioService.playPop();
            if (s.score >= 10) AchievementService.unlock("flappy_pro");
          }

          // Collision (Turbo makes you smash invincibly!)
          if (cacoX + cacoR > p.x + 3 && cacoX - cacoR < p.x + 51) {
            if (s.y - cacoR < p.gapY || s.y + cacoR > p.gapY + p.gapH) {
              if (isTurbo) {
                s.shakeFrames = 4;
                spawnBurst(cacoX + 16, s.y, "#E0A229", 6, true);
              } else {
                triggerGameOver();
              }
            }
          }

          if (p.x < -80) s.pillars.splice(i, 1);
        }

        // Floor / ceiling
        if (s.y + cacoR > LOGIC_H - FLOOR_H) {
          s.y = LOGIC_H - FLOOR_H - cacoR;
          if (isTurbo) {
            s.vy = -5.2;
          } else {
            triggerGameOver();
          }
        }
        if (s.y - cacoR < 6) {
          s.y = 6 + cacoR;
          s.vy = 0.8;
        }
      } else if (s.phase === "idle") {
        s.scrollFloor = (s.scrollFloor + 1.1 * dt) % 28;
        s.scrollSkyline = (s.scrollSkyline + 0.4 * dt) % 440;
        s.scrollClouds = (s.scrollClouds + 0.25 * dt) % 520;
        s.y = LOGIC_H * 0.44 + Math.sin(s.frame * 0.08) * 9;
      }

      // Particles & labels
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 0.08 * dt;
        pt.life -= 0.032 * dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.labels.length - 1; i >= 0; i--) {
        const lb = s.labels[i];
        lb.y -= 1.1 * dt;
        lb.life -= 0.025 * dt;
        if (lb.life <= 0) s.labels.splice(i, 1);
      }

      // --- NEO-BRUTALIST ILLUSTRATED RENDER ---
      ctx.save();
      if (s.shakeFrames > 0) {
        const mag = (s.shakeFrames / 14) * 7;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // 1. Warm Editorial Parchment Sky
      const sky = ctx.createLinearGradient(0, 0, 0, LOGIC_H - FLOOR_H);
      sky.addColorStop(0, "#F8F2E2");
      sky.addColorStop(1, "#EDE0BE");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, LOGIC_W, LOGIC_H);

      // Subtle riso halftone dots
      ctx.fillStyle = "rgba(30, 24, 20, 0.045)";
      for (let gx = 12; gx < LOGIC_W; gx += 20) {
        for (let gy = 12; gy < LOGIC_H - FLOOR_H; gy += 20) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Editorial Mustard Sun with dashed ink orbit
      ctx.save();
      ctx.translate(356, 68);
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fillStyle = "#E0A229";
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "#1E1814";
      ctx.stroke();
      ctx.rotate(s.frame * 0.008);
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(30,24,20,0.45)";
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 3. Parallax Comic Clouds
      const cOff = s.scrollClouds;
      drawCloud(((120 - cOff + 520) % 520) - 40, 56, 0.9);
      drawCloud(((300 - cOff + 520) % 520) - 40, 96, 0.72);
      drawCloud(((460 - cOff + 520) % 520) - 40, 52, 0.8);

      // 4. Parallax Office Skyline Silhouette
      const buildings = [
        { x: 0, w: 46, h: 66 },
        { x: 46, w: 38, h: 98 },
        { x: 84, w: 54, h: 54 },
        { x: 138, w: 48, h: 112 },
        { x: 186, w: 62, h: 74 },
        { x: 248, w: 42, h: 90 },
        { x: 290, w: 56, h: 62 },
        { x: 346, w: 44, h: 104 },
        { x: 390, w: 50, h: 72 },
      ];
      const baseLineY = LOGIC_H - FLOOR_H;
      for (let tile = 0; tile < 2; tile++) {
        const tx = tile * 440 - s.scrollSkyline;
        buildings.forEach((b) => {
          const bx = tx + b.x;
          const by = baseLineY - b.h;
          ctx.fillStyle = "#E3D6B5";
          ctx.fillRect(bx, by, b.w, b.h);
          ctx.strokeStyle = "#1E1814";
          ctx.lineWidth = 1.6;
          ctx.strokeRect(bx, by, b.w, b.h);
          // Office windows
          ctx.fillStyle = "#FFFDF7";
          for (let wy = by + 10; wy < baseLineY - 12; wy += 16) {
            for (let wx = bx + 8; wx < bx + b.w - 10; wx += 14) {
              ctx.fillRect(wx, wy, 7, 8);
            }
          }
        });
      }

      // 5. Illustrated Stacked Toilet-Paper Pillars with Crisp Ink Borders
      s.pillars.forEach((p) => {
        const drawRollColumn = (
          x: number,
          y: number,
          w: number,
          h: number,
          isTop: boolean
        ) => {
          if (h <= 0) return;
          // Hard offset ink shadow
          ctx.fillStyle = "rgba(30, 24, 20, 0.18)";
          ctx.fillRect(x + 4, y, w, h);

          // Main cream paper column
          ctx.fillStyle = "#FFFDF7";
          ctx.fillRect(x, y, w, h);
          // Warm shade on right third
          ctx.fillStyle = "#EFE5CB";
          ctx.fillRect(x + w * 0.68, y, w * 0.32, h);

          // Perforated horizontal roll lines
          ctx.strokeStyle = "rgba(30, 24, 20, 0.22)";
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.2;
          for (let ry = y + 26; ry < y + h - 20; ry += 28) {
            ctx.beginPath();
            ctx.moveTo(x + 3, ry);
            ctx.lineTo(x + w - 3, ry);
            ctx.stroke();
          }
          ctx.setLineDash([]);

          // Bold ink border
          ctx.strokeStyle = "#1E1814";
          ctx.lineWidth = 2.4;
          ctx.strokeRect(x, y, w, h);

          // Burnt sienna / mustard brass cap
          const capY = isTop ? y + h - 20 : y;
          ctx.fillStyle = p.oscAmp > 0 ? "#E0A229" : "#8A4519";
          drawRoundRect(x - 5, capY, w + 10, 20, 4);
          ctx.fill();
          ctx.strokeStyle = "#1E1814";
          ctx.lineWidth = 2.4;
          ctx.stroke();

          // Cap accent highlight
          ctx.fillStyle = p.oscAmp > 0 ? "#FFFDF7" : "#E0A229";
          ctx.fillRect(x - 1, capY + 4, w + 2, 4);
        };

        drawRollColumn(p.x, 0, 54, p.gapY, true);
        drawRollColumn(
          p.x,
          p.gapY + p.gapH,
          54,
          LOGIC_H - FLOOR_H - (p.gapY + p.gapH),
          false
        );

        // Pickups
        if (p.item && !p.item.taken) {
          const bob = Math.sin(s.frame * 0.12 + p.x * 0.03) * 4;
          const ix = p.item.x;
          const iy = p.item.y + bob;
          ctx.save();
          ctx.translate(ix, iy);

          if (p.item.kind === "turbo") {
            // Golden Turbo Boost Hoop
            ctx.strokeStyle = "#1E1814";
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.ellipse(0, 0, 12, 24, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = "#E0A229";
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.ellipse(0, 0, 12, 24, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = "#1E1814";
            ctx.font = "bold 13px 'JetBrains Mono', monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("⚡", 0, 0);
          } else if (p.item.kind === "magnet") {
            // Paper Magnet Badge
            ctx.fillStyle = "#1E1814";
            ctx.beginPath();
            ctx.arc(2.5, 2.5, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#2E6699";
            ctx.beginPath();
            ctx.arc(0, 0, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = 2.2;
            ctx.strokeStyle = "#1E1814";
            ctx.stroke();
            ctx.font = "14px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("🧻", 0, 1);
          } else {
            // Crisp Illustrated Neo-Brutalist Gold Coin
            ctx.fillStyle = "#1E1814";
            ctx.beginPath();
            ctx.arc(2.5, 2.5, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#E0A229";
            ctx.beginPath();
            ctx.arc(0, 0, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = 2.2;
            ctx.strokeStyle = "#1E1814";
            ctx.stroke();
            ctx.fillStyle = "#1E1814";
            ctx.font = "bold 13px 'JetBrains Mono', monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("$", 0, 1);
          }
          ctx.restore();
        }
      });

      // 6. Neo-Brutalist Scrolling Floor Band
      ctx.fillStyle = "#8A4519";
      ctx.fillRect(0, LOGIC_H - FLOOR_H, LOGIC_W, FLOOR_H);
      ctx.fillStyle = "#E0A229";
      ctx.fillRect(0, LOGIC_H - FLOOR_H, LOGIC_W, 10);
      // Diagonal print stripes on floor
      ctx.fillStyle = "#1E1814";
      for (let sx = -s.scrollFloor; sx < LOGIC_W + 28; sx += 28) {
        ctx.beginPath();
        ctx.moveTo(sx, LOGIC_H - FLOOR_H);
        ctx.lineTo(sx + 12, LOGIC_H - FLOOR_H);
        ctx.lineTo(sx + 5, LOGIC_H - FLOOR_H + 10);
        ctx.lineTo(sx - 7, LOGIC_H - FLOOR_H + 10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = "#1E1814";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, LOGIC_H - FLOOR_H);
      ctx.lineTo(LOGIC_W, LOGIC_H - FLOOR_H);
      ctx.moveTo(0, LOGIC_H - FLOOR_H + 10);
      ctx.lineTo(LOGIC_W, LOGIC_H - FLOOR_H + 10);
      ctx.stroke();

      // 7. Particles
      s.particles.forEach((pt) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        if (pt.outlined) {
          ctx.strokeStyle = "#1E1814";
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        ctx.restore();
      });

      // 8. Turbo afterimages
      s.trail.forEach((tr) => {
        ctx.save();
        ctx.globalAlpha = tr.alpha * 0.45;
        ctx.fillStyle = "#E0A229";
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // 9. Mascot Caco with Magnet / Turbo Auras
      ctx.save();
      ctx.translate(110, s.y);

      if (s.magnetTimer > 0) {
        ctx.save();
        ctx.rotate(s.frame * 0.08);
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = "#2E6699";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      if (isTurbo) {
        ctx.fillStyle = "rgba(224, 162, 41, 0.35)";
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      const tilt = Math.max(-0.45, Math.min(0.65, s.vy * 0.08));
      ctx.rotate(tilt);

      // Crisp sticker badge behind Caco
      ctx.fillStyle = "#1E1814";
      ctx.beginPath();
      ctx.arc(2.5, 2.5, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFDF7";
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "#1E1814";
      ctx.stroke();

      if (cacoImgRef.current) {
        ctx.drawImage(cacoImgRef.current, -15, -15, 30, 30);
      } else {
        ctx.font = "22px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("💩", 0, 1);
      }
      ctx.restore();

      // 10. Floating Comic Pop Labels
      s.labels.forEach((lb) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, lb.life);
        ctx.font = "bold 13px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.strokeStyle = "#FFFDF7";
        ctx.lineWidth = 4;
        ctx.strokeText(lb.text, lb.x, lb.y);
        ctx.fillStyle = lb.color;
        ctx.fillText(lb.text, lb.x, lb.y);
        ctx.restore();
      });

      // 11. In-Canvas Stamp Score while Playing
      if (s.phase === "playing") {
        ctx.save();
        const label = String(s.score);
        ctx.font = "bold 24px 'JetBrains Mono', monospace";
        const tw = Math.max(46, ctx.measureText(label).width + 24);
        const bx = LOGIC_W / 2 - tw / 2;
        ctx.fillStyle = "#1E1814";
        drawRoundRect(bx + 3, 15, tw, 34, 8);
        ctx.fill();
        ctx.fillStyle = "#FFFDF7";
        drawRoundRect(bx, 12, tw, 34, 8);
        ctx.fill();
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = "#1E1814";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, LOGIC_W / 2, 30);
        ctx.restore();
      }

      ctx.restore();

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [onBestChange]);

  const getMedal = (pts: number) => {
    if (pts >= 40) return translate("flappyMedalPlatinum");
    if (pts >= 22) return translate("flappyMedalGold");
    if (pts >= 10) return translate("flappyMedalSilver");
    if (pts >= 5) return translate("flappyMedalBronze");
    return translate("flappyMedalWarmup");
  };

  return (
    <div className="flex flex-col items-center w-full">
      {/* Neo-Brutalist HUD Bar */}
      <div className="w-full max-w-[520px] flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-paper border-2 border-ink font-typewriter text-xs font-bold text-ink shadow-[2px_2px_0_#1E1814] tabular-nums">
            <span className="text-secondary-light uppercase">
              {translate("arcadeScore")}
            </span>
            <span className="text-primary text-sm">{score}</span>
          </span>

          {streak >= 3 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gold border-2 border-ink font-typewriter text-xs font-bold text-ink shadow-[2px_2px_0_#1E1814]">
              x{streak >= 6 ? 3 : 2}
            </span>
          )}

          {turboSec > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary text-paper border-2 border-ink font-typewriter text-xs font-bold tabular-nums">
              <FaBolt size={10} className="text-gold-soft" /> {turboSec}s
            </span>
          )}

          {magnetSec > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2E6699] text-white border-2 border-ink font-typewriter text-xs font-bold tabular-nums">
              <FaMagnet size={10} /> {magnetSec}s
            </span>
          )}
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-paper border-2 border-ink text-xs font-typewriter font-bold text-ink shadow-[2px_2px_0_#1E1814] tabular-nums">
          <FaTrophy className="text-primary" size={11} />
          <span>
            {translate("arcadeBest")}: {best}
          </span>
        </div>
      </div>

      {/* Neo-Brutalist Framed Canvas Stage */}
      <div className="relative w-full max-w-[520px] rounded-2xl overflow-hidden border-2 border-ink shadow-[5px_5px_0_#1E1814] bg-paper select-none touch-manipulation">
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
          <div className="absolute inset-0 flex items-center justify-center bg-ink/25 backdrop-blur-[1.5px] p-4">
            <div className="bg-background border-2 border-ink rounded-2xl p-5 sm:p-6 shadow-[5px_5px_0_#1E1814] text-center max-w-xs w-full">
              <span className="inline-block font-typewriter text-[10px] uppercase tracking-widest bg-gold text-ink border-2 border-ink px-2.5 py-0.5 rounded font-bold mb-2">
                {translate("flappyEditionTag")}
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink leading-tight">
                {translate("arcadeFlappy")}
              </h3>
              <p className="text-xs sm:text-sm text-secondary-light mt-1.5">
                {translate("arcadeTapToStart")}
              </p>
              <button
                type="button"
                onClick={resetAndFlap}
                className="press-btn mt-4 w-full py-2.5 px-5 rounded-xl bg-primary text-background font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <FaPlay size={11} />
                <span>{translate("arcadePlay")}</span>
              </button>
            </div>
          </div>
        )}

        {phase === "gameover" && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink/35 backdrop-blur-[2px] p-4 animate-fade-in">
            <div className="bg-background border-2 border-ink rounded-2xl p-5 sm:p-6 shadow-[5px_5px_0_#1E1814] text-center max-w-xs w-full">
              <span className="inline-block font-typewriter text-[11px] uppercase tracking-wider bg-gold text-ink border-2 border-ink px-2.5 py-0.5 rounded font-bold">
                {getMedal(score)}
              </span>
              <div className="font-display text-5xl font-bold text-primary my-2 tabular-nums">
                {score}
              </div>
              <p className="text-xs text-secondary-light mb-4 font-typewriter font-bold">
                {translate("arcadeBest")}: {best} pts
              </p>
              <button
                type="button"
                onClick={resetAndFlap}
                className="press-btn w-full py-2.5 px-5 rounded-xl bg-gold text-ink font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <FaRedo size={12} />
                <span>{translate("arcadePlayAgain")}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Dedicated Mobile Thumb Flap Button (zero screen occlusion) */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          resetAndFlap();
        }}
        className="sm:hidden press-btn mt-3 w-full max-w-[520px] h-14 rounded-2xl bg-gold text-ink font-display text-lg font-bold flex items-center justify-center gap-2 touch-manipulation select-none"
      >
        <span>🪽</span>
        <span>{translate("flappyThumbBtn")}</span>
      </button>

      <p className="text-xs text-secondary-light mt-3 text-center max-w-md">
        {translate("flappyRichTip")}
      </p>
    </div>
  );
}
