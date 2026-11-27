import React, { useEffect, useImperativeHandle, useRef } from "react";

export interface CoinFountainHandle {
  launch: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  flip: number;
  vflip: number;
  kind: "coin" | "spark" | "bill";
  life: number;
}

/**
 * Full-viewport 60fps Canvas 2D physics coin & brass sparkle fountain
 * with gravity, drag, and 3D tumbling flip illusion.
 */
export const CoinFountain = React.forwardRef<CoinFountainHandle>(
  function CoinFountain(_, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const particlesRef = useRef<Particle[]>([]);
    const runningRef = useRef(false);

    useImperativeHandle(ref, () => ({
      launch: () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const originX = w * 0.5;
        const originY = Math.min(h * 0.62, 520);

        for (let i = 0; i < 42; i++) {
          const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.45;
          const speed = 7 + Math.random() * 11;
          const roll = Math.random();
          particlesRef.current.push({
            x: originX + (Math.random() - 0.5) * 80,
            y: originY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 2,
            size: roll < 0.65 ? 11 + Math.random() * 6 : 8 + Math.random() * 5,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.22,
            flip: Math.random() * Math.PI,
            vflip: 0.12 + Math.random() * 0.22,
            kind: roll < 0.65 ? "coin" : roll < 0.85 ? "bill" : "spark",
            life: 1.0,
          });
        }
        runningRef.current = true;
      },
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      resize();
      window.addEventListener("resize", resize);

      let rafId = 0;
      const tick = () => {
        rafId = window.requestAnimationFrame(tick);
        const list = particlesRef.current;
        if (!runningRef.current || list.length === 0) return;

        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.vy += 0.42; // gravity
          p.vx *= 0.992; // air drag
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.vrot;
          p.flip += p.vflip;
          p.life -= 0.012;

          if (p.life <= 0 || p.y > window.innerHeight + 40) {
            list.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.globalAlpha = Math.min(1, p.life * 2.2);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          const scaleX = Math.cos(p.flip);
          ctx.scale(Math.max(0.15, Math.abs(scaleX)), 1);

          if (p.kind === "coin") {
            const grad = ctx.createLinearGradient(-p.size, -p.size, p.size, p.size);
            grad.addColorStop(0, "#f5dc93");
            grad.addColorStop(0.5, "#c99a3b");
            grad.addColorStop(1, "#8f661d");
            ctx.beginPath();
            ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            ctx.fillStyle = grad;
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = "#fff6d6";
            ctx.stroke();

            ctx.fillStyle = "#5c3f0d";
            ctx.font = `bold ${Math.round(p.size * 1.05)}px 'JetBrains Mono', monospace`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("$", 0, 1);
          } else if (p.kind === "bill") {
            ctx.fillStyle = "#8a4519";
            ctx.strokeStyle = "#1e1814";
            ctx.lineWidth = 1.6;
            ctx.fillRect(-p.size * 1.1, -p.size * 0.65, p.size * 2.2, p.size * 1.3);
            ctx.strokeRect(-p.size * 1.1, -p.size * 0.65, p.size * 2.2, p.size * 1.3);
          } else {
            ctx.fillStyle = "#e0a229";
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }

        if (list.length === 0) {
          ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
          runningRef.current = false;
        }
      };

      rafId = window.requestAnimationFrame(tick);
      return () => {
        window.cancelAnimationFrame(rafId);
        window.removeEventListener("resize", resize);
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-50 w-full h-full"
      />
    );
  }
);
