import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  FaHeart,
  FaPlay,
  FaRedo,
  FaTrophy,
  FaUserSecret,
} from "react-icons/fa";
import { AudioService } from "../../utils/audio";
import { AchievementService } from "../../utils/achievements";
import { translate } from "../../languages/translator";

const BEST_KEY = "cocoladora_dodge_best";
const LOGIC_W = 440;
const LOGIC_H = 380;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
}

interface PatrolEnemy {
  x: number;
  y: number;
  angle: number;
  speed: number;
  waypoints: { x: number; y: number }[];
  wpIdx: number;
  alertTimer: number;
  kind: "boss" | "hr";
}

interface LootItem {
  id: number;
  x: number;
  y: number;
  kind: "coin" | "coffee";
  collected: boolean;
}

interface SmokePuff {
  x: number;
  y: number;
  r: number;
  life: number;
}

interface PopText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface BossDodgeGameProps {
  onBestChange?: (best: number) => void;
}

// 3 rotating Neo-Brutalist office cubicle blueprints
function getFloorCubicles(floor: number): Rect[] {
  const variant = (floor - 1) % 3;
  if (variant === 0) {
    return [
      { x: 64, y: 92, w: 92, h: 46, label: "RH" },
      { x: 284, y: 92, w: 92, h: 46, label: "KPI" },
      { x: 170, y: 172, w: 100, h: 44, label: "MEET" },
      { x: 64, y: 256, w: 92, h: 46, label: "DEV" },
      { x: 284, y: 256, w: 92, h: 46, label: "CEO" },
    ];
  }
  if (variant === 1) {
    return [
      { x: 56, y: 112, w: 68, h: 96, label: "SALES" },
      { x: 316, y: 112, w: 68, h: 96, label: "LEGAL" },
      { x: 174, y: 118, w: 92, h: 38, label: "BOSS" },
      { x: 174, y: 244, w: 92, h: 38, label: "BI" },
    ];
  }
  return [
    { x: 84, y: 94, w: 108, h: 40, label: "SCRUM" },
    { x: 248, y: 94, w: 108, h: 40, label: "OKR" },
    { x: 84, y: 248, w: 108, h: 40, label: "CALL" },
    { x: 248, y: 248, w: 108, h: 40, label: "BUDGET" },
    { x: 194, y: 168, w: 52, h: 52, label: "☕" },
  ];
}

function circleIntersectsRect(
  cx: number,
  cy: number,
  r: number,
  rect: Rect
): boolean {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

function resolveCircleRect(
  pos: { x: number; y: number },
  r: number,
  rect: Rect
) {
  const nx = Math.max(rect.x, Math.min(pos.x, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(pos.y, rect.y + rect.h));
  const dx = pos.x - nx;
  const dy = pos.y - ny;
  const distSq = dx * dx + dy * dy;
  if (distSq < r * r) {
    const dist = Math.sqrt(distSq);
    if (dist > 0.001) {
      const push = r - dist;
      pos.x += (dx / dist) * push;
      pos.y += (dy / dist) * push;
    } else {
      pos.y -= r;
    }
  }
}

function segmentIntersectsRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rect: Rect
): boolean {
  // Fast sampled line-of-sight check across the segment
  const steps = 12;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    if (
      px >= rect.x &&
      px <= rect.x + rect.w &&
      py >= rect.y &&
      py <= rect.y + rect.h
    ) {
      return true;
    }
  }
  return false;
}

export function BossDodgeGame({ onBestChange }: BossDodgeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cacoImgRef = useRef<HTMLImageElement | null>(null);

  const [phase, setPhase] = useState<"idle" | "playing" | "gameover">("idle");
  const [score, setScore] = useState(0);
  const [floor, setFloor] = useState(1);
  const [lives, setLives] = useState(3);
  const [coinsLeft, setCoinsLeft] = useState(0);
  const [stealthReady, setStealthReady] = useState(100);
  const [isStealthed, setIsStealthed] = useState(false);
  const [best, setBest] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
    } catch {
      return 0;
    }
  });

  const keysRef = useRef<Record<string, boolean>>({});
  const joyRef = useRef<{
    active: boolean;
    pointerId: number | null;
    originX: number;
    originY: number;
    dx: number;
    dy: number;
    onCanvas: boolean;
  }>({
    active: false,
    pointerId: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
    onCanvas: false,
  });
  const [padKnob, setPadKnob] = useState({ x: 0, y: 0 });

  const stateRef = useRef({
    phase: "idle" as "idle" | "playing" | "gameover",
    floor: 1,
    score: 0,
    lives: 3,
    player: { x: LOGIC_W / 2, y: LOGIC_H - 36 },
    cubicles: getFloorCubicles(1),
    enemies: [] as PatrolEnemy[],
    loot: [] as LootItem[],
    smoke: [] as SmokePuff[],
    pops: [] as PopText[],
    stealthTimer: 0,
    stealthCooldown: 0,
    invulnTimer: 0,
    shakeFrames: 0,
    doorUnlocked: false,
    frame: 0,
  });

  useEffect(() => {
    const img = new Image();
    img.src = "/caco.webp";
    img.onload = () => {
      cacoImgRef.current = img;
    };
  }, []);

  const buildFloor = useCallback((floorNum: number) => {
    const s = stateRef.current;
    const cubicles = getFloorCubicles(floorNum);
    s.floor = floorNum;
    s.cubicles = cubicles;
    s.player = { x: LOGIC_W / 2, y: LOGIC_H - 34 };
    s.doorUnlocked = false;
    s.smoke = [];

    // Spawn Loot Coins + 1 Coffee cooldown booster safely away from walls & spawn
    const coinGoal = Math.min(12, 6 + floorNum * 2);
    const loot: LootItem[] = [];
    let tries = 0;
    let id = 1;
    while (loot.length < coinGoal + 1 && tries < 400) {
      tries++;
      const lx = 34 + Math.random() * (LOGIC_W - 68);
      const ly = 56 + Math.random() * (LOGIC_H - 108);
      if (Math.hypot(lx - s.player.x, ly - s.player.y) < 58) continue;
      if (cubicles.some((c) => circleIntersectsRect(lx, ly, 20, c))) continue;
      if (loot.some((o) => Math.hypot(o.x - lx, o.y - ly) < 38)) continue;
      loot.push({
        id: id++,
        x: lx,
        y: ly,
        kind: loot.length === coinGoal ? "coffee" : "coin",
        collected: false,
      });
    }
    s.loot = loot;

    // Build patrol enemies along clean corridors
    const baseSpd = Math.min(2.35, 1.25 + floorNum * 0.18);
    const patrolPresets: PatrolEnemy[] = [
      {
        x: 36,
        y: 66,
        angle: 0,
        speed: baseSpd,
        waypoints: [
          { x: 36, y: 66 },
          { x: LOGIC_W - 36, y: 66 },
          { x: LOGIC_W - 36, y: 156 },
          { x: 36, y: 156 },
        ],
        wpIdx: 1,
        alertTimer: 0,
        kind: "boss",
      },
      {
        x: LOGIC_W - 36,
        y: 230,
        angle: Math.PI,
        speed: baseSpd * 0.95,
        waypoints: [
          { x: LOGIC_W - 36, y: 230 },
          { x: 36, y: 230 },
          { x: 36, y: 318 },
          { x: LOGIC_W - 36, y: 318 },
        ],
        wpIdx: 1,
        alertTimer: 0,
        kind: "hr",
      },
      {
        x: 150,
        y: 66,
        angle: Math.PI / 2,
        speed: baseSpd * 1.05,
        waypoints: [
          { x: 150, y: 66 },
          { x: 150, y: 320 },
          { x: 290, y: 320 },
          { x: 290, y: 66 },
        ],
        wpIdx: 1,
        alertTimer: 0,
        kind: "boss",
      },
    ];

    const enemyCount = floorNum === 1 ? 2 : Math.min(3, floorNum);
    s.enemies = patrolPresets.slice(0, enemyCount).map((e) => ({ ...e }));

    setFloor(floorNum);
    setCoinsLeft(loot.filter((l) => l.kind === "coin").length);
  }, []);

  const triggerStealthSmoke = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== "playing" || s.stealthCooldown > 0) return;
    s.stealthTimer = 2.0;
    s.stealthCooldown = 5.0;
    setIsStealthed(true);
    setStealthReady(0);
    AudioService.playPaperTear();

    for (let i = 0; i < 10; i++) {
      s.smoke.push({
        x: s.player.x + (Math.random() - 0.5) * 28,
        y: s.player.y + (Math.random() - 0.5) * 28,
        r: 10 + Math.random() * 12,
        life: 1,
      });
    }
    s.enemies.forEach((e) => {
      e.alertTimer = 0;
    });
    s.pops.push({
      x: s.player.x,
      y: s.player.y - 22,
      text: translate("stealthSmokeActive"),
      color: "#2E6699",
      life: 1,
    });
  }, []);

  const startGame = useCallback(() => {
    const s = stateRef.current;
    s.phase = "playing";
    s.score = 0;
    s.lives = 3;
    s.stealthTimer = 0;
    s.stealthCooldown = 0;
    s.invulnTimer = 1.0;
    s.shakeFrames = 0;
    s.pops = [];
    joyRef.current.active = false;
    joyRef.current.dx = 0;
    joyRef.current.dy = 0;
    setPadKnob({ x: 0, y: 0 });
    buildFloor(1);
    setScore(0);
    setLives(3);
    setIsStealthed(false);
    setStealthReady(100);
    setPhase("playing");
    AudioService.playPop();
  }, [buildFloor]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (stateRef.current.phase !== "playing") return;
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(
          e.code
        ) &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
      }
      if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
        triggerStealthSmoke();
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
  }, [triggerStealthSmoke]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || stateRef.current.phase !== "playing") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * LOGIC_W;
    const cy = ((e.clientY - rect.top) / rect.height) * LOGIC_H;
    joyRef.current = {
      active: true,
      pointerId: e.pointerId,
      originX: cx,
      originY: cy,
      dx: 0,
      dy: 0,
      onCanvas: true,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (
      !canvas ||
      !joyRef.current.active ||
      joyRef.current.pointerId !== e.pointerId
    ) {
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * LOGIC_W;
    const cy = ((e.clientY - rect.top) / rect.height) * LOGIC_H;
    const rawX = cx - joyRef.current.originX;
    const rawY = cy - joyRef.current.originY;
    const maxR = 40;
    const dist = Math.hypot(rawX, rawY);
    const clamped = Math.min(maxR, dist);
    if (dist > 4) {
      joyRef.current.dx = (rawX / dist) * (clamped / maxR);
      joyRef.current.dy = (rawY / dist) * (clamped / maxR);
    } else {
      joyRef.current.dx = 0;
      joyRef.current.dy = 0;
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (joyRef.current.pointerId === e.pointerId) {
      joyRef.current.active = false;
      joyRef.current.pointerId = null;
      joyRef.current.dx = 0;
      joyRef.current.dy = 0;
    }
  };

  // Dedicated mobile analog thumbpad below the canvas (zero finger occlusion!)
  const handlePadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stateRef.current.phase !== "playing") return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const rawX = e.clientX - cx;
    const rawY = e.clientY - cy;
    const dist = Math.hypot(rawX, rawY);
    const clamped = Math.min(maxR, dist);
    const nx = dist > 4 ? (rawX / dist) * (clamped / maxR) : 0;
    const ny = dist > 4 ? (rawY / dist) * (clamped / maxR) : 0;
    joyRef.current = {
      active: true,
      pointerId: e.pointerId,
      originX: cx,
      originY: cy,
      dx: nx,
      dy: ny,
      onCanvas: false,
    };
    setPadKnob({ x: nx * 28, y: ny * 28 });
  };

  const handlePadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!joyRef.current.active || joyRef.current.pointerId !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const rawX = e.clientX - cx;
    const rawY = e.clientY - cy;
    const dist = Math.hypot(rawX, rawY);
    const clamped = Math.min(maxR, dist);
    const nx = dist > 4 ? (rawX / dist) * (clamped / maxR) : 0;
    const ny = dist > 4 ? (rawY / dist) * (clamped / maxR) : 0;
    joyRef.current.dx = nx;
    joyRef.current.dy = ny;
    setPadKnob({ x: nx * 28, y: ny * 28 });
  };

  const handlePadPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyRef.current.pointerId === e.pointerId) {
      joyRef.current.active = false;
      joyRef.current.pointerId = null;
      joyRef.current.dx = 0;
      joyRef.current.dy = 0;
      setPadKnob({ x: 0, y: 0 });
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
      const dt = Math.min(1.6, (now - lastTime) / 16.6667);
      lastTime = now;
      const s = stateRef.current;
      s.frame += dt;

      if (s.phase === "playing") {
        if (s.stealthTimer > 0) {
          s.stealthTimer = Math.max(0, s.stealthTimer - dt / 60);
          if (Math.floor(s.frame) % 4 === 0) {
            s.smoke.push({
              x: s.player.x + (Math.random() - 0.5) * 12,
              y: s.player.y + (Math.random() - 0.5) * 12,
              r: 8 + Math.random() * 6,
              life: 0.9,
            });
          }
        }
        if (s.stealthCooldown > 0) {
          s.stealthCooldown = Math.max(0, s.stealthCooldown - dt / 60);
        }
        if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt / 60);
        if (s.shakeFrames > 0) s.shakeFrames = Math.max(0, s.shakeFrames - dt);

        if (now - lastHudSync > 100) {
          lastHudSync = now;
          setIsStealthed(s.stealthTimer > 0);
          setStealthReady(
            Math.round(Math.max(0, Math.min(100, (1 - s.stealthCooldown / 5) * 100)))
          );
        }

        // Player Movement (Keyboard OR Virtual Analog Joystick)
        let vx = 0;
        let vy = 0;
        const k = keysRef.current;
        if (k.ArrowLeft || k.KeyA) vx -= 1;
        if (k.ArrowRight || k.KeyD) vx += 1;
        if (k.ArrowUp || k.KeyW) vy -= 1;
        if (k.ArrowDown || k.KeyS) vy += 1;

        const moveSpd = s.stealthTimer > 0 ? 4.35 : 3.15;
        if (vx !== 0 || vy !== 0) {
          const len = Math.hypot(vx, vy);
          s.player.x += (vx / len) * moveSpd * dt;
          s.player.y += (vy / len) * moveSpd * dt;
        } else if (joyRef.current.active) {
          s.player.x += joyRef.current.dx * moveSpd * dt;
          s.player.y += joyRef.current.dy * moveSpd * dt;
        }

        // Keep inside blueprint bounds + resolve cubicle collisions
        const pR = 13;
        s.player.x = Math.max(18 + pR, Math.min(LOGIC_W - 18 - pR, s.player.x));
        s.player.y = Math.max(36 + pR, Math.min(LOGIC_H - 18 - pR, s.player.y));
        s.cubicles.forEach((c) => resolveCircleRect(s.player, pR, c));

        // Collect Loot
        let remainingCoins = 0;
        s.loot.forEach((item) => {
          if (item.collected) return;
          const dist = Math.hypot(item.x - s.player.x, item.y - s.player.y);
          if (dist < 24) {
            item.collected = true;
            if (item.kind === "coin") {
              s.score += 15;
              setScore(s.score);
              AudioService.playCoin();
              s.pops.push({
                x: item.x,
                y: item.y - 10,
                text: "+15",
                color: "#8A4519",
                life: 1,
              });
              if (s.score >= 150) AchievementService.unlock("boss_dodger");
            } else {
              s.stealthCooldown = 0;
              setStealthReady(100);
              s.score += 20;
              setScore(s.score);
              AudioService.playCombo(3);
              s.pops.push({
                x: item.x,
                y: item.y - 10,
                text: "☕ +20",
                color: "#2A7B4F",
                life: 1,
              });
            }
          }
          if (!item.collected && item.kind === "coin") remainingCoins++;
        });
        setCoinsLeft(remainingCoins);

        if (remainingCoins === 0 && !s.doorUnlocked) {
          s.doorUnlocked = true;
          AudioService.playTada();
          s.pops.push({
            x: LOGIC_W / 2,
            y: 44,
            text: translate("stealthDoorOpen"),
            color: "#2A7B4F",
            life: 1.4,
          });
        }

        // Reach unlocked restroom door at top center to clear floor!
        if (s.doorUnlocked) {
          const distToDoor = Math.hypot(s.player.x - LOGIC_W / 2, s.player.y - 38);
          if (distToDoor < 32) {
            s.score += 75;
            setScore(s.score);
            if (s.lives < 3) {
              s.lives += 1;
              setLives(s.lives);
            }
            AudioService.playTada();
            if (s.score >= 150) AchievementService.unlock("boss_dodger");
            const nextFloor = s.floor + 1;
            buildFloor(nextFloor);
            s.pops.push({
              x: LOGIC_W / 2,
              y: LOGIC_H / 2,
              text: `${translate("stealthFloorLabel")} ${nextFloor}! +75`,
              color: "#2A7B4F",
              life: 1.4,
            });
          }
        }

        // Update Enemies: Vision Cone + Line-of-Sight + Chase AI
        const visionRange = 112;
        const visionHalfAngle = 0.46; // ~52 deg cone

        for (const enemy of s.enemies) {
          const dxP = s.player.x - enemy.x;
          const dyP = s.player.y - enemy.y;
          const distP = Math.hypot(dxP, dyP);

          // Vision detection check
          if (s.stealthTimer <= 0 && distP < visionRange) {
            const angleToPlayer = Math.atan2(dyP, dxP);
            let diff = angleToPlayer - enemy.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;

            if (Math.abs(diff) < visionHalfAngle || distP < 26) {
              const blocked = s.cubicles.some((c) =>
                segmentIntersectsRect(enemy.x, enemy.y, s.player.x, s.player.y, c)
              );
              if (!blocked) {
                if (enemy.alertTimer <= 0) {
                  AudioService.playTingleWarning();
                  s.pops.push({
                    x: enemy.x,
                    y: enemy.y - 22,
                    text: "!",
                    color: "#C93B2B",
                    life: 0.9,
                  });
                }
                enemy.alertTimer = 3.0;
              }
            }
          }

          if (enemy.alertTimer > 0) {
            enemy.alertTimer = Math.max(0, enemy.alertTimer - dt / 60);
            if (s.stealthTimer > 0) {
              enemy.alertTimer = 0;
            }
          }

          // Move toward player (if alerted) or next patrol waypoint
          const target =
            enemy.alertTimer > 0
              ? s.player
              : enemy.waypoints[enemy.wpIdx % enemy.waypoints.length];
          const tdx = target.x - enemy.x;
          const tdy = target.y - enemy.y;
          const tdist = Math.hypot(tdx, tdy);
          const spd =
            enemy.alertTimer > 0 ? enemy.speed * 1.32 : enemy.speed;

          if (tdist > 4) {
            const desiredAngle = Math.atan2(tdy, tdx);
            let aDiff = desiredAngle - enemy.angle;
            while (aDiff > Math.PI) aDiff -= Math.PI * 2;
            while (aDiff < -Math.PI) aDiff += Math.PI * 2;
            enemy.angle += aDiff * Math.min(1, 0.16 * dt);

            enemy.x += (tdx / tdist) * spd * dt;
            enemy.y += (tdy / tdist) * spd * dt;
          } else if (enemy.alertTimer <= 0) {
            enemy.wpIdx = (enemy.wpIdx + 1) % enemy.waypoints.length;
          }

          s.cubicles.forEach((c) => resolveCircleRect(enemy, 13, c));

          // Catch player check
          if (
            s.stealthTimer <= 0 &&
            s.invulnTimer <= 0 &&
            Math.hypot(enemy.x - s.player.x, enemy.y - s.player.y) < 23
          ) {
            s.lives -= 1;
            s.invulnTimer = 1.6;
            s.shakeFrames = 14;
            enemy.alertTimer = 0;
            setLives(s.lives);
            AudioService.playHit();
            s.pops.push({
              x: s.player.x,
              y: s.player.y - 18,
              text: translate("dodgeBusted"),
              color: "#C93B2B",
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
        }
      }

      // Smoke & Pops decay
      for (let i = s.smoke.length - 1; i >= 0; i--) {
        s.smoke[i].r += 0.25 * dt;
        s.smoke[i].life -= 0.025 * dt;
        if (s.smoke[i].life <= 0) s.smoke.splice(i, 1);
      }
      for (let i = s.pops.length - 1; i >= 0; i--) {
        s.pops[i].y -= 0.9 * dt;
        s.pops[i].life -= 0.024 * dt;
        if (s.pops[i].life <= 0) s.pops.splice(i, 1);
      }

      // --- NEO-BRUTALIST OFFICE FLOORPLAN RENDER ---
      ctx.save();
      if (s.shakeFrames > 0) {
        const mag = (s.shakeFrames / 14) * 6;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // 1. Parchment Blueprint Floor
      ctx.fillStyle = "#F6F0DF";
      ctx.fillRect(0, 0, LOGIC_W, LOGIC_H);

      // Subtle architectural grid
      ctx.strokeStyle = "rgba(30, 24, 20, 0.07)";
      ctx.lineWidth = 1;
      for (let x = 22; x < LOGIC_W; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 34);
        ctx.lineTo(x, LOGIC_H - 14);
        ctx.stroke();
      }
      for (let y = 34; y < LOGIC_H; y += 28) {
        ctx.beginPath();
        ctx.moveTo(14, y);
        ctx.lineTo(LOGIC_W - 14, y);
        ctx.stroke();
      }

      // Outer office perimeter wall
      ctx.strokeStyle = "#1E1814";
      ctx.lineWidth = 3;
      ctx.strokeRect(14, 34, LOGIC_W - 28, LOGIC_H - 48);

      // 2. Top-Center Restroom Exit Door ("LIVRE" / "OCUPADO")
      const doorX = LOGIC_W / 2 - 42;
      const doorY = 12;
      ctx.fillStyle = s.doorUnlocked ? "#2A7B4F" : "#C93B2B";
      drawRoundRect(doorX, doorY, 84, 26, 6);
      ctx.fill();
      ctx.strokeStyle = "#1E1814";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = "#FFFDF7";
      ctx.font = "bold 10px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        s.doorUnlocked
          ? `🚽 ${translate("doorFree")}`
          : `🔒 ${translate("doorOccupied")}`,
        LOGIC_W / 2,
        doorY + 13
      );

      // Pulse ring around open restroom door
      if (s.doorUnlocked) {
        const pulse = 1 + Math.sin(s.frame * 0.14) * 0.14;
        ctx.save();
        ctx.strokeStyle = "#2A7B4F";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(LOGIC_W / 2, 42, 24 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // 3. Vision Cones (behind cubicles & characters)
      s.enemies.forEach((enemy) => {
        ctx.save();
        ctx.translate(enemy.x, enemy.y);
        ctx.rotate(enemy.angle);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 108, -0.45, 0.45);
        ctx.closePath();
        ctx.fillStyle =
          enemy.alertTimer > 0
            ? "rgba(201, 59, 43, 0.28)"
            : "rgba(224, 162, 41, 0.22)";
        ctx.fill();
        ctx.strokeStyle =
          enemy.alertTimer > 0
            ? "rgba(201, 59, 43, 0.75)"
            : "rgba(30, 24, 20, 0.35)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      });

      // 4. Solid Neo-Brutalist Cubicle Desks
      s.cubicles.forEach((c) => {
        // Offset ink shadow
        ctx.fillStyle = "rgba(30, 24, 20, 0.2)";
        drawRoundRect(c.x + 4, c.y + 4, c.w, c.h, 8);
        ctx.fill();

        // Desk body
        ctx.fillStyle = "#FFFDF7";
        drawRoundRect(c.x, c.y, c.w, c.h, 8);
        ctx.fill();
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Inner wood desk strip
        ctx.fillStyle = "#E8DCBE";
        ctx.fillRect(c.x + 6, c.y + 6, c.w - 12, 8);

        if (c.label) {
          ctx.fillStyle = "rgba(30, 24, 20, 0.55)";
          ctx.font = "bold 10px 'JetBrains Mono', monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(c.label, c.x + c.w / 2, c.y + c.h / 2 + 4);
        }
      });

      // 5. Loot Coins & Coffee
      s.loot.forEach((item) => {
        if (item.collected) return;
        const bob = Math.sin(s.frame * 0.12 + item.id) * 2.5;
        ctx.save();
        ctx.translate(item.x, item.y + bob);
        ctx.fillStyle = "#1E1814";
        ctx.beginPath();
        ctx.arc(2, 2, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = item.kind === "coffee" ? "#2A7B4F" : "#E0A229";
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = item.kind === "coffee" ? "#FFFDF7" : "#1E1814";
        ctx.font = item.kind === "coffee" ? "11px sans-serif" : "bold 11px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.kind === "coffee" ? "☕" : "$", 0, 1);
        ctx.restore();
      });

      // 6. Smoke Clouds
      s.smoke.forEach((sm) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sm.life * 0.85);
        ctx.fillStyle = "#FFFDF7";
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // 7. On-Canvas Virtual Joystick Visual (when dragging directly on stage)
      if (joyRef.current.active && joyRef.current.onCanvas && s.phase === "playing") {
        ctx.save();
        ctx.strokeStyle = "rgba(30, 24, 20, 0.35)";
        ctx.fillStyle = "rgba(255, 253, 247, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(joyRef.current.originX, joyRef.current.originY, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#E0A229";
        ctx.strokeStyle = "#1E1814";
        ctx.beginPath();
        ctx.arc(
          joyRef.current.originX + joyRef.current.dx * 26,
          joyRef.current.originY + joyRef.current.dy * 26,
          12,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 8. Patrolling Bosses & HR
      s.enemies.forEach((enemy) => {
        ctx.save();
        ctx.translate(enemy.x, enemy.y);
        // Shadow
        ctx.fillStyle = "rgba(30, 24, 20, 0.25)";
        ctx.beginPath();
        ctx.arc(2.5, 2.5, 14, 0, Math.PI * 2);
        ctx.fill();
        // Token disc
        ctx.fillStyle =
          enemy.alertTimer > 0
            ? "#C93B2B"
            : enemy.kind === "boss"
            ? "#1E1814"
            : "#8A4519";
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.font = "15px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(enemy.kind === "boss" ? "👔" : "📋", 0, 1);

        if (enemy.alertTimer > 0) {
          ctx.fillStyle = "#E0A229";
          ctx.strokeStyle = "#1E1814";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(12, -14, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#1E1814";
          ctx.font = "bold 11px 'JetBrains Mono', monospace";
          ctx.fillText("!", 12, -13);
        }
        ctx.restore();
      });

      // 9. Player Caco
      const blinkSkip =
        s.invulnTimer > 0 && Math.floor(s.frame / 5) % 2 === 0;
      if (!blinkSkip) {
        ctx.save();
        ctx.translate(s.player.x, s.player.y);
        if (s.stealthTimer > 0) {
          ctx.globalAlpha = 0.55;
        }
        ctx.fillStyle = "#1E1814";
        ctx.beginPath();
        ctx.arc(2, 2, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = s.stealthTimer > 0 ? "#DCEBF7" : "#FFFDF7";
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#1E1814";
        ctx.lineWidth = 2.2;
        ctx.stroke();

        if (cacoImgRef.current) {
          ctx.drawImage(cacoImgRef.current, -13, -13, 26, 26);
        } else {
          ctx.font = "18px sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("💩", 0, 1);
        }
        ctx.restore();
      }

      // 10. Floating Comic Pop Text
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
  }, [buildFloor, onBestChange]);

  return (
    <div className="flex flex-col items-center w-full">
      {/* Neo-Brutalist HUD Bar */}
      <div className="w-full max-w-[520px] flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-paper border-2 border-ink font-typewriter text-xs font-bold text-ink shadow-[2px_2px_0_#1E1814] tabular-nums">
            <span className="text-secondary-light">
              {translate("stealthFloorShort")}
            </span>
            <span className="text-primary">{floor}</span>
          </span>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-paper border-2 border-ink font-typewriter text-xs font-bold text-ink shadow-[2px_2px_0_#1E1814] tabular-nums">
            <span>$</span>
            <span className="text-primary">{score}</span>
          </span>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gold/40 border-2 border-ink font-typewriter text-xs font-bold text-ink tabular-nums">
            {coinsLeft > 0
              ? `${translate("stealthLootLeft")}: ${coinsLeft}`
              : `🚽 ${translate("doorFree")}!`}
          </span>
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

      {/* Neo-Brutalist Blueprint Stage */}
      <div className="relative w-full max-w-[520px] rounded-2xl overflow-hidden border-2 border-ink shadow-[5px_5px_0_#1E1814] bg-paper select-none touch-none">
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
          className="block w-full h-auto cursor-grab active:cursor-grabbing"
          style={{ aspectRatio: `${LOGIC_W} / ${LOGIC_H}` }}
        />

        {phase === "idle" && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink/25 backdrop-blur-[1.5px] p-4">
            <div className="bg-background border-2 border-ink rounded-2xl p-5 sm:p-6 shadow-[5px_5px_0_#1E1814] text-center max-w-xs w-full">
              <span className="inline-block font-typewriter text-[10px] uppercase tracking-widest bg-gold text-ink border-2 border-ink px-2.5 py-0.5 rounded font-bold mb-2">
                {translate("stealthEditionTag")}
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-ink leading-tight">
                {translate("arcadeDodge")}
              </h3>
              <p className="text-xs sm:text-sm text-secondary-light mt-1.5">
                {translate("stealthIntroDesc")}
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
              <span className="inline-block font-typewriter text-[10px] uppercase tracking-wider bg-red-600 text-white border-2 border-ink px-2.5 py-0.5 rounded font-bold">
                {translate("dodgeGameOverTitle")}
              </span>
              <div className="font-display text-5xl font-bold text-primary my-2 tabular-nums">
                {score}
              </div>
              <p className="text-xs text-secondary-light mb-4 font-typewriter font-bold">
                {translate("stealthFloorShort")} {floor} · {translate("arcadeBest")}: {best}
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

      {/* Mobile-First Ergonomic Controller Deck (Analog Thumbpad + Big Smoke Button) */}
      <div className="w-full max-w-[520px] mt-3 flex items-center justify-between gap-3">
        {/* Analog Thumbstick Pad (Mobile & Tablet) */}
        <div
          onPointerDown={handlePadPointerDown}
          onPointerMove={handlePadPointerMove}
          onPointerUp={handlePadPointerUp}
          onPointerCancel={handlePadPointerUp}
          aria-label="Joystick"
          className="md:hidden relative w-24 h-24 rounded-full bg-paper border-2 border-ink shadow-[3px_3px_0_#1E1814] flex items-center justify-center shrink-0 touch-none select-none"
        >
          <span className="absolute top-1.5 text-[9px] font-typewriter font-bold text-ink/35">▲</span>
          <span className="absolute bottom-1.5 text-[9px] font-typewriter font-bold text-ink/35">▼</span>
          <span className="absolute left-2 text-[9px] font-typewriter font-bold text-ink/35">◀</span>
          <span className="absolute right-2 text-[9px] font-typewriter font-bold text-ink/35">▶</span>
          <div
            className="w-10 h-10 rounded-full bg-gold border-2 border-ink shadow-[2px_2px_0_#1E1814] transition-transform duration-75"
            style={{
              transform: `translate3d(${padKnob.x}px, ${padKnob.y}px, 0)`,
            }}
          />
        </div>

        <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <button
            type="button"
            disabled={phase !== "playing" || stealthReady < 100}
            onPointerDown={(e) => {
              if (phase === "playing" && stealthReady >= 100) {
                e.preventDefault();
                triggerStealthSmoke();
              }
            }}
            className={`w-full sm:w-auto min-h-[52px] sm:min-h-[40px] px-4 py-2 rounded-xl border-2 border-ink font-typewriter text-xs font-bold inline-flex items-center justify-center gap-2 transition-all touch-manipulation ${
              phase === "playing" && stealthReady >= 100
                ? "press-btn bg-[#2E6699] text-white cursor-pointer"
                : "bg-paper text-secondary-light opacity-75 cursor-not-allowed"
            }`}
          >
            <FaUserSecret size={14} />
            <span>
              {isStealthed
                ? translate("stealthSmokeActive")
                : stealthReady >= 100
                ? translate("stealthSmokeBtn")
                : `${translate("stealthCooldown")} ${stealthReady}%`}
            </span>
          </button>

          <p className="text-xs text-secondary-light text-center sm:text-right">
            {translate("stealthControlTip")}
          </p>
        </div>
      </div>
    </div>
  );
}
