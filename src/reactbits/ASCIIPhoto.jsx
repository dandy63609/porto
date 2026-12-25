'use client';

// React Bits' ASCIIText (reactbits.dev, see LICENSE.md), changed to draw a photo instead of a word:
// every character is picked by how bright the photo is there, and the clean photo shows around the pointer.
import { useEffect, useRef } from 'react';

const CHARSET = ' .\'`^",:;Il!i~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$';
const FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const GLYPH_WIDTH = 40;
const GLYPH_HEIGHT = 64;
const RIPPLES = 4;

const VERTEX = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
#define RIPPLES ${RIPPLES}
uniform sampler2D uPhoto;
uniform sampler2D uGlyphs;
uniform vec2 uSize;
uniform vec2 uCell;
uniform float uGlyphCount;
uniform float uLod;
uniform vec2 uTilt;
uniform float uTime;
uniform float uBlocks;
uniform vec2 uPointer;
uniform float uHover;
uniform float uLens;
uniform vec4 uRipples[RIPPLES];
uniform float uIntro;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec4 scene(vec2 pixel, float lod) {
  vec2 ndc = vec2(pixel.x / uSize.x * 2.0 - 1.0, 1.0 - pixel.y / uSize.y * 2.0);
  float tanHalf = 0.41421356;
  float aspect = uSize.x / uSize.y;
  vec3 dir = normalize(vec3(ndc.x * tanHalf * aspect, ndc.y * tanHalf, -1.0));
  vec3 origin = vec3(0.0, 0.0, 30.0);
  float cx = cos(uTilt.x);
  float sx = sin(uTilt.x);
  float cy = cos(uTilt.y);
  float sy = sin(uTilt.y);
  mat3 rotation = mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx) * mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
  vec3 normal = rotation * vec3(0.0, 0.0, 1.0);
  vec3 hit = origin + dir * (-dot(origin, normal) / dot(dir, normal));
  vec3 local = transpose(rotation) * hit;
  vec2 uv = vec2(local.x / (24.8528 * aspect) + 0.5, 0.5 - local.y / 24.8528);
  vec4 c = textureLod(uPhoto, uv, lod);
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  float gray = clamp((dot(c.rgb, vec3(0.3, 0.6, 0.1)) - 0.5) * 1.06 + 0.5, 0.0, 1.0);
  return vec4(vec3(gray), c.a) * inside;
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 cell = floor(pixel / uCell);
  vec2 local = fract(pixel / uCell);
  vec2 center = (cell + 0.5) * uCell;
  float tick = floor(uTime * 12.0);

  float ring = 0.0;
  vec2 push = vec2(0.0);
  for (int i = 0; i < RIPPLES; i++) {
    vec4 ripple = uRipples[i];
    if (ripple.w <= 0.0) continue;
    float radius = ripple.z * max(uSize.x, uSize.y) * 0.75;
    float gap = abs(distance(center, ripple.xy) - radius);
    float band = max(uCell.y * 3.0, 24.0);
    float strength = (1.0 - smoothstep(0.0, 1.2, ripple.z)) * (1.0 - smoothstep(0.0, band, gap));
    ring = max(ring, strength);
    push += normalize(center - ripple.xy + 0.001) * strength * uCell.y * 1.5;
  }

  vec4 base = scene(center - push, uLod);
  float content = step(0.05, base.a);
  float gray = base.r;
  float index = content > 0.0 ? max(1.0, floor(pow(gray, 0.8) * (uGlyphCount - 1.0) + 0.5)) : 0.0;
  float randomGlyph = 1.0 + floor(hash(cell * 1.7 + tick * 0.37) * (uGlyphCount - 1.0));

  // The lens: the photo itself around the pointer, with a restless edge of characters.
  float away = distance(center, uPointer) / uLens;
  float lens = uHover * (1.0 - smoothstep(0.55, 1.0, away));
  float edge = uHover * smoothstep(0.55, 0.9, away) * (1.0 - smoothstep(0.9, 1.35, away));
  if (content > 0.0 && hash(cell + tick * 7.13) < edge * 0.55) index = randomGlyph;
  if (content > 0.0 && hash(cell + tick * 3.1) < ring) index = randomGlyph;
  float decoding = step(hash(cell * 0.37 + 2.1), uIntro);
  if (content > 0.0 && decoding > 0.0) index = randomGlyph;

  float mask = texture(uGlyphs, vec2((index + local.x) / uGlyphCount, local.y)).a;
  vec4 photo = scene(pixel - push, 0.0);
  float shown = mix(uBlocks * (1.0 - uIntro), 0.92, lens);
  vec3 color = photo.rgb * photo.a * shown;
  float ink = mask * content * base.a * (1.0 - lens) * (1.0 - decoding * 0.45);
  float tone = clamp(0.24 + pow(gray, 0.85) * 1.12 + ring * 0.3, 0.0, 1.0);
  color = mix(color, vec3(tone), ink);
  float solid = photo.a * mix(1.0 - uIntro, 1.0, lens);
  fragColor = vec4(color, max(solid, ink));
}`;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const compile = (gl, type, source) => {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
};

const drawGlyphs = () => {
  const canvas = document.createElement('canvas');
  canvas.width = CHARSET.length * GLYPH_WIDTH;
  canvas.height = GLYPH_HEIGHT;
  const ctx = canvas.getContext('2d');
  ctx.font = `600 ${GLYPH_HEIGHT * 0.8}px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  Array.from(CHARSET).forEach((char, i) => ctx.fillText(char, i * GLYPH_WIDTH + GLYPH_WIDTH / 2, GLYPH_HEIGHT * 0.54));
  return canvas;
};

const UNIFORMS = ['uPhoto', 'uGlyphs', 'uSize', 'uCell', 'uGlyphCount', 'uLod', 'uTilt', 'uTime', 'uBlocks', 'uPointer', 'uHover', 'uLens', 'uRipples', 'uIntro'];

// `onReady(true)` fires once the effect is on screen, `onReady(false)` if it can't run, so the plain photo stays.
export default function ASCIIPhoto({ src, asciiFontSize = 6, blocks = 0.58, tilt = 0.5, lens = 74, onReady, className = '' }) {
  const canvasRef = useRef(null);
  const readyRef = useRef(onReady);
  readyRef.current = onReady;

  useEffect(() => {
    const canvas = canvasRef.current;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return undefined;
    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vertex || !fragment) return undefined;
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.bindAttribLocation(program, 0, 'position');
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;

    const u = Object.fromEntries(UNIFORMS.map(name => [name, gl.getUniformLocation(program, name)]));
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const photoTexture = gl.createTexture();
    const glyphTexture = gl.createTexture();
    const upload = (texture, source) => {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };

    const state = { ready: false, photoWidth: 1, time: 0, tiltX: 0, tiltY: 0, hover: 0, intro: reduce ? 0 : 1, x: 0, y: 0, tx: 0, ty: 0, inside: false, visible: true, ripples: [] };
    const rippleData = new Float32Array(RIPPLES * 4);
    let raf = 0;
    let last = 0;
    let alive = true;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
    };

    const frame = now => {
      raf = 0;
      if (!alive || !state.ready) return;
      // At rest it drifts slowly, so 30 frames a second look the same and cost half.
      const resting = !reduce && !state.inside && state.hover < 0.01 && state.intro === 0 && !state.ripples.length;
      if (resting && now - last < 30) { raf = requestAnimationFrame(frame); return; }
      resize();
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      if (!reduce) state.time += dt;
      const dpr = canvas.width / Math.max(1, canvas.clientWidth);
      const aimX = reduce ? 0 : state.inside ? state.ty * 0.22 * tilt : Math.sin(state.time * 0.55) * 0.06 * tilt;
      const aimY = reduce ? 0 : state.inside ? state.tx * 0.3 * tilt : Math.sin(state.time * 0.4 + 1.3) * 0.12 * tilt;
      const follow = 1 - Math.exp(-dt / 0.3);
      state.tiltX += (aimX - state.tiltX) * follow;
      state.tiltY += (aimY - state.tiltY) * follow;
      state.hover += ((state.inside ? 1 : 0) - state.hover) * (1 - Math.exp(-dt / 0.2));
      state.intro = Math.max(0, state.intro - dt / 1.6);
      rippleData.fill(0);
      state.ripples = state.ripples.filter(ripple => (ripple.age += dt) < 1.3);
      state.ripples.slice(-RIPPLES).forEach((ripple, i) => rippleData.set([ripple.x * dpr, ripple.y * dpr, ripple.age, 1], i * 4));

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, photoTexture);
      gl.uniform1i(u.uPhoto, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, glyphTexture);
      gl.uniform1i(u.uGlyphs, 1);
      gl.uniform2f(u.uSize, canvas.width, canvas.height);
      gl.uniform2f(u.uCell, asciiFontSize * 0.62 * dpr, asciiFontSize * dpr);
      gl.uniform1f(u.uGlyphCount, CHARSET.length);
      gl.uniform1f(u.uLod, Math.max(0, Math.log2((asciiFontSize * 0.7 * dpr * state.photoWidth) / canvas.width)));
      gl.uniform2f(u.uTilt, state.tiltX, state.tiltY);
      gl.uniform1f(u.uTime, state.time);
      gl.uniform1f(u.uBlocks, blocks);
      gl.uniform2f(u.uPointer, state.x * dpr, state.y * dpr);
      gl.uniform1f(u.uHover, state.hover);
      gl.uniform1f(u.uLens, lens * dpr);
      gl.uniform4fv(u.uRipples, rippleData);
      gl.uniform1f(u.uIntro, state.intro);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // With reduced motion it only redraws while something is changing under the pointer.
      if (state.visible && (!reduce || state.inside || state.hover > 0.01)) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (raf || !alive || !state.visible || !state.ready) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const photo = new Image();
    photo.onload = () => {
      if (!alive) return;
      try {
        upload(photoTexture, photo);
        upload(glyphTexture, drawGlyphs());
      } catch {
        readyRef.current?.(false);
        return;
      }
      state.photoWidth = photo.naturalWidth;
      state.ready = true;
      readyRef.current?.(true);
      wake();
    };
    photo.src = src;

    const locate = event => {
      const rect = canvas.getBoundingClientRect();
      state.x = event.clientX - rect.left;
      state.y = event.clientY - rect.top;
      state.tx = clamp((state.x / Math.max(1, rect.width)) * 2 - 1, -1, 1);
      state.ty = clamp((state.y / Math.max(1, rect.height)) * 2 - 1, -1, 1);
    };
    const onMove = event => { locate(event); state.inside = true; wake(); };
    const onLeave = () => { state.inside = false; wake(); };
    const onDown = event => {
      onMove(event);
      if (!reduce) state.ripples.push({ x: state.x, y: state.y, age: 0 });
    };
    const lost = event => { event.preventDefault(); alive = false; readyRef.current?.(false); };

    const sizes = new ResizeObserver(wake);
    sizes.observe(canvas);
    const sight = new IntersectionObserver(entries => {
      state.visible = entries.some(entry => entry.isIntersecting);
      wake();
    });
    sight.observe(canvas);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointercancel', onLeave);
    canvas.addEventListener('webglcontextlost', lost);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      sizes.disconnect();
      sight.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointercancel', onLeave);
      canvas.removeEventListener('webglcontextlost', lost);
      gl.deleteTexture(photoTexture);
      gl.deleteTexture(glyphTexture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      readyRef.current?.(false);
    };
  }, [src, asciiFontSize, blocks, tilt, lens]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
