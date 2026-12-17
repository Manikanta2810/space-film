// Ending, film 17100-17999 (local 0-899). Receives HANDOFF.lone from chapter 3 (sky zoom 1, rot 0, at rest).
// The opening's image returns, changed: as the camera eases back, the band of the Milky Way rises through the sky
// behind the star (we now know where we stand), and the closing line holds with music only.
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { chain } from '../../kit';
import { Captions, cap } from './caption';
import { CX, CY, drawStar, drawStars, gold, H, HANDOFF, rnd, W } from './world';
import { drawFlight, Flight } from './flight';

const LINES = [
  cap(0.4, 2.9, 'Look up again'),
  cap(3.3, 6.1, 'That light left long ago', ['light']),
  // the closing line stays to the last frame (out is past the end)
  cap(6.5, 16, 'Every star is a clock, and a story'),
];

// camera: at rest at the handoff, eases back, keeps creeping to the end
const zoomK = (f: number) => Math.exp(chain(f, [[0, 0], [560, Math.log(0.84)], [1050, Math.log(0.74)]]));
const rotK = (f: number) => chain(f, [[0, 0], [1150, 0.4]]);
const bandK = (f: number) => chain(f, [[0, 0], [60, 0], [560, 1], [900, 1]]);

// drifting back from the star through the near stars we flew past at the start (the opening's flight, reversed)
const FLIGHT: Flight = {
  travel: (f) => -(7 * (f / 900) + 2.5 * (1 - Math.exp(-f / 200))),
  wrapUntil: 900,
  alpha: (f) => Math.min(1, Math.max(0, (f - 1) / 12)) * (1 - 0.3 * Math.min(1, Math.max(0, (f - 600) / 300))),
};

// the Milky Way band: a soft diagonal river of faint points with a few dust lanes, drawn on the same sky plane
const BAND = 11000;
const drawBand = (ctx: CanvasRenderingContext2D, zoom: number, rot: number, a: number, f: number) => {
  if (a <= 0.002) return;
  const ang = -0.42 + rot;
  const ca = Math.cos(ang);
  const sa = Math.sin(ang);
  for (let i = 0; i < BAND; i++) {
    const along = (rnd(i, 21) - 0.5) * 3200;
    // gaussian-ish across the band from three uniforms
    const g = (rnd(i, 22) + rnd(i, 23) + rnd(i, 24) - 1.5) / 1.5;
    const across = g * 260 + 150;
    const lane = Math.abs(across - 170 - 60 * Math.sin(along / 400)) < 26 ? 0.25 : 1; // a dark dust lane
    const x = CX + (along * ca - across * sa) * zoom;
    const y = CY + (along * sa + across * ca) * zoom;
    if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue;
    const m = rnd(i, 25);
    const tw = 0.85 + 0.15 * Math.sin(f / 50 + i);
    const alpha = a * lane * (0.22 + 0.55 * m * m) * (1 - Math.abs(g) * 0.55) * tw;
    ctx.fillStyle = m > 0.93 ? `rgba(255,214,160,${alpha})` : `rgba(214,224,242,${alpha})`;
    const s = 1.3 + m * 1.6;
    ctx.fillRect(x - s / 2, y - s / 2, s, s);
  }
};

export const Ending: React.FC = () => {
  const f = useCurrentFrame();
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.clearRect(0, 0, W, H);
    const z = zoomK(f);
    const r = rotK(f);
    drawBand(ctx, z, r, bandK(f), f + 17100);
    drawStars(ctx, { zoom: z, rot: r, f: f + 17100 });
    drawFlight(ctx, FLIGHT, f);
    const s = HANDOFF.lone;
    // the star stays the subject: it brightens a little as the line lands, and breathes
    const lift = chain(f, [[0, 0], [400, 0], [700, 1], [900, 1]]);
    const breath = 1 + 0.05 * lift * Math.sin((f - 400) / 41) + 0.04 * lift * Math.sin(f / 7.3);
    // the opening's four rays return, turning, as the closing line lands
    const rays = chain(f, [[0, 0], [330, 0], [620, 1], [900, 1]]);
    if (rays > 0.01) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(0.35 + f * 0.0032);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        const len = 190 * rays;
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
    drawStar(ctx, s.x, s.y, s.core * (1 + 0.25 * lift), s.glow * (1 + 0.35 * lift) * breath, 1);
  }, [f]);
  return (
    <AbsoluteFill>
      <canvas ref={ref} width={W} height={H} style={{ position: 'absolute', inset: 0 }} />
      <Captions lines={LINES} />
    </AbsoluteFill>
  );
};
