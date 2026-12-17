// The film's living ground: faint cold gas the camera drifts through, over every chapter (screen-blended, so it only
// ever adds light). Soft clouds are born near the centre, grow and drift outward as if we fly slowly forward, and fade;
// in the ending, where the camera pulls back, the flow reverses. Cool tints only: gold stays the accent for starlight.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { W, H, CX, CY } from './world';

const N = 100; // clouds alive at once (many faint ones keep the change even, frame to frame)
const LIFE = 480; // frames from birth to fade
const AMP = 34 / 255; // peak brightness of one cloud
const GROW = 1.8; // how far a cloud travels out over its life (exp)
const REV_FROM = 17060; // the ending's pull-back: the flow turns round between these frames
const REV_TO = 17180;

const hash = (i: number, s: number) => {
  const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
// flow speed: +1 forward, easing to -1 for the ending's pull-back
const speed = (f: number) => 1 - 2 * smooth((f - REV_FROM) / (REV_TO - REV_FROM));
// accumulated flow (in frames of forward travel), summed so the reversal is continuous
const flowAt = (() => {
  const cache: number[] = [0];
  return (f: number) => {
    const n = Math.max(0, Math.floor(f));
    for (let k = cache.length; k <= n; k++) cache[k] = cache[k - 1] + (speed(k - 1) + speed(k)) / 2;
    return cache[n];
  };
})();

// gaussian falloff as gradient stops (r / sigma -> value)
const STOPS: [number, number][] = [
  [0, 1], [0.5, 0.8825], [1, 0.6065], [1.5, 0.3247], [2, 0.1353], [2.5, 0.0439], [3, 0.0111],
];
const TINTS = [
  [158, 178, 217], // COOL
  [124, 140, 212], // a deeper blue of the same family
];

export const drawNebula = (ctx: CanvasRenderingContext2D, f: number) => {
  ctx.clearRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';
  const flow = flowAt(f);
  for (let i = 0; i < N; i++) {
    const ph = (((flow / LIFE + hash(i, 1)) % 1) + 1) % 1;
    const th = hash(i, 2) * Math.PI * 2 + f * 0.0004;
    const r = (60 + hash(i, 3) * 200) * Math.exp(GROW * ph);
    const x = CX + r * Math.cos(th);
    const y = CY + r * Math.sin(th) * 0.8;
    const sigma = 0.5 * 0.5 * (170 + hash(i, 4) * 260) * (0.7 + 0.6 * ph);
    const a = AMP * Math.sin(Math.PI * ph) ** 2 * (0.5 + hash(i, 5));
    if (a < 0.002) continue;
    const [cr, cg, cb] = TINTS[hash(i, 6) < 0.65 ? 0 : 1];
    const g = ctx.createRadialGradient(x, y, 0, x, y, sigma * 3);
    for (const [s, v] of STOPS) g.addColorStop(s / 3, `rgba(${cr},${cg},${cb},${(a * v).toFixed(4)})`);
    g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - sigma * 3, y - sigma * 3, sigma * 6, sigma * 6);
  }
  ctx.globalCompositeOperation = 'source-over';
};

export const Nebula: React.FC = () => {
  const f = useCurrentFrame();
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(() => {
    drawNebula(ref.current!.getContext('2d')!, f);
  }, [f]);
  return (
    <AbsoluteFill style={{ mixBlendMode: 'screen', pointerEvents: 'none' }}>
      <canvas ref={ref} width={W} height={H} style={{ position: 'absolute', inset: 0 }} />
    </AbsoluteFill>
  );
};
