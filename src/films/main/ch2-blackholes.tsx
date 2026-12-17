// Chapter 2: black holes and time. Film frames 6300-12599 (local 0-6299), 105 s at 60 fps.
// Layers, back to front: the shared sky (2D) / the black hole (GL shader: shadow, disk, lensed sky) / a 2D overlay
// (the collapsing star, light paths, diagrams, clocks, the photon ring) / DOM labels and figures / captions.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { approach, chain, clamp, ease, GLView, Odometer } from '../../kit';
import { cap, Captions } from './caption';
import { buildBH, BHState, drawBH, project } from './ch2-shader';
import {
  COOL,
  drawRing,
  drawStar,
  drawStars,
  FIGURE,
  GOLD,
  GOLD_HOT,
  H,
  HANDOFF,
  INK,
  INK_DIM,
  LABEL,
  SPACE_DEEP,
  rnd,
  W,
  gold,
  ink,
} from './world';

const START = 6300; // global frame of local 0
const END = 6299; // last local frame
const D2R = Math.PI / 180;

// ---------------------------------------------------------------- timeline (local frames)
export const T2 = {
  collapseEnd: 215, // the star's last light goes out
  shadow: 165, // the shadow starts to grow
  rays: 400, // gold light falls in
  horizon: 670, // dashed circle starts tracing
  probe: 760, // probe starts falling
  diskStart: 980, // gas starts to spiral in
  tilt: 1130,
  poster: 1800, // film 8100
  paths: 1830, // gold light paths over the hole
  pan: 2290, // camera pans left for the 1919 diagram
  eclipse: 2330,
  ring2019: 2735,
  clocks: 2960,
  gps: 3380,
  push: 3790, // closer to the hole
  planet: 4330,
  count: 4632, // the planet's hour starts
  countEnd: 4980, // ... and completes with Earth's 7 years (film 11280)
  spin: 5400, // "huge, fast-spinning"
  outro: 5640, // disk fades, camera returns face-on
} as const;

// ---------------------------------------------------------------- the camera (pure functions of the local frame)
const logChain = (f: number, kf: [number, number][]) => Math.exp(chain(f, kf.map(([a, b]) => [a, Math.log(b)] as const)));

const S_END = HANDOFF.ring.shadow; // 190
const BASE = 118;
const zoomK: [number, number][] = [
  [0, 1],
  [1100, 1.03],
  [1700, 1.27],
  [2290, 1.32],
  [2470, 0.82],
  [2940, 0.84],
  [3790, 0.86],
  [4250, 1.32],
  [4430, 1.0],
  [5400, 1.02],
  [5640, 1.06],
  [6299, S_END / BASE],
];
// the last push: the ring is still growing on the last frame (0.105 % a frame), so chapter 3 can carry the push on
export const END_PUSH = 0.00105;
const endPush = (f: number) => Math.exp(END_PUSH * (f - END) * sm(5900, 6200, f));
const shadowPx = (f: number) => (f <= T2.shadow ? 0 : BASE * approach(f, T2.shadow, 40) * logChain(f, zoomK) * endPush(f));
const hxK: [number, number][] = [
  [0, 960],
  [2290, 960],
  [2470, 610],
  [3790, 615],
  [4250, 760],
  [4430, 640],
  [5420, 640],
  [5640, 680],
  [6299, 960],
];
const hyK: [number, number][] = [
  [0, 470],
  [2290, 470],
  [2470, 455],
  [3790, 490],
  [4250, 485],
  [4430, 470],
  [6299, 470],
];
const inclK: [number, number][] = [
  [0, 0],
  [T2.tilt, 0],
  [1660, 76],
  [2000, 80],
  [2290, 77],
  [2470, 72],
  [3790, 74],
  [4250, 79],
  [4430, 77],
  [5640, 75],
  [6160, 0],
  [6299, 0],
];
const rollK: [number, number][] = [
  [0, 0],
  [T2.tilt, 0],
  [1660, -5],
  [2000, -8],
  [2290, -6],
  [2470, 4],
  [3790, 5],
  [4250, -2],
  [4430, -4],
  [5640, -3],
  [6160, 0],
  [6299, 0],
];
const skyZoomK: [number, number][] = [
  [0, 1],
  [700, 1],
  [1100, 1.0],
  [1700, 1.07],
  [2290, 1.09],
  [2470, 1.01],
  [3790, 1.03],
  [4250, 1.1],
  [4430, 1.05],
  [5640, 1.05],
  [6299, 1 / 1.05],
];
// the push already moving at frame 0 (the camera follows the collapse in), folded into the zoom above
const pushIn = (f: number) => 1 + 0.05 * Math.sin((Math.PI / 2) * clamp(f / 700));
const spinRate = (f: number) => 0.06 * chain(f, [[0, 1], [T2.spin, 1], [T2.spin + 160, 3.2], [6299, 3.2]]);
const phaseCache: number[] = [0];
const phaseAt = (f: number) => {
  for (let k = phaseCache.length; k <= f; k++) phaseCache[k] = phaseCache[k - 1] + spinRate(k);
  return phaseCache[Math.max(0, Math.floor(f))];
};

type Cam = { hx: number; hy: number; S: number; incl: number; roll: number };
// a slow drift of the whole hole (the camera's idle), zero at both boundary frames
const driftW = (f: number) => sm(150, 450, f) * (1 - sm(5650, 6050, f));
const camAt = (f: number): Cam => ({
  hx: chain(f, hxK) + driftW(f) * (13 * Math.sin(f / 90) + 5 * Math.sin(f / 37 + 1.3)),
  hy: chain(f, hyK) + driftW(f) * (8 * Math.sin(f / 115 + 0.7) + 3 * Math.sin(f / 43 + 2.1)),
  S: shadowPx(f),
  incl: chain(f, inclK) * D2R,
  roll: chain(f, rollK) * D2R,
});
const skyAt = (f: number, c: Cam) => ({
  zoom: logChain(f, skyZoomK) * pushIn(f),
  // a slow turn that is still moving on the last frame and reaches exactly 0 there
  rot: 0.3 * c.roll + 0.02 * Math.sin((Math.PI * f) / END) - 0.00012 * (END - f) * sm(5200, 5900, f),
  dx: (c.hx - 960) * 0.3,
  dy: (c.hy - 470) * 0.3,
  f: START + f,
});

// ---------------------------------------------------------------- small helpers
const sm = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** 0 -> 1 -> 0 with eased ramps (frames). */
const env = (f: number, a: number, b: number, rin = 18, rout = 18) => Math.min(ease.inOut(clamp((f - a) / rin)), 1 - ease.inOut(clamp((f - (b - rout)) / rout)));
const expoIn = (t: number, k = 4) => (Math.exp(k * clamp(t)) - 1) / (Math.exp(k) - 1);

// near clock (2.5): its position relative to the hole and its rate
const NEAR_R = 52;
const nearPos = (f: number, c: Cam) => {
  const d0 = 360;
  const dEnd = c.S + NEAR_R + 4;
  const p = chain(f, [[0, 0], [T2.push, 0], [4220, 1]]);
  const d = d0 + (dEnd - d0) * p;
  const a = (-36 + 8 * p) * D2R;
  return { x: c.hx + d * Math.cos(a), y: c.hy + d * Math.sin(a), d };
};
const nearRate = (f: number) => {
  const c = camAt(f);
  const n = nearPos(f, c);
  return Math.sqrt(Math.max(0, 1 - (c.S + NEAR_R + 2) / n.d));
};
const nearCache: number[] = [];
const nearAngle = (f: number) => {
  const a0 = T2.clocks;
  if (f <= a0) return 0;
  if (!nearCache.length) nearCache[0] = 0;
  for (let k = nearCache.length; k <= f - a0; k++) nearCache[k] = nearCache[k - 1] + nearRate(a0 + k) * ((2 * Math.PI) / 150);
  return nearCache[Math.floor(f - a0)];
};

const drawClock = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ang: number, a: number) => {
  if (a <= 0.002) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(6,12,24,0.72)';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2;
    const r0 = i % 3 === 0 ? r * 0.74 : r * 0.84;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(t) * r0, y + Math.sin(t) * r0);
    ctx.lineTo(x + Math.cos(t) * r * 0.92, y + Math.sin(t) * r * 0.92);
    ctx.stroke();
  }
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const h = ang - Math.PI / 2;
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(h) * r * 0.12, y - Math.sin(h) * r * 0.12);
  ctx.lineTo(x + Math.cos(h) * r * 0.78, y + Math.sin(h) * r * 0.78);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

const drawEarth = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, f: number) => {
  if (a <= 0.002) return;
  ctx.save();
  ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, '#C9D6EC');
  g.addColorStop(0.55, COOL);
  g.addColorStop(1, '#3E5474');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // a few slow cloud bands so it turns
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(243,245,248,0.35)';
  ctx.lineWidth = r * 0.12;
  for (let i = 0; i < 3; i++) {
    const yy = y - r * 0.5 + i * r * 0.5;
    const off = ((f * 0.4 + i * 37) % (r * 3)) - r * 1.5;
    ctx.beginPath();
    ctx.moveTo(x - r + off, yy);
    ctx.quadraticCurveTo(x + off, yy - r * 0.15, x + r * 0.8 + off, yy + r * 0.05);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = ink(0.5);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
};

/** A trail of light along a path: pts from tail to head; alpha per point. */
const drawTrail = (ctx: CanvasRenderingContext2D, pts: { x: number; y: number; a: number }[], width: number) => {
  for (let i = 1; i < pts.length; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const a = Math.min(p0.a, p1.a);
    if (a <= 0.003) continue;
    const t = i / (pts.length - 1);
    ctx.strokeStyle = gold(a * (0.15 + 0.85 * t));
    ctx.lineWidth = width * (0.4 + 0.6 * t);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }
};

const glowDot = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) => {
  if (a <= 0.003) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
  g.addColorStop(0, `rgba(255,236,200,${a})`);
  g.addColorStop(0.25, gold(0.5 * a));
  g.addColorStop(1, gold(0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 4, 0, Math.PI * 2);
  ctx.fill();
};

// ---------------------------------------------------------------- beat drawings (overlay)
// 2.1 rays that fall in
const RAYS = [
  { at: 200, a0: -2.5, R0: 900, turn: 0.9, dur: 130 },
  { at: 250, a0: 0.35, R0: 1000, turn: -0.7, dur: 150 },
  { at: 300, a0: -0.95, R0: 900, turn: 1.1, dur: 140 },
  { at: 350, a0: 2.3, R0: 1000, turn: -1.0, dur: 150 },
  { at: 405, a0: 1.25, R0: 950, turn: 0.8, dur: 140 },
  { at: 460, a0: -1.9, R0: 1000, turn: -0.9, dur: 150 },
  { at: 515, a0: 2.9, R0: 950, turn: 1.0, dur: 140 },
  { at: 570, a0: -0.3, R0: 1000, turn: -0.8, dur: 150 },
];
const rayPos = (ry: (typeof RAYS)[number], t: number, c: Cam) => {
  const s = expoIn(t, 2.6);
  const r = ry.R0 + (c.S * 0.7 - ry.R0) * s;
  const th = ry.a0 + ry.turn * s * s;
  return { x: c.hx + Math.cos(th) * r, y: c.hy + Math.sin(th) * r, r };
};
const drawRays = (ctx: CanvasRenderingContext2D, f: number, c: Cam) => {
  for (const ry of RAYS) {
    if (f < ry.at || f > ry.at + ry.dur + 30) continue;
    const pts: { x: number; y: number; a: number }[] = [];
    for (let k = 34; k >= 0; k--) {
      const t = (f - k * 1.2 - ry.at) / ry.dur;
      if (t < 0) continue;
      const p = rayPos(ry, Math.min(1, t), c);
      pts.push({ x: p.x, y: p.y, a: sm(c.S * 0.95, c.S * 1.6, p.r) * sm(0, 0.08, t) });
    }
    ctx.lineCap = 'round';
    drawTrail(ctx, pts, 4);
    const tH = (f - ry.at) / ry.dur;
    if (tH <= 1) {
      const p = rayPos(ry, tH, c);
      glowDot(ctx, p.x, p.y, 5, sm(c.S * 0.95, c.S * 1.6, p.r) * sm(0, 0.06, tH));
    }
  }
};

// 2.2 the probe
const probeAt = (f: number, c: Cam) => {
  const t = clamp((f - T2.probe) / 250);
  const s = expoIn(t, 3.2);
  const r = 640 + (c.S * 0.55 - 640) * s;
  const th = -0.62 + 0.55 * s;
  return { x: c.hx + Math.cos(th) * r, y: c.hy + Math.sin(th) * r, r, t };
};
const HORIZON_PAD = 12;
const drawHorizon = (ctx: CanvasRenderingContext2D, f: number, c: Cam) => {
  const a = env(f, T2.horizon, 1120, 14, 40);
  if (a <= 0.002) return;
  const prog = ease.inOut(clamp((f - T2.horizon) / 110));
  const R = c.S + HORIZON_PAD;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([14, 12]);
  ctx.lineDashOffset = -f * 0.25;
  ctx.beginPath();
  ctx.arc(c.hx, c.hy, R, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
};
const drawProbe = (ctx: CanvasRenderingContext2D, f: number, c: Cam) => {
  if (f < T2.probe - 20 || f > T2.probe + 300) return;
  const R = c.S + HORIZON_PAD;
  // signal pulses: emitted every 36 frames; outside they spread at a constant speed, inside they fall back in
  for (let e = T2.probe; e <= f; e += 36) {
    const pe = probeAt(e, c);
    const age = f - e;
    if (age > 110) continue;
    const inside = pe.r < R;
    ctx.save();
    if (!inside) {
      const rr = 6 + age * 4.2;
      ctx.strokeStyle = ink(0.42 * (1 - age / 110) * sm(0, 6, age));
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pe.x, pe.y, rr, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // a pulse emitted inside is dragged in with the probe and shrinks away
      const q = ease.in(clamp(age / 50));
      const x = pe.x + (c.hx - pe.x) * q;
      const y = pe.y + (c.hy - pe.y) * q;
      ctx.strokeStyle = ink(0.42 * (1 - q) * sm(0, 6, age));
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.5, (6 + age * 1.2) * (1 - q)), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  const p = probeAt(f, c);
  const a = sm(T2.probe - 20, T2.probe + 4, f) * sm(c.S * 0.6, c.S * 1.05, p.r);
  if (a > 0.003) {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.atan2(c.hy - p.y, c.hx - p.x));
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-8, 7);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-8, -7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
};
/** First frame the probe is inside the dashed circle. */
export const probeCrossing = () => {
  for (let f = T2.probe; f < T2.probe + 260; f++) {
    const c = camAt(f);
    if (probeAt(f, c).r < c.S + HORIZON_PAD) return f;
  }
  return -1;
};

// 2.4 gold light paths over the hole
const drawPaths = (ctx: CanvasRenderingContext2D, f: number, c: Cam) => {
  const a = env(f, T2.paths, 2330, 20, 40);
  if (a <= 0.002) return;
  const S = c.S;
  const paths = [
    { k: 1.32, d: 0 },
    { k: 1.6, d: 40 },
    { k: 1.95, d: 80 },
  ];
  ctx.save();
  ctx.lineCap = 'round';
  for (const p of paths) {
    const t0 = T2.paths + p.d;
    const prog = clamp((f - t0) / 150); // light at a constant speed along the path
    if (prog <= 0) continue;
    const N = 70;
    const pts: { x: number; y: number; a: number }[] = [];
    const pt = (u: number) => {
      // from the far disk on the left, over the top of the shadow, down to the right
      const phi = Math.PI * (1.08 - 1.16 * u);
      const rx = S * (p.k + 1.1);
      const ry = S * p.k;
      return { x: c.hx + Math.cos(phi) * rx, y: c.hy - S * 0.12 - Math.sin(phi) * ry };
    };
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * prog;
      const q = pt(u);
      pts.push({ x: q.x, y: q.y, a: a * sm(0, 0.06, u) });
    }
    drawTrail(ctx, pts, 4);
    const head = pt(prog);
    glowDot(ctx, head.x, head.y, 3, a * (prog < 1 ? 1 : Math.max(0, 1 - (f - t0 - 150) / 30)));
  }
  ctx.restore();
};

// 2.4 the 1919 eclipse diagram and the 2019 ring
const EC = { x: 1420, y: 470 };
const drawEclipse = (ctx: CanvasRenderingContext2D, f: number) => {
  const a = env(f, T2.eclipse, T2.ring2019 + 10, 24, 22);
  if (a <= 0.002) return;
  const sc = 0.9 + 0.1 * ease.out(clamp((f - T2.eclipse) / 40));
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(EC.x, EC.y);
  ctx.scale(sc, sc);
  // the Sun hidden by the Moon: a corona round a dark disk
  drawStar(ctx, 0, 0, 52, 150, 0.9, GOLD);
  ctx.fillStyle = SPACE_DEEP;
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = GOLD_HOT;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.stroke();
  // Earth on the left, a star on the right; its light bends past the Sun's edge
  const E = { x: -300, y: 4 };
  const Sx = { x: 300, y: -62 };
  // the light runs straight, bends at the Sun's limb, runs straight on to Earth (the bend exaggerated for the eye)
  const limb = { x: 0, y: -52 };
  const yA = (x: number) => limb.y + ((Sx.y - limb.y) * x) / Sx.x;
  const yB = (x: number) => limb.y + ((E.y - limb.y) * x) / E.x;
  const bez = (u: number) => {
    const x = Sx.x + (E.x - Sx.x) * u;
    const w = sm(-70, 70, x);
    return { x, y: yB(x) * (1 - w) + yA(x) * w };
  };
  const apparent = { x: Sx.x, y: yB(Sx.x) };
  drawEarth(ctx, E.x, E.y, 16, 1, f);
  drawStar(ctx, Sx.x, Sx.y, 5, 26, 1, INK);
  // apparent position: a ghost star where we see it
  drawStar(ctx, apparent.x, apparent.y, 5, 26, 0.55 * sm(T2.eclipse + 150, T2.eclipse + 190, f), INK);
  const prog = clamp((f - T2.eclipse - 30) / 120);
  const pts: { x: number; y: number; a: number }[] = [];
  for (let i = 0; i <= 60; i++) {
    const q = bez((i / 60) * prog);
    pts.push({ x: q.x, y: q.y, a: 0.9 });
  }
  ctx.lineCap = 'round';
  drawTrail(ctx, pts, 3);
  if (prog > 0 && prog < 1) {
    const h = bez(prog);
    glowDot(ctx, h.x, h.y, 2.6, 1);
  }
  // dashed sight line back from Earth to the apparent star
  const dl = sm(T2.eclipse + 150, T2.eclipse + 200, f);
  if (dl > 0) {
    ctx.strokeStyle = ink(0.55);
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 9]);
    ctx.beginPath();
    ctx.moveTo(E.x, E.y);
    ctx.lineTo(E.x + (apparent.x - E.x) * dl, E.y + (apparent.y - E.y) * dl);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
};
const drawRing2019 = (ctx: CanvasRenderingContext2D, f: number) => {
  const a = env(f, T2.ring2019 + 6, 2990, 26, 30);
  if (a <= 0.002) return;
  const g0 = 0.6 + 0.4 * ease.out(clamp((f - T2.ring2019 - 6) / 50));
  const R = 70 * g0;
  const x = EC.x;
  const y = EC.y;
  ctx.save();
  ctx.globalAlpha = a;
  // a soft ring, brighter on one side, round a dark centre: a diagram of the idea, not the photograph
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * Math.PI * 2;
    const b = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.cos(t - 2.3 + f * 0.012), 1.6);
    const px = x + Math.cos(t) * R;
    const py = y + Math.sin(t) * R;
    const g = ctx.createRadialGradient(px, py, 0, px, py, 34);
    g.addColorStop(0, gold(0.34 * b));
    g.addColorStop(0.5, gold(0.12 * b));
    g.addColorStop(1, gold(0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(6,12,24,0.85)';
  ctx.beginPath();
  ctx.arc(x, y, R * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

// 2.5 clocks and GPS
const FAR = { x: 1480, y: 300, r: 66 };
const EARTH5 = { x: 1480, y: 575, r: 34 };
const drawClocks = (ctx: CanvasRenderingContext2D, f: number, c: Cam) => {
  const aFar = env(f, T2.clocks, 4330, 30, 50);
  const aNear = env(f, T2.clocks + 24, 4330, 30, 50);
  if (aFar <= 0.002 && aNear <= 0.002) return;
  const farAng = ((f - T2.clocks) * 2 * Math.PI) / 150;
  const gF = 0.7 + 0.3 * ease.out(clamp((f - T2.clocks) / 40));
  drawClock(ctx, FAR.x, FAR.y, FAR.r * gF, farAng, aFar);
  const n = nearPos(f, c);
  const gN = 0.7 + 0.3 * ease.out(clamp((f - T2.clocks - 24) / 40));
  drawClock(ctx, n.x, n.y, NEAR_R * gN, nearAngle(f), aNear);
};
const drawGPS = (ctx: CanvasRenderingContext2D, f: number) => {
  const a = env(f, T2.gps, 3830, 26, 40);
  if (a <= 0.002) return;
  const g = 0.8 + 0.2 * ease.out(clamp((f - T2.gps) / 40));
  const { x, y } = EARTH5;
  const r = EARTH5.r * g;
  const tilt = -12 * D2R;
  const ang = (f - T2.gps) * ((2 * Math.PI) / 260) + 0.6;
  const rx = 118 * g;
  const ry = 38 * g;
  const sat = (t: number) => {
    const ex = Math.cos(t) * rx;
    const ey = Math.sin(t) * ry;
    return { x: x + ex * Math.cos(tilt) - ey * Math.sin(tilt), y: y + ex * Math.sin(tilt) + ey * Math.cos(tilt), back: Math.sin(t) < 0 };
  };
  ctx.save();
  ctx.globalAlpha = a;
  // orbit (back half dimmer, drawn first)
  ctx.strokeStyle = ink(0.3);
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  for (let i = 0; i <= 64; i++) {
    const p = sat((i / 64) * Math.PI * 2);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  const s = sat(ang);
  const drawSat = () => {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(tilt);
    ctx.fillStyle = INK;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.fillStyle = COOL;
    ctx.fillRect(-19, -3, 12, 6);
    ctx.fillRect(7, -3, 12, 6);
    ctx.restore();
  };
  if (s.back) drawSat();
  ctx.restore();
  drawEarth(ctx, x, y, r, a, f);
  if (!s.back) {
    ctx.save();
    ctx.globalAlpha = a;
    drawSat();
    ctx.restore();
  }
  return s;
};

// 2.6 planet near the hole, Earth far away
const PLANET_R = 4.7; // rs
const EARTH6 = { x: 1470, y: 400, r: 44 };
const planetAt = (f: number, c: Cam) => {
  const th = 0.9 + (f - T2.planet) * ((2 * Math.PI) / 230);
  const p3 = { x: PLANET_R * Math.cos(th), z: PLANET_R * Math.sin(th) };
  const s = project(c, p3.x, 0, p3.z);
  return { ...s, th, far: Math.sin(th) < 0 === Math.cos(c.incl) >= 0 ? true : false, z: p3.z };
};
const PDIAL = { x: 330, y: 200, r: 40 };
const drawPlanet = (ctx: CanvasRenderingContext2D, f: number, c: Cam) => {
  const a = env(f, T2.planet, 5480, 30, 50);
  if (a <= 0.002) return;
  const p = planetAt(f, c);
  // the orbit, projected
  ctx.save();
  ctx.globalAlpha = a * 0.55;
  ctx.strokeStyle = INK_DIM;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 9]);
  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const t = (i / 72) * Math.PI * 2;
    const q = project(c, PLANET_R * Math.cos(t), 0, PLANET_R * Math.sin(t));
    if (i === 0) ctx.moveTo(q.x, q.y);
    else ctx.lineTo(q.x, q.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  // hidden when it passes behind the shadow (z < 0 is the far side)
  const dist = Math.hypot(p.x - c.hx, p.y - c.hy);
  const hide = p.z < 0 ? sm(c.S * 0.9, c.S * 1.25, dist) : 1;
  const pa = a * hide * sm(T2.planet, T2.planet + 30, f);
  const R = 15 * (0.6 + 0.4 * ease.out(clamp((f - T2.planet) / 40)));
  if (pa > 0.003) {
    ctx.save();
    ctx.globalAlpha = pa;
    const g = ctx.createRadialGradient(p.x, p.y + R * 0.4, R * 0.1, p.x, p.y, R);
    g.addColorStop(0, '#F5D9A0');
    g.addColorStop(0.45, COOL);
    g.addColorStop(1, '#2C3C58');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // the planet's clock: one turn of the minute hand over the hour
  const da = env(f, T2.planet + 120, 5480, 30, 50);
  const minutes = 60 * clamp((f - T2.count) / (T2.countEnd - T2.count));
  drawClock(ctx, PDIAL.x, PDIAL.y, PDIAL.r, (minutes / 60) * Math.PI * 2, da);
  // a faint leader from the dial to the planet
  if (da > 0.003 && pa > 0.003) {
    ctx.save();
    ctx.globalAlpha = Math.min(da, pa) * 0.35;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(PDIAL.x + PDIAL.r * 0.8, PDIAL.y + PDIAL.r * 0.8);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.restore();
  }
  // Earth, far away
  const ea = env(f, T2.planet + 150, 5480, 30, 50);
  drawEarth(ctx, EARTH6.x, EARTH6.y, EARTH6.r * (0.8 + 0.2 * ease.out(clamp((f - T2.planet - 150) / 40))), ea, f);
};

// ---------------------------------------------------------------- DOM labels
const Label: React.FC<{ x: number; y: number; o: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, o, children, style }) =>
  o <= 0.002 ? null : (
    <div style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${x}px, ${y}px) translate(-50%, -50%)`, opacity: o, ...LABEL, ...style }}>{children}</div>
  );

const CAPTIONS = [
  cap(0.4, 3.2, 'The heaviest stars collapse'),
  cap(3.6, 6.4, 'into a black hole'),
  cap(6.8, 10.6, 'gravity so strong not even light escapes', ['light']),
  cap(11.0, 13.8, 'Its edge is the event horizon'),
  cap(14.2, 17.4, 'Past it, there is no way back'),
  cap(17.8, 20.6, 'Gas spirals in around it'),
  cap(21.0, 23.8, 'heated until it glows', ['glows']),
  cap(24.2, 27.6, 'This is the accretion disk'),
  cap(28.0, 30.8, 'Its gravity also bends light', ['light']),
  cap(31.2, 34.2, 'Light from behind curves around it', ['Light']),
  cap(34.6, 38.2, 'so we see the far side of the disk'),
  cap(38.6, 41.4, 'Einstein predicted this in 1915'),
  cap(41.8, 45.0, 'An eclipse confirmed it in 1919'),
  cap(45.4, 48.8, 'In 2019 we photographed one'),
  cap(49.4, 52.2, 'Gravity bends time too'),
  cap(52.6, 55.8, 'Near a strong mass, clocks run slower'),
  cap(56.2, 59.0, 'GPS satellites feel it daily'),
  cap(59.4, 62.8, 'Their clocks gain 38 microseconds a day'),
  cap(63.2, 66.0, 'Closer to a black hole'),
  cap(66.4, 70.6, 'the effect grows enormous'),
  cap(71.0, 73.6, 'In the film Interstellar'),
  cap(74.0, 76.8, 'a planet orbits close to one'),
  cap(77.2, 79.6, 'One hour there'),
  cap(80.0, 82.8, 'is seven years on Earth'),
  cap(83.4, 86.2, 'The effect is real physics'),
  cap(86.6, 89.8, "The number is the film's scenario"),
  cap(90.2, 93.6, 'It needs a huge, fast-spinning black hole'),
  cap(94.0, 97.0, 'Time does not run the same everywhere'),
];

// ---------------------------------------------------------------- the chapter
export const ChBlackHoles: React.FC = () => {
  const f = useCurrentFrame();
  const skyRef = React.useRef<HTMLCanvasElement>(null);
  const topRef = React.useRef<HTMLCanvasElement>(null);
  const c = camAt(f);
  const sky = skyAt(f, c);

  const fade = chain(f, [[0, 0], [T2.outro + 20, 0], [5900, 1]]);
  const form = chain(f, [[0, 0], [T2.diskStart, 0], [1580, 1]]);
  const lens = Math.min(chain(f, [[0, 0], [T2.shadow, 0], [360, 1]]), 1 - chain(f, [[0, 0], [5800, 0], [6200, 1]]));
  const shadowA = 1 - chain(f, [[0, 0], [6170, 0], [6260, 1]]);
  const ringA = chain(f, [[0, 0], [5700, 0], [6120, 1]]);

  const st: BHState = {
    on: c.S > 0.5 ? 1 : 0,
    hx: +c.hx.toFixed(2),
    hy: +c.hy.toFixed(2),
    S: +c.S.toFixed(3),
    incl: c.incl,
    roll: c.roll,
    disk: clamp(form * 5) * (1 - fade),
    form,
    phase: phaseAt(f),
    arm: 0.35 * (phaseAt(f) - phaseAt(T2.diskStart)),
    lens,
    shadowA,
    sky,
  };

  React.useLayoutEffect(() => {
    const s = skyRef.current!.getContext('2d')!;
    s.clearRect(0, 0, W, H);
    drawStars(s, sky);

    const ctx = topRef.current!.getContext('2d')!;
    ctx.clearRect(0, 0, W, H);
    // 2.1 the heavy star collapses (exactly HANDOFF.heavy at local 0)
    if (f <= T2.collapseEnd + 40) {
      const t = f / T2.collapseEnd;
      const k = 1 - (0.3 * clamp(t) + 0.7 * expoIn(t, 3.5));
      const a = 1 - sm(0.7, 1.0, t);
      const hv = HANDOFF.heavy;
      // the star throbs faster and harder as it fails (0 at frame 0, so the handoff is exact)
      const ph = 2 * Math.PI * (f / 42 + 0.5 * (f / 200) ** 2);
      const amp = (0.09 + 0.08 * clamp(t)) * Math.sin(ph);
      drawStar(ctx, c.hx, c.hy, hv.core * k * (1 + 0.5 * amp), hv.glow * Math.pow(k, 0.6) * (1 + amp), a, hv.tint);
      // its outer layers fall in after it
      for (let i = 0; i < 300; i++) {
        const r0 = 90 + 260 * rnd(i, 21);
        const th0 = 2 * Math.PI * rnd(i, 22);
        const delay = 40 * rnd(i, 23);
        const tq = clamp((f - delay) / (T2.collapseEnd + 10 - delay));
        const q = 0.3 * tq + 0.7 * expoIn(tq, 3);
        const r = r0 * (1 - q);
        const th = th0 + 0.9 * q * q;
        const pa = 0.7 * sm(0, 16, f - delay) * (1 - sm(0.8, 1, q)) * (0.4 + 0.6 * rnd(i, 24));
        if (pa <= 0.003) continue;
        ctx.fillStyle = `rgba(200,214,240,${pa})`;
        ctx.beginPath();
        ctx.arc(c.hx + Math.cos(th) * r, c.hy + Math.sin(th) * r, 1.5 + 2 * rnd(i, 25), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    drawRays(ctx, f, c);
    drawHorizon(ctx, f, c);
    drawProbe(ctx, f, c);
    drawPaths(ctx, f, c);
    drawEclipse(ctx, f);
    drawRing2019(ctx, f);
    drawClocks(ctx, f, c);
    drawGPS(ctx, f);
    drawPlanet(ctx, f, c);
    // the photon ring, as the disk fades (HANDOFF.ring at the last frame)
    const rg = HANDOFF.ring;
    drawRing(ctx, c.hx, c.hy, c.S, (c.S * rg.ring) / rg.shadow, (rg.width * c.S) / rg.shadow, ringA);
  });

  // label positions
  const near = nearPos(f, c);
  const eclA = env(f, T2.eclipse + 40, T2.ring2019 + 10, 24, 22);
  const r19A = env(f, T2.ring2019 + 30, 2990, 24, 30);
  const gpsA = env(f, T2.gps + 40, 3830, 26, 40);
  const eA = env(f, T2.planet + 170, 5480, 30, 50);
  const dA = env(f, T2.planet + 140, 5480, 30, 50);
  const lin = (t: number) => t;

  return (
    <AbsoluteFill>
      <canvas ref={skyRef} width={W} height={H} style={{ position: 'absolute', inset: 0 }} />
      <GLView id="ch2-blackhole" build={buildBH} draw={drawBH} state={st} width={W} height={H} ss={0.5} />
      <canvas ref={topRef} width={W} height={H} style={{ position: 'absolute', inset: 0 }} />
      <AbsoluteFill style={{ pointerEvents: 'none' }}>
        <Label x={c.hx} y={c.hy - c.S - HORIZON_PAD - 52} o={env(f, T2.horizon + 60, 1120, 20, 40)}>
          event horizon
        </Label>
        <Label x={EC.x} y={EC.y + 120} o={eclA * 0.9} style={{ color: INK_DIM }}>
          Sun
        </Label>
        <Label x={EC.x} y={EC.y - 150} o={eclA}>
          1919
        </Label>
        <Label x={EC.x} y={EC.y + 130} o={r19A}>
          2019
        </Label>
        <Label x={FAR.x} y={FAR.y - FAR.r - 44} o={env(f, T2.clocks + 30, 4330, 24, 50) * 0.9} style={{ color: INK_DIM }}>
          far
        </Label>
        <Label x={near.x + 2} y={near.y - NEAR_R - 40} o={env(f, T2.clocks + 50, T2.push + 60, 24, 40) * 0.9} style={{ color: INK_DIM }}>
          near
        </Label>
        {gpsA > 0.002 ? (
          <div style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${EARTH5.x}px, ${EARTH5.y + 105}px) translate(-50%, -50%)`, opacity: gpsA }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
              <Odometer value={38} from={0} start={3570} dur={110} curve={ease.inOut} prefix="+" style={{ ...FIGURE, fontSize: 40 }} />
              <span style={{ ...LABEL }}>µs a day</span>
            </div>
          </div>
        ) : null}
        {dA > 0.002 ? (
          <div style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${PDIAL.x + PDIAL.r + 26}px, ${PDIAL.y}px) translate(0, -50%)`, opacity: dA }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
              <Odometer value={60} from={0} start={T2.count} dur={T2.countEnd - T2.count} curve={lin} style={{ ...FIGURE }} />
              <span style={{ ...LABEL }}>min</span>
            </div>
          </div>
        ) : null}
        <Label x={EARTH6.x} y={EARTH6.y - EARTH6.r - 46} o={eA * 0.9} style={{ color: INK_DIM }}>
          Earth
        </Label>
        {eA > 0.002 ? (
          <div style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${EARTH6.x}px, ${EARTH6.y + EARTH6.r + 56}px) translate(-50%, -50%)`, opacity: eA }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
              <Odometer value={7} from={0} start={T2.count} dur={T2.countEnd - T2.count} curve={lin} decimals={1} style={{ ...FIGURE }} />
              <span style={{ ...LABEL }}>years</span>
            </div>
          </div>
        ) : null}
      </AbsoluteFill>
      <Captions lines={CAPTIONS} />
    </AbsoluteFill>
  );
};

