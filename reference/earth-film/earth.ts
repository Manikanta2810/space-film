// The Earth, the Sun and one camera, drawn per pixel on a canvas.
// World: Z is the orbit's normal, the Sun sits at the origin, the Earth's axis is tilted toward +X, so the North Pole
// leans into the Sun when the Earth is on the -X side (June).
import { feature } from 'topojson-client';
import land from 'world-atlas/land-50m.json';

export type V = [number, number, number];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V): V => mul(a, 1 / Math.hypot(a[0], a[1], a[2]));

export const TILT = (23.44 * Math.PI) / 180;
export const AXIS: V = [Math.sin(TILT), 0, Math.cos(TILT)];
const E1: V = [Math.cos(TILT), 0, -Math.sin(TILT)];
const E2: V = [0, 1, 0];

/** The outward normal of a place (degrees) on an Earth turned by `theta`. */
export const surface = (latDeg: number, lonDeg: number, theta: number): V => {
  const p = (latDeg * Math.PI) / 180;
  const l = (lonDeg * Math.PI) / 180 + theta;
  return add(add(mul(E1, Math.cos(p) * Math.cos(l)), mul(E2, Math.cos(p) * Math.sin(l))), mul(AXIS, Math.sin(p)));
};

export type Cam = { yaw: number; pitch: number; s: number; cx: number; cy: number; target: V };
export type Basis = { R: V; U: V; B: V };
export const basis = (yaw: number, pitch: number): Basis => {
  const B: V = [Math.cos(pitch) * Math.cos(yaw), Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch)];
  const R = norm(cross(mul(B, -1), [0, 0, 1]));
  const U = cross(R, mul(B, -1));
  return { R, U, B };
};
export const project = (p: V, cam: Cam, b: Basis) => {
  const q = sub(p, cam.target);
  return { x: cam.cx + dot(q, b.R) * cam.s, y: cam.cy - dot(q, b.U) * cam.s, z: dot(q, b.B) };
};

// ---------------------------------------------------------------- land mask (Natural Earth 1:50m, public domain)
const MW = 4096;
const MH = 2048;
let MASK: Uint8Array | null = null;
export const MASK_SIZE = { w: 4096, h: 2048 };
export const landMask = () => {
  if (MASK) return MASK;
  const c = document.createElement('canvas');
  c.width = MW;
  c.height = MH;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, MW, MH);
  g.fillStyle = '#fff';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const geo: any = feature(land as any, (land as any).objects.land);
  const feats = geo.type === 'FeatureCollection' ? geo.features : [geo];
  const X = (lon: number) => ((lon + 180) / 360) * MW;
  const Y = (lat: number) => ((90 - lat) / 180) * MH;
  for (const ft of feats) {
    const gm = ft.geometry;
    const polys: number[][][][] = gm.type === 'Polygon' ? [gm.coordinates] : gm.coordinates;
    for (const poly of polys) {
      g.beginPath();
      for (const ring of poly) {
        const meanLat = ring.reduce((acc, p) => acc + p[1], 0) / ring.length;
        if (meanLat < -60) {
          // Antarctica wraps the antimeridian: close it along the South Pole
          ring.forEach((p, i) => {
            if (i === 0) return g.moveTo(X(p[0]), Y(p[1]));
            const q = ring[i - 1];
            if (Math.abs(p[0] - q[0]) > 180) {
              const qe = q[0] > 0 ? 180 : -180;
              g.lineTo(X(qe), Y(q[1]));
              g.lineTo(X(qe), Y(-90));
              g.lineTo(X(-qe), Y(-90));
              g.lineTo(X(-qe), Y(p[1]));
            }
            g.lineTo(X(p[0]), Y(p[1]));
          });
          g.closePath();
          continue;
        }
        // any other ring: unwrap its longitudes and draw it at -360, 0 and +360 so a crossing fills both edges
        const un: number[][] = [];
        let off = 0;
        ring.forEach((p, i) => {
          if (i > 0) {
            const d = p[0] + off - un[i - 1][0];
            if (d > 180) off -= 360;
            else if (d < -180) off += 360;
          }
          un.push([p[0] + off, p[1]]);
        });
        for (const shift of [-360, 0, 360]) {
          un.forEach((p, i) => (i === 0 ? g.moveTo(X(p[0] + shift), Y(p[1])) : g.lineTo(X(p[0] + shift), Y(p[1]))));
          g.closePath();
        }
      }
      g.fill('evenodd');
    }
  }
  const d = g.getImageData(0, 0, MW, MH).data;
  MASK = new Uint8Array(MW * MH);
  for (let i = 0; i < MW * MH; i++) MASK[i] = d[i * 4];
  return MASK;
};

const sampleMask = (m: Uint8Array, lon: number, lat: number) => {
  const u = ((lon + Math.PI) / (2 * Math.PI)) * MW - 0.5;
  const v = ((Math.PI / 2 - lat) / Math.PI) * MH - 0.5;
  let x0 = Math.floor(u);
  const y0 = Math.max(0, Math.min(MH - 2, Math.floor(v)));
  const fx = u - x0;
  const fy = Math.max(0, Math.min(1, v - y0));
  x0 = ((x0 % MW) + MW) % MW;
  const x1 = (x0 + 1) % MW;
  const a = m[y0 * MW + x0];
  const b = m[y0 * MW + x1];
  const c = m[(y0 + 1) * MW + x0];
  const d = m[(y0 + 1) * MW + x1];
  return ((a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy) / 255;
};

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------- palette
export const SPACE = '#0A1222';
export const INK = '#F3F5F8';
export const SUN = '#FFB938';
const OCEAN = [30, 88, 166];
const LAND = [196, 186, 150];
const ICE = [234, 240, 247];
const N_OCEAN = [11, 22, 43];
const N_LAND = [27, 39, 63];
const N_ICE = [44, 58, 84];

export type EarthLook = { grid: number; arctic: number };

let OFF: HTMLCanvasElement | null = null;

/** Draw the Earth centred at screen (cx, cy) with radius r px. */
export const drawEarth = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  b: Basis,
  L: V,
  theta: number,
  look: EarthLook,
  W: number,
  H: number,
) => {
  const mask = landMask();
  const halo = 1.06;
  const x0 = Math.max(0, Math.floor(cx - r * halo));
  const x1 = Math.min(W, Math.ceil(cx + r * halo));
  const y0 = Math.max(0, Math.floor(cy - r * halo));
  const y1 = Math.min(H, Math.ceil(cy + r * halo));
  const w = x1 - x0;
  const h = y1 - y0;
  if (w <= 0 || h <= 0) return;
  if (!OFF) OFF = document.createElement('canvas');
  if (OFF.width < w || OFF.height < h) {
    OFF.width = Math.max(OFF.width, w);
    OFF.height = Math.max(OFF.height, h);
  }
  const og = OFF.getContext('2d')!;
  const img = og.createImageData(w, h);
  const px = img.data;
  const { R, U, B } = b;
  const hv = norm(add(L, B));
  const degPerPx = 180 / Math.PI / r;
  for (let j = 0; j < h; j++) {
    const sy = -(y0 + j + 0.5 - cy) / r;
    for (let i = 0; i < w; i++) {
      const sx = (x0 + i + 0.5 - cx) / r;
      const d2 = sx * sx + sy * sy;
      const k = (j * w + i) * 4;
      const dist = Math.sqrt(d2);
      if (dist >= 1) {
        // the atmosphere just outside the limb, on the lit side only
        if (dist > halo) continue;
        const nl = (sx * (R[0] * L[0] + R[1] * L[1] + R[2] * L[2]) + sy * (U[0] * L[0] + U[1] * L[1] + U[2] * L[2])) / dist;
        const fall = Math.pow(1 - (dist - 1) / (halo - 1), 2.4);
        const a = fall * smooth(-0.25, 0.5, nl) * 0.55;
        const cov = Math.min(1, (dist - 1) * r + 0.5);
        px[k] = 120;
        px[k + 1] = 172;
        px[k + 2] = 255;
        px[k + 3] = 255 * a * cov;
        continue;
      }
      const sz = Math.sqrt(1 - d2);
      const nx = sx * R[0] + sy * U[0] + sz * B[0];
      const ny = sx * R[1] + sy * U[1] + sz * B[1];
      const nz = sx * R[2] + sy * U[2] + sz * B[2];
      const ndl = nx * L[0] + ny * L[1] + nz * L[2];
      const sinLat = nx * AXIS[0] + ny * AXIS[1] + nz * AXIS[2];
      const lat = Math.asin(Math.max(-1, Math.min(1, sinLat)));
      let lon = Math.atan2(nx * E2[0] + ny * E2[1] + nz * E2[2], nx * E1[0] + ny * E1[1] + nz * E1[2]) - theta;
      lon = lon - 2 * Math.PI * Math.floor((lon + Math.PI) / (2 * Math.PI));
      const latD = (lat * 180) / Math.PI;
      const lonD = (lon * 180) / Math.PI;
      const m = sampleMask(mask, lon, lat);
      // sea ice round the North Pole, a soft irregular edge
      const iceEdge = 83 + 0.7 * Math.sin(4 * lon + 0.7) + 0.4 * Math.sin(9 * lon + 2);
      const seaIce = smooth(iceEdge - 0.3, iceEdge + 0.3, latD);
      // land ice: the Greenland ice sheet and Antarctica only
      const greenland = latD > 59.5 && lonD > -74 && lonD < -11 ? smooth(59.5, 61.5, latD) : 0;
      const landIce = Math.max(greenland, smooth(-60, -63, latD));
      const ice = Math.max(seaIce * (1 - m), m * landIce);
      const dayF = smooth(-0.07, 0.07, ndl);
      const lit = 0.34 + 0.66 * Math.sqrt(Math.max(ndl, 0));
      const limb = 0.8 + 0.2 * sz;
      let rr = 0;
      let gg = 0;
      let bb = 0;
      for (let c = 0; c < 3; c++) {
        const dayBase = (OCEAN[c] * (1 - m) + LAND[c] * m) * (1 - ice) + ICE[c] * ice;
        const nightBase = (N_OCEAN[c] * (1 - m) + N_LAND[c] * m) * (1 - ice) + N_ICE[c] * ice;
        const v = (nightBase * (1 - dayF) + dayBase * lit * dayF) * limb;
        if (c === 0) rr = v;
        else if (c === 1) gg = v;
        else bb = v;
      }
      // dusk: a thin warm band on the terminator
      const dusk = Math.exp(-Math.pow(ndl / 0.05, 2)) * 0.35;
      rr += 70 * dusk;
      gg += 34 * dusk;
      bb += 8 * dusk;
      // the Sun's glint on the sea
      const spec = Math.pow(Math.max(0, nx * hv[0] + ny * hv[1] + nz * hv[2]), 90) * 0.55 * dayF * (1 - m) * (1 - ice);
      rr += 255 * spec;
      gg += 244 * spec;
      bb += 220 * spec;
      // atmosphere rim
      const fres = Math.pow(1 - sz, 2.6) * 0.6 * smooth(-0.3, 0.35, ndl);
      rr += 90 * fres;
      gg += 150 * fres;
      bb += 255 * fres;
      // graticule and the Arctic Circle
      if (look.grid > 0 || look.arctic > 0) {
        const wpx = degPerPx * 1.1;
        const edgeFade = smooth(0.08, 0.35, sz);
        let line = 0;
        if (look.grid > 0) {
          const dl = Math.abs((((latD + 15) % 30) + 30) % 30 - 15);
          const dm = Math.abs((((lonD + 15) % 30) + 30) % 30 - 15) * Math.cos(lat);
          const la = 1 - smooth(0.6 * wpx, 1.6 * wpx, dl);
          const ma = (1 - smooth(0.6 * wpx, 1.6 * wpx, dm)) * (1 - smooth(78, 86, Math.abs(latD)));
          line = Math.max(la, ma) * 0.16 * look.grid;
        }
        if (look.arctic > 0) {
          const da = Math.abs(latD - 66.56);
          const dash = Math.sin(lon * 90) > -0.2 ? 1 : 0;
          line = Math.max(line, (1 - smooth(0.8 * wpx, 2 * wpx, da)) * 0.6 * look.arctic * dash);
        }
        line *= edgeFade;
        rr += (243 - rr) * line;
        gg += (245 - gg) * line;
        bb += (248 - bb) * line;
      }
      const cov = Math.min(1, (1 - dist) * r + 0.5);
      px[k] = rr;
      px[k + 1] = gg;
      px[k + 2] = bb;
      px[k + 3] = 255 * cov;
    }
  }
  og.putImageData(img, 0, 0);
  ctx.drawImage(OFF, 0, 0, w, h, x0, y0, w, h);
};

/** The Sun: a lit disc in the accent, its glow sized to it. */
export const drawSun = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) => {
  const glow = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * 2.3);
  glow.addColorStop(0, 'rgba(255,185,56,0.32)');
  glow.addColorStop(0.35, 'rgba(255,185,56,0.10)');
  glow.addColorStop(1, 'rgba(255,185,56,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.3, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.18, y - r * 0.22, r * 0.05, x, y, r);
  g.addColorStop(0, '#FFF8E6');
  g.addColorStop(0.45, '#FFE08A');
  g.addColorStop(0.85, '#FFBF45');
  g.addColorStop(1, '#F7A92E');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // a slow light crossing the surface, so the Sun is never a flat sticker
  const sx = x + Math.cos(t * 0.01) * r * 0.35;
  const sy = y + Math.sin(t * 0.013) * r * 0.3;
  const s = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 0.6);
  s.addColorStop(0, 'rgba(255,255,255,0.16)');
  s.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = s;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};
