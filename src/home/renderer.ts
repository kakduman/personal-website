// src/home/renderer.ts
//
// Draws confetti as instanced quads with WebGL2. Each piece is one instance:
// a rectangle, disc or short wavy ribbon, squashed along its own x axis by
// the cosine of its spin (so it turns edge-on as it tumbles), darkened a
// little as it turns away from the light, with a soft dark copy underneath as
// its shadow. Ordinary "over" blending only: paper, never light.
//
// A 2D-canvas fallback with the same interface draws the same instances.

export const STRIDE = 12; // floats per instance
// [0] x  [1] y  [2] angle  [3] flip (cos of spin, signed)
// [4] half w  [5] half h  [6] shape  [7] lift (0 lying flat .. 1 in the air)
// [8] r  [9] g  [10] b  [11] shade

export interface Renderer {
  resize(cssW: number, cssH: number, dpr: number): void;
  /** Draw `nFlat` lying pieces then `nAir` moving ones (each group: shadows, then paper). */
  draw(data: Float32Array, nFlat: number, nAir: number): void;
  destroy(): void;
}

const VS = `#version 300 es
layout(location=0) in vec2 aCorner;
layout(location=1) in vec4 aA;
layout(location=2) in vec4 aB;
layout(location=3) in vec4 aC;
uniform vec2 uRes;
uniform float uShadow;
out vec2 vLocal;
out vec2 vHalf;
out float vShape;
out vec4 vCol;
out float vSoft;
void main() {
  float flip = aA.w;
  float z = aB.w;
  vec2 hs = vec2(aB.x * max(abs(flip), 0.07), aB.y);
  float soft = uShadow > 0.5 ? (0.7 + z * 4.5) : 0.0;
  float margin = 1.0 + soft * 2.0;
  vec2 local = aCorner * (hs + margin);
  float c = cos(aA.z);
  float s = sin(aA.z);
  vec2 p = vec2(c * local.x - s * local.y, s * local.x + c * local.y) * (1.0 + z * 0.1);
  vec2 pos = aA.xy + p;
  if (uShadow > 0.5) pos += vec2(0.9, 1.6) + z * vec2(10.0, 18.0);
  vec2 clip = pos / uRes * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  vLocal = local;
  vHalf = hs;
  vShape = aB.z;
  vSoft = soft;
  // Paper catches the light as it turns: brightest face-on, darker edge-on,
  // and the back of the sheet a touch duller.
  float light = aC.w * (0.7 + 0.3 * abs(flip)) * (flip < 0.0 ? 0.92 : 1.0);
  vCol = uShadow > 0.5 ? vec4(0.02, 0.01, 0.1, 0.36 * (1.0 - 0.5 * z)) : vec4(aC.rgb * light, 1.0);
}`;

const FS = `#version 300 es
precision mediump float;
in vec2 vLocal;
in vec2 vHalf;
in float vShape;
in vec4 vCol;
in float vSoft;
uniform float uDpr;
out vec4 outColor;
float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
void main() {
  float d;
  if (vShape < 0.5) {
    d = sdBox(vLocal, vHalf);
  } else if (vShape < 1.5) {
    vec2 q = vLocal / vHalf;
    d = (length(q) - 1.0) * min(vHalf.x, vHalf.y);
  } else {
    float w = vHalf.y * 0.34;
    float yc = sin(vLocal.x / vHalf.x * 3.4) * (vHalf.y - w);
    d = max(abs(vLocal.y - yc) - w, abs(vLocal.x) - vHalf.x);
  }
  float a = vSoft > 0.0 ? 1.0 - smoothstep(-vSoft, vSoft, d) : clamp(0.5 - d * uDpr, 0.0, 1.0);
  a *= vCol.a;
  if (a < 0.003) discard;
  outColor = vec4(vCol.rgb * a, a);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error('confetti shader: ' + log);
  }
  return sh;
}

export function createGLRenderer(canvas: HTMLCanvasElement): Renderer | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  });
  if (!gl) return null;
  let prog: WebGLProgram;
  try {
    prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  } catch {
    return null;
  }
  const uRes = gl.getUniformLocation(prog, 'uRes');
  const uShadow = gl.getUniformLocation(prog, 'uShadow');
  const uDpr = gl.getUniformLocation(prog, 'uDpr');

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const inst = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, inst);
  for (let i = 1; i <= 3; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribDivisor(i, 1);
  }
  let capacity = 0;
  let w = 1;
  let h = 1;
  let dpr = 1;

  const point = (first: number) => {
    const off = first * STRIDE * 4;
    for (let i = 0; i < 3; i++) gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, STRIDE * 4, off + i * 16);
  };

  return {
    resize(cssW, cssH, d) {
      w = cssW;
      h = cssH;
      dpr = d;
      canvas.width = Math.max(1, Math.round(cssW * d));
      canvas.height = Math.max(1, Math.round(cssH * d));
    },
    draw(data, nFlat, nAir) {
      const total = nFlat + nAir;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!total) return;
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      if (total * STRIDE > capacity) {
        capacity = Math.ceil(total * 1.25) * STRIDE;
        gl.bufferData(gl.ARRAY_BUFFER, capacity * 4, gl.DYNAMIC_DRAW);
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, total * STRIDE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uDpr, dpr);
      const pass = (first: number, n: number) => {
        if (!n) return;
        point(first);
        gl.uniform1f(uShadow, 1);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
        gl.uniform1f(uShadow, 0);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      };
      pass(0, nFlat);
      pass(nFlat, nAir);
    },
    destroy() {
      gl.deleteBuffer(quad);
      gl.deleteBuffer(inst);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    },
  };
}

/** Plain 2D canvas fallback: same instances, drawn one by one. */
export function create2DRenderer(canvas: HTMLCanvasElement): Renderer | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  let w = 1;
  let h = 1;
  let dpr = 1;
  const toHex = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  const path = (d: Float32Array, o: number) => {
    const hw = d[o + 4] * Math.max(Math.abs(d[o + 3]), 0.07);
    const hh = d[o + 5];
    ctx.beginPath();
    if (d[o + 6] === 1) ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
    else ctx.rect(-hw, -hh * (d[o + 6] === 2 ? 0.5 : 1), hw * 2, hh * (d[o + 6] === 2 ? 1 : 2));
  };
  const group = (d: Float32Array, first: number, n: number) => {
    for (let pass = 0; pass < 2; pass++) {
      for (let i = first; i < first + n; i++) {
        const o = i * STRIDE;
        const z = d[o + 7];
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (pass === 0) ctx.translate(d[o] + 0.9 + z * 10, d[o + 1] + 1.6 + z * 18);
        else ctx.translate(d[o], d[o + 1]);
        ctx.rotate(d[o + 2]);
        path(d, o);
        if (pass === 0) {
          ctx.fillStyle = `rgba(5,3,26,${0.3 * (1 - 0.5 * z)})`;
        } else {
          const l = d[o + 11] * (0.7 + 0.3 * Math.abs(d[o + 3]));
          ctx.fillStyle = `rgb(${toHex(d[o + 8] * l)},${toHex(d[o + 9] * l)},${toHex(d[o + 10] * l)})`;
        }
        ctx.fill();
      }
    }
  };
  return {
    resize(cssW, cssH, d) {
      w = cssW;
      h = cssH;
      dpr = d;
      canvas.width = Math.max(1, Math.round(cssW * d));
      canvas.height = Math.max(1, Math.round(cssH * d));
    },
    draw(data, nFlat, nAir) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w * dpr, h * dpr);
      group(data, 0, nFlat);
      group(data, nFlat, nAir);
    },
    destroy() {},
  };
}
