import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  FaBolt,
  FaExpandArrowsAlt,
  FaHeart,
  FaPlay,
  FaRedo,
  FaShieldAlt,
  FaTrophy,
} from "react-icons/fa";
import { AudioService } from "../../utils/audio";
import { AchievementService } from "../../utils/achievements";
import { translate } from "../../languages/translator";

const BEST_KEY = "cocoladora_reflex_best";
const LOGIC_W = 440;
const LOGIC_H = 380;

type BrickKind = "normal" | "armor" | "tnt";
type PowerKind = "multi" | "wide" | "fire" | "shield";

interface Brick {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  kind: BrickKind;
  label: string;
  color: string;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  trail: { x: number; y: number }[];
}

interface PowerDrop {
  x: number;
  y: number;
  vy: number;
  kind: PowerKind;
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
}

interface PopLabel {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface CashRushGameProps {
  onBestChange?: (best: number) => void;
}

function buildStageBricks(stage: number): Brick[] {
  const cols = 7;
  const rows = 5;
  const padX = 16;
  const gap = 6;
  const topY = 46;
  const brickW = (LOGIC_W - padX * 2 - gap * (cols - 1)) / cols;
  const brickH = 24;
  const labels = ["MEET", "MAIL", "PING", "CALL", "DOC", "SYNC", "FORM"];
  const armorLabels = ["KPI", "OKR", "BOSS", "DEADLINE"];
  const rowColors = ["#8A4519", "#E0A229", "#FFFDF7", "#E8DCBE", "#FFFDF7"];
  const layout = (stage - 1) % 3;

  const bricks: Brick[] = [];
  let id = 1;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Shape variations across 3 stages
      if (layout === 1 && (r === 0 || r === 4) && (c === 0 || c === cols - 1)) {
        continue;
      }
      if (layout === 2 && r === 2 && (c === 1 || c === 5)) {
        continue;
      }

      const x = padX + c * (brickW + gap);
      const y = topY + r * (brickH + gap);

      let kind: BrickKind = "normal";
      let hp = 1;
      let color = rowColors[r % rowColors.length];
      let label = labels[(r * cols + c) % labels.length];

      if (
        (r === 2 && c === 3) ||
        (layout === 1 && r === 2 && (c === 1 || c === 5)) ||
        (layout === 2 && r === 1 && (c === 2 || c === 4))
      ) {
        kind = "tnt";
        hp = 1;
        color = "#C93B2B";
        label = "TNT";
      } else if (r === 0 || (layout === 2 && r === 3 && c % 2 === 0)) {
        kind = "armor";
        hp = 2;
        color = "#E0A229";
        label = armorLabels[(c + stage) % armorLabels.length];
      }

      bricks.push({
        id: id++,
        x,
        y,
        w: brickW,
        h: brickH,
        hp,
        maxHp: hp,
        kind,
        label,
        color,
      });
    }
  }
  return bricks;
}

export function CashRushGame({ onBestChange }: CashRushGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cacoImgRef = useRef<HTMLImageElement | null>(null);

  const [phase, setPhase] = useState<"idle" | "playing" | "gameover">("idle");
  const [score, setScore] = useState(0);
  const [stage, setStage] = useState(1);
  const [lives, setLives] = useState(3);
  const [combo, setCombo] = useState(1);
  const [wideSec, setWideSec] = useState(0);
  const [fireSec, setFireSec] = useState(0);
  const [shieldSec, setShieldSec] = useState(0);
  const [best, setBest] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
    } catch {
      return 0;
    }
  });

  const keysRef = useRef<Record<string, boolean>>({});

  const stateRef = useRef({
    phase: "idle" as "idle" | "playing" | "gameover",
    stage: 1,
    score: 0,
    lives: 3,
    combo: 0,
    paddleX: LOGIC_W / 2,
    targetPaddleX: LOGIC_W / 2,
    paddleW: 86,
    balls: [] as Ball[],
    bricks: buildStageBricks(1),
    drops: [] as PowerDrop[],
    shards: [] as Shard[],
    pops: [] as PopLabel[],
    wideTimer: 0,
    fireTimer: 0,
    shieldTimer: 0,
    shakeFrames: 0,
    frame: 0,
  });

  useEffect(() => {
    const img = new Image();
    img.src = "/caco.webp";
    img.onload = () => {
      cacoImgRef.current = img;
    };
  }, []);

  const spawnBallOnPaddle = (stageNum: number): Ball => {
    const baseSpeed = Math.min(6.2, 4.35 + (stageNum - 1) * 0.35);
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.55;
    return {
      x: stateRef.current.paddleX,
      y: LOGIC_H - 44,
      vx: Math.cos(angle) * baseSpeed,
      vy: Math.sin(angle) * baseSpeed,
      r: 9,
      trail: [],
    };
  };

  const startGame = useCallback(() => {
    const s = stateRef.current;
    s.phase = "playing";
    s.stage = 1;
    s.score = 0;
    s.lives = 3;
    s.combo = 0;
    s.paddleX = LOGIC_W / 2;
    s.targetPaddleX = LOGIC_W / 2;
    s.paddleW = 86;
    s.bricks = buildStageBricks(1);
    s.balls = [spawnBallOnPaddle(1)];
    s.drops = [];
    s.shards = [];
    s.pops = [];
    s.wideTimer = 0;
    s.fireTimer = 0;
    s.shieldTimer = 0;
    s.shakeFrames = 0;

    setScore(0);
    setStage(1);
    setLives(3);
    setCombo(1);
    setWideSec(0);
    setFireSec(0);
    setShieldSec(0);
    setPhase("playing");
    AudioService.playPop();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (
        stateRef.current.phase === "playing" &&
        (e.code === "ArrowLeft" || e.code === "ArrowRight")
      ) {
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (stateRef.current.phase !== "playing") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * LOGIC_W;
    stateRef.current.targetPaddleX = relX;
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
    let lastHudSync = 0;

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

    const spawnShards = (x: number, y: number, color: string, count = 8) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 1.4 + Math.random() * 3.2;
        stateRef.current.shards.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 0.8,
          size: 3.5 + Math.random() * 3.5,
          color,
          life: 1,
        });
      }
    };

    const damageBrick = (brickIdx: number, instantDestroy = false) => {
      const s = stateRef.current;
      const b = s.bricks[brickIdx];
      if (!b) return;

      b.hp -= instantDestroy ? 99 : 1;
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;

      if (b.hp <= 0) {
        s.bricks.splice(brickIdx, 1);
        s.combo += 1;
        const mult = s.combo >= 9 ? 4 : s.combo >= 5 ? 3 : s.combo >= 2 ? 2 : 1;
        setCombo(mult);
        const basePts = b.kind === "tnt" ? 30 : b.kind === "armor" ? 25 : 10;
        const gained = basePts * mult;
        s.score += gained;
        setScore(s.score);
        if (s.score >= 200) AchievementService.unlock("reflex_king");

        spawnShards(cx, cy, b.color, b.kind === "tnt" ? 16 : 8);
        s.pops.push({
          x: cx,
          y: cy,
          text: mult > 1 ? `+${gained} x${mult}` : `+${gained}`,
          color: b.kind === "tnt" ? "#C93B2B" : "#8A4519",
          life: 1,
        });

        // TNT chain explosion!
        if (b.kind === "tnt") {
          s.shakeFrames = 12;
          AudioService.playHit();
          for (let j = s.bricks.length - 1; j >= 0; j--) {
            const nb = s.bricks[j];
            const dist = Math.hypot(nb.x + nb.w / 2 - cx, nb.y + nb.h / 2 - cy);
            if (dist < 88) {
              damageBrick(j, true);
            }
          }
        } else {
          AudioService.playCombo(mult);
        }

        // Power-up drop roll (24% chance)
        if (Math.random() < 0.24) {
          const r = Math.random();
          const kind: PowerKind =
            r < 0.32
              ? "multi"
              : r < 0.58
              ? "wide"
              : r < 0.8
              ? "fire"
              : "shield";
          s.drops.push({ x: cx, y: cy, vy: 2.25, kind });
        }
      } else {
        // Armored crack!
        b.color = "#FFFDF7";
        AudioService.playPop();
        spawnShards(cx, cy, "#E0A229", 5);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(1.6, (now - lastTime) / 16.6667);
      lastTime = now;
      const s = stateRef.current;
      s.frame += dt;

      if (s.phase === "playing") {
        if (s.wideTimer > 0) s.wideTimer = Math.max(0, s.wideTimer - dt / 60);
        if (s.fireTimer > 0) s.fireTimer = Math.max(0, s.fireTimer - dt / 60);
        if (s.shieldTimer > 0) s.shieldTimer = Math.max(0, s.shieldTimer - dt / 60);
        if (s.shakeFrames > 0) s.shakeFrames = Math.max(0, s.shakeFrames - dt);

        s.paddleW = s.wideTimer > 0 ? 124 : 86;

        if (now - lastHudSync > 120) {
          lastHudSync = now;
          setWideSec(Math.ceil(s.wideTimer));
          setFireSec(Math.ceil(s.fireTimer));
          setShieldSec(Math.ceil(s.shieldTimer));
        }

        // Keyboard paddle movement
        const k = keysRef.current;
        if (k.ArrowLeft || k.KeyA) s.targetPaddleX -= 6.8 * dt;
        if (k.ArrowRight || k.KeyD) s.targetPaddleX += 6.8 * dt;

        const halfW = s.paddleW / 2;
        s.targetPaddleX = Math.max(
          halfW + 8,
          Math.min(LOGIC_W - halfW - 8, s.targetPaddleX)
        );
        s.paddleX += (s.targetPaddleX - s.paddleX) * Math.min(1, 0.35 * dt);

        const paddleY = LOGIC_H - 28;
        const paddleH = 14;

        // Update Power Drops
        for (let i = s.drops.length - 1; i >= 0; i--) {
          const d = s.drops[i];
          d.y += d.vy * dt;
          if (
            d.y + 10 >= paddleY &&
            d.y - 10 <= paddleY + paddleH &&
            Math.abs(d.x - s.paddleX) <= halfW + 10
          ) {
            s.drops.splice(i, 1);
            AudioService.playCoin();
            if (d.kind === "multi") {
              const current = [...s.balls];
              current.forEach((b) => {
                if (s.balls.length >= 5) return;
                const spd = Math.hypot(b.vx, b.vy);
                s.balls.push(
                  {
                    x: b.x,
                    y: b.y,
                    vx: Math.cos(-Math.PI / 2 - 0.45) * spd,
                    vy: -Math.abs(Math.sin(-Math.PI / 2 - 0.45) * spd),
                    r: b.r,
                    trail: [],
                  },
                  {
                    x: b.x,
                    y: b.y,
                    vx: Math.cos(-Math.PI / 2 + 0.45) * spd,
                    vy: -Math.abs(Math.sin(-Math.PI / 2 + 0.45) * spd),
                    r: b.r,
                    trail: [],
                  }
                );
              });
              s.pops.push({
                x: s.paddleX,
                y: paddleY - 16,
                text: translate("breakerMultiLabel"),
                color: "#8A4519",
                life: 1.1,
              });
            } else if (d.kind === "wide") {
              s.wideTimer = 10;
              setWideSec(10);
              s.pops.push({
                x: s.paddleX,
                y: paddleY - 16,
                text: translate("breakerWideLabel"),
                color: "#2E6699",
                life: 1.1,
              });
            } else if (d.kind === "fire") {
              s.fireTimer = 6.5;
              setFireSec(7);
              s.pops.push({
                x: s.paddleX,
                y: paddleY - 16,
                text: translate("breakerFireLabel"),
                color: "#C93B2B",
                life: 1.1,
              });
            } else if (d.kind === "shield") {
              s.shieldTimer = 10;
              setShieldSec(10);
              s.pops.push({
                x: s.paddleX,
                y: paddleY - 16,
                text: translate("breakerShieldLabel"),
                color: "#2A7B4F",
                life: 1.1,
              });
            }
            continue;
          }
          if (d.y > LOGIC_H + 20) s.drops.splice(i, 1);
        }

        // Update Balls
        for (let bi = s.balls.length - 1; bi >= 0; bi--) {
          const ball = s.balls[bi];
          ball.x += ball.vx * dt;
          ball.y += ball.vy * dt;

          ball.trail.push({ x: ball.x, y: ball.y });
          if (ball.trail.length > 7) ball.trail.shift();

          // Wall bounces
          if (ball.x - ball.r < 8) {
            ball.x = 8 + ball.r;
            ball.vx = Math.abs(ball.vx);
            AudioService.playPop();
          } else if (ball.x + ball.r > LOGIC_W - 8) {
            ball.x = LOGIC_W - 8 - ball.r;
            ball.vx = -Math.abs(ball.vx);
            AudioService.playPop();
          }
          if (ball.y - ball.r < 8) {
            ball.y = 8 + ball.r;
            ball.vy = Math.abs(ball.vy);
            AudioService.playPop();
          }

          // Shield floor bounce
          if (s.shieldTimer > 0 && ball.y + ball.r >= LOGIC_H - 8) {
            ball.y = LOGIC_H - 8 - ball.r;
            ball.vy = -Math.abs(ball.vy);
            AudioService.playPop();
          }

          // Paddle bounce with precision aiming
          if (
            ball.vy > 0 &&
            ball.y + ball.r >= paddleY &&
            ball.y - ball.r <= paddleY + paddleH &&
            ball.x >= s.paddleX - halfW - ball.r &&
            ball.x <= s.paddleX + halfW + ball.r
          ) {
            const hitRatio = Math.max(
              -1,
              Math.min(1, (ball.x - s.paddleX) / halfW)
            );
            const speed = Math.min(7.2, Math.hypot(ball.vx, ball.vy) * 1.015);
            const bounceAngle = -Math.PI / 2 + hitRatio * 1.05;
            ball.vx = Math.cos(bounceAngle) * speed;
            ball.vy = Math.sin(bounceAngle) * speed;
            ball.y = paddleY - ball.r - 0.5;
            s.combo = 0;
            setCombo(1);
            AudioService.playJump();
          }

          // Brick collisions
          for (let kIdx = s.bricks.length - 1; kIdx >= 0; kIdx--) {
            const br = s.bricks[kIdx];
            const nx = Math.max(br.x, Math.min(ball.x, br.x + br.w));
            const ny = Math.max(br.y, Math.min(ball.y, br.y + br.h));
            const dx = ball.x - nx;
            const dy = ball.y - ny;
            if (dx * dx + dy * dy <= ball.r * ball.r) {
              const isFire = s.fireTimer > 0;
              if (!isFire) {
                if (Math.abs(dx) > Math.abs(dy)) {
                  ball.vx = -ball.vx;
                } else {
                  ball.vy = -ball.vy;
                }
              }
              damageBrick(kIdx, isFire);
              break;
            }
          }

          // Bottom miss
          if (ball.y - ball.r > LOGIC_H + 10) {
            s.balls.splice(bi, 1);
          }
        }

        // Lost all balls?
        if (s.balls.length === 0) {
          s.lives -= 1;
          s.combo = 0;
          s.shakeFrames = 12;
          setLives(s.lives);
          setCombo(1);
          AudioService.playHit();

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
          } else {
            s.balls = [spawnBallOnPaddle(s.stage)];
          }
        }

        // Stage cleared!
        if (s.bricks.length === 0 && s.phase === "playing") {
          s.stage += 1;
          s.score += 100;
          setStage(s.stage);
          setScore(s.score);
          if (s.score >= 200) AchievementService.unlock("reflex_king");
          s.bricks = buildStageBricks(s.stage);
          s.balls = [spawnBallOnPaddle(s.stage)];
          s.drops = [];
          AudioService.playTada();
          s.pops.push({
            x: LOGIC_W / 2,
            y: LOGIC_H / 2,
            text: `${translate("breakerStageLabel")} ${s.stage}! +100`,
            color: "#2A7B4F",
            life: 1.4,
          });
        }
      }

      // Shards & Pops
      for (let i = s.shards.length - 1; i >= 0; i--) {
        const sh = s.shards[i];
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.vy += 0.14 * dt;
        sh.life -= 0.032 * dt;
        if (sh.life <= 0) s.shards.splice(i, 1);
      }
      for (let i = s.pops.length - 1; i >= 0; i--) {
        s.pops[i].y -= 1.0 * dt;
        s.pops[i].life -= 0.024 * dt;
        if (s.pops[i].life <= 0) s.pops.splice(i, 1);
      }

      // --- NEO-BRUTALIST EDITORIAL RENDER ---
      ctx.save();
      if (s.shakeFrames > 0) {
        const mag = (s.shakeFrames / 12) * 6;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // 1. Warm Parchment Background + Riso Dots
      ctx.fillStyle = "#F6F0DF";
      ctx.fillRect(0, 0, LOGIC_W, LOGIC_H);
      ctx.fillStyle = "rgba(30, 24, 20, 0.05)";
      for (let gx = 14; gx < LOGIC_W; gx += 20) {
        for (let gy = 14; gy < LOGIC_H; gy += 20) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Inner frame line
      ctx.strokeStyle = "rgba(30, 24, 20, 0.2)";
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, LOGIC_W - 16, LOGIC_H - 16);

      // 2. Bricks
      s.bricks.forEach((b) => {
        // Hard offset shadow
        ctx.fillStyle = "rgba(30, 24, 20, 0.22)";
        drawRoundRect(b.x + 3, b.y + 3, b.w, b.h, 5);
        ctx.fill();

        // Body
        ctx.fillStyle = b.color;
        drawRoundRect(b.x, b.y, b.w, b.h, 5);
        ctx.fill();
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Crack graphic on damaged armor brick
        if (b.kind === "armor" && b.hp === 1) {
          ctx.strokeStyle = "#8A4519";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(b.x + 8, b.y + 2);
          ctx.lineTo(b.x + 15, b.y + 12);
          ctx.lineTo(b.x + 11, b.y + 22);
          ctx.stroke();
        }

        const darkBg = b.color === "#8A4519" || b.color === "#C93B2B";
        ctx.fillStyle = darkBg ? "#FFFDF7" : "#1E1814";
        ctx.font = "bold 9px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.5);
      });

      // 3. Safety Floor Shield Bar
      if (s.shieldTimer > 0) {
        ctx.fillStyle = "#2A7B4F";
        ctx.fillRect(8, LOGIC_H - 10, LOGIC_W - 16, 6);
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = 1.6;
        ctx.strokeRect(8, LOGIC_H - 10, LOGIC_W - 16, 6);
      }

      // 4. Falling Power-Up Capsules
      s.drops.forEach((d) => {
        const meta: Record<PowerKind, { bg: string; label: string }> = {
          multi: { bg: "#8A4519", label: "x3" },
          wide: { bg: "#2E6699", label: "↔" },
          fire: { bg: "#C93B2B", label: "⚡" },
          shield: { bg: "#2A7B4F", label: "🛡" },
        };
        const m = meta[d.kind];
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.fillStyle = "#1E1814";
        drawRoundRect(-14, -8, 30, 18, 9);
        ctx.fill();
        ctx.fillStyle = m.bg;
        drawRoundRect(-15, -9, 30, 18, 9);
        ctx.fill();
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#FFFDF7";
        ctx.font = "bold 10px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(m.label, 0, 0.5);
        ctx.restore();
      });

      // 5. Golden Executive Paddle
      const paddleY = LOGIC_H - 28;
      const halfW = s.paddleW / 2;
      ctx.fillStyle = "#1E1814";
      drawRoundRect(s.paddleX - halfW + 3, paddleY + 3, s.paddleW, 14, 7);
      ctx.fill();
      ctx.fillStyle = s.wideTimer > 0 ? "#2E6699" : "#E0A229";
      drawRoundRect(s.paddleX - halfW, paddleY, s.paddleW, 14, 7);
      ctx.fill();
      ctx.strokeStyle = "#1E1814";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Grip stripe
      ctx.fillStyle = "#FFFDF7";
      ctx.fillRect(s.paddleX - 16, paddleY + 4, 32, 3);

      // 6. Shards
      s.shards.forEach((sh) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sh.life);
        ctx.fillStyle = sh.color;
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = 1.2;
        ctx.fillRect(sh.x - sh.size / 2, sh.y - sh.size / 2, sh.size, sh.size);
        ctx.strokeRect(sh.x - sh.size / 2, sh.y - sh.size / 2, sh.size, sh.size);
        ctx.restore();
      });

      // 7. Balls (Caco / Fireball Comet)
      s.balls.forEach((ball) => {
        ball.trail.forEach((pt, idx) => {
          const alpha = (idx + 1) / (ball.trail.length + 1);
          ctx.save();
          ctx.globalAlpha = alpha * 0.35;
          ctx.fillStyle = s.fireTimer > 0 ? "#C93B2B" : "#E0A229";
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, ball.r * (0.45 + alpha * 0.45), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });

        ctx.save();
        ctx.translate(ball.x, ball.y);
        ctx.fillStyle = "#1E1814";
        ctx.beginPath();
        ctx.arc(1.8, 1.8, ball.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = s.fireTimer > 0 ? "#C93B2B" : "#FFFDF7";
        ctx.beginPath();
        ctx.arc(0, 0, ball.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = 2;
        ctx.stroke();

        if (cacoImgRef.current) {
          ctx.drawImage(cacoImgRef.current, -7, -7, 14, 14);
        }
        ctx.restore();
      });

      // 8. Floating Comic Pops
      s.pops.forEach((pop) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pop.life);
        ctx.font = "bold 12px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.strokeStyle = "#FFFDF7";
        ctx.lineWidth = 4;
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      });

      ctx.restore();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [onBestChange]);

  return (
    <div className="flex flex-col items-center w-full">
      {/* Neo-Brutalist HUD Bar */}
      <div className="w-full max-w-[520px] flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-paper border-2 border-ink font-typewriter text-xs font-bold text-ink shadow-[2px_2px_0_#1E1814] tabular-nums">
            <span className="text-secondary-light">
              {translate("breakerStageShort")}
            </span>
            <span className="text-primary">{stage}</span>
          </span>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-paper border-2 border-ink font-typewriter text-xs font-bold text-ink shadow-[2px_2px_0_#1E1814] tabular-nums">
            <span className="text-primary text-sm">{score}</span>
          </span>

          {combo > 1 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gold border-2 border-ink font-typewriter text-xs font-bold text-ink">
              x{combo}
            </span>
          )}

          {fireSec > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-600 text-white border-2 border-ink font-typewriter text-[11px] font-bold tabular-nums">
              <FaBolt size={9} /> {fireSec}s
            </span>
          )}

          {wideSec > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#2E6699] text-white border-2 border-ink font-typewriter text-[11px] font-bold tabular-nums">
              <FaExpandArrowsAlt size={9} /> {wideSec}s
            </span>
          )}

          {shieldSec > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#2A7B4F] text-white border-2 border-ink font-typewriter text-[11px] font-bold tabular-nums">
              <FaShieldAlt size={9} /> {shieldSec}s
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-paper border-2 border-ink">
            {[0, 1, 2].map((idx) => (
              <FaHeart
                key={idx}
                size={12}
                className={idx < lives ? "text-red-600" : "text-ink/20"}
              />
            ))}
          </div>
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-paper border-2 border-ink text-xs font-typewriter font-bold text-ink shadow-[2px_2px_0_#1E1814] tabular-nums">
            <FaTrophy className="text-primary" size={11} />
            <span>{best}</span>
          </div>
        </div>
      </div>

      {/* Neo-Brutalist Canvas Stage */}
      <div className="relative w-full max-w-[520px] rounded-2xl overflow-hidden border-2 border-ink shadow-[5px_5px_0_#1E1814] bg-paper select-none touch-none">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerMove}
          onPointerMove={handlePointerMove}
          className="block w-full h-auto cursor-ew-resize"
          style={{ aspectRatio: `${LOGIC_W} / ${LOGIC_H}` }}
        />

        {phase === "idle" && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink/25 backdrop-blur-[1.5px] p-4">
            <div className="bg-background border-2 border-ink rounded-2xl p-5 sm:p-6 shadow-[5px_5px_0_#1E1814] text-center max-w-xs w-full">
              <span className="inline-block font-typewriter text-[10px] uppercase tracking-widest bg-gold text-ink border-2 border-ink px-2.5 py-0.5 rounded font-bold mb-2">
                {translate("breakerEditionTag")}
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink leading-tight">
                {translate("arcadeReflex")}
              </h3>
              <p className="text-xs sm:text-sm text-secondary-light mt-1.5">
                {translate("breakerIntroDesc")}
              </p>
              <button
                type="button"
                onClick={startGame}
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
              <span className="inline-block font-typewriter text-[10px] uppercase tracking-wider bg-gold text-ink border-2 border-ink px-2.5 py-0.5 rounded font-bold">
                {translate("breakerGameOverTag")}
              </span>
              <div className="font-display text-5xl font-bold text-primary my-2 tabular-nums">
                {score}
              </div>
              <p className="text-xs text-secondary-light mb-4 font-typewriter font-bold">
                {translate("breakerStageShort")} {stage} · {translate("arcadeBest")}: {best}
              </p>
              <button
                type="button"
                onClick={startGame}
                className="press-btn w-full py-2.5 px-5 rounded-xl bg-gold text-ink font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <FaRedo size={12} />
                <span>{translate("arcadePlayAgain")}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Dedicated Zero-Occlusion Mobile Touch Slide Rail */}
      <div
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          handlePointerMove(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === "touch") {
            handlePointerMove(e);
          }
        }}
        className="md:hidden mt-3 w-full max-w-[520px] h-14 rounded-2xl bg-paper border-2 border-ink shadow-[3px_3px_0_#1E1814] px-4 flex items-center justify-between touch-none select-none cursor-ew-resize"
      >
        <span className="font-typewriter text-xs font-bold text-ink/50">◀</span>
        <span className="font-typewriter text-xs font-bold uppercase tracking-wider text-ink">
          {translate("breakerTouchRail")}
        </span>
        <span className="font-typewriter text-xs font-bold text-ink/50">▶</span>
      </div>

      <p className="text-xs text-secondary-light mt-3 text-center max-w-md">
        {translate("breakerControlTip")}
      </p>
    </div>
  );
}
