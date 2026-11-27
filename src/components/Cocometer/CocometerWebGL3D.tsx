import React, { useEffect, useImperativeHandle, useRef, useState } from "react";
import {
  GLMesh,
  Mat4,
  STUDIO_FRAG_SHADER,
  STUDIO_VERT_SHADER,
  createCylinderMesh,
  createHollowRollMesh,
  createShaderProgram,
  createSphereMesh,
  createTorusMesh,
  mat4Multiply,
  mat4Perspective,
  mat4RotateX,
  mat4RotateY,
  mat4RotateZ,
  mat4Scale,
  mat4Translate,
  uploadMesh,
} from "../../utils/webgl3d";
import { AudioService } from "../../utils/audio";

export interface Cocometer3DHandle {
  burstCoins: () => void;
}

interface BurstCoin {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  vrx: number;
  vry: number;
  life: number;
}

interface CocometerWebGL3DProps {
  className?: string;
}

export const CocometerWebGL3D = React.forwardRef<
  Cocometer3DHandle,
  CocometerWebGL3DProps
>(function CocometerWebGL3D({ className = "" }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const interactionRef = useRef({
    dragging: false,
    lastX: 0,
    lastY: 0,
    rotY: 0.35,
    rotX: 0.22,
    velY: 0.006,
    velX: 0,
    scrollTilt: 0,
    visible: true,
    burstCoins: [] as BurstCoin[],
  });

  const spawnCoinBurst = () => {
    const arr = interactionRef.current.burstCoins;
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.35;
      const spread = 1.4 + Math.random() * 2.2;
      arr.push({
        x: Math.cos(angle) * 0.25,
        y: 0.15,
        z: Math.sin(angle) * 0.25,
        vx: Math.cos(angle) * spread,
        vy: 3.6 + Math.random() * 2.8,
        vz: Math.sin(angle) * spread,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        vrx: (Math.random() - 0.5) * 11,
        vry: (Math.random() - 0.5) * 11,
        life: 1.0,
      });
    }
    interactionRef.current.velY += 0.16;
  };

  useImperativeHandle(ref, () => ({
    burstCoins: () => {
      AudioService.playCoin();
      spawnCoinBurst();
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });

    if (!gl) {
      setWebglFailed(true);
      return;
    }

    const prog = createShaderProgram(gl, STUDIO_VERT_SHADER, STUDIO_FRAG_SHADER);
    if (!prog) {
      setWebglFailed(true);
      return;
    }

    const aPos = gl.getAttribLocation(prog, "aPos");
    const aNormal = gl.getAttribLocation(prog, "aNormal");
    const uProj = gl.getUniformLocation(prog, "uProj");
    const uView = gl.getUniformLocation(prog, "uView");
    const uModel = gl.getUniformLocation(prog, "uModel");
    const uColor = gl.getUniformLocation(prog, "uColor");
    const uRimColor = gl.getUniformLocation(prog, "uRimColor");
    const uMetallic = gl.getUniformLocation(prog, "uMetallic");
    const uShininess = gl.getUniformLocation(prog, "uShininess");
    const uCameraPos = gl.getUniformLocation(prog, "uCameraPos");

    // Procedural 3D Architectural Restroom Sculpture Meshes
    const rollMesh = uploadMesh(gl, createHollowRollMesh(0.76, 0.27, 1.05, 44));
    const coreMesh = uploadMesh(gl, createCylinderMesh(0.265, 1.07, 28));
    const outerRing = uploadMesh(gl, createTorusMesh(1.52, 0.055, 18, 56));
    const innerRing = uploadMesh(gl, createTorusMesh(1.22, 0.042, 16, 48));
    const coinMesh = uploadMesh(gl, createCylinderMesh(0.18, 0.048, 24));
    const orbMesh = uploadMesh(gl, createSphereMesh(0.085, 16, 12));

    if (!rollMesh || !coreMesh || !outerRing || !innerRing || !coinMesh || !orbMesh) {
      setWebglFailed(true);
      return;
    }

    const drawMesh = (
      mesh: GLMesh,
      model: Mat4,
      color: [number, number, number],
      rimColor: [number, number, number],
      metallic: number,
      shininess: number
    ) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normBuf);
      gl.enableVertexAttribArray(aNormal);
      gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);

      gl.uniformMatrix4fv(uModel, false, model);
      gl.uniform3fv(uColor, color);
      gl.uniform3fv(uRimColor, rimColor);
      gl.uniform1f(uMetallic, metallic);
      gl.uniform1f(uShininess, shininess);

      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Pause GPU loop when scrolled offscreen
    const io = new IntersectionObserver(
      (entries) => {
        interactionRef.current.visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);

    // Scroll-linked subtle 3D camera parallax
    const onScroll = () => {
      const rect = canvas.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const progress = (rect.top + rect.height / 2 - vh / 2) / vh;
      interactionRef.current.scrollTilt = Math.max(-0.45, Math.min(0.45, progress * 0.45));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    // 12 orbital golden coins around the porcelain roll
    const orbitalCoins = Array.from({ length: 12 }, (_, i) => ({
      angleOffset: (Math.PI * 2 * i) / 12,
      radius: 1.55 + (i % 2) * 0.32,
      yAmp: 0.28 + (i % 3) * 0.14,
      speed: 0.55 + (i % 3) * 0.18,
      tilt: 0.5 + (i % 4) * 0.35,
    }));

    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const st = interactionRef.current;
      if (!st.visible) return;

      if (!prefersReduced) {
        elapsed += dt;
        if (!st.dragging) {
          st.rotY += st.velY;
          st.rotX += st.velX;
          // Smooth inertia decay back to gentle idle spin
          st.velY += (0.0055 - st.velY) * Math.min(1, dt * 3.2);
          st.velX *= Math.pow(0.08, dt);
          st.rotX += (0.22 + st.scrollTilt * 0.5 - st.rotX) * Math.min(1, dt * 2.4);
        }
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.useProgram(prog);

      const aspect = canvas.width / Math.max(1, canvas.height);
      const camZ = aspect < 1.1 ? 5.9 : 4.95;
      const proj = mat4Perspective((40 * Math.PI) / 180, aspect, 0.1, 40);
      const view = mat4Translate(0, 0, -camZ);

      gl.uniformMatrix4fv(uProj, false, proj);
      gl.uniformMatrix4fv(uView, false, view);
      gl.uniform3fv(uCameraPos, [0, 0.3, camZ]);

      const rootRot = mat4Multiply(mat4RotateX(st.rotX), mat4RotateY(st.rotY));

      // 1. Centerpiece Glazed Porcelain Toilet-Paper Roll (bobbing subtly)
      const bobY = Math.sin(elapsed * 1.6) * 0.08;
      const rollModel = mat4Multiply(
        rootRot,
        mat4Multiply(
          mat4Translate(0, bobY, 0),
          mat4Multiply(mat4RotateZ(0.18), mat4RotateX(0.12))
        )
      );
      drawMesh(
        rollMesh,
        rollModel,
        [0.97, 0.96, 0.93], // Glazed porcelain ivory-white
        [1.0, 0.98, 0.92],
        0.08,
        72.0
      );

      // Inner cardboard core inside the porcelain roll
      drawMesh(
        coreMesh,
        rollModel,
        [0.42, 0.32, 0.23],
        [0.65, 0.52, 0.36],
        0.05,
        14.0
      );

      // 2. Outer Brushed-Brass Gyroscopic Ring
      const outerRingModel = mat4Multiply(
        rootRot,
        mat4Multiply(
          mat4RotateX(Math.PI / 2 + Math.sin(elapsed * 0.7) * 0.38),
          mat4RotateY(elapsed * 0.45)
        )
      );
      drawMesh(
        outerRing,
        outerRingModel,
        [0.84, 0.65, 0.28], // Brushed architectural brass
        [1.0, 0.89, 0.56],
        0.92,
        96.0
      );

      // 3. Inner Burnt Sienna Enamel Gyroscopic Ring
      const innerRingModel = mat4Multiply(
        rootRot,
        mat4Multiply(
          mat4RotateY(elapsed * -0.65),
          mat4RotateX(Math.PI / 3 + Math.cos(elapsed * 0.9) * 0.32)
        )
      );
      drawMesh(
        innerRing,
        innerRingModel,
        [0.58, 0.28, 0.11], // Warm Neo-Brutalist burnt sienna
        [0.95, 0.68, 0.36],
        0.52,
        72.0
      );

      // 4. Accent Brass Orbs on the ring poles
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI / 2) * i;
        const orbModel = mat4Multiply(
          outerRingModel,
          mat4Translate(Math.cos(a) * 1.52, Math.sin(a) * 1.52, 0)
        );
        drawMesh(orbMesh, orbModel, [0.92, 0.75, 0.36], [1, 0.95, 0.7], 0.95, 110);
      }

      // 5. Orbiting 3D Metallic Gold Coins
      orbitalCoins.forEach((c, idx) => {
        const angle = c.angleOffset + elapsed * c.speed;
        const cx = Math.cos(angle) * c.radius;
        const cz = Math.sin(angle) * c.radius;
        const cy = Math.sin(elapsed * 1.8 + idx) * c.yAmp;

        const coinM = mat4Multiply(
          rootRot,
          mat4Multiply(
            mat4Translate(cx, cy, cz),
            mat4Multiply(
              mat4RotateX(Math.PI / 2 + c.tilt),
              mat4RotateZ(elapsed * 2.2 + idx)
            )
          )
        );
        drawMesh(
          coinMesh,
          coinM,
          [0.92, 0.72, 0.24],
          [1.0, 0.94, 0.62],
          0.96,
          120.0
        );
      });

      // 6. Interactive 3D Physics Coin Burst (gravity + 3-axis tumble!)
      for (let i = st.burstCoins.length - 1; i >= 0; i--) {
        const b = st.burstCoins[i];
        b.vy -= 9.4 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        b.rx += b.vrx * dt;
        b.ry += b.vry * dt;
        b.life -= dt * 0.62;

        if (b.life <= 0 || b.y < -3.2) {
          st.burstCoins.splice(i, 1);
          continue;
        }

        const s = Math.min(1, b.life * 2.2) * 1.15;
        const bm = mat4Multiply(
          mat4Translate(b.x, b.y, b.z),
          mat4Multiply(
            mat4RotateX(b.rx),
            mat4Multiply(mat4RotateY(b.ry), mat4Scale(s, s, s))
          )
        );
        drawMesh(
          coinMesh,
          bm,
          [0.98, 0.78, 0.26],
          [1.0, 0.96, 0.7],
          0.98,
          140.0
        );
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#181614] rounded-xl text-white/75 text-sm font-typewriter ${className}`}
      >
        <span>🪙 Cofre Global 3D</span>
      </div>
    );
  }

  return (
    <div
      className={`relative rounded-xl overflow-hidden bg-[radial-gradient(ellipse_at_center,#2d241d_0%,#1b1511_100%)] border-2 border-ink shadow-[4px_4px_0_#1E1814] select-none ${className}`}
    >
      {/* Subtle ceramic grid lines inside the 3D vault stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          const st = interactionRef.current;
          st.dragging = true;
          st.lastX = e.clientX;
          st.lastY = e.clientY;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const st = interactionRef.current;
          if (!st.dragging) return;
          const dx = e.clientX - st.lastX;
          const dy = e.clientY - st.lastY;
          st.lastX = e.clientX;
          st.lastY = e.clientY;
          st.rotY += dx * 0.012;
          st.rotX = Math.max(-0.95, Math.min(0.95, st.rotX + dy * 0.01));
          st.velY = dx * 0.008;
          st.velX = dy * 0.004;
        }}
        onPointerUp={(e) => {
          interactionRef.current.dragging = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        onClick={() => {
          if (Math.abs(interactionRef.current.velY) < 0.04) {
            AudioService.playCoin();
            spawnCoinBurst();
          }
        }}
        className="relative z-10 block w-full h-full cursor-grab active:cursor-grabbing touch-none"
      />

      <span className="pointer-events-none absolute bottom-2.5 left-3 z-20 font-typewriter text-[10px] uppercase tracking-widest text-white/45">
        WebGL 3D · Arraste ou toque
      </span>
    </div>
  );
});
