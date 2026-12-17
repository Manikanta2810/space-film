// Flying through nearby stars (opening and ending only): a volume of 3D stars in front of the shared sky plane.
// travel(f) is how far the camera has moved (in depth units); stars are drawn as short streaks from where they were a
// frame ago, so fast near stars read as motion, far ones as points.
import { CX, CY, H, rnd, W } from './world';

const N = 1500;
const D = 6; // depth of the volume
const NEAR = 0.22;
const F = 900; // focal length in px

export type Flight = { travel: (f: number) => number; wrapUntil: number; alpha: (f: number) => number };

const depthAt = (i: number, fl: Flight, f: number) => {
  const z0 = 0.3 + rnd(i, 41) * D;
  const sw = fl.travel(Math.min(f, fl.wrapUntil));
  const wrapped = ((((z0 - sw - NEAR) % D) + D) % D) + NEAR;
  return wrapped + sw - fl.travel(f);
};

export const drawFlight = (ctx: CanvasRenderingContext2D, fl: Flight, f: number) => {
  const a0 = fl.alpha(f);
  if (a0 <= 0.002) return;
  ctx.lineCap = 'round';
  for (let i = 0; i < N; i++) {
    const z = depthAt(i, fl, f);
    const zp = depthAt(i, fl, f - 1);
    if (z < NEAR || zp < NEAR || z > D + NEAR || Math.abs(z - zp) > D / 2) continue;
    // keep the centre clear: the gold star owns it
    const ang = rnd(i, 42) * Math.PI * 2;
    const rad = 0.12 + 0.9 * Math.sqrt(rnd(i, 43));
    const x = Math.cos(ang) * rad * 1.25;
    const y = Math.sin(ang) * rad * 0.75;
    const sx = CX + (x / z) * F;
    const sy = CY + (y / z) * F;
    const px = CX + (x / zp) * F;
    const py = CY + (y / zp) * F;
    if ((sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) && (px < -40 || px > W + 40 || py < -40 || py > H + 40)) continue;
    const m = 0.55 + 0.45 * rnd(i, 44);
    const near = Math.max(0, Math.min(1, (D - z) / D));
    const a = a0 * m * Math.pow(near, 1.2);
    if (a < 0.01) continue;
    const r = Math.min(3.2, 0.5 + 0.55 / z);
    const warm = rnd(i, 45) > 0.85;
    ctx.strokeStyle = warm ? `rgba(255,214,160,${a})` : `rgba(226,232,244,${a})`;
    ctx.lineWidth = r * 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(sx + 0.01, sy);
    ctx.stroke();
  }
};
