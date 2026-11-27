// Lightweight, zero-dependency WebGL 1 3D Math, GLSL Shaders & Procedural Geometry Engine
// Renders PBR-inspired metallic brass, glazed porcelain, and enamel 3D meshes at 60fps.

export type Mat4 = Float32Array;

export function mat4Identity(): Mat4 {
  const m = new Float32Array(16);
  m[0] = 1;
  m[5] = 1;
  m[10] = 1;
  m[15] = 1;
  return m;
}

export function mat4Perspective(
  fovRad: number,
  aspect: number,
  near: number,
  far: number
): Mat4 {
  const f = 1.0 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) * nf;
  m[11] = -1;
  m[14] = 2 * far * near * nf;
  return m;
}

export function mat4Multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4];
    const b1 = b[col * 4 + 1];
    const b2 = b[col * 4 + 2];
    const b3 = b[col * 4 + 3];
    out[col * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

export function mat4Translate(x: number, y: number, z: number): Mat4 {
  const m = mat4Identity();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}

export function mat4Scale(x: number, y: number, z: number): Mat4 {
  const m = mat4Identity();
  m[0] = x;
  m[5] = y;
  m[10] = z;
  return m;
}

export function mat4RotateX(rad: number): Mat4 {
  const m = mat4Identity();
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  m[5] = c;
  m[6] = s;
  m[9] = -s;
  m[10] = c;
  return m;
}

export function mat4RotateY(rad: number): Mat4 {
  const m = mat4Identity();
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  m[0] = c;
  m[2] = -s;
  m[8] = s;
  m[10] = c;
  return m;
}

export function mat4RotateZ(rad: number): Mat4 {
  const m = mat4Identity();
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  m[0] = c;
  m[1] = s;
  m[4] = -s;
  m[5] = c;
  return m;
}

export interface MeshData {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint16Array;
}

export interface GLMesh {
  posBuf: WebGLBuffer;
  normBuf: WebGLBuffer;
  idxBuf: WebGLBuffer;
  count: number;
}

export function createTorusMesh(
  majorR: number,
  minorR: number,
  radialSegs = 22,
  tubularSegs = 48
): MeshData {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  for (let j = 0; j <= radialSegs; j++) {
    const v = (j / radialSegs) * Math.PI * 2;
    const cv = Math.cos(v);
    const sv = Math.sin(v);

    for (let i = 0; i <= tubularSegs; i++) {
      const u = (i / tubularSegs) * Math.PI * 2;
      const cu = Math.cos(u);
      const su = Math.sin(u);

      const x = (majorR + minorR * cv) * cu;
      const y = (majorR + minorR * cv) * su;
      const z = minorR * sv;

      positions.push(x, y, z);
      normals.push(cv * cu, cv * su, sv);
    }
  }

  for (let j = 1; j <= radialSegs; j++) {
    for (let i = 1; i <= tubularSegs; i++) {
      const a = (tubularSegs + 1) * j + i - 1;
      const b = (tubularSegs + 1) * (j - 1) + i - 1;
      const c = (tubularSegs + 1) * (j - 1) + i;
      const d = (tubularSegs + 1) * j + i;
      indices.push(a, b, d, b, c, d);
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices),
  };
}

export function createCylinderMesh(
  radius: number,
  height: number,
  radialSegs = 36
): MeshData {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const halfH = height / 2;

  // Side wall
  for (let i = 0; i <= radialSegs; i++) {
    const theta = (i / radialSegs) * Math.PI * 2;
    const c = Math.cos(theta);
    const s = Math.sin(theta);

    positions.push(c * radius, halfH, s * radius);
    normals.push(c, 0, s);

    positions.push(c * radius, -halfH, s * radius);
    normals.push(c, 0, s);
  }

  for (let i = 0; i < radialSegs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  // Top cap
  const topCenterIdx = positions.length / 3;
  positions.push(0, halfH, 0);
  normals.push(0, 1, 0);
  for (let i = 0; i <= radialSegs; i++) {
    const theta = (i / radialSegs) * Math.PI * 2;
    positions.push(Math.cos(theta) * radius, halfH, Math.sin(theta) * radius);
    normals.push(0, 1, 0);
  }
  for (let i = 0; i < radialSegs; i++) {
    indices.push(topCenterIdx, topCenterIdx + 1 + i + 1, topCenterIdx + 1 + i);
  }

  // Bottom cap
  const botCenterIdx = positions.length / 3;
  positions.push(0, -halfH, 0);
  normals.push(0, -1, 0);
  for (let i = 0; i <= radialSegs; i++) {
    const theta = (i / radialSegs) * Math.PI * 2;
    positions.push(Math.cos(theta) * radius, -halfH, Math.sin(theta) * radius);
    normals.push(0, -1, 0);
  }
  for (let i = 0; i < radialSegs; i++) {
    indices.push(botCenterIdx, botCenterIdx + 1 + i, botCenterIdx + 1 + i + 1);
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices),
  };
}

export function createHollowRollMesh(
  outerR: number,
  innerR: number,
  height: number,
  radialSegs = 40
): MeshData {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const halfH = height / 2;

  // Outer cylinder
  for (let i = 0; i <= radialSegs; i++) {
    const t = (i / radialSegs) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    positions.push(c * outerR, halfH, s * outerR);
    normals.push(c, 0, s);
    positions.push(c * outerR, -halfH, s * outerR);
    normals.push(c, 0, s);
  }
  for (let i = 0; i < radialSegs; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }

  // Inner hole cylinder
  const innerStart = positions.length / 3;
  for (let i = 0; i <= radialSegs; i++) {
    const t = (i / radialSegs) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    positions.push(c * innerR, halfH, s * innerR);
    normals.push(-c, 0, -s);
    positions.push(c * innerR, -halfH, s * innerR);
    normals.push(-c, 0, -s);
  }
  for (let i = 0; i < radialSegs; i++) {
    const a = innerStart + i * 2;
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }

  // Top ring
  const topStart = positions.length / 3;
  for (let i = 0; i <= radialSegs; i++) {
    const t = (i / radialSegs) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    positions.push(c * outerR, halfH, s * outerR);
    normals.push(0, 1, 0);
    positions.push(c * innerR, halfH, s * innerR);
    normals.push(0, 1, 0);
  }
  for (let i = 0; i < radialSegs; i++) {
    const a = topStart + i * 2;
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }

  // Bottom ring
  const botStart = positions.length / 3;
  for (let i = 0; i <= radialSegs; i++) {
    const t = (i / radialSegs) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    positions.push(c * outerR, -halfH, s * outerR);
    normals.push(0, -1, 0);
    positions.push(c * innerR, -halfH, s * innerR);
    normals.push(0, -1, 0);
  }
  for (let i = 0; i < radialSegs; i++) {
    const a = botStart + i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices),
  };
}

export function createSphereMesh(
  radius: number,
  widthSegs = 24,
  heightSegs = 16
): MeshData {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  for (let y = 0; y <= heightSegs; y++) {
    const v = (y / heightSegs) * Math.PI;
    const sv = Math.sin(v);
    const cv = Math.cos(v);
    for (let x = 0; x <= widthSegs; x++) {
      const u = (x / widthSegs) * Math.PI * 2;
      const nx = Math.cos(u) * sv;
      const ny = cv;
      const nz = Math.sin(u) * sv;
      positions.push(nx * radius, ny * radius, nz * radius);
      normals.push(nx, ny, nz);
    }
  }

  for (let y = 0; y < heightSegs; y++) {
    for (let x = 0; x < widthSegs; x++) {
      const a = y * (widthSegs + 1) + x;
      const b = a + widthSegs + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices),
  };
}

export const STUDIO_VERT_SHADER = `
  attribute vec3 aPos;
  attribute vec3 aNormal;

  uniform mat4 uProj;
  uniform mat4 uView;
  uniform mat4 uModel;

  varying vec3 vNormal;
  varying vec3 vWorldPos;

  void main() {
    vec4 worldPos = uModel * vec4(aPos, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(mat3(uModel) * aNormal);
    gl_Position = uProj * uView * worldPos;
  }
`;

export const STUDIO_FRAG_SHADER = `
  precision mediump float;

  varying vec3 vNormal;
  varying vec3 vWorldPos;

  uniform vec3 uColor;
  uniform vec3 uRimColor;
  uniform float uMetallic;
  uniform float uShininess;
  uniform vec3 uCameraPos;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(uCameraPos - vWorldPos);

    // Three-point architectural bathroom studio lighting
    vec3 L1 = normalize(vec3(0.65, 0.9, 0.75));
    vec3 L2 = normalize(vec3(-0.8, 0.25, 0.45));
    vec3 L3 = normalize(vec3(0.1, -0.85, -0.5));

    float diff1 = max(dot(N, L1), 0.0);
    float diff2 = max(dot(N, L2), 0.0) * 0.42;
    float diff3 = max(dot(N, L3), 0.0) * 0.22;

    // Blinn-Phong specular highlights
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    float spec1 = pow(max(dot(N, H1), 0.0), uShininess);
    float spec2 = pow(max(dot(N, H2), 0.0), uShininess * 0.6) * 0.45;

    // Fresnel metallic / porcelain glaze rim
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);

    // Subtle procedural studio environment reflection (ceiling tube + warm tile bounce)
    vec3 R = reflect(-V, N);
    float envBand = smoothstep(-0.35, 0.85, R.y);
    vec3 envColor = mix(vec3(0.24, 0.22, 0.19), vec3(1.0, 0.98, 0.94), envBand);

    vec3 baseLight = uColor * (0.32 + diff1 * 0.85 + diff2 + diff3);
    vec3 specTint = mix(vec3(1.0, 0.99, 0.96), uColor * 1.35, uMetallic);
    vec3 color = mix(baseLight, baseLight * envColor * 1.28, uMetallic * 0.65);
    color += specTint * (spec1 * 0.95 + spec2 * 0.5);
    color += uRimColor * fresnel * (0.35 + uMetallic * 0.45);

    // Gentle gamma polish
    color = pow(clamp(color, 0.0, 1.0), vec3(0.95));
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function createShaderProgram(
  gl: WebGLRenderingContext,
  vertSrc: string,
  fragSrc: string
): WebGLProgram | null {
  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn("WebGL shader error:", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };

  const vs = compile(gl.VERTEX_SHADER, vertSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("WebGL link error:", gl.getProgramInfoLog(prog));
    return null;
  }
  return prog;
}

export function uploadMesh(gl: WebGLRenderingContext, data: MeshData): GLMesh | null {
  const posBuf = gl.createBuffer();
  const normBuf = gl.createBuffer();
  const idxBuf = gl.createBuffer();
  if (!posBuf || !normBuf || !idxBuf) return null;

  gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
  gl.bufferData(gl.ARRAY_BUFFER, data.positions, gl.STATIC_DRAW);

  gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
  gl.bufferData(gl.ARRAY_BUFFER, data.normals, gl.STATIC_DRAW);

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.indices, gl.STATIC_DRAW);

  return { posBuf, normBuf, idxBuf, count: data.indices.length };
}
