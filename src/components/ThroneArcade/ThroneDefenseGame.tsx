import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  FaArrowUp,
  FaFastForward,
  FaHeart,
  FaPlay,
  FaRedo,
  FaTrash,
  FaTrophy,
  FaWater,
} from "react-icons/fa";
import { AudioService } from "../../utils/audio";
import { AchievementService } from "../../utils/achievements";
import { translate } from "../../languages/translator";

const BEST_KEY = "cocoladora_td_best";
const LOGIC_W = 440;
const LOGIC_H = 310;

type TowerKind = "paper" | "soap" | "plunger";
type EnemyKind = "meeting" | "hr" | "ping" | "boss";

interface Waypoint {
  x: number;
  y: number;
}

interface BuildPad {
  id: number;
  x: number;
  y: number;
}

interface Tower {
  padId: number;
  x: number;
  y: number;
  kind: TowerKind;
  level: number;
  cooldown: number;
  angle: number;
  totalSpent: number;
}

interface Enemy {
  id: number;
  kind: EnemyKind;
  pathDist: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  reward: number;
  slowTimer: number;
  emoji: string;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetId: number;
  kind: TowerKind;
  damage: number;
  splash: number;
  life: number;
}

interface Boom {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
}

interface PopTag {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const PATH_POINTS: Waypoint[] = [
  { x: -10, y: 62 },
  { x: 356, y: 62 },
  { x: 356, y: 156 },
  { x: 84, y: 156 },
  { x: 84, y: 252 },
  { x: 406, y: 252 },
];

const BUILD_PADS: BuildPad[] = [
  { id: 0, x: 96, y: 108 },
  { id: 1, x: 204, y: 108 },
  { id: 2, x: 304, y: 108 },
  { id: 3, x: 146, y: 204 },
  { id: 4, x: 254, y: 204 },
  { id: 5, x: 356, y: 204 },
  { id: 6, x: 404, y: 108 },
  { id: 7, x: 240, y: 22 },
];

const TOWER_STATS: Record<
  TowerKind,
  {
    cost: number;
    range: number;
    damage: number;
    fireRate: number;
    splash: number;
    color: string;
    emoji: string;
  }
> = {
  paper: {
    cost: 40,
    range: 96,
    damage: 14,
    fireRate: 0.42,
    splash: 0,
    color: "#FFFDF7",
    emoji: "🧻",
  },
  soap: {
    cost: 65,
    range: 92,
    damage: 10,
    fireRate: 0.72,
    splash: 34,
    color: "#2E6699",
    emoji: "🧼",
  },
  plunger: {
    cost: 90,
    range: 112,
    damage: 34,
    fireRate: 1.25,
    splash: 46,
    color: "#8A4519",
    emoji: "🪠",
  },
};

// Precompute cumulative path length for smooth interpolation
const PATH_SEGMENTS: { a: Waypoint; b: Waypoint; len: number; start: number }[] =
  [];
let TOTAL_PATH_LEN = 0;
for (let i = 0; i < PATH_POINTS.length - 1; i++) {
  const a = PATH_POINTS[i];
  const b = PATH_POINTS[i + 1];
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  PATH_SEGMENTS.push({ a, b, len, start: TOTAL_PATH_LEN });
  TOTAL_PATH_LEN += len;
}

function samplePath(dist: number): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(TOTAL_PATH_LEN, dist));
  for (const seg of PATH_SEGMENTS) {
    if (clamped <= seg.start + seg.len) {
      const t = seg.len > 0 ? (clamped - seg.start) / seg.len : 0;
      return {
        x: seg.a.x + (seg.b.x - seg.a.x) * t,
        y: seg.a.y + (seg.b.y - seg.a.y) * t,
      };
    }
  }
  return PATH_POINTS[PATH_POINTS.length - 1];
}

interface ThroneDefenseGameProps {
  onBestChange?: (best: number) => void;
}

export function ThroneDefenseGame({ onBestChange }: ThroneDefenseGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [phase, setPhase] = useState<"idle" | "playing" | "gameover">("idle");
  const [gold, setGold] = useState(110);
  const [wave, setWave] = useState(1);
  const [lives, setLives] = useState(10);
  const [score, setScore] = useState(0);
  const [fastMode, setFastMode] = useState(false);
  const [selectedPad, setSelectedPad] = useState<number | null>(0);
  const [selectedTower, setSelectedTower] = useState<Tower | null>(null);
  const [waveActive, setWaveActive] = useState(false);
  const [flushPct, setFlushPct] = useState(100);
  const [best, setBest] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
    } catch {
      return 0;
    }
  });

  const stateRef = useRef({
    phase: "idle" as "idle" | "playing" | "gameover",
    gold: 110,
    wave: 1,
    lives: 10,
    score: 0,
    fastMode: false,
    selectedPad: 0 as number | null,
    towers: [] as Tower[],
    enemies: [] as Enemy[],
    projectiles: [] as Projectile[],
    booms: [] as Boom[],
    pops: [] as PopTag[],
    spawnQueue: [] as EnemyKind[],
    spawnTimer: 0,
    waveActive: false,
    nextWaveAutoTimer: 0,
    flushCooldown: 0,
    flushWaveProgress: -1,
    nextEnemyId: 1,
    shakeFrames: 0,
    frame: 0,
  });

  const syncSelectedTower = useCallback((padId: number | null) => {
    setSelectedPad(padId);
    stateRef.current.selectedPad = padId;
    if (padId === null) {
      setSelectedTower(null);
      return;
    }
    const found = stateRef.current.towers.find((t) => t.padId === padId) || null;
    setSelectedTower(found ? { ...found } : null);
  }, []);

  const queueWave = useCallback((waveNum: number) => {
    const s = stateRef.current;
    const queue: EnemyKind[] = [];
    const total = 6 + waveNum * 2;
    for (let i = 0; i < total; i++) {
      if (waveNum >= 3 && i === total - 1 && waveNum % 2 === 1) {
        queue.push("boss");
      } else if (waveNum >= 2 && i % 4 === 0) {
        queue.push("ping");
      } else if (i % 3 === 0) {
        queue.push("hr");
      } else {
        queue.push("meeting");
      }
    }
    s.spawnQueue = queue;
    s.spawnTimer = 0.25;
    s.waveActive = true;
    s.nextWaveAutoTimer = 0;
    setWaveActive(true);
  }, []);

  const startGame = useCallback(() => {
    const s = stateRef.current;
    s.phase = "playing";
    s.gold = 120;
    s.wave = 1;
    s.lives = 10;
    s.score = 0;
    s.towers = [];
    s.enemies = [];
    s.projectiles = [];
    s.booms = [];
    s.pops = [];
    s.flushCooldown = 0;
    s.flushWaveProgress = -1;
    s.shakeFrames = 0;
    s.nextWaveAutoTimer = 4.5;
    s.waveActive = false;

    setGold(120);
    setWave(1);
    setLives(10);
    setScore(0);
    setFlushPct(100);
    setWaveActive(false);
    setPhase("playing");
    syncSelectedTower(1);
    AudioService.playPop();
  }, [syncSelectedTower]);

  const handleBuildTower = (kind: TowerKind) => {
    const s = stateRef.current;
    if (s.phase !== "playing" || s.selectedPad === null) return;
    const pad = BUILD_PADS.find((p) => p.id === s.selectedPad);
    if (!pad) return;
    if (s.towers.some((t) => t.padId === pad.id)) return;
    const cost = TOWER_STATS[kind].cost;
    if (s.gold < cost) {
      AudioService.playHit();
      return;
    }

    s.gold -= cost;
    const tower: Tower = {
      padId: pad.id,
      x: pad.x,
      y: pad.y,
      kind,
      level: 1,
      cooldown: 0,
      angle: 0,
      totalSpent: cost,
    };
    s.towers.push(tower);
    setGold(s.gold);
    setSelectedTower({ ...tower });
    AudioService.playCoin();
    s.booms.push({
      x: pad.x,
      y: pad.y,
      r: 8,
      maxR: 32,
      color: "#E0A229",
      life: 1,
    });
  };

  const handleUpgradeTower = () => {
    const s = stateRef.current;
    if (s.phase !== "playing" || s.selectedPad === null) return;
    const tower = s.towers.find((t) => t.padId === s.selectedPad);
    if (!tower || tower.level >= 3) return;
    const upgCost = Math.round(TOWER_STATS[tower.kind].cost * (0.75 * tower.level));
    if (s.gold < upgCost) {
      AudioService.playHit();
      return;
    }
    s.gold -= upgCost;
    tower.level += 1;
    tower.totalSpent += upgCost;
    setGold(s.gold);
    setSelectedTower({ ...tower });
    AudioService.playTada();
    s.pops.push({
      x: tower.x,
      y: tower.y - 16,
      text: `LV ${tower.level}!`,
      color: "#2A7B4F",
      life: 1,
    });
  };

  const handleSellTower = () => {
    const s = stateRef.current;
    if (s.phase !== "playing" || s.selectedPad === null) return;
    const idx = s.towers.findIndex((t) => t.padId === s.selectedPad);
    if (idx === -1) return;
    const refund = Math.round(s.towers[idx].totalSpent * 0.7);
    const tx = s.towers[idx].x;
    const ty = s.towers[idx].y;
    s.towers.splice(idx, 1);
    s.gold += refund;
    setGold(s.gold);
    setSelectedTower(null);
    AudioService.playPop();
    s.pops.push({
      x: tx,
      y: ty - 10,
      text: `+$${refund}`,
      color: "#8A4519",
      life: 1,
    });
  };

  const handleTriggerFlush = () => {
    const s = stateRef.current;
    if (s.phase !== "playing" || s.flushCooldown > 0) return;
    s.flushCooldown = 14;
    s.flushWaveProgress = 1;
    s.shakeFrames = 10;
    setFlushPct(0);
    AudioService.playFlush();

    s.enemies.forEach((e) => {
      e.pathDist = Math.max(0, e.pathDist - 78);
      e.hp -= 18 + s.wave * 4;
      e.slowTimer = Math.max(e.slowTimer, 2.2);
    });
    s.pops.push({
      x: LOGIC_W / 2,
      y: LOGIC_H / 2,
      text: translate("tdFlushBlast"),
      color: "#2E6699",
      life: 1.2,
    });
  };

  const handleCallWaveEarly = () => {
    const s = stateRef.current;
    if (s.phase !== "playing" || s.waveActive) return;
    if (s.nextWaveAutoTimer > 0.5) {
      s.gold += 15;
      setGold(s.gold);
      s.pops.push({
        x: 68,
        y: 44,
        text: "+$15",
        color: "#2A7B4F",
        life: 1,
      });
    }
    AudioService.playPop();
    queueWave(s.wave);
  };

  const handleCanvasTap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || stateRef.current.phase !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * LOGIC_W;
    const cy = ((e.clientY - rect.top) / rect.height) * LOGIC_H;

    let bestPad: BuildPad | null = null;
    let bestDist = 36;
    for (const pad of BUILD_PADS) {
      const d = Math.hypot(pad.x - cx, pad.y - cy);
      if (d < bestDist) {
        bestDist = d;
        bestPad = pad;
      }
    }
    if (bestPad) {
      AudioService.playPop();
      syncSelectedTower(bestPad.id);
    }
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

    const tick = (now: number) => {
      const rawDt = Math.min(1.6, (now - lastTime) / 16.6667);
      lastTime = now;
      const s = stateRef.current;
      const dt = s.fastMode && s.phase === "playing" ? rawDt * 1.85 : rawDt;
      const sec = dt / 60;
      s.frame += rawDt;

      if (s.phase === "playing") {
        if (s.flushCooldown > 0) {
          s.flushCooldown = Math.max(0, s.flushCooldown - sec);
        }
        if (s.flushWaveProgress >= 0) {
          s.flushWaveProgress -= sec * 1.25;
        }
        if (s.shakeFrames > 0) s.shakeFrames = Math.max(0, s.shakeFrames - rawDt);

        if (now - lastHudSync > 140) {
          lastHudSync = now;
          setFlushPct(
            Math.round(Math.max(0, Math.min(100, (1 - s.flushCooldown / 14) * 100)))
          );
        }

        // Auto wave timer between waves
        if (!s.waveActive && s.nextWaveAutoTimer > 0) {
          s.nextWaveAutoTimer -= sec;
          if (s.nextWaveAutoTimer <= 0) {
            queueWave(s.wave);
          }
        }

        // Spawn enemies from wave queue
        if (s.waveActive && s.spawnQueue.length > 0) {
          s.spawnTimer -= sec;
          if (s.spawnTimer <= 0) {
            const kind = s.spawnQueue.shift()!;
            const scale = 1 + (s.wave - 1) * 0.28;
            const cfg: Record<
              EnemyKind,
              { hp: number; spd: number; reward: number; emoji: string }
            > = {
              meeting: { hp: 32 * scale, spd: 56, reward: 11, emoji: "📅" },
              hr: { hp: 58 * scale, spd: 42, reward: 16, emoji: "📋" },
              ping: { hp: 20 * scale, spd: 82, reward: 9, emoji: "🔔" },
              boss: { hp: 210 * scale, spd: 30, reward: 65, emoji: "👔" },
            };
            const c = cfg[kind];
            const pos = samplePath(0);
            s.enemies.push({
              id: s.nextEnemyId++,
              kind,
              pathDist: 0,
              x: pos.x,
              y: pos.y,
              hp: c.hp,
              maxHp: c.hp,
              speed: c.spd,
              reward: c.reward,
              slowTimer: 0,
              emoji: c.emoji,
            });
            s.spawnTimer = kind === "ping" ? 0.45 : Math.max(0.55, 1.05 - s.wave * 0.04);
          }
        }

        // Move enemies
        for (let i = s.enemies.length - 1; i >= 0; i--) {
          const e = s.enemies[i];
          if (e.hp <= 0) {
            s.gold += e.reward;
            s.score += e.reward * 2;
            setGold(s.gold);
            setScore(s.score);
            s.booms.push({
              x: e.x,
              y: e.y,
              r: 4,
              maxR: 22,
              color: "#E0A229",
              life: 1,
            });
            s.pops.push({
              x: e.x,
              y: e.y - 10,
              text: `+$${e.reward}`,
              color: "#8A4519",
              life: 0.9,
            });
            s.enemies.splice(i, 1);
            continue;
          }

          if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - sec);
          const spd = e.slowTimer > 0 ? e.speed * 0.48 : e.speed;
          e.pathDist += spd * sec;
          const pos = samplePath(e.pathDist);
          e.x = pos.x;
          e.y = pos.y;

          // Reached sacred stall!
          if (e.pathDist >= TOTAL_PATH_LEN) {
            s.enemies.splice(i, 1);
            const dmg = e.kind === "boss" ? 3 : 1;
            s.lives = Math.max(0, s.lives - dmg);
            s.shakeFrames = 12;
            setLives(s.lives);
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
            }
          }
        }

        // Towers aim & fire at furthest enemy in range
        for (const t of s.towers) {
          if (t.cooldown > 0) t.cooldown -= sec;
          const base = TOWER_STATS[t.kind];
          const range = base.range + (t.level - 1) * 14;
          const fireRate = base.fireRate * Math.pow(0.86, t.level - 1);
          const damage = Math.round(base.damage * (1 + (t.level - 1) * 0.65));

          let target: Enemy | null = null;
          let maxProgress = -1;
          for (const e of s.enemies) {
            const d = Math.hypot(e.x - t.x, e.y - t.y);
            if (d <= range && e.pathDist > maxProgress) {
              maxProgress = e.pathDist;
              target = e;
            }
          }

          if (target) {
            t.angle = Math.atan2(target.y - t.y, target.x - t.x);
            if (t.cooldown <= 0) {
              t.cooldown = fireRate;
              const spd = t.kind === "plunger" ? 210 : 290;
              s.projectiles.push({
                x: t.x,
                y: t.y,
                vx: Math.cos(t.angle) * spd,
                vy: Math.sin(t.angle) * spd,
                targetId: target.id,
                kind: t.kind,
                damage,
                splash: base.splash + (t.level - 1) * 6,
                life: 1.3,
              });
              AudioService.playPop();
            }
          }
        }

        // Update projectiles
        for (let i = s.projectiles.length - 1; i >= 0; i--) {
          const p = s.projectiles[i];
          p.life -= sec;
          const target = s.enemies.find((e) => e.id === p.targetId);
          if (target) {
            const a = Math.atan2(target.y - p.y, target.x - p.x);
            const spd = Math.hypot(p.vx, p.vy);
            p.vx = Math.cos(a) * spd;
            p.vy = Math.sin(a) * spd;
          }
          p.x += p.vx * sec;
          p.y += p.vy * sec;

          let hitEnemy: Enemy | null = null;
          for (const e of s.enemies) {
            if (Math.hypot(e.x - p.x, e.y - p.y) < 16) {
              hitEnemy = e;
              break;
            }
          }

          if (hitEnemy || p.life <= 0) {
            if (hitEnemy) {
              if (p.splash > 0) {
                s.enemies.forEach((e) => {
                  if (Math.hypot(e.x - p.x, e.y - p.y) <= p.splash) {
                    e.hp -= p.damage;
                    if (p.kind === "soap") e.slowTimer = Math.max(e.slowTimer, 2.5);
                  }
                });
                s.booms.push({
                  x: p.x,
                  y: p.y,
                  r: 6,
                  maxR: p.splash,
                  color: p.kind === "soap" ? "#2E6699" : "#8A4519",
                  life: 1,
                });
              } else {
                hitEnemy.hp -= p.damage;
              }
            }
            s.projectiles.splice(i, 1);
          }
        }

        // Wave complete check
        if (
          s.waveActive &&
          s.spawnQueue.length === 0 &&
          s.enemies.length === 0 &&
          s.phase === "playing"
        ) {
          s.waveActive = false;
          setWaveActive(false);
          const bonus = 30 + s.wave * 8;
          s.gold += bonus;
          s.score += 50 * s.wave;
          if (s.wave >= 5) AchievementService.unlock("td_commander");
          s.wave += 1;
          s.nextWaveAutoTimer = 5.5;
          setGold(s.gold);
          setScore(s.score);
          setWave(s.wave);
          AudioService.playTada();
          s.pops.push({
            x: LOGIC_W / 2,
            y: LOGIC_H / 2,
            text: `${translate("tdWaveCleared")} +$${bonus}`,
            color: "#2A7B4F",
            life: 1.4,
          });
        }
      }

      // Booms & Pops
      for (let i = s.booms.length - 1; i >= 0; i--) {
        const b = s.booms[i];
        b.r += (b.maxR - b.r) * 0.22 * rawDt;
        b.life -= 0.06 * rawDt;
        if (b.life <= 0) s.booms.splice(i, 1);
      }
      for (let i = s.pops.length - 1; i >= 0; i--) {
        s.pops[i].y -= 0.8 * rawDt;
        s.pops[i].life -= 0.024 * rawDt;
        if (s.pops[i].life <= 0) s.pops.splice(i, 1);
      }

      // --- NEO-BRUTALIST FLOORPLAN RENDER ---
      ctx.save();
      if (s.shakeFrames > 0) {
        const mag = (s.shakeFrames / 12) * 5;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // 1. Cream Paper Background + Riso Dots
      ctx.fillStyle = "#F6F0DF";
      ctx.fillRect(0, 0, LOGIC_W, LOGIC_H);
      ctx.fillStyle = "rgba(30, 24, 20, 0.045)";
      for (let gx = 12; gx < LOGIC_W; gx += 18) {
        for (let gy = 12; gy < LOGIC_H; gy += 18) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Winding Corridor Road with Crisp Ink Borders
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#1E1814";
      ctx.lineWidth = 38;
      ctx.beginPath();
      PATH_POINTS.forEach((pt, idx) =>
        idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)
      );
      ctx.stroke();

      ctx.strokeStyle = "#E8DCBE";
      ctx.lineWidth = 33;
      ctx.stroke();

      // Dashed directional lane line
      ctx.strokeStyle = "rgba(30, 24, 20, 0.25)";
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 9]);
      ctx.lineDashOffset = -s.frame * 0.7;
      ctx.stroke();
      ctx.setLineDash([]);

      // Flush Wave Visual Sweeping Backwards
      if (s.flushWaveProgress >= 0) {
        const wavePos = samplePath(s.flushWaveProgress * TOTAL_PATH_LEN);
        ctx.save();
        ctx.fillStyle = "rgba(46, 102, 153, 0.45)";
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(wavePos.x, wavePos.y, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 3. Entrance Sign ("RH") & Sacred Golden Stall ("🚽")
      ctx.fillStyle = "#C93B2B";
      drawRoundRect(6, 46, 36, 32, 6);
      ctx.fill();
      ctx.strokeStyle = "#1E1814";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#FFFDF7";
      ctx.font = "bold 10px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("RH", 24, 62);

      // Sacred Throne Goal
      ctx.fillStyle = "#1E1814";
      drawRoundRect(390, 232, 42, 42, 10);
      ctx.fill();
      ctx.fillStyle = "#E0A229";
      drawRoundRect(387, 229, 42, 42, 10);
      ctx.fill();
      ctx.strokeStyle = "#1E1814";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.font = "22px sans-serif";
      ctx.fillText("🚽", 408, 251);

      // 4. Build Pads & Range Circle for Selected Pad
      BUILD_PADS.forEach((pad) => {
        const tower = s.towers.find((t) => t.padId === pad.id);
        const isSel = s.selectedPad === pad.id;

        if (isSel) {
          const r = tower
            ? TOWER_STATS[tower.kind].range + (tower.level - 1) * 14
            : 96;
          ctx.save();
          ctx.fillStyle = "rgba(224, 162, 41, 0.14)";
          ctx.strokeStyle = "#8A4519";
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(pad.x, pad.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // Pad socket
        ctx.fillStyle = isSel ? "#E0A229" : "#FFFDF7";
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = isSel ? 2.6 : 1.8;
        drawRoundRect(pad.x - 16, pad.y - 16, 32, 32, 8);
        ctx.fill();
        ctx.stroke();

        if (!tower) {
          ctx.fillStyle = isSel ? "#1E1814" : "rgba(30, 24, 20, 0.45)";
          ctx.font = "bold 16px 'JetBrains Mono', monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("+", pad.x, pad.y + 1);
        } else {
          const base = TOWER_STATS[tower.kind];
          ctx.fillStyle = base.color;
          drawRoundRect(pad.x - 14, pad.y - 14, 28, 28, 7);
          ctx.fill();
          ctx.strokeStyle = "#1E1814";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.font = "16px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(base.emoji, pad.x, pad.y + 1);

          // Level stars strip
          for (let lv = 0; lv < tower.level; lv++) {
            ctx.fillStyle = "#E0A229";
            ctx.strokeStyle = "#1E1814";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(pad.x - 8 + lv * 8, pad.y - 15, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
      });

      // 5. Enemies + HP Bars
      s.enemies.forEach((e) => {
        ctx.save();
        ctx.translate(e.x, e.y);
        const rad = e.kind === "boss" ? 16 : e.kind === "ping" ? 10 : 12;
        ctx.fillStyle = "rgba(30, 24, 20, 0.22)";
        ctx.beginPath();
        ctx.arc(2, 2, rad, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle =
          e.slowTimer > 0
            ? "#8CC4EA"
            : e.kind === "boss"
            ? "#C93B2B"
            : "#FFFDF7";
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = `${e.kind === "boss" ? 16 : 12}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(e.emoji, 0, 1);

        // Crisp HP bar
        const bw = rad * 2 + 4;
        const pct = Math.max(0, e.hp / e.maxHp);
        ctx.fillStyle = "#1E1814";
        ctx.fillRect(-bw / 2, -rad - 7, bw, 4.5);
        ctx.fillStyle = pct > 0.45 ? "#2A7B4F" : "#C93B2B";
        ctx.fillRect(-bw / 2 + 1, -rad - 6, (bw - 2) * pct, 2.5);
        ctx.restore();
      });

      // 6. Projectiles
      s.projectiles.forEach((p) => {
        ctx.save();
        ctx.fillStyle =
          p.kind === "soap"
            ? "#60A5FA"
            : p.kind === "plunger"
            ? "#8A4519"
            : "#FFFDF7";
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.kind === "plunger" ? 6 : 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // 7. Splash Rings & Pops
      s.booms.forEach((b) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, b.life * 0.65);
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      s.pops.forEach((pop) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pop.life);
        ctx.font = "bold 11px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.strokeStyle = "#FFFDF7";
        ctx.lineWidth = 3.5;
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
  }, [onBestChange, queueWave]);

  const upgradeCost = selectedTower
    ? Math.round(TOWER_STATS[selectedTower.kind].cost * (0.75 * selectedTower.level))
    : 0;
  const sellRefund = selectedTower ? Math.round(selectedTower.totalSpent * 0.7) : 0;

  return (
    <div className="flex flex-col items-center w-full">
      {/* Top Neo-Brutalist HUD */}
      <div className="w-full max-w-[520px] flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gold border-2 border-ink font-typewriter text-xs font-bold text-ink shadow-[2px_2px_0_#1E1814] tabular-nums">
            <span>$</span>
            <span>{gold}</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-paper border-2 border-ink font-typewriter text-xs font-bold text-ink tabular-nums">
            <span className="text-secondary-light">{translate("tdWaveShort")}</span>
            <span className="text-primary">{wave}</span>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-paper border-2 border-ink font-typewriter text-xs font-bold text-ink tabular-nums">
            <FaHeart className="text-red-600" size={11} />
            <span>{lives}</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              AudioService.playPop();
              const next = !fastMode;
              setFastMode(next);
              stateRef.current.fastMode = next;
            }}
            className={`px-2.5 py-1 rounded-lg border-2 border-ink font-typewriter text-xs font-bold inline-flex items-center gap-1 transition-colors ${
              fastMode ? "bg-ink text-paper" : "bg-paper text-ink"
            }`}
          >
            <FaFastForward size={10} />
            <span>{fastMode ? "2x" : "1x"}</span>
          </button>

          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-paper border-2 border-ink text-xs font-typewriter font-bold text-ink shadow-[2px_2px_0_#1E1814] tabular-nums">
            <FaTrophy className="text-primary" size={11} />
            <span>{best}</span>
          </div>
        </div>
      </div>

      {/* Tactical Corridor Canvas */}
      <div className="relative w-full max-w-[520px] rounded-2xl overflow-hidden border-2 border-ink shadow-[5px_5px_0_#1E1814] bg-paper select-none touch-manipulation">
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasTap}
          className="block w-full h-auto cursor-pointer"
          style={{ aspectRatio: `${LOGIC_W} / ${LOGIC_H}` }}
        />

        {phase === "idle" && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink/25 backdrop-blur-[1.5px] p-4">
            <div className="bg-background border-2 border-ink rounded-2xl p-5 shadow-[5px_5px_0_#1E1814] text-center max-w-xs w-full">
              <span className="inline-block font-typewriter text-[10px] uppercase tracking-widest bg-gold text-ink border-2 border-ink px-2.5 py-0.5 rounded font-bold mb-2">
                {translate("tdEditionTag")}
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink leading-tight">
                {translate("arcadeTD")}
              </h3>
              <p className="text-xs sm:text-sm text-secondary-light mt-1.5">
                {translate("tdIntroDesc")}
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
            <div className="bg-background border-2 border-ink rounded-2xl p-5 shadow-[5px_5px_0_#1E1814] text-center max-w-xs w-full">
              <span className="inline-block font-typewriter text-[10px] uppercase tracking-wider bg-red-600 text-white border-2 border-ink px-2.5 py-0.5 rounded font-bold">
                {translate("tdGameOverTag")}
              </span>
              <div className="font-display text-5xl font-bold text-primary my-2 tabular-nums">
                {score}
              </div>
              <p className="text-xs text-secondary-light mb-4 font-typewriter font-bold">
                {translate("tdWaveShort")} {wave} · {translate("arcadeBest")}: {best}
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

      {/* Mobile-First Tactical Build & Skill Deck */}
      <div className="w-full max-w-[520px] mt-3 bg-paper border-2 border-ink rounded-2xl p-3 shadow-[3px_3px_0_#1E1814] flex flex-col gap-2.5">
        {selectedTower ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={phase !== "playing" || selectedTower.level >= 3 || gold < upgradeCost}
              onClick={handleUpgradeTower}
              className={`min-h-[44px] px-3 py-2 rounded-xl border-2 border-ink font-typewriter text-xs font-bold flex items-center justify-center gap-1.5 ${
                phase === "playing" && selectedTower.level < 3 && gold >= upgradeCost
                  ? "press-btn bg-gold text-ink"
                  : "bg-background text-secondary-light opacity-60 cursor-not-allowed"
              }`}
            >
              <FaArrowUp size={11} />
              <span>
                {selectedTower.level >= 3
                  ? "MAX LV 3"
                  : `${translate("tdUpgrade")} $${upgradeCost}`}
              </span>
            </button>

            <button
              type="button"
              disabled={phase !== "playing"}
              onClick={handleSellTower}
              className="press-btn min-h-[44px] px-3 py-2 rounded-xl bg-background text-red-700 font-typewriter text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <FaTrash size={11} />
              <span>
                {translate("tdSell")} +${sellRefund}
              </span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {(["paper", "soap", "plunger"] as TowerKind[]).map((kind) => {
              const cfg = TOWER_STATS[kind];
              const canBuy = phase === "playing" && selectedPad !== null && gold >= cfg.cost;
              const labelKey =
                kind === "paper"
                  ? "tdTowerPaper"
                  : kind === "soap"
                  ? "tdTowerSoap"
                  : "tdTowerPlunger";
              return (
                <button
                  key={kind}
                  type="button"
                  disabled={!canBuy}
                  onClick={() => handleBuildTower(kind)}
                  className={`min-h-[52px] px-2 py-1.5 rounded-xl border-2 border-ink flex flex-col items-center justify-center transition-all ${
                    canBuy
                      ? "press-btn bg-background hover:bg-gold/40 text-ink"
                      : "bg-paper-deep text-secondary-light opacity-60 cursor-not-allowed"
                  }`}
                >
                  <span className="text-base leading-none">{cfg.emoji}</span>
                  <span className="text-[11px] font-bold leading-tight mt-0.5 truncate max-w-full">
                    {translate(labelKey)}
                  </span>
                  <span className="font-typewriter text-[10px] font-bold text-primary">
                    ${cfg.cost}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Active Emergency Skills Row */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={phase !== "playing" || flushPct < 100}
            onClick={handleTriggerFlush}
            className={`min-h-[42px] px-3 py-1.5 rounded-xl border-2 border-ink font-typewriter text-xs font-bold flex items-center justify-center gap-1.5 ${
              phase === "playing" && flushPct >= 100
                ? "press-btn bg-[#2E6699] text-white"
                : "bg-background text-secondary-light opacity-70 cursor-not-allowed"
            }`}
          >
            <FaWater size={12} />
            <span>
              {flushPct >= 100
                ? translate("tdFlushBtn")
                : `${translate("tdFlushShort")} ${flushPct}%`}
            </span>
          </button>

          <button
            type="button"
            disabled={phase !== "playing" || waveActive}
            onClick={handleCallWaveEarly}
            className={`min-h-[42px] px-3 py-1.5 rounded-xl border-2 border-ink font-typewriter text-xs font-bold flex items-center justify-center gap-1.5 ${
              phase === "playing" && !waveActive
                ? "press-btn bg-emerald-700 text-white"
                : "bg-background text-secondary-light opacity-70 cursor-not-allowed"
            }`}
          >
            <FaPlay size={10} />
            <span>
              {waveActive ? translate("tdWaveInProgress") : translate("tdNextWaveBtn")}
            </span>
          </button>
        </div>
      </div>

      <p className="text-xs text-secondary-light mt-2.5 text-center max-w-md">
        {translate("tdControlTip")}
      </p>
    </div>
  );
}
