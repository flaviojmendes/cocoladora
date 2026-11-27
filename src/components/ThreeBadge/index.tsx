import React, { useEffect, useRef } from "react";
import {
  STUDIO_FRAG_SHADER,
  STUDIO_VERT_SHADER,
  createCylinderMesh,
  createShaderProgram,
  createTorusMesh,
  mat4Multiply,
  mat4Perspective,
  mat4RotateX,
  mat4RotateY,
  mat4Translate,
  uploadMesh,
} from "../../utils/webgl3d";
import { AudioService } from "../../utils/audio";

/**
 * Compact interactive WebGL 3D spinning brass & emerald enamel restroom medallion
 * that reacts to pointer hover and spins with spring impulse on click.
 */
export function ThreeBadge() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({
    rotY: 0,
    rotX: 0.25,
    velY: 0.018,
    hoverX: 0,
    hoverY: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
    if (!gl) return;

    const prog = createShaderProgram(gl, STUDIO_VERT_SHADER, STUDIO_FRAG_SHADER);
    if (!prog) return;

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

    const coin = uploadMesh(gl, createCylinderMesh(0.76, 0.16, 32));
    const rim = uploadMesh(gl, createTorusMesh(0.76, 0.08, 14, 36));
    if (!coin || !rim) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = 56 * dpr;
    canvas.height = 56 * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    let last = performance.now();

    const draw = (now: number) => {
      rafId = window.requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;

      if (!prefersReduced) {
        st.rotY += st.velY;
        st.velY += (0.014 - st.velY) * Math.min(1, dt * 3.5);
        st.rotX += (0.2 + st.hoverY * 0.4 - st.rotX) * Math.min(1, dt * 6);
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(prog);

      const proj = mat4Perspective((38 * Math.PI) / 180, 1, 0.1, 20);
      const view = mat4Translate(0, 0, -3.1);
      gl.uniformMatrix4fv(uProj, false, proj);
      gl.uniformMatrix4fv(uView, false, view);
      gl.uniform3fv(uCameraPos, [0, 0, 3.1]);

      const base = mat4Multiply(
        mat4RotateX(st.rotX),
        mat4RotateY(st.rotY + st.hoverX * 0.5)
      );

      // Emerald enamel core coin
      const coinM = mat4Multiply(base, mat4RotateX(Math.PI / 2));
      gl.bindBuffer(gl.ARRAY_BUFFER, coin.posBuf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, coin.normBuf);
      gl.enableVertexAttribArray(aNormal);
      gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, coin.idxBuf);
      gl.uniformMatrix4fv(uModel, false, coinM);
      gl.uniform3fv(uColor, [0.11, 0.34, 0.27]);
      gl.uniform3fv(uRimColor, [0.85, 0.72, 0.42]);
      gl.uniform1f(uMetallic, 0.35);
      gl.uniform1f(uShininess, 64);
      gl.drawElements(gl.TRIANGLES, coin.count, gl.UNSIGNED_SHORT, 0);

      // Brushed brass outer ring
      gl.bindBuffer(gl.ARRAY_BUFFER, rim.posBuf);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, rim.normBuf);
      gl.vertexAttribPointer(aNormal, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, rim.idxBuf);
      gl.uniformMatrix4fv(uModel, false, base);
      gl.uniform3fv(uColor, [0.86, 0.67, 0.28]);
      gl.uniform3fv(uRimColor, [1.0, 0.93, 0.64]);
      gl.uniform1f(uMetallic, 0.95);
      gl.uniform1f(uShininess, 110);
      gl.drawElements(gl.TRIANGLES, rim.count, gl.UNSIGNED_SHORT, 0);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <button
      type="button"
      title="Girar moeda 3D"
      aria-label="Girar moeda 3D"
      onClick={() => {
        AudioService.playCoin();
        stateRef.current.velY = 0.32;
      }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        stateRef.current.hoverX = ((e.clientX - r.left) / r.width - 0.5) * 2;
        stateRef.current.hoverY = ((e.clientY - r.top) / r.height - 0.5) * 2;
      }}
      onMouseLeave={() => {
        stateRef.current.hoverX = 0;
        stateRef.current.hoverY = 0;
      }}
      className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 flex items-center justify-center cursor-pointer focus:outline-none"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </button>
  );
}
