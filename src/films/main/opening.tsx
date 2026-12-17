// Opening, film 0-899 (local = film). One star in the shared sky; the question builds; the camera pushes into the
// star and hands HANDOFF.star to chapter 1 (sky zoom 1.35, rot 0, push still running at ~0.3 % a frame).
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Captions, cap } from './caption';
import { drawStar, drawStars, gold, H, HANDOFF, W } from './world';
import { drawFlight, Flight } from './flight';

const END = 900;
// log zoom from 0.75 to the handoff's 1.35: a steady creep that accelerates into the star and leaves frame 899 at
// d(ln z)/df = 0.0030 (ch1 continues it). ln z = L1 - [a(1-u) + b(1-u^m)/m], u = f/END.
const L1 = Math.log(HANDOFF.star.skyZoom);
const SPAN = Math.log(HANDOFF.star.skyZoom / 0.75);
const A = 0.36;
const B = 2.7 - A;
const M = B / (SPAN - A);
export const openZoom = (f: number) => {
  const u = Math.min(1, Math.max(0, f / END));
  return Math.exp(L1 - (A * (1 - u) + (B * (1 - Math.pow(u, M))) / M));
};
// the sky turns slowly and comes to rest (zero speed) at the handoff
const openRot = (f: number) => -0.26 * Math.pow(Math.max(0, 1 - f / END), 2);

// the flight toward the star: fast at frame 0, slowing; no new stars after f 640, the last near ones gone by f 880
const FLIGHT: Flight = {
  travel: (f) => 4.5 * (f / 900) + 5 * (1 - Math.exp(-f / 420)),
  wrapUntil: 830,
  alpha: (f) => Math.min(1, Math.max(0, (897 - f) / 50)),
};

const LINES = [
  cap(0.15, 3.3, 'Every point of light up there', ['light']),
  cap(3.7, 6.6, 'is a star, like our Sun'),
  cap(7.0, 10.0, 'Each one is born, shines and dies'),
  cap(10.4, 13.8, "So where does a star's story end?"),
];

export const Opening: React.FC = () => {
  const f = useCurrentFrame();
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.clearRect(0, 0, W, H);
    const z = openZoom(f);
    drawStars(ctx, { zoom: z, rot: openRot(f), f });
    drawFlight(ctx, FLIGHT, f);
    const s = HANDOFF.star;
    // the star grows with the push and reaches the handoff size exactly at the boundary
    const k = (z - openZoom(0)) / (openZoom(END) - openZoom(0));
    const core = 6.5 + (s.core - 6.5) * k;
    const glow = 66 + (s.glow - 66) * k;
    // four faint rays (diffraction spikes), turning slowly; gone by the handoff
    const rays = Math.min(1, Math.max(0, (END - 2 - f) / 110));
    if (rays > 0.01) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(0.35 + f * 0.0028);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        const len = (120 + 60 * k) * rays;
        const g = ctx.createLinearGradient(0, 0, len, 0);
        g.addColorStop(0, gold(0.75 * rays));
        g.addColorStop(1, gold(0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, -1.8);
        ctx.lineTo(len, 0);
        ctx.lineTo(0, 1.8);
        ctx.fill();
      }
      ctx.restore();
    }
    // a slow breath of brightness so the held star is alive
    const breath = 1 - 0.1 * (1 - k) * (0.5 + 0.25 * Math.sin(f / 23) + 0.25 * Math.sin(f / 7.3));
    drawStar(ctx, s.x, s.y, core, glow * breath, 1);
  }, [f]);
  return (
    <AbsoluteFill>
      <canvas ref={ref} width={W} height={H} style={{ position: 'absolute', inset: 0 }} />
      <Captions lines={LINES} />
    </AbsoluteFill>
  );
};
