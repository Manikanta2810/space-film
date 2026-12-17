// Chapter 1: stars and galaxies. Film frames 900-6299 (local 0-5399), 90 s at 60 fps.
// One canvas drawn per frame. Four continuous camera worlds, each handing to the next on a shared object:
//   S1 (0-3300): the cloud -> ignition -> dive into the core (fusion) -> out to the Sun -> red giant -> white dwarf ->
//                the heavy star's supernova -> neutron star / black hole -> elements -> a new star and planet
//   GAL (3300-4140): the log pull-back from that new Sun to the whole Milky Way, a line to the centre
//   RULER (4060-4760): the line straightens into a ruler of light; one year of light's travel
//   FIN (4680-5399): Sun -> Earth, Andromeda, then the settle on the heavy blue-white star (HANDOFF.heavy)
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { approach, chain, clamp, ease, Odometer } from '../../kit';
import { Captions, cap } from './caption';
import {
  COOL,
  CX,
  CY,
  drawStar,
  drawStars,
  EMBER,
  FIGURE,
  GOLD,
  GOLD_HOT,
  H,
  HANDOFF,
  INK,
  LABEL,
  rnd,
  SPACE,
  SPACE_DEEP,
  W,
  cool,
  gold,
  ink,
} from './world';

const START = 900; // global frame of local 0
const END = 5399;
const PI = Math.PI;
const TAU = PI * 2;
const LN = Math.log;
const ss = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};
/** 0 -> 1 between a and b (smoothstep). */
const rise = (f: number, a: number, b: number) => ss((f - a) / (b - a));
/** in over [a0,a1], out over [b0,b1] */
const env = (f: number, a0: number, a1: number, b0: number, b1: number) => rise(f, a0, a1) * (1 - rise(f, b0, b1));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** idle life for a star's glow: a slow swell of a few per cent (off at both chapter boundaries) */
const breath = (f: number, seed = 0) => 1 + 0.05 * Math.sin(f / 22 + seed) * rise(f, 0, 120) * (1 - rise(f, 5230, 5399));

// ---------------------------------------------------------------- key times (local frames)
const K = {
  ign: 900, // ignition (sound cue)
  fuseA: 1090, // H + H
  fuseB: 1150, // H + H
  fuseC: 1230, // -> He, light leaves
  sn: 2292, // supernova peak
  newStar: 3185, // the new star lights
  galStart: 3300,
  odoStart: 4150,
  odoEnd: 4630,
} as const;

// ---------------------------------------------------------------- the shared sky (zoom eased across the chapter)
const push0 = (f: number) => 0.003 * 40 * (1 - Math.exp(-f / 40)); // continues the opening's push (0.003 ln / frame)
const SKYK: [number, number][] = [
  [20, 0],
  [330, -0.3],
  [880, -0.12],
  [945, -0.1],
  [1045, 0.2],
  [1470, 0.24],
  [1580, -0.18],
  [2270, -0.16],
  [2420, -0.26],
  [3260, -0.2],
  [3330, -0.2],
  [3760, -0.6],
  [4100, -0.62],
  [4700, -0.5],
  [4910, -0.5],
  [5010, -0.62],
  [5125, -0.6],
  [5399, -(LN(1.35) + 0.12)],
];
const skyZoom = (f: number) => (f >= END ? 1 : Math.exp(LN(1.35) + push0(f) + chain(f, SKYK)));
const skyRot = (f: number) => (f <= 0 || f >= END ? 0 : 0.035 * Math.pow(Math.sin((PI * f) / END), 2));

// ================================================================ S1: the cloud to the new star
// world units: px at Z = 1; the star / Sun at the origin, the heavy star at (760, 0)
const HX = 760;
const S1Z: [number, number][] = [
  [20, 0],
  [310, LN(0.5) - 0.12],
  [880, LN(1.2) - 0.12],
  [945, LN(1.3) - 0.12],
  [1045, LN(40) - 0.12],
  [1470, LN(46) - 0.12],
  [1585, LN(1) - 0.12],
  [2270, LN(1.02) - 0.12],
  [2420, LN(0.84) - 0.12],
  [2700, LN(0.8) - 0.12],
  [3250, LN(1) - 0.12],
];
const s1Zoom = (f: number) => Math.exp(push0(f) + chain(f, S1Z));
const s1CX = (f: number) =>
  chain(f, [
    [1565, 0],
    [1700, 320],
    [2090, 320],
    [2235, HX],
  ]);
const s1 = (f: number) => {
  const Z = s1Zoom(f);
  const cx = s1CX(f);
  return { Z, cx, x: (wx: number) => CX + (wx - cx) * Z, y: (wy: number) => CY + wy * Z };
};

// ---- the cloud
const CN = 2600;
const cR = new Float32Array(CN);
const cT = new Float32Array(CN);
const cK = new Float32Array(CN);
const cS = new Float32Array(CN);
const cL = new Float32Array(CN);
const cB = new Float32Array(CN);
for (let i = 0; i < CN; i++) {
  const r0 = 50 + 860 * Math.pow(rnd(i, 21), 0.85);
  const t0 = rnd(i, 22) * TAU;
  cR[i] = r0;
  cT[i] = t0;
  cK[i] = 0.5 + 0.5 * (r0 / 910) + 0.08 * (rnd(i, 23) - 0.5);
  cS[i] = 1.2 + 2.2 * Math.pow(rnd(i, 24), 2);
  // dust lanes: darker bands along two loose spirals
  const lane = Math.sin(2 * t0 + r0 / 150);
  cL[i] = Math.min(1, (0.4 + 0.6 * rnd(i, 25)) * (lane > 0.55 ? 0.3 : 1));
  cB[i] = 0.35 + 0.65 * rnd(i, 26);
}
const cloudFall = (f: number, k: number) => {
  const p = clamp((f - 360) / (540 * k));
  return Math.pow(p, 2.4);
};
const cloudEmerge = (f: number) => 1 - 0.96 * Math.pow(0.5, f / 55);

const drawCloud = (ctx: CanvasRenderingContext2D, f: number) => {
  if (f > 1010) return;
  const cam = s1(f);
  const e = cloudEmerge(f);
  const appear = clamp(f / 45);
  const gone = 1 - rise(f, 905, 1000);
  // nebulosity: a few broad soft blobs that follow the same fall
  for (let b = 0; b < 10; b++) {
    const r0 = 220 + 460 * rnd(b, 31);
    const fall = cloudFall(f, 0.85);
    const sf = 1 - 0.97 * fall;
    const th = rnd(b, 32) * TAU + 0.0016 * f + 0.55 * (1 / (sf + 0.12) - 1 / 1.12);
    const r = r0 * e * sf;
    const x = cam.x(r * Math.cos(th));
    const y = cam.y(r * Math.sin(th) * 0.9);
    const rad = (260 + 160 * rnd(b, 33)) * Math.max(0.25, e * sf) * cam.Z;
    const a = 0.05 * appear * gone;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, cool(a));
    g.addColorStop(1, cool(0));
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // particles
  for (let i = 0; i < CN; i++) {
    const fall = cloudFall(f, cK[i]);
    const sf = 1 - 0.97 * fall;
    let r = cR[i] * e * sf;
    if (f > K.ign) r += cR[i] * (0.25 + 0.5 * cB[i]) * approach(f, K.ign, 26);
    const th = cT[i] + 0.0016 * f + 0.55 * (1 / (sf + 0.12) - 1 / 1.12);
    const x = cam.x(r * Math.cos(th));
    const y = cam.y(r * Math.sin(th) * 0.9);
    if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue;
    const a = cL[i] * appear * gone;
    if (a < 0.01) continue;
    const warm = clamp((fall - 0.75) / 0.25) * rise(f, 560, 880);
    ctx.fillStyle =
      warm > 0.5 ? `rgba(255,${Math.round(lerp(200, 185, warm))},${Math.round(lerp(140, 56, warm))},${a})` : `rgba(159,180,216,${a})`;
    const s = cS[i] * (0.8 + 0.4 * Math.min(1.5, cam.Z));
    ctx.fillRect(x - s / 2, y - s / 2, s, s);
  }
  // the core warms: cool -> gold
  const w = Math.pow(rise(f, 420, 900), 1.4);
  const ca = (0.12 + 0.5 * w) * clamp(f / 60) * (1 - rise(f, 930, 990));
  if (ca > 0.003) {
    const rad = (150 - 80 * w) * cam.Z;
    const x = cam.x(0);
    const y = cam.y(0);
    const rr = Math.round(lerp(159, 255, w));
    const gg = Math.round(lerp(180, 185, w));
    const bb = Math.round(lerp(216, 56, w));
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(${rr},${gg},${bb},${ca})`);
    g.addColorStop(0.35, `rgba(${rr},${gg},${bb},${ca * 0.4})`);
    g.addColorStop(1, `rgba(${rr},${gg},${bb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // ignition: a soft ring of gas blown outward
  if (f >= K.ign) {
    const p = approach(f, K.ign, 22);
    const R = (30 + 430 * p) * cam.Z;
    const a = 0.32 * rise(f, K.ign, K.ign + 8) * (1 - rise(f, K.ign + 20, K.ign + 140));
    if (a > 0.003) {
      const x = cam.x(0);
      const y = cam.y(0);
      const g = ctx.createRadialGradient(x, y, R * 0.6, x, y, R * 1.15);
      g.addColorStop(0, cool(0));
      g.addColorStop(0.7, cool(a));
      g.addColorStop(0.85, gold(a * 0.35));
      g.addColorStop(1, cool(0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, R * 1.15, 0, TAU);
      ctx.fill();
    }
  }
};

// the opening's lone star: its glow opens into the cloud and it fades, as if rewound
const drawOldStar = (ctx: CanvasRenderingContext2D, f: number) => {
  if (f > 240) return;
  const cam = s1(f);
  const q = ease.inOut(clamp(f / 220));
  const x = cam.x(0);
  const y = cam.y(0);
  if (q > 0) {
    const R = HANDOFF.star.glow * cam.Z * (1 + 4 * q);
    const a = 0.3 * Math.sin(PI * q);
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, cool(a));
    g.addColorStop(1, cool(0));
    ctx.fillStyle = g;
    ctx.fillRect(x - R, y - R, R * 2, R * 2);
  }
  drawStar(ctx, x, y, HANDOFF.star.core * cam.Z * (1 - 0.5 * q), HANDOFF.star.glow * cam.Z * (1 + 2.5 * q), 1 - q, GOLD);
};

// ---- the Sun at the origin of S1: a star, or (zoomed far in) its core seen from inside
const SPECK = 320;
const drawSunS1 = (ctx: CanvasRenderingContext2D, f: number, core: number, glow: number, a: number) => {
  const cam = s1(f);
  const x = cam.x(0);
  const y = cam.y(0);
  const inside = ss((cam.Z - 2.2) / 4.5);
  drawStar(ctx, x, y, core * cam.Z, glow * cam.Z * breath(f), a * (1 - inside), GOLD);
  if (inside > 0.002) {
    const R = core * cam.Z * 1.05;
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, gold(0.1 * inside * a));
    g.addColorStop(0.75, gold(0.055 * inside * a));
    g.addColorStop(0.96, gold(0.16 * inside * a));
    g.addColorStop(1, gold(0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, R, 0, TAU);
    ctx.fill();
    const g2 = ctx.createRadialGradient(x, y, R, x, y, R * 1.7);
    g2.addColorStop(0, gold(0.07 * inside * a));
    g2.addColorStop(1, gold(0));
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.arc(x, y, R * 1.7, 0, TAU);
    ctx.arc(x, y, R, 0, TAU, true);
    ctx.fill();
    // plasma: hot specks drifting inside the core
    const k = cam.Z / 40;
    for (let i = 0; i < SPECK; i++) {
      const rr = 560 * Math.sqrt(rnd(i, 41));
      const th = rnd(i, 42) * TAU + f * 0.002 * (0.5 + rnd(i, 43)) * (i % 2 ? 1 : -1);
      const dx = rr * Math.cos(th) + 14 * Math.sin(f / 50 + i);
      const dy = rr * Math.sin(th) + 14 * Math.cos(f / 61 + i * 1.7);
      const px = x + dx * k;
      const py = y + dy * k;
      if (px < 0 || px > W || py < 0 || py > H) continue;
      const tw = 0.5 + 0.5 * Math.sin(f / 9 + i * 2.3);
      ctx.fillStyle = i % 3 ? gold(0.22 * tw * inside) : ink(0.18 * tw * inside);
      ctx.fillRect(px - 1.2, py - 1.2, 2.4, 2.4);
    }
  }
};

// ---- fusion inside the core (diagram units = px at Z = 40, origin the core's centre)
type Lab = { key: string; text: string; x: number; y: number; a: number; s?: number; style?: React.CSSProperties };
const HR = 44;
const HER = 62;
const HS: { s: [number, number]; t: [number, number]; at: number }[] = [
  { s: [-600, -270], t: [-250, -34], at: K.fuseA },
  { s: [-500, 300], t: [-250, 34], at: K.fuseA },
  { s: [620, -250], t: [250, -34], at: K.fuseB },
  { s: [540, 290], t: [250, 34], at: K.fuseB },
];
const BG_N = 9;
const fusionState = (f: number) => {
  const cam = s1(f);
  const k = cam.Z / 40;
  const da = clamp((LN(cam.Z) - LN(9)) / (LN(26) - LN(9)));
  const ox = cam.x(0);
  const oy = cam.y(0);
  const nuclei: { x: number; y: number; r: number; a: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const h = HS[i];
    const p = clamp((f - 960) / (h.at - 960));
    const g = p * p;
    let px = lerp(h.s[0], h.t[0], g) + (1 - p) * 10 * Math.sin(f / 37 + i);
    let py = lerp(h.s[1], h.t[1], g) + (1 - p) * 10 * Math.cos(f / 43 + i);
    // after contact: the pair squeezes, then moves toward the centre for the last fusion
    if (f > h.at) {
      const sq = 1 - 0.22 * Math.exp(-(f - h.at) / 7) * Math.sin(clamp((f - h.at) / 14) * PI);
      py = h.t[1] * sq;
      const move = Math.pow(clamp((f - (i < 2 ? 1160 : 1170)) / (K.fuseC - (i < 2 ? 1160 : 1170))), 2);
      const cxp = lerp(h.t[0], h.t[0] < 0 ? -46 : 46, move);
      px = cxp + (1 - clamp((f - h.at) / 30)) * 0;
      if (f > K.fuseC) {
        const m = approach(f, K.fuseC, 4);
        px = lerp(px, 0, m);
        py = lerp(py, 0, m);
      }
    }
    const fadeH = 1 - rise(f, K.fuseC, K.fuseC + 14);
    nuclei.push({ x: ox + px * k, y: oy + py * k, r: HR * k * (1 - 0.4 * rise(f, K.fuseC, K.fuseC + 14)), a: da * fadeH });
  }
  const heP = approach(f, K.fuseC - 2, 5);
  const heDrift = f > K.fuseC ? 1 - Math.pow(0.5, (f - K.fuseC) / 120) : 0;
  const he = {
    x: ox + (10 * Math.sin(f / 90) * heDrift) * k,
    y: oy + (-30 * heDrift + 6 * Math.cos(f / 70)) * k,
    r: HER * k * heP,
    a: da * heP,
  };
  return { cam, k, da, ox, oy, nuclei, he };
};

const sparkAt = (ctx: CanvasRenderingContext2D, f: number, t0: number, x: number, y: number, k: number, size = 1) => {
  if (f < t0 || f > t0 + 60) return;
  const p = approach(f, t0, 6);
  const a = 0.75 * (1 - clamp((f - t0) / 40)) * rise(f, t0, t0 + 3);
  const R = (18 + 90 * p) * k * size;
  const g = ctx.createRadialGradient(x, y, 0, x, y, R);
  g.addColorStop(0, gold(a * 0.6));
  g.addColorStop(1, gold(0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, R, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = gold(a);
  ctx.lineWidth = 2.5 * k;
  for (let j = 0; j < 6; j++) {
    const th = (j / 6) * TAU + t0;
    const d0 = (30 + 9 * (f - t0)) * k * size;
    const d1 = d0 + 30 * k * size;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(th) * d0, y + Math.sin(th) * d0);
    ctx.lineTo(x + Math.cos(th) * d1, y + Math.sin(th) * d1);
    ctx.stroke();
  }
};

const drawFusion = (ctx: CanvasRenderingContext2D, f: number, labs: Lab[]) => {
  if (f < 940 || f > 1600) return;
  const st = fusionState(f);
  if (st.da <= 0.002) return;
  const { k, da, ox, oy } = st;
  // faint background nuclei drifting in the plasma
  for (let i = 0; i < BG_N; i++) {
    const rr = 380 + 200 * rnd(i, 51);
    const th = rnd(i, 52) * TAU + f * 0.0012 * (i % 2 ? 1 : -1);
    const x = ox + rr * Math.cos(th) * 1.4 * k;
    const y = oy + rr * Math.sin(th) * 0.75 * k;
    ctx.strokeStyle = ink(0.22 * da);
    ctx.lineWidth = 2 * k;
    ctx.beginPath();
    ctx.arc(x, y, 26 * k, 0, TAU);
    ctx.stroke();
  }
  // background sparks: fusion goes on everywhere in the core
  [1330, 1395, 1450].forEach((t0, j) => {
    const th = rnd(j, 53) * TAU;
    sparkAt(ctx, f, t0, ox + 520 * Math.cos(th) * k, oy + 260 * Math.sin(th) * k, k * da, 0.6);
  });
  // light leaving the He as rays (constant speed: light), in waves
  [K.fuseC, K.fuseC + 75, K.fuseC + 150, K.fuseC + 225].forEach((t0, wv) => {
    if (f < t0) return;
    const d0 = (HER + 10 + 11 * (f - t0)) * k;
    const a = da * (1 - clamp((f - t0) / 110)) * rise(f, t0, t0 + 6) * (wv === 0 ? 1 : 0.6);
    if (a < 0.01) return;
    ctx.strokeStyle = gold(a);
    ctx.lineWidth = 3 * k;
    for (let j = 0; j < 16; j++) {
      const th = (j / 16) * TAU + wv * 0.2;
      ctx.beginPath();
      ctx.moveTo(st.he.x + Math.cos(th) * d0, st.he.y + Math.sin(th) * d0);
      ctx.lineTo(st.he.x + Math.cos(th) * (d0 + 80 * k), st.he.y + Math.sin(th) * (d0 + 80 * k));
      ctx.stroke();
    }
  });
  // the four H
  st.nuclei.forEach((n, i) => {
    if (n.a < 0.005 || n.r < 0.5) return;
    ctx.fillStyle = `rgba(10,18,34,${0.75 * n.a})`;
    ctx.strokeStyle = ink(n.a);
    ctx.lineWidth = 3 * k;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, TAU);
    ctx.fill();
    ctx.stroke();
    labs.push({ key: `h${i}`, text: 'H', x: n.x, y: n.y, a: n.a * (1 - rise(f, K.fuseC, K.fuseC + 10)), s: k });
  });
  sparkAt(ctx, f, K.fuseA, ox - 250 * k, oy, k * da);
  sparkAt(ctx, f, K.fuseB, ox + 250 * k, oy, k * da);
  sparkAt(ctx, f, K.fuseC, ox, oy, k * da, 1.4);
  // He
  const he = st.he;
  if (he.r > 0.5) {
    const g = ctx.createRadialGradient(he.x, he.y, he.r * 0.6, he.x, he.y, he.r * 2.4);
    g.addColorStop(0, gold(0.25 * he.a));
    g.addColorStop(1, gold(0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(he.x, he.y, he.r * 2.4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgba(10,18,34,${0.8 * he.a})`;
    ctx.strokeStyle = gold(he.a);
    ctx.lineWidth = 3.5 * k;
    ctx.beginPath();
    ctx.arc(he.x, he.y, he.r, 0, TAU);
    ctx.fill();
    ctx.stroke();
    labs.push({ key: 'he', text: 'He', x: he.x, y: he.y, a: he.a * rise(f, K.fuseC + 2, K.fuseC + 14), s: k * 1.1 });
  }
};

// ---- 1.3: red giant, shell, white dwarf; the heavy star and its supernova
const GRAN = 26;
const giantR = (f: number) =>
  chain(f, [
    [1700, 14],
    [1890, 150],
    [1925, 152],
    [2050, 7],
  ]);
const drawGiant = (ctx: CanvasRenderingContext2D, f: number) => {
  if (f < 1460 || f > 2780) return;
  const cam = s1(f);
  const x = cam.x(0);
  const y = cam.y(0);
  if (f < 1700) {
    drawSunS1(ctx, f, 14, 140, 1);
    return;
  }
  const R = giantR(f);
  const m = clamp((R - 14) / 50); // sun -> giant
  const shrink = f > 1925 ? clamp((152 - R) / 140) : 0; // giant -> dwarf
  // the Sun fading into the giant
  if (m < 1 && f < 1925) drawStar(ctx, x, y, R * cam.Z, Math.max(140, R * 2.4) * cam.Z, 1 - m, GOLD);
  const ga = m * (1 - shrink);
  if (ga > 0.003) {
    const r = R * cam.Z;
    const halo = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * 1.9 * breath(f, 3));
    halo.addColorStop(0, `rgba(226,104,58,${0.3 * ga})`);
    halo.addColorStop(1, 'rgba(226,104,58,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.9, 0, TAU);
    ctx.fill();
    const body = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, 0, x, y, r);
    body.addColorStop(0, `rgba(255,170,110,${ga})`);
    body.addColorStop(0.7, `rgba(226,104,58,${ga})`);
    body.addColorStop(1, `rgba(170,70,40,${ga * 0.9})`);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    // convection: slow cells rising and sinking on the surface
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.clip();
    for (let i = 0; i < GRAN; i++) {
      const rr = r * 0.9 * Math.sqrt(rnd(i, 61));
      const th = rnd(i, 62) * TAU + f * 0.0015;
      const px = x + rr * Math.cos(th);
      const py = y + rr * Math.sin(th);
      const life = 0.5 + 0.5 * Math.sin(f / (45 + 30 * rnd(i, 63)) + i * 1.9);
      const cr = r * (0.16 + 0.12 * rnd(i, 64));
      const g = ctx.createRadialGradient(px, py, 0, px, py, cr);
      const bright = i % 2 === 0;
      g.addColorStop(0, bright ? `rgba(255,190,130,${0.35 * life * ga})` : `rgba(120,45,25,${0.35 * life * ga})`);
      g.addColorStop(1, bright ? 'rgba(255,190,130,0)' : 'rgba(120,45,25,0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - cr, py - cr, cr * 2, cr * 2);
    }
    ctx.restore();
  }
  // the shed shell: a cool ring drifting outward
  if (f > 1915) {
    const p = approach(f, 1915, 40);
    const Rr = (150 + 230 * p + 0.12 * (f - 1915)) * cam.Z;
    const a = 0.42 * rise(f, 1915, 1935) * (1 - 0.6 * rise(f, 2000, 2300)) * (1 - rise(f, 2360, 2450));
    if (a > 0.003) {
      const g = ctx.createRadialGradient(x, y, Rr * 0.82, x, y, Rr * 1.08);
      g.addColorStop(0, cool(0));
      g.addColorStop(0.75, cool(a));
      g.addColorStop(1, cool(0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, Rr * 1.08, 0, TAU);
      ctx.arc(x, y, Rr * 0.82, 0, TAU, true);
      ctx.fill();
    }
  }
  // white dwarf
  const wd = rise(f, 1960, 2040) * (1 - rise(f, 2360, 2450));
  if (wd > 0.003) drawStar(ctx, x, y, 6 * cam.Z, 46 * cam.Z * breath(f, 2), wd, INK);
};

const heavyCore = (f: number) => 22 * (1 - 0.85 * Math.pow(clamp((f - 2190) / (K.sn - 2190)), 1.8));
const drawHeavyS1 = (ctx: CanvasRenderingContext2D, f: number) => {
  if (f < 1990 || f > K.sn + 4) return;
  const cam = s1(f);
  const x = cam.x(HX);
  const y = cam.y(0);
  const grow = approach(f, 1995, 12);
  const c = heavyCore(f) * grow;
  const gl = 150 * (1 - 0.88 * Math.pow(clamp((f - 2190) / (K.sn - 2190)), 1.8)) * grow;
  const a = 1 - rise(f, K.sn - 2, K.sn + 4);
  const g = ctx.createRadialGradient(x, y, 0, x, y, gl * 1.3 * cam.Z);
  g.addColorStop(0, cool(0.35 * a));
  g.addColorStop(1, cool(0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, gl * 1.3 * cam.Z, 0, TAU);
  ctx.fill();
  drawStar(ctx, x, y, c * cam.Z, gl * cam.Z * breath(f, 1), a, INK);
};

// supernova debris
const DN = 2200;
const dTh = new Float32Array(DN);
const dR = new Float32Array(DN);
const dHL = new Float32Array(DN);
const dC = new Uint8Array(DN);
const dS = new Float32Array(DN);
for (let i = 0; i < DN; i++) {
  dTh[i] = rnd(i, 71) * TAU;
  const u = rnd(i, 72);
  dR[i] = 180 + 1300 * Math.pow(u, 0.7);
  dHL[i] = 22 + 40 * rnd(i, 73);
  const c = rnd(i, 74);
  dC[i] = c < 0.22 ? 0 : c < 0.5 ? 1 : c < 0.7 ? 2 : 3; // gold-hot, gold, ember, cool
  dS[i] = 1.6 + 2.4 * Math.pow(rnd(i, 75), 2);
}
const DCOL = ['255,226,168', '255,185,56', '226,104,58', '159,180,216'];
/** a debris particle's world position relative to the heavy star (also used for the inflow in 1.4) */
const debrisPos = (i: number, f: number) => {
  const t = f - K.sn;
  const out = 1 - Math.pow(0.5, t / dHL[i]);
  let r = dR[i] * out + 0.08 * t * (dR[i] / 900);
  let th = dTh[i] + 0.0004 * t;
  // 1.4: everything flows back in, spiralling, into a new star
  const p = clamp((f - 3060 - 120 * rnd(i, 76)) / 130);
  if (p > 0) {
    const q = Math.pow(p, 2.2);
    th += 1.6 * q;
    r *= 1 - q;
  }
  return { r, th, p };
};
const drawSupernova = (ctx: CanvasRenderingContext2D, f: number) => {
  if (f < K.sn - 2 || f > 3320) return;
  const cam = s1(f);
  const x0 = cam.x(HX);
  const y0 = cam.y(0);
  const t = f - K.sn;
  // central glow (soft, never a screen flash)
  const ga = 0.6 * rise(f, K.sn - 2, K.sn + 8) * Math.exp(-Math.max(0, t) / 110);
  if (ga > 0.003) {
    const R = (60 + 420 * approach(f, K.sn, 18)) * cam.Z;
    const g = ctx.createRadialGradient(x0, y0, 0, x0, y0, R);
    g.addColorStop(0, `rgba(255,226,168,${ga})`);
    g.addColorStop(0.3, gold(ga * 0.45));
    g.addColorStop(1, gold(0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x0, y0, R, 0, TAU);
    ctx.fill();
  }
  // the shock front
  // the remnant's glowing shell (ember and cool gas), behind the shock
  const na = 0.3 * rise(f, K.sn, K.sn + 12) * (1 - rise(f, K.sn + 60, K.sn + 220));
  if (na > 0.003) {
    const R = (20 + 900 * approach(f, K.sn, 34)) * cam.Z;
    const g = ctx.createRadialGradient(x0, y0, R * 0.45, x0, y0, R);
    g.addColorStop(0, 'rgba(226,104,58,0)');
    g.addColorStop(0.6, `rgba(226,104,58,${na * 0.5})`);
    g.addColorStop(0.9, cool(na));
    g.addColorStop(1, cool(0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x0, y0, R, 0, TAU);
    ctx.fill();
  }
  const sa = 0.55 * rise(f, K.sn, K.sn + 6) * (1 - clamp(t / 150));
  if (sa > 0.003) {
    const R = (20 + 1500 * approach(f, K.sn, 40)) * cam.Z;
    ctx.strokeStyle = gold(sa);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x0, y0, R, 0, TAU);
    ctx.stroke();
    const g = ctx.createRadialGradient(x0, y0, R * 0.85, x0, y0, R);
    g.addColorStop(0, cool(0));
    g.addColorStop(1, cool(sa * 0.25));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x0, y0, R, 0, TAU);
    ctx.fill();
  }
  // debris: streaks while fast, points once slow
  const appear = rise(f, K.sn - 1, K.sn + 8);
  for (let c = 0; c < 4; c++) {
    ctx.strokeStyle = `rgba(${DCOL[c]},1)`;
    ctx.fillStyle = `rgba(${DCOL[c]},1)`;
    for (let i = 0; i < DN; i++) {
      if (dC[i] !== c) continue;
      const a0 = debrisPos(i, f);
      if (a0.p >= 1) continue;
      const fade = (1 - 0.45 * rise(f, 2420, 2800)) * (1 - rise(a0.p, 0.75, 1));
      const a = appear * fade * (0.45 + 0.55 * rnd(i, 77));
      if (a < 0.01) continue;
      const x = x0 + a0.r * Math.cos(a0.th) * cam.Z;
      const y = y0 + a0.r * Math.sin(a0.th) * cam.Z;
      if (x < -30 || x > W + 30 || y < -30 || y > H + 30) continue;
      const a1 = debrisPos(i, f - 2);
      const x1 = x0 + a1.r * Math.cos(a1.th) * cam.Z;
      const y1 = y0 + a1.r * Math.sin(a1.th) * cam.Z;
      ctx.globalAlpha = a;
      const len = Math.hypot(x - x1, y - y1);
      if (len > 3) {
        ctx.lineWidth = dS[i] * 0.9;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.fillRect(x - dS[i] / 2, y - dS[i] / 2, dS[i], dS[i]);
      }
    }
  }
  ctx.globalAlpha = 1;
};

// two outcomes: neutron star and black hole
const outcomePos = (f: number, side: -1 | 1) => {
  const cam = s1(f);
  const d = chain(f, [
    [2430, 0],
    [2520, 270],
  ]);
  return { x: cam.x(HX) + side * d * cam.Z, y: cam.y(0) - 20 * cam.Z, Z: cam.Z };
};
const drawOutcomes = (ctx: CanvasRenderingContext2D, f: number, labs: Lab[]) => {
  if (f < 2420 || f > 2740) return;
  const grow = approach(f, 2432, 8) * (1 - ease.in(clamp((f - 2680) / 50)));
  if (grow < 0.003) return;
  const ns = outcomePos(f, -1);
  const bh = outcomePos(f, 1);
  // neutron star: a tiny bright point with two beams turning (a real rate)
  const r = 6 * grow * ns.Z;
  const th = f * 0.06;
  ctx.strokeStyle = cool(0.5 * grow);
  ctx.lineWidth = 2.5;
  for (const s of [1, -1]) {
    ctx.beginPath();
    ctx.moveTo(ns.x + s * Math.cos(th) * r * 2, ns.y + s * Math.sin(th) * r * 2 * 0.5);
    ctx.lineTo(ns.x + s * Math.cos(th) * 110 * grow, ns.y + s * Math.sin(th) * 110 * grow * 0.5);
    ctx.stroke();
  }
  drawStar(ctx, ns.x, ns.y, r, 40 * grow * ns.Z, grow, INK);
  // black hole: a dark disc with a thin gold ring of light
  const br = 20 * grow * bh.Z;
  const g = ctx.createRadialGradient(bh.x, bh.y, br, bh.x, bh.y, br * 2.6);
  g.addColorStop(0, gold(0.3 * grow));
  g.addColorStop(1, gold(0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(bh.x, bh.y, br * 2.6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = SPACE_DEEP;
  ctx.beginPath();
  ctx.arc(bh.x, bh.y, br, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = gold(0.95 * grow);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(bh.x, bh.y, br * 1.1, 0, TAU);
  ctx.stroke();
  const la = rise(f, 2500, 2520) * (1 - rise(f, 2672, 2690));
  labs.push({ key: 'ns', text: 'neutron star', x: ns.x, y: ns.y + 78, a: la });
  labs.push({ key: 'bh', text: 'black hole', x: bh.x, y: bh.y + 78, a: la });
};

// ---- 1.4: element tokens, then the new star and its planet
const TOK: { e: string; x: number; y: number; at: number }[] = (() => {
  const names = ['C', 'O', 'Ca', 'Fe', 'O', 'C', 'Fe', 'O', 'Ca', 'C', 'O', 'Fe'];
  const gaps = [0, 70, 56, 45, 36, 29, 23, 18, 15, 12, 10, 8];
  const pos: [number, number][] = [
    [-420, -170],
    [380, -210],
    [-300, 190],
    [440, 150],
    [-620, 20],
    [130, -300],
    [620, -40],
    [-120, 270],
    [-560, -300],
    [250, 290],
    [-180, -320],
    [560, 300],
  ];
  let t = 2722;
  return names.map((e, i) => {
    t += gaps[i];
    return { e, x: pos[i][0], y: pos[i][1], at: t };
  });
})();
const drawTokens = (ctx: CanvasRenderingContext2D, f: number, labs: Lab[]) => {
  if (f < 2700 || f > 3240) return;
  const cam = s1(f);
  const x0 = CX;
  const y0 = CY;
  // screen-space around the remnant's centre (the camera there is steady)
  void cam;
  TOK.forEach((tk, i) => {
    const g = approach(f, tk.at, 6);
    if (g < 0.003) return;
    const p = clamp((f - 3060 - 6 * i) / 125);
    const q = Math.pow(p, 2.2);
    const th = Math.atan2(tk.y, tk.x) + 1.6 * q;
    const rr = Math.hypot(tk.x, tk.y) * (1 - q);
    const dx = 16 * Math.sin(f / 40 + i * 2);
    const dy = 16 * Math.cos(f / 47 + i * 3);
    const x = x0 + rr * Math.cos(th) + dx * (1 - q);
    const y = y0 + rr * Math.sin(th) + dy * (1 - q);
    const r = 44 * g * (1 - q);
    const a = Math.min(1, g * 1.2) * (1 - rise(p, 0.7, 1));
    if (r < 0.5 || a < 0.005) return;
    ctx.fillStyle = `rgba(10,18,34,${0.8 * a})`;
    ctx.strokeStyle = ink(0.75 * a);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.stroke();
    labs.push({ key: `t${i}`, text: tk.e, x, y, a: a * (1 - rise(p, 0, 0.25)) * clamp((g - 0.4) / 0.4), s: tk.e.length > 1 ? 0.92 : 1 });
  });
};
const PLANET_R = 120;
const planetAngle = (f: number) => 0.5 + f * 0.011;
const drawPlanet = (ctx: CanvasRenderingContext2D, sx: number, sy: number, scale: number, a: number, f: number, front: boolean) => {
  if (a < 0.003) return;
  const th = planetAngle(f);
  const inFront = Math.sin(th) > 0;
  if (inFront !== front) return;
  const x = sx + Math.cos(th) * PLANET_R * scale;
  const y = sy + Math.sin(th) * PLANET_R * 0.3 * scale;
  const r = Math.max(1.5, 13 * Math.min(1, scale));
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, 0, x, y, r);
  g.addColorStop(0, `rgba(190,208,240,${a})`);
  g.addColorStop(1, `rgba(95,120,165,${a})`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
};
const newStarGrow = (f: number) => approach(f, K.newStar - 6, 9);
const planetIn = (f: number) => approach(f, 3205, 10);
const drawNewStar = (ctx: CanvasRenderingContext2D, f: number) => {
  if (f < K.newStar - 10 || f >= K.galStart) return;
  const cam = s1(f);
  const x = cam.x(HX);
  const y = cam.y(0);
  const g = newStarGrow(f);
  drawPlanet(ctx, x, y, cam.Z, planetIn(f), f, false);
  drawStar(ctx, x, y, 14 * g * cam.Z, 140 * g * cam.Z * breath(f), Math.min(1, g * 1.3), GOLD);
  drawPlanet(ctx, x, y, cam.Z, planetIn(f), f, true);
};

const drawS1 = (ctx: CanvasRenderingContext2D, f: number, labs: Lab[]) => {
  if (f >= K.galStart) return;
  drawCloud(ctx, f);
  drawOldStar(ctx, f);
  if (f >= K.ign - 12 && f < 1460) {
    const g = approach(f, K.ign - 4, 6);
    drawSunS1(ctx, f, 14 * g, 140 * approach(f, K.ign - 8, 12), Math.min(1, g * 1.2));
  }
  drawFusion(ctx, f, labs);
  drawGiant(ctx, f);
  drawHeavyS1(ctx, f);
  drawSupernova(ctx, f);
  drawOutcomes(ctx, f, labs);
  drawTokens(ctx, f, labs);
  drawNewStar(ctx, f);
};

// ================================================================ GAL: the pull-back to the Milky Way (units: light-years)
const AU_LY = 1.58e-5;
const S0 = PLANET_R / AU_LY; // px per ly at the start (the planet's orbit = 120 px)
const S_END = 620 / 50000;
const COSI = 0.42;
const PITCH = Math.tan((13 * PI) / 180);
const armAngle = (r: number) => LN(r / 2500) / PITCH;
const SUN_R = 26000;
const SUN_A = armAngle(SUN_R) + 0.05;
const SUN = [SUN_R * Math.cos(SUN_A), SUN_R * Math.sin(SUN_A)] as const;
const galLnS = (f: number) =>
  chain(f, [
    [3320, LN(S0)],
    [3420, LN(8)],
    [3780, LN(S_END)],
    [4140, LN(S_END) - 0.1],
  ]);
// the disc's turn: the Sun sits a little off the long axis of the tilted disc when the pull-back lands
const galPhi = (f: number) => -SUN_A + 0.3 + 0.00022 * (f - 3780);
const galU = (f: number) => clamp((LN(S0) - galLnS(f)) / (LN(S0) - LN(S_END)));
const ROLL = (() => {
  // turn the view so the Sun sits below and right of the centre at the end of the pull-back
  const ph = galPhi(3780);
  const qx = SUN[0] * Math.cos(ph) - SUN[1] * Math.sin(ph);
  const qy = (SUN[0] * Math.sin(ph) + SUN[1] * Math.cos(ph)) * COSI;
  return (16 * PI) / 180 - Math.atan2(qy, qx);
})();
const galCam = (f: number) => {
  const s = Math.exp(galLnS(f));
  const ph = galPhi(f);
  const cp = Math.cos(ph);
  const sp = Math.sin(ph);
  const u = galU(f);
  // the camera leaves the Sun so that it settles a fixed distance from the frame's centre, the galaxy's centre near it
  const cf = 1 - 0.86 * Math.min(1.2, S_END / s) * rise(u, 0.3, 0.8);
  const cxw = SUN[0] * cf;
  const cyw = SUN[1] * cf;
  const ccx = cxw * cp - cyw * sp;
  const ccy = cxw * sp + cyw * cp;
  const cr = Math.cos(ROLL);
  const sr = Math.sin(ROLL);
  const proj = (x: number, y: number) => {
    const qx = x * cp - y * sp - ccx;
    const qy = (x * sp + y * cp - ccy) * COSI;
    return [CX + (qx * cr - qy * sr) * s, CY + (qx * sr + qy * cr) * s] as const;
  };
  return { s, u, proj };
};
// galaxy points
const GN = 18000;
const gX = new Float32Array(GN);
const gY = new Float32Array(GN);
const gSz = new Float32Array(GN);
const gBucket: number[][] = Array.from({ length: 9 }, () => []);
for (let i = 0; i < GN; i++) {
  let x = 0;
  let y = 0;
  let col = 1;
  const u1 = Math.max(1e-6, rnd(i, 81));
  const u2 = rnd(i, 82);
  const gauss = Math.sqrt(-2 * LN(u1)) * Math.cos(TAU * u2);
  if (i < 3400) {
    const rr = 3600 * Math.abs(gauss) + 300;
    const th = rnd(i, 83) * TAU;
    x = rr * Math.cos(th);
    y = rr * Math.sin(th) * 0.7;
    const b = 0.5;
    [x, y] = [x * Math.cos(b) - y * Math.sin(b), x * Math.sin(b) + y * Math.cos(b)];
    col = 0;
  } else if (i < 15400) {
    const arm = i % 4;
    const rr = 2500 + 47500 * Math.pow(rnd(i, 84), 1.25);
    const th = armAngle(rr) + (arm * PI) / 2 + gauss * (arm < 2 ? 0.2 : 0.3);
    const rj = rr * (1 + 0.06 * (rnd(i, 85) - 0.5));
    x = rj * Math.cos(th);
    y = rj * Math.sin(th);
    col = rnd(i, 86) < 0.6 ? 1 : 2;
  } else {
    const rr = 48000 * Math.sqrt(rnd(i, 87));
    const th = rnd(i, 88) * TAU;
    x = rr * Math.cos(th);
    y = rr * Math.sin(th);
    col = 2;
  }
  gX[i] = x;
  gY[i] = y;
  const rr = Math.hypot(x, y);
  const lvl = Math.min(2, Math.floor(rnd(i, 89) * 3 * (1 - 0.4 * (rr / 50000)) + (col === 0 ? 0.6 : 0)));
  gSz[i] = col === 0 ? 2 : 1.6;
  gBucket[col * 3 + Math.max(0, lvl)].push(i);
}
const GCOL = ['255,214,160', '243,245,248', '159,180,216'];
const GLVL = [0.28, 0.5, 0.8];
// stars near the Sun, log-spread in distance so every scale of the pull-back has neighbours
const LN_ = 1100;
const lX = new Float32Array(LN_);
const lY = new Float32Array(LN_);
for (let i = 0; i < LN_; i++) {
  const d = 3 * Math.pow(10, 4.1 * rnd(i, 91));
  const th = rnd(i, 92) * TAU;
  lX[i] = d * Math.cos(th);
  lY[i] = d * Math.sin(th);
}
const galAlpha = (f: number) => rise(galU(f), 0.38, 0.8) * (1 - rise(f, 4065, 4135));
const sunGal = (f: number) => galCam(f).proj(SUN[0], SUN[1]);
const drawGalaxy = (ctx: CanvasRenderingContext2D, f: number, labs: Lab[]) => {
  if (f < K.galStart || f > 4140) return;
  const cam = galCam(f);
  const ga = galAlpha(f);
  const [sx, sy] = sunGal(f);
  const [gx0, gy0] = cam.proj(0, 0);
  if (ga > 0.003) {
    // the bulge's warm glow
    const R = 7000 * cam.s;
    const g = ctx.createRadialGradient(gx0, gy0, 0, gx0, gy0, R);
    g.addColorStop(0, `rgba(255,214,160,${0.35 * ga})`);
    g.addColorStop(0.4, `rgba(255,185,56,${0.08 * ga})`);
    g.addColorStop(1, 'rgba(255,185,56,0)');
    ctx.fillStyle = g;
    ctx.save();
    ctx.translate(gx0, gy0);
    ctx.scale(1, 0.75);
    ctx.translate(-gx0, -gy0);
    ctx.beginPath();
    ctx.arc(gx0, gy0, R, 0, TAU);
    ctx.fill();
    ctx.restore();
    for (let b = 0; b < 9; b++) {
      const idx = gBucket[b];
      ctx.fillStyle = `rgba(${GCOL[Math.floor(b / 3)]},${GLVL[b % 3] * ga})`;
      for (let j = 0; j < idx.length; j++) {
        const i = idx[j];
        const [x, y] = cam.proj(gX[i], gY[i]);
        if (x < 0 || x > W || y < 0 || y > H) continue;
        ctx.fillRect(x, y, gSz[i], gSz[i]);
      }
    }
  }
  // neighbours of the Sun
  const la = 1 - rise(cam.u, 0.86, 1);
  if (la > 0.003) {
    for (let i = 0; i < LN_; i++) {
      const [x, y] = cam.proj(SUN[0] + lX[i], SUN[1] + lY[i]);
      if (x < 0 || x > W || y < 0 || y > H) continue;
      const d = Math.hypot(x - sx, y - sy);
      if (d < 8) continue;
      const a = la * 0.95 * rise(d, 10, 50) * (0.5 + 0.5 * rnd(i, 93));
      const sz = 1.8 + 1.4 * rnd(i, 94);
      ctx.fillStyle = rnd(i, 95) < 0.15 ? `rgba(255,214,160,${a})` : ink(a);
      ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
    }
  }
  // the Sun and its planet, shrinking to a point inside a gold marker ring
  const k = cam.s / S0;
  const pa = rise(k, 0.08, 0.5);
  drawPlanet(ctx, sx, sy, k, pa, f, false);
  const shrink = 1 - ss(cam.u / 0.55);
  const core = 3.5 + 10.5 * shrink;
  const glow = 26 + 114 * shrink;
  if (f < 4068) drawStar(ctx, sx, sy, core, glow * breath(f), 1, GOLD);
  drawPlanet(ctx, sx, sy, k, pa, f, true);
  const ma = rise(f, K.galStart + 10, K.galStart + 40) * (1 - rise(f, 4068, 4110));
  if (ma > 0.003) {
    ctx.strokeStyle = gold(0.9 * ma);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, 46, 0, TAU);
    ctx.stroke();
  }
  void labs;
};

// ================================================================ the line: Sun -> centre, then the ruler of light
const RL = 380; // ruler ends (world x; the screen adds rulerShift)
const RR = 1740;
const rulerShift = (f: number) =>
  chain(f, [
    [K.odoStart, 0],
    [K.odoEnd, -180],
    [4700, -200],
  ]);
const finCX = (f: number) =>
  chain(f, [
    [4700, 180],
    [4790, 0],
    [4910, -30],
    [5010, 900],
    [5125, 870],
    [5300, 240],
    [5399, 200],
  ]);
const finCY = (f: number) =>
  chain(f, [
    [4910, 0],
    [5010, -560],
    [5125, -590],
    [5300, -1215],
    [5399, -1250],
  ]);
const finZ = (f: number) =>
  f >= END
    ? 1
    : Math.exp(
        chain(f, [
          [4700, 0],
          [4790, 0.02],
          [4910, 0.07],
          [5010, LN(0.38)],
          [5125, LN(0.4)],
          [5300, LN(0.92)],
          [5399, 0],
        ]),
      );
const fin = (f: number) => {
  const z = finZ(f);
  const cx = finCX(f);
  const cy = finCY(f);
  return { z, x: (wx: number) => CX + (wx - cx) * z, y: (wy: number) => CY + (wy - cy) * z };
};
const SUN_W = -600; // 1.7 world: Sun, Earth, Andromeda, the heavy star
const EARTH_W = 540;
const AND = { x: 2200, y: -1250, r: 400 };
const HEAVY_W = { x: 200, y: -1250 };

const lineEnds = (f: number) => {
  // returns the two ends on screen and the morph to the ruler
  const m = ease.inOut(clamp((f - 4068) / 82));
  let ax = 0;
  let ay = 0;
  let bx = 0;
  let by = 0;
  if (f < 4150) {
    const cam = galCam(Math.min(f, 4140));
    const [sx, sy] = cam.proj(SUN[0], SUN[1]);
    const [gx, gy] = cam.proj(0, 0);
    ax = lerp(sx, RL, m);
    ay = lerp(sy, CY, m);
    bx = lerp(gx, RR, m);
    by = lerp(gy, CY, m);
  } else {
    const sh = f < 4700 ? rulerShift(f) : rulerShift(4700);
    ax = RL + sh;
    bx = RR + sh;
    ay = CY;
    by = CY;
  }
  return { ax, ay, bx, by, m };
};
const pulseX = (f: number) => RL + ((RR - RL) * (f - K.odoStart)) / (K.odoEnd - K.odoStart);
const drawLine = (ctx: CanvasRenderingContext2D, f: number, labs: Lab[]) => {
  if (f < 3820 || f > 4760) return;
  const { ax, ay, bx, by, m } = lineEnds(f);
  const draw = ease.inOut(clamp((f - 3830) / 70));
  const out = 1 - rise(f, 4690, 4745);
  // the line itself (dashed while it is a distance in the galaxy, solid once it is the ruler)
  ctx.save();
  ctx.strokeStyle = ink(0.6 * out);
  ctx.lineWidth = 2.5;
  ctx.setLineDash(m < 0.5 ? [10, 10] : []);
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(lerp(ax, bx, draw), lerp(ay, by, draw));
  ctx.stroke();
  ctx.restore();
  if (f < 4080) {
    // the centre of the galaxy: a small ring
    const ca = rise(f, 3880, 3900) * (1 - rise(f, 4062, 4078));
    ctx.strokeStyle = ink(0.6 * ca);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx, by, 12, 0, TAU);
    ctx.stroke();
    const la = rise(f, 3870, 3892) * (1 - rise(f, 4062, 4076));
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    const nx = -(by - ay);
    const ny = bx - ax;
    const nl = Math.hypot(nx, ny) || 1;
    const sgn = ny / nl > 0 ? -1 : 1; // place the label below the line
    labs.push({ key: 'ly', text: '26,000 light-years', x: mx - (sgn * nx * 66) / nl - 70, y: my - (sgn * ny * 66) / nl, a: la });
  }
  if (f >= 4068) {
    // ticks: the year in months
    const ta = rise(f, 4110, 4140) * out;
    const sh = ax - RL;
    ctx.strokeStyle = ink(0.55 * ta);
    ctx.lineWidth = 2;
    for (let j = 0; j <= 12; j++) {
      const x = RL + sh + ((RR - RL) * j) / 12;
      const h = j === 0 || j === 12 ? 26 : 11;
      ctx.beginPath();
      ctx.moveTo(x, CY - h);
      ctx.lineTo(x, CY + h);
      ctx.stroke();
    }
    // the pulse of light (constant speed) and the path it has lit
    if (f >= K.odoStart - 10) {
      const px = pulseX(Math.max(f, K.odoStart));
      const lit = Math.min(px, RR);
      const pa = rise(f, K.odoStart - 10, K.odoStart) * out;
      ctx.strokeStyle = gold(0.9 * pa);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(RL + sh, CY);
      ctx.lineTo(lit + sh, CY);
      ctx.stroke();
      const headA = pa * (1 - rise(px, RR + 20, RR + 180));
      drawStar(ctx, px + sh, CY, 7, 46, headA, GOLD);
    }
    // the source: the Sun at the ruler's start
    drawStar(ctx, ax, ay, lerp(3.5, 6, m), lerp(26, 40, m) * breath(f), out, GOLD);
    const la = rise(f, 4512, 4535) * (1 - rise(f, 4690, 4705));
    labs.push({ key: 'km', text: '9.5 trillion km', x: (RL + RR) / 2 + sh, y: CY + 82, a: la });
  }
};

// ================================================================ FIN: Sun -> Earth, Andromeda, the heavy star
const AN = 1600;
const aX = new Float32Array(AN);
const aY = new Float32Array(AN);
const aC = new Uint8Array(AN);
for (let i = 0; i < AN; i++) {
  const u = rnd(i, 101);
  if (i < 300) {
    const rr = 0.18 * Math.sqrt(u);
    const th = rnd(i, 102) * TAU;
    aX[i] = rr * Math.cos(th);
    aY[i] = rr * Math.sin(th);
    aC[i] = 0;
  } else {
    const arm = i % 2;
    const rr = 0.12 + 0.88 * Math.pow(u, 0.9);
    const th = LN(rr / 0.12) / 0.35 + arm * PI + 0.35 * (rnd(i, 103) - 0.5);
    aX[i] = rr * Math.cos(th);
    aY[i] = rr * Math.sin(th);
    aC[i] = rnd(i, 104) < 0.6 ? 1 : 2;
  }
}
const drawFinal = (ctx: CanvasRenderingContext2D, f: number, labs: Lab[]) => {
  if (f < 4690) return;
  const c = fin(f);
  const z = c.z;
  // the Sun (grown from the ruler's source point)
  const sg = ease.inOut(clamp((f - 4700) / 80));
  const sx = c.x(SUN_W);
  const sy = c.y(0);
  drawStar(ctx, sx, sy, lerp(6, 14, sg) * z, lerp(40, 140, sg) * z * breath(f), rise(f, 4690, 4745), GOLD);
  // Earth
  const eg = approach(f, 4725, 8);
  const ex = c.x(EARTH_W);
  const ey = c.y(0);
  const er = Math.max(3, 20 * z) * eg;
  if (er > 0.3) {
    const g = ctx.createRadialGradient(ex - er * 0.5, ey - er * 0.2, 0, ex, ey, er);
    g.addColorStop(0, 'rgba(200,216,244,1)');
    g.addColorStop(0.6, 'rgba(120,145,190,1)');
    g.addColorStop(1, 'rgba(60,80,120,1)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, TAU);
    ctx.fill();
  }
  // sunlight to Earth: a pulse at constant speed
  // light keeps coming: later pulses on the same path, at the same speed
  for (let n = 1; n < 4; n++) {
    const t0 = 4765 + n * 45;
    if (f < t0 || f > t0 + 90) continue;
    const pa = rise(f, t0, t0 + 6) * (1 - rise(f, t0 + 80, t0 + 90)) * (1 - rise(f, 4915, 4945));
    drawStar(ctx, lerp(sx + 14 * z, ex - er - 2, (f - t0) / 90), sy, 5, 30, 0.8 * pa, GOLD);
  }
  if (f >= 4760 && f < 4960) {
    const p = clamp((f - 4765) / 90);
    const a = rise(f, 4760, 4768) * (1 - rise(f, 4915, 4945));
    const x0 = sx + 14 * z;
    const x1 = ex - er - 2;
    const hx = lerp(x0, x1, p);
    ctx.strokeStyle = gold(0.8 * a);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0, sy);
    ctx.lineTo(hx, sy);
    ctx.stroke();
    drawStar(ctx, hx, sy, 6, 38, a * (1 - rise(p, 0.97, 1) * 0.6), GOLD);
    const la = rise(f, 4850, 4870) * (1 - rise(f, 4912, 4926));
    labs.push({ key: 'min', text: '8 min 20 s', x: (x0 + x1) / 2, y: sy - 62, a: la });
  }
  // Andromeda: a small far spiral
  const ax = c.x(AND.x);
  const ay = c.y(AND.y);
  const ar = AND.r * z;
  if (ctx !== NULL_CTX && ax + ar > 0 && ax - ar < W && ay + ar > 0 && ay - ar < H) {
    const rot = -0.6 + f * 0.0006;
    const cr = Math.cos(rot);
    const sr = Math.sin(rot);
    const tilt = 0.4;
    const tl = -0.5;
    const ct = Math.cos(tl);
    const st = Math.sin(tl);
    const g = ctx.createRadialGradient(ax, ay, 0, ax, ay, ar * 0.45);
    g.addColorStop(0, 'rgba(255,214,160,0.45)');
    g.addColorStop(1, 'rgba(255,214,160,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ax, ay, ar * 0.45, 0, TAU);
    ctx.fill();
    for (let i = 0; i < AN; i++) {
      const x = aX[i] * cr - aY[i] * sr;
      const y = (aX[i] * sr + aY[i] * cr) * tilt;
      const px = ax + (x * ct - y * st) * ar;
      const py = ay + (x * st + y * ct) * ar;
      const a = aC[i] === 0 ? 0.7 : 0.35 + 0.3 * rnd(i, 105);
      ctx.fillStyle = aC[i] === 0 ? `rgba(255,214,160,${a})` : aC[i] === 1 ? ink(a) : cool(a);
      ctx.fillRect(px, py, 1.6, 1.6);
    }
  }
  // Andromeda's light toward Earth
  const lineA = rise(f, 4990, 5040) * (1 - rise(f, 5112, 5140));
  if (lineA > 0.003) {
    const x0 = ax;
    const y0 = ay;
    const dx = ex - x0;
    const dy = ey - y0;
    const L = Math.hypot(dx, dy);
    const r0 = ar * 0.5;
    const r1 = er + 6;
    const draw = ease.inOut(clamp((f - 4990) / 50));
    ctx.save();
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = ink(0.45 * lineA);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0 + (dx / L) * r0, y0 + (dy / L) * r0);
    ctx.lineTo(x0 + (dx / L) * lerp(r0, L - r1, draw), y0 + (dy / L) * lerp(r0, L - r1, draw));
    ctx.stroke();
    ctx.restore();
    // its light, still on the way (slow, constant)
    const p = clamp((f - 5000) / 900);
    const d = lerp(r0, L - r1, p);
    drawStar(ctx, x0 + (dx / L) * d, y0 + (dy / L) * d, 5, 30, lineA * rise(f, 5000, 5012), GOLD);
    const mx = x0 + dx * 0.5;
    const my = y0 + dy * 0.5;
    labs.push({ key: 'and', text: '2.5 million years', x: mx + (-dy / L) * -70 + 40, y: my + (dx / L) * -70, a: rise(f, 5020, 5042) * (1 - rise(f, 5106, 5120)) });
  }
  // the heavy blue-white star: one star among many, then the subject
  const hx = c.x(HEAVY_W.x);
  const hy = c.y(HEAVY_W.y);
  drawStar(ctx, hx, hy, HANDOFF.heavy.core * z, HANDOFF.heavy.glow * z * breath(f, 1), 1, INK);
};

// ================================================================ captions (BEATS.md, chapter 1, verbatim)
const LINES = [
  cap(0.3, 3.1, 'It began as a cold cloud'),
  cap(3.5, 5.8, 'of gas and dust'),
  cap(6.2, 8.6, 'Gravity pulls it in'),
  cap(9.0, 11.8, 'The core gets hotter and denser'),
  cap(12.2, 15.0, 'until it starts to fuse hydrogen'),
  cap(15.4, 17.9, 'Hydrogen fuses into helium'),
  cap(18.3, 21.2, 'and the energy escapes as light', ['light']),
  cap(21.6, 24.8, "The Sun's core: about 15 million °C"),
  cap(25.0, 28.4, 'The Sun will shine for billions of years'),
  cap(28.8, 31.6, 'then swell into a red giant'),
  cap(32.0, 34.8, 'and shrink to a white dwarf'),
  cap(35.2, 37.8, 'Heavier stars end violently'),
  cap(38.2, 40.6, 'in a supernova'),
  cap(41.0, 44.6, 'leaving a neutron star or a black hole'),
  cap(45.0, 47.6, 'Stars forge the elements'),
  cap(48.0, 50.6, 'carbon, oxygen, calcium, iron'),
  cap(51.0, 54.6, 'The atoms in you were made in stars'),
  cap(55.2, 57.6, 'Our Sun is one star'),
  cap(58.0, 60.8, 'among 100 to 400 billion'),
  cap(61.2, 63.6, 'in the Milky Way'),
  cap(64.0, 67.8, '26,000 light-years from the centre'),
  cap(68.6, 71.2, 'A light-year is a distance', ['light-year']),
  cap(71.6, 74.8, 'how far light travels in a year', ['light']),
  cap(75.2, 78.4, 'about 9.5 trillion kilometres'),
  cap(79.0, 81.84, 'Sunlight takes 8 minutes to reach us', ['Sunlight']),
  cap(82.2, 85.2, "Andromeda's light: 2.5 million years", ['light']),
  cap(85.6, 89.0, 'Looking out is looking back in time'),
];

// ================================================================ the frame
const skyAlpha = (f: number) => {
  // dimmer inside the Sun's core, and while the galaxy fills the view
  const inside = f > 900 && f < 1700 ? clamp((s1Zoom(f) - 3) / 9) : 0;
  const galaxy = f > K.galStart && f < 4200 ? galAlpha(f) : 0;
  return 1 - 0.7 * inside - 0.45 * galaxy;
};

export const ChStars: React.FC = () => {
  const f = useCurrentFrame();
  const ref = React.useRef<HTMLCanvasElement>(null);
  const labs: Lab[] = [];
  // pass 1 (render): labels are computed by drawing into a throwaway list; the canvas is drawn in the layout effect
  const draw = (ctx: CanvasRenderingContext2D | null, out: Lab[]) => {
    const c = ctx ?? NULL_CTX;
    if (ctx) {
      ctx.fillStyle = SPACE;
      ctx.fillRect(0, 0, W, H);
      drawStars(ctx, { zoom: skyZoom(f), rot: skyRot(f), alpha: skyAlpha(f), f: START + f });
    }
    if (ctx) {
      drawS1(c, f, out);
      drawGalaxy(c, f, out);
    } else {
      drawFusion(c, f, out);
      drawOutcomes(c, f, out);
      drawTokens(c, f, out);
    }
    drawLine(c, f, out);
    drawFinal(c, f, out);
  };
  draw(null, labs);
  React.useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    draw(ctx, []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f]);
  const odoA = rise(f, K.odoStart - 30, K.odoStart) * (1 - rise(f, 4690, 4710));
  return (
    <AbsoluteFill>
      <canvas ref={ref} width={W} height={H} />
      {labs
        .filter((l) => l.a > 0.004)
        .map((l) => (
          <div
            key={l.key}
            style={{
              ...LABEL,
              position: 'absolute',
              left: 0,
              top: 0,
              opacity: Math.min(1, l.a),
              transform: `translate(${l.x}px, ${l.y}px) translate(-50%, -50%) scale(${l.s ?? 1})`,
              ...l.style,
            }}
          >
            {l.text}
          </div>
        ))}
      {odoA > 0.004 && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            opacity: odoA,
            transform: `translate(${CX}px, ${CY - 150}px) translate(-50%, -50%)`,
          }}
        >
          <Odometer value={365} from={0} start={K.odoStart} dur={K.odoEnd - K.odoStart} curve={ease.linear} suffix={"\u00A0days"} sep="" style={{ ...FIGURE, fontSize: 56 }} />
        </div>
      )}
      <Captions lines={LINES} />
    </AbsoluteFill>
  );
};

// A context that draws nothing: lets the label pass run the same code as the canvas pass.
const NULL_CTX: CanvasRenderingContext2D = new Proxy({} as CanvasRenderingContext2D, {
  get: (_t, p) => {
    if (p === 'createRadialGradient' || p === 'createLinearGradient') return () => ({ addColorStop: () => undefined });
    return () => undefined;
  },
  set: () => true,
});

// silence unused imports kept for reference to the world palette
void COOL;
void EMBER;
void GOLD_HOT;
