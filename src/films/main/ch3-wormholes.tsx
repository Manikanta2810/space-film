// Chapter 3: wormholes and the fifth dimension. Film 12600-17099 (local 0-4499), 75 s at 60 fps.
// One canvas, one 3D camera (orbit about a target, perspective), drawn per frame. Everything is a wireframe on the
// shared sky. Joins: receives HANDOFF.ring at local 0 (the ring is the rim of a mouth lying in space, seen from above),
// hands HANDOFF.lone at local 4499 (the tesseract shrinks into the lone gold star).
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { accel, approach, at, chain, clamp, ease, mix, settle } from '../../kit';
import { Captions, cap } from './caption';
import { COOL, CX, CY, drawRing, drawStar, drawStars, GOLD, H, HANDOFF, INK, INK_DIM, LABEL, rnd, W } from './world';

const START = 12600; // global frame of local 0
const END = 4499;
const D = Math.PI / 180;
const F = 1300; // focal length, px

// ---------------------------------------------------------------- captions (BEATS.md, verbatim)
const LINES = [
  cap(0.4, 3.2, 'What if space could fold?'),
  cap(3.6, 6.4, 'Picture space as a sheet'),
  cap(6.8, 9.4, 'Two places, far apart'),
  cap(9.8, 12.6, 'Fold it, and they nearly touch'),
  cap(13.0, 16.2, 'A tunnel could join them'),
  cap(17.4, 19.8, 'This is a wormhole'),
  cap(20.2, 23.6, 'Einstein and Rosen found it in 1935'),
  cap(24.0, 26.6, 'in the maths of gravity'),
  cap(27.0, 30.0, 'None has ever been observed'),
  cap(30.4, 33.6, 'It would collapse in an instant'),
  cap(34.0, 38.2, 'unless something exotic held it open'),
  cap(39.4, 42.2, 'Interstellar goes one step further'),
  cap(42.6, 45.6, 'a fifth dimension beyond our four'),
  cap(46.0, 49.2, 'Three of space, one of time'),
  cap(49.6, 52.6, 'A tesseract is a 4D cube'),
  cap(53.0, 56.2, 'seen here as its 3D shadow'),
  cap(56.6, 60.0, 'In the film, time becomes a place'),
  cap(60.4, 63.4, 'This part is science fiction'),
  cap(63.8, 67.2, 'Extra dimensions are only theory'),
  cap(67.6, 71.6, 'None has ever been detected'),
];

// ---------------------------------------------------------------- key moments (local frames)
export const CH3 = {
  pullBack: 240, // the mouth's push ends, the camera pulls back and tilts onto the sheet
  bAppears: 420,
  lightStart: 470, // light takes the long way (constant speed)
  lightEnd: 590,
  fold: 610, // the sheet starts to fold
  foldShut: 790, // the two places nearly touch
  tunnel: 800,
  tunnelMeets: 890, // the tunnel connects
  shortcut: 905, // light takes the shortcut
  funnel: 1000, // the tunnel opens into the embedding diagram
  pinch: 1850, // the throat starts to pinch (accelerating)
  pinchShut: 1900,
  exotic: 2045, // the cool ring appears and props the throat open
  pullOut: 2340, // out to our world as a cube
  arrows: 2560, // time arrow, then the fifth direction
  fifth: 2640,
  labels: 2770,
  extrude: 2990, // the cube extrudes into the tesseract
  turn: 3110, // the tesseract starts to turn in xw and zw
  slices: 3390, // time laid out as slices
  gather: 3640, // the slices slide back into the tesseract
  shrink: 4300, // the tesseract shrinks into the lone star
} as const;

// ---------------------------------------------------------------- geometry
type V3 = [number, number, number];
const R = 70; // fold radius: the gap between the folded layers is 2R
const UB = 520; // point B on the flat sheet
const UA = -(UB - Math.PI * R); // point A, chosen so B lands directly above A when folded
const XA = UA; // x of A (and of the throat)
const YM = R; // the throat's height (between the layers)
const C: V3 = [XA, YM, 0];
const U0 = -620;
const U1 = 840;
const V0 = 300;

const sheetPos = (u: number, v: number, th: number): V3 => {
  if (th < 1e-5 || u <= 0) return [u, 0, v];
  const s = R * th;
  if (u <= s) {
    const a = u / R;
    return [R * Math.sin(a), R * (1 - Math.cos(a)), v];
  }
  return [R * Math.sin(th) + (u - s) * Math.cos(th), R * (1 - Math.cos(th)) + (u - s) * Math.sin(th), v];
};

// ---------------------------------------------------------------- camera
type Cam = { T: V3; d: number; el: number; az: number; ox: number; oy: number };
type P2 = { x: number; y: number; z: number };
const makeProj = (c: Cam) => {
  const ce = Math.cos(c.el);
  const P: V3 = [c.T[0] + c.d * ce * Math.sin(c.az), c.T[1] + c.d * Math.sin(c.el), c.T[2] + c.d * ce * Math.cos(c.az)];
  let fx = c.T[0] - P[0];
  let fy = c.T[1] - P[1];
  let fz = c.T[2] - P[2];
  const fl = Math.hypot(fx, fy, fz);
  fx /= fl;
  fy /= fl;
  fz /= fl;
  // right = fwd x up(0,1,0)
  let rx = -fz;
  let rz = fx;
  const rl = Math.hypot(rx, rz);
  rx /= rl;
  rz /= rl;
  // up' = right x fwd
  const ux = -rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy;
  const cx = CX + c.ox;
  const cy = CY + c.oy;
  return (p: V3): P2 => {
    const vx = p[0] - P[0];
    const vy = p[1] - P[1];
    const vz = p[2] - P[2];
    const z = vx * fx + vy * fy + vz * fz;
    const xc = vx * rx + vz * rz;
    const yc = vx * ux + vy * uy + vz * uz;
    const zz = Math.max(1, z);
    return { x: cx + (F * xc) / zz, y: cy - (F * yc) / zz, z };
  };
};

const K = CH3;
const camAt = (f: number): Cam => {
  const d0 = (F * 60) / HANDOFF.ring.ring; // the mouth (radius 60) seen from above at exactly the ring's size
  let logd: number;
  if (f < K.pullBack) {
    const t = f / K.pullBack;
    logd = Math.log(d0) - 0.126 * (1 - (1 - t) * (1 - t)); // already pushing in at frame 0, at ch2's END_PUSH (0.00105 a frame)
  } else {
    logd = chain(f, [
      [K.pullBack, Math.log(d0) - 0.126],
      [540, Math.log(1280)],
      [K.fold, Math.log(1300)],
      [700, Math.log(1700)],
      [860, Math.log(1120)],
      [1000, Math.log(1080)],
      [1220, Math.log(1600)],
      [2300, Math.log(1420)],
      [2560, Math.log(2950)],
      [2980, Math.log(2850)],
      [3140, Math.log(2550)],
      [3380, Math.log(2450)],
      [3520, Math.log(2350)],
      [3640, Math.log(2400)],
      [3800, Math.log(2400)],
      [4300, Math.log(2250)],
      [END, Math.log(2200)],
    ]);
  }
  const tx = chain(f, [
    [0, XA],
    [K.pullBack, XA],
    [540, (UA + UB) / 2],
    [K.fold, (UA + UB) / 2],
    [860, -270],
    [1000, -280],
    [1220, XA],
    [3390, XA],
    [3540, XA + 760],
    [K.gather, XA + 780],
    [3800, XA],
  ]);
  const ty = chain(f, [
    [K.fold, 0],
    [860, YM],
  ]);
  const el = chain(f, [
    [0, 89.9],
    [K.pullBack, 89.9],
    [540, 30],
    [K.fold, 28],
    [860, 12],
    [1220, 17],
    [2300, 14],
    [2560, 22],
    [2980, 20],
    [3380, 18],
    [3540, 9],
    [K.gather, 10],
    [3800, 18],
    [END, 16],
  ]);
  const az = chain(f, [
    [0, 0],
    [K.pullBack, 0],
    [540, -6],
    [K.fold, -8],
    [860, -38],
    [1220, -24],
    [2300, -10],
    [2560, -30],
    [2980, -36],
    [3380, -40],
    [3540, 52],
    [K.gather, 56],
    [3800, -18],
    [END, -34],
  ]);
  const ox = chain(f, [
    [2560, 0],
    [2660, -380],
    [2940, -400],
    [3080, 0],
  ]);
  const oy = chain(f, [
    [2560, 0],
    [2660, 30],
    [2940, 30],
    [3080, 0],
  ]);
  return { T: [tx, ty, 0], d: Math.exp(logd), el: el * D, az: az * D, ox, oy };
};

// ---------------------------------------------------------------- batched lines with per-segment alpha
class Batch {
  b = new Map<number, number[]>();
  add(a: P2, c: P2, alpha: number) {
    const k = Math.round(clamp(alpha) * 24);
    if (k <= 0 || a.z < 30 || c.z < 30) return;
    let arr = this.b.get(k);
    if (!arr) this.b.set(k, (arr = []));
    arr.push(a.x, a.y, c.x, c.y);
  }
  flush(ctx: CanvasRenderingContext2D, rgb: string, width: number) {
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    this.b.forEach((arr, k) => {
      ctx.strokeStyle = `rgba(${rgb},${k / 24})`;
      ctx.beginPath();
      for (let i = 0; i < arr.length; i += 4) {
        ctx.moveTo(arr[i], arr[i + 1]);
        ctx.lineTo(arr[i + 2], arr[i + 3]);
      }
      ctx.stroke();
    });
    this.b.clear();
  }
}
const INK_RGB = '243,245,248';
const GOLD_RGB = '255,185,56';
const COOL_RGB = '159,180,216';

// depth cue: near lines full, far lines dimmer
const depthA = (z: number, d: number, r: number) => clamp(0.3 + 0.7 * ((d + r - z) / (2 * r)));

// ---------------------------------------------------------------- the wormhole (surface of revolution)
type Worm = { b: number; k: number; Hh: number; rmax: number; grow: number; spin: number; split: number; a: number; up: number };
const gOf = (rho: number, w: Worm) => Math.sqrt(Math.max(0, 1 - Math.exp(-Math.max(0, rho - w.b) / w.k)));
const wormAt = (f: number): Worm => {
  const b0 = chain(f, [
    [K.tunnel, 30],
    [K.funnel, 30],
    [1240, 72],
    [K.pullOut, 72],
    [2540, 44],
  ]);
  // pinch: the throat closes, accelerating; then the exotic ring props it open again
  const shut = accel(f, K.pinch, K.pinchShut - K.pinch, 1.07);
  const open = settle(f, K.exotic + 12, 16);
  const b = mix(open, mix(shut, b0, 0.6), b0);
  const split = 34 * approach(f, K.pinchShut, 7) * (1 - open);
  return {
    b,
    k: chain(f, [
      [K.funnel, 25],
      [1240, 120],
      [K.pullOut, 120],
      [2540, 70],
    ]),
    Hh: chain(f, [
      [K.funnel, R],
      [1240, 160],
      [K.pullOut, 160],
      [2540, 130],
    ]),
    rmax: chain(f, [
      [K.funnel, 100],
      [1240, 450],
      [K.pullOut, 450],
      [2540, 260],
    ]),
    grow: at(f, K.tunnel, K.tunnelMeets - K.tunnel, ease.inOut),
    spin: f * 0.0042, // a slow steady turn
    split,
    a: at(f, K.tunnel, 20, ease.linear) * (1 - at(f, 2560, 120, ease.inOut)),
    up: 0,
  };
};
const wormPt = (rho: number, phi: number, side: number, w: Worm): V3 => [
  C[0] + rho * Math.cos(phi),
  YM + side * (w.Hh * gOf(rho, w) + w.split),
  C[2] + rho * Math.sin(phi),
];

// ---------------------------------------------------------------- the tesseract
const TV: number[][] = [];
for (let i = 0; i < 16; i++) TV.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
const TE: [number, number, number][] = [];
for (let i = 0; i < 16; i++) for (let bit = 0; bit < 4; bit++) {
  const j = i ^ (1 << bit);
  if (i < j) TE.push([i, j, bit]);
}
const CUBE_S = 380; // half side of our world's cube
const DW = 3;

// ---------------------------------------------------------------- drawing
type Label = { text: string; x: number; y: number; a: number; align: 'l' | 'c' | 'r'; color?: string };

const drawScene = (ctx: CanvasRenderingContext2D, f: number, labels: Label[]) => {
  const g = START + f;
  const cam = camAt(f);
  const pr = makeProj(cam);

  // the shared sky: zoom 1 and rot 0 at both boundary frames
  const skyZoom = chain(f, [
    [0, 1],
    [K.pullBack, 1.05],
    [560, 0.9],
    [K.pullOut, 0.88],
    [2600, 0.8],
    [3700, 0.84],
    [4200, 0.88],
    [END, 1],
  ]);
  const skyRot = 0.03 * Math.sin((Math.PI * Math.min(f, END)) / END);
  drawStars(ctx, { zoom: skyZoom, rot: f >= END ? 0 : skyRot, f: g });

  // ---- 3.1 the sheet (grid in perspective, folding)
  const th = chain(f, [
    [K.fold, 0],
    [700, 1.2],
    [K.foldShut, Math.PI],
  ]);
  const sheetA = at(f, K.pullBack + 40, 140, ease.inOut) * (1 - at(f, K.funnel, 160, ease.inOut));
  if (sheetA > 0.003) {
    const reveal = mix(at(f, K.pullBack + 30, 260, ease.inOut), 0, 1700); // grows out from A
    const bt = new Batch();
    const vis = (u: number, v: number) => {
      const r = Math.hypot(u - UA, v);
      const edge = clamp((U1 - u) / 140) * clamp((u - U0) / 140) * clamp((V0 - Math.abs(v)) / 120);
      return sheetA * clamp((reveal - r) / 220) * (0.25 + 0.75 * edge);
    };
    const step = 20;
    for (let v = -V0; v <= V0 + 0.1; v += 40) {
      let prev = pr(sheetPos(U0, v, th));
      for (let u = U0 + step; u <= U1 + 0.1; u += step) {
        const cur = pr(sheetPos(u, v, th));
        bt.add(prev, cur, 0.42 * vis(u - step / 2, v) * depthA((prev.z + cur.z) / 2, cam.d, 900));
        prev = cur;
      }
    }
    for (let u = U0; u <= U1 + 0.1; u += 40) {
      let prev = pr(sheetPos(u, -V0, th));
      for (let v = -V0 + step; v <= V0 + 0.1; v += step) {
        const cur = pr(sheetPos(u, v, th));
        bt.add(prev, cur, 0.42 * vis(u, v - step / 2) * depthA((prev.z + cur.z) / 2, cam.d, 900));
        prev = cur;
      }
    }
    bt.flush(ctx, INK_RGB, 1.6);
  }

  // ---- the mouth: the photon ring becomes the rim of a mouth with another sky inside
  const rho = chain(f, [
    [0, 60],
    [K.pullBack + 60, 60],
    [470, 0],
  ]);
  if (rho > 0.4) {
    const c0 = pr([XA, 0, 0]);
    const p1 = pr([XA + rho, 0, 0]);
    const p2 = pr([XA, 0, rho]);
    const s = 1 / HANDOFF.ring.ring;
    ctx.save();
    ctx.transform((p1.x - c0.x) * s, (p1.y - c0.y) * s, (p2.x - c0.x) * s, (p2.y - c0.y) * s, c0.x, c0.y);
    const ringA = clamp(rho / 6);
    drawRing(ctx, 0, 0, HANDOFF.ring.shadow, HANDOFF.ring.ring, HANDOFF.ring.width, ringA);
    // the other sky (seed 2), lensed: stars crowd toward the rim
    const inA = at(f, 20, 110, ease.inOut) * ringA;
    if (inA > 0.003) {
      ctx.beginPath();
      ctx.arc(0, 0, HANDOFF.ring.shadow - 1, 0, Math.PI * 2);
      ctx.clip();
      const sh = HANDOFF.ring.shadow;
      const spinIn = f * 0.0016;
      for (let i = 0; i < 420; i++) {
        const r0 = Math.sqrt(rnd(i, 2));
        const a0 = rnd(i + 5000, 2) * Math.PI * 2 + spinIn * (1 - 0.6 * r0);
        const rr = sh * Math.pow(r0, 0.55);
        const m = Math.pow(rnd(i + 9000, 2), 3.2);
        const tw = 0.82 + 0.18 * Math.sin(g / (40 + 60 * rnd(i + 3000, 2)) + i);
        const al = (0.25 + 0.75 * m) * tw * inA;
        const hue = rnd(i + 7000, 2);
        ctx.fillStyle = hue > 0.8 ? `rgba(255,214,160,${al})` : hue < 0.3 ? `rgba(190,208,255,${al})` : `rgba(243,245,248,${al})`;
        // stretched along the rim (lensing): an ellipse tangent to the circle
        const x = rr * Math.cos(a0);
        const y = rr * Math.sin(a0);
        const rad = 0.7 + 1.6 * m;
        ctx.beginPath();
        ctx.ellipse(x, y, rad * (1 + 2.2 * r0 * r0), rad, a0 + Math.PI / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      // a soft dark vignette at the rim so the inner sky reads as seen through a throat
      const vg = ctx.createRadialGradient(0, 0, sh * 0.6, 0, 0, sh);
      vg.addColorStop(0, 'rgba(6,12,24,0)');
      vg.addColorStop(1, `rgba(6,12,24,${0.85 * inA})`);
      ctx.fillStyle = vg;
      ctx.fillRect(-sh, -sh, sh * 2, sh * 2);
    }
    ctx.restore();
  }

  // ---- the light path: the long way along the sheet (constant speed), then the shortcut through the tunnel
  const lp = at(f, K.lightStart, K.lightEnd - K.lightStart, ease.linear);
  const lightA = (1 - at(f, K.shortcut, 70, ease.inOut)) * at(f, K.lightStart, 10, ease.linear);
  if (lp > 0 && lightA > 0.003) {
    const uEnd = mix(lp, UA, UB);
    const pts: P2[] = [];
    for (let u = UA; u < uEnd; u += 10) pts.push(pr(sheetPos(u, 0, th)));
    pts.push(pr(sheetPos(uEnd, 0, th)));
    for (const [wd, al] of [
      [9, 0.16],
      [3, 0.9],
    ] as const) {
      ctx.strokeStyle = `rgba(${GOLD_RGB},${al * lightA})`;
      ctx.lineWidth = wd;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    }
    if (lp < 1) {
      const h = pts[pts.length - 1];
      drawStar(ctx, h.x, h.y, 5, 34, lightA);
    }
  }

  // ---- the tunnel / wormhole wireframe
  const w = wormAt(f);
  if (w.a > 0.003) {
    const bt = new Batch();
    const M = 28;
    const N = 16;
    const tOf = (j: number) => j / (N - 1);
    const rhoOf = (t: number) => w.b + (w.rmax - w.b) * Math.pow(t, 1.7);
    const shown = (rh: number) => gOf(rh, w) >= 1 - w.grow * 1.02 - 1e-3 || f > K.funnel;
    // outer rings fade in as the diagram opens (in the tunnel phase the sheets carry the far part)
    const outerA = (t: number) => (f < K.funnel ? 1 : clamp(1.15 - t * 0.35));
    for (const side of [1, -1]) {
      for (let j = 0; j < N; j++) {
        const t = tOf(j);
        const rh = rhoOf(t);
        if (!shown(rh)) continue;
        let prev = pr(wormPt(rh, w.spin, side, w));
        for (let m = 1; m <= 48; m++) {
          const cur = pr(wormPt(rh, w.spin + (m / 48) * Math.PI * 2, side, w));
          bt.add(prev, cur, w.a * 0.55 * outerA(t) * depthA((prev.z + cur.z) / 2, cam.d, w.rmax + 100));
          prev = cur;
        }
      }
      for (let m = 0; m < M; m++) {
        const phi = w.spin + (m / M) * Math.PI * 2;
        let prev: P2 | null = null;
        for (let j = 0; j <= 30; j++) {
          const t = j / 30;
          const rh = rhoOf(t);
          if (!shown(rh)) {
            prev = null;
            continue;
          }
          const cur = pr(wormPt(rh, phi, side, w));
          if (prev) bt.add(prev, cur, w.a * 0.7 * outerA(t) * depthA((prev.z + cur.z) / 2, cam.d, w.rmax + 100));
          prev = cur;
        }
      }
    }
    bt.flush(ctx, INK_RGB, 1.7);

    // the shortcut: light through the tunnel, A to B
    const sp = at(f, K.shortcut, 50, ease.linear);
    const spA = at(f, K.shortcut, 6, ease.linear) * (1 - at(f, K.shortcut + 70, 40, ease.inOut));
    if (sp > 0 && spA > 0.003) {
      const a0 = pr([XA, 0, 0]);
      const a1 = pr([XA, mix(sp, 0, 2 * R), 0]);
      ctx.strokeStyle = `rgba(${GOLD_RGB},${0.9 * spA})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(a0.x, a0.y);
      ctx.lineTo(a1.x, a1.y);
      ctx.stroke();
      if (sp < 1) drawStar(ctx, a1.x, a1.y, 5, 34, spA);
    }

    // the exotic-matter ring that props the throat open
    const exA = at(f, K.exotic, 22, ease.out) * (1 - at(f, K.pullOut + 20, 120, ease.inOut));
    if (exA > 0.003) {
      const rr = w.b + 10 * exA;
      const pts: P2[] = [];
      for (let m = 0; m <= 64; m++) pts.push(pr([C[0] + rr * Math.cos((m / 64) * Math.PI * 2), YM, C[2] + rr * Math.sin((m / 64) * Math.PI * 2)]));
      for (const [wd, al] of [
        [16, 0.14],
        [5, 0.95],
      ] as const) {
        ctx.strokeStyle = `rgba(${COOL_RGB},${al * exA})`;
        ctx.lineWidth = wd;
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.stroke();
      }
      // label beside the ring, on the object
      const right = pts.reduce((m, p) => (p.x > m.x ? p : m), pts[0]);
      const la = at(f, K.exotic + 40, 30, ease.out) * (1 - at(f, 2290, 40, ease.inOut));
      labels.push({ text: 'exotic matter', x: right.x + 36, y: right.y, a: la, align: 'l', color: COOL });
    }

    // "1935": beside the diagram
    const yr = at(f, 1250, 30, ease.out) * (1 - at(f, 1600, 30, ease.inOut));
    if (yr > 0.003) {
      const p = pr([C[0] + w.rmax * 0.8, YM + w.Hh * 0.9, -60]);
      labels.push({ text: '1935', x: p.x + 60, y: p.y, a: yr, align: 'l' });
    }
  }

  // ---- the two places A and B as points of light
  const aA = at(f, 380, 80, ease.out) * (1 - at(f, K.funnel + 40, 90, ease.inOut));
  const bA = at(f, K.bAppears, 50, ease.out) * (1 - at(f, K.funnel + 40, 90, ease.inOut));
  if (aA > 0.003) {
    const p = pr(sheetPos(UA, 0, th));
    drawStar(ctx, p.x, p.y, 7 * aA, 60 * aA, aA);
  }
  if (bA > 0.003) {
    const p = pr(sheetPos(UB, 0, th));
    const pulse = 1 + 0.35 * Math.exp(-Math.max(0, f - K.shortcut - 50) / 12) * at(f, K.shortcut + 50, 1, ease.linear);
    drawStar(ctx, p.x, p.y, 7 * bA * pulse, 60 * bA * pulse, bA);
  }

  // ---- 3.3 our world as a cube, then the tesseract
  const cubeOn = f >= K.pullOut + 20;
  if (cubeOn) {
    const e = chain(f, [
      [K.extrude, 0],
      [K.turn, 1],
    ]);
    // rotations in the xw and zw planes: a steady turn once extruded
    const a1 = chain(f, [
      [K.turn, 0],
      [3230, 0.75],
      [4300, 0.75 + 0.0105 * 1070],
      [END, 0.75 + 0.0105 * 1070 + 1.0],
    ]);
    const a2 = 0.62 * a1;
    const gather = at(f, K.slices, 90, ease.inOut) * (1 - at(f, K.gather + 20, 120, ease.inOut));
    const fin = settle(f, K.shrink, 34);
    const sc = mix(gather, 1, 0.42) * (1 - fin);
    const finA = 1 - at(f, 4400, 70, ease.inOut);
    const P = TV.map(([x0, y0, z0, w0]) => {
      const wb = w0 > 0 ? 1 : 1 - 2 * e; // before extrusion both cubes coincide at w = 1
      const c1 = Math.cos(a1);
      const s1 = Math.sin(a1);
      const x1 = x0 * c1 - wb * s1;
      const w1 = x0 * s1 + wb * c1;
      const c2 = Math.cos(a2);
      const s2 = Math.sin(a2);
      const z1 = z0 * c2 - w1 * s2;
      const w2 = z0 * s2 + w1 * c2;
      const k = ((DW - 1) / (DW - w2)) * CUBE_S * sc;
      return pr([C[0] + x1 * k, C[1] + y0 * k, C[2] + z1 * k]);
    });
    const inkB = new Batch();
    const goldB = new Batch();
    const innerA = at(f, K.extrude + 6, 30, ease.out);
    TE.forEach(([i, j, bit], n) => {
      const outer = TV[i][3] > 0 && TV[j][3] > 0;
      const dz = depthA((P[i].z + P[j].z) / 2, cam.d, CUBE_S * 1.8);
      if (outer) {
        // draw-on: each edge grows from its first vertex
        const gr = at(f, K.pullOut + 120 + (n % 12) * 9, 70, ease.out);
        if (gr <= 0) return;
        const q = { x: mix(gr, P[i].x, P[j].x), y: mix(gr, P[i].y, P[j].y), z: mix(gr, P[i].z, P[j].z) };
        inkB.add(P[i], q, 0.92 * dz * finA);
      } else if (bit === 3) {
        goldB.add(P[i], P[j], 0.85 * innerA * dz * finA);
      } else {
        inkB.add(P[i], P[j], 0.8 * innerA * dz * finA);
      }
    });
    // ghosts of our world along the time arrow (the same cube at later moments)
    const arrowP = at(f, K.arrows, 90, ease.out);
    const arrowA = arrowP * (1 - at(f, 2930, 60, ease.inOut));
    const cc = pr(C);
    if (arrowA > 0.003) {
      const ghost = new Batch();
      for (let gk = 1; gk <= 2; gk++) {
        const off = (gk === 1 ? 400 : 780) * at(f, K.arrows + 20 + gk * 14, 70, ease.out);
        const ga = arrowA * (gk === 1 ? 0.34 : 0.17);
        TE.forEach(([i, j]) => {
          if (TV[i][3] > 0 && TV[j][3] > 0) ghost.add({ ...P[i], x: P[i].x + off }, { ...P[j], x: P[j].x + off }, ga);
        });
      }
      ghost.flush(ctx, INK_RGB, 1.6);
      // the time arrow
      const x0 = cc.x + 200;
      const x1 = mix(arrowP, x0, cc.x + 1040);
      ctx.strokeStyle = `rgba(${INK_RGB},${0.9 * arrowA})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x0, cc.y);
      ctx.lineTo(x1, cc.y);
      ctx.stroke();
      ctx.fillStyle = `rgba(${INK_RGB},${0.9 * arrowA})`;
      ctx.beginPath();
      ctx.moveTo(x1 + 18, cc.y);
      ctx.lineTo(x1 - 6, cc.y - 12);
      ctx.lineTo(x1 - 6, cc.y + 12);
      ctx.closePath();
      ctx.fill();
      // the fifth direction: dashed, beyond our four
      const fp = at(f, K.fifth, 80, ease.out);
      if (fp > 0) {
        const fx0 = cc.x + 10;
        const fy0 = cc.y - 40;
        const fx1 = mix(fp, fx0, cc.x + 170);
        const fy1 = mix(fp, fy0, cc.y - 300);
        ctx.setLineDash([14, 12]);
        ctx.lineDashOffset = -f * 0.5;
        ctx.strokeStyle = `rgba(${COOL_RGB},${0.95 * arrowA})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fx0, fy0);
        ctx.lineTo(fx1, fy1);
        ctx.stroke();
        ctx.setLineDash([]);
        labels.push({ text: 'a fifth, in theory', x: fx1, y: fy1 - 44, a: at(f, K.fifth + 40, 30, ease.out) * arrowA, align: 'c', color: COOL });
      }
      const la = (k: number) => at(f, K.labels + k * 10, 30, ease.out) * (1 - at(f, 2930, 50, ease.inOut));
      labels.push({ text: 'time', x: x1 + 40, y: cc.y, a: Math.min(la(3), arrowA), align: 'l' });
      // our three directions, on the cube's edges
      const mid = (a: number, b: number) => ({ x: (P[a].x + P[b].x) / 2, y: (P[a].y + P[b].y) / 2 });
      const edgeLabel = (a: number, b: number, text: string, k: number, dx: number, dy: number, align: Label['align']) => {
        const m = mid(a, b);
        labels.push({ text, x: m.x + dx, y: m.y + dy, a: la(k), align });
      };
      // vertex index: bit0 x, bit1 y, bit2 z, bit3 w (outer cube: +8)
      // the camera sits at -x, +z: the near bottom corner is (-1,-1,+1)
      edgeLabel(8 + 4, 8 + 1 + 4, 'length', 0, 0, 50, 'c'); // bottom front edge along x
      edgeLabel(8, 8 + 2, 'height', 1, -34, 0, 'r'); // left vertical edge
      edgeLabel(8, 8 + 4, 'width', 2, -30, 34, 'r'); // left bottom edge along z
    }
    inkB.flush(ctx, INK_RGB, 2.4);
    goldB.flush(ctx, GOLD_RGB, 2.8);

    // ---- time as a place: moments of a small orbit laid out as slices along one axis
    const slA = at(f, K.slices, 40, ease.linear) * (1 - at(f, K.gather + 60, 80, ease.inOut));
    if (slA > 0.003) {
      const n = 9;
      const half = 160;
      const orb = 110;
      const items = [];
      for (let k = 0; k < n; k++) {
        const out = at(f, K.slices + 20 + k * 9, 70, ease.out) * (1 - accel(f, K.gather + (n - 1 - k) * 7, 60, 1.06));
        const x = C[0] + mix(out, 0, 300 + k * 170);
        const phi = 0.72 * k + (f - K.slices) * 0.004;
        const corners = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([a, b]) => pr([x, C[1] + a * half, C[2] + b * half]));
        const ring: P2[] = [];
        for (let m = 0; m <= 40; m++) {
          const t = (m / 40) * Math.PI * 2;
          ring.push(pr([x, C[1] + orb * 0.35 * Math.sin(t), C[2] + orb * Math.cos(t)]));
        }
        const planet = pr([x, C[1] + orb * 0.35 * Math.sin(phi), C[2] + orb * Math.cos(phi)]);
        const sun = pr([x, C[1], C[2]]);
        items.push({ k, out, corners, ring, planet, sun, z: sun.z });
      }
      // worldline of the planet through the moments
      ctx.strokeStyle = `rgba(${INK_RGB},${0.45 * slA})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      items.forEach((it, i) => (i ? ctx.lineTo(it.planet.x, it.planet.y) : ctx.moveTo(it.planet.x, it.planet.y)));
      ctx.stroke();
      items
        .slice()
        .sort((a, b) => b.z - a.z)
        .forEach((it) => {
          const a = slA * clamp(it.out * 1.4);
          if (a <= 0.003) return;
          ctx.fillStyle = `rgba(10,18,34,${0.42 * a})`;
          ctx.strokeStyle = `rgba(${INK_RGB},${0.6 * a})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          it.corners.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = `rgba(${INK_RGB},${0.3 * a})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          it.ring.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
          ctx.stroke();
          drawStar(ctx, it.sun.x, it.sun.y, 4, 22, a);
          ctx.fillStyle = `rgba(${INK_RGB},${0.95 * a})`;
          ctx.beginPath();
          ctx.arc(it.planet.x, it.planet.y, 6, 0, Math.PI * 2);
          ctx.fill();
        });
      const last = items[n - 1];
      labels.push({
        text: 'time as a place',
        x: last.corners[1].x,
        y: Math.min(...last.corners.map((p) => p.y)) - 50,
        a: at(f, K.slices + 110, 30, ease.out) * (1 - at(f, K.gather, 30, ease.inOut)),
        align: 'c',
      });
    }
  }

  // ---- the lone star (HANDOFF.lone): the tesseract shrinks into it
  const st = at(f, K.shrink + 20, 150, ease.out);
  if (st > 0) {
    const p = pr(C);
    const L = HANDOFF.lone;
    // the camera target projects to (CX, CY) exactly when ox = oy = 0
    drawStar(ctx, f >= END ? L.x : p.x, f >= END ? L.y : p.y, L.core * st, L.glow * st, st, GOLD);
  }
};

const labelCss = (l: Label) => {
  const st: Record<string, string | number> = { ...LABEL, position: 'absolute', left: 0, top: 0, color: l.color ?? INK, opacity: String(l.a), fontSize: `${LABEL.fontSize}px`, fontWeight: String(LABEL.fontWeight) };
  st.transform = `translate(${l.x.toFixed(2)}px, ${l.y.toFixed(2)}px) translate(${l.align === 'l' ? 0 : l.align === 'c' ? -50 : -100}%, -50%)`;
  return st;
};

export const ChWormholes: React.FC = () => {
  const f = Math.min(useCurrentFrame(), END);
  const ref = React.useRef<HTMLCanvasElement>(null);
  const lref = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.clearRect(0, 0, W, H);
    const labels: Label[] = [];
    drawScene(ctx, f, labels);
    // diagram labels are DOM text (Inter, crisp), placed with transforms from the same projection
    const box = lref.current!;
    box.replaceChildren(
      ...labels
        .filter((l) => l.a > 0.003)
        .map((l) => {
          const d = document.createElement('div');
          d.textContent = l.text;
          Object.assign(d.style, labelCss(l));
          return d;
        }),
    );
  }, [f]);
  return (
    <AbsoluteFill>
      <canvas ref={ref} width={W} height={H} />
      <div ref={lref} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />
      <Captions lines={LINES} />
    </AbsoluteFill>
  );
};

void INK_DIM;
