// Day and night, and the place where the Sun stays up. One scene, one light, one camera (60 fps).
import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { chain, fonts, Words, BlurSweep, RiseLine, InkLine } from '../../kit';
import { AXIS, basis, Cam, drawEarth, drawSun, dot, INK, mul, norm, project, SPACE, SUN, surface, TILT, V, add } from './earth';
import { Sound } from './Sound';

export const T = {
  open: 0,
  cross: 110, // the town crosses into night
  spin: 200, // pull back: one whole spin
  facing: 480,
  orbit: 780,
  tilt: 1070,
  pole: 1300,
  night: 1720,
  back: 1960,
  lockup: 2060,
  end: 2250,
} as const;

export const JOINS = [
  { at: 200, len: 100 },
  { at: 480, len: 140 },
  { at: 700, len: 260 },
  { at: 1070, len: 130 },
  { at: 1330, len: 130 },
  { at: 1960, len: 140 },
];

const SUN_RGBA = (a: number) => `rgba(255,185,56,${a})`;
const W = 1920;
const H = 1080;
const PI = Math.PI;
const D = PI / 180;
const TOWN = { lat: 17.4, lon: 78.5 };

// ---------------------------------------------------------------- the year and the spin
const ALPHA: [number, number][] = [
  [0, PI],
  [800, PI],
  [1050, 3 * PI],
  [1730, 3 * PI],
  [1930, 4 * PI],
  [1960, 4 * PI],
  [2080, 5 * PI],
  [2250, 5 * PI],
];
// spin speed in radians a frame, eased between keys and integrated into an angle
const OMEGA: [number, number][] = [
  [0, 0.0035],
  [180, 0.0035],
  [235, 0.03],
  [425, 0.03],
  [480, 0.006],
  [560, 0.006],
  [620, 0.022],
  [740, 0.022],
  [820, 0.03],
  [1030, 0.03],
  [1090, 0.004],
  [1280, 0.004],
  [1350, 0.02],
  [1940, 0.02],
  [2000, 0.006],
  [2250, 0.006],
];
const omegaAt = (f: number) => {
  for (let i = 0; i < OMEGA.length - 1; i++) {
    const [f0, a] = OMEGA[i];
    const [f1, b] = OMEGA[i + 1];
    if (f <= f1) {
      const t = Math.max(0, Math.min(1, (f - f0) / (f1 - f0)));
      return a + (b - a) * t * t * (3 - 2 * t);
    }
  }
  return OMEGA[OMEGA.length - 1][1];
};
const SPIN: number[] = [0];
for (let f = 1; f <= T.end + 2; f++) SPIN.push(SPIN[f - 1] + omegaAt(f - 0.5));
// the town is exactly on the evening terminator at T.cross (the Sun at +X in June)
const crossAngle = Math.acos(-Math.tan(TOWN.lat * D) * Math.tan(TILT)) - TOWN.lon * D;
const THETA0 = crossAngle - SPIN[T.cross];
export const thetaAt = (f: number) => {
  const i = Math.max(0, Math.min(SPIN.length - 2, Math.floor(f)));
  return THETA0 + SPIN[i] + (SPIN[i + 1] - SPIN[i]) * (f - i);
};

// ---------------------------------------------------------------- the camera
const K = (kf: [number, number][]) => (f: number) => chain(f, kf);
const yawK = K([[0, 90], [800, 90], [1050, 68], [1200, 90], [1330, 90], [1460, 0], [1960, 0], [2100, 90], [2250, 90]]);
const pitchK = K([[0, -40], [300, 8], [700, 10], [960, 24], [1060, 24], [1190, 4], [1330, 4], [1460, 90 - 23.44], [1960, 90 - 23.44], [2100, 28], [2250, 31]]);
const logSK = K(
  ([[0, 1000], [300, 380], [480, 380], [620, 262], [700, 270], [960, 62], [1070, 62], [1200, 300], [1330, 312], [1460, 400], [1720, 430], [1960, 410], [2100, 330], [2250, 345]] as [number, number][]).map(
    ([f, v]) => [f, Math.log(v)] as [number, number],
  ),
);
const cxK = K([[0, 960], [300, 1250], [480, 1250], [620, 1240], [700, 1240], [960, 960], [2250, 960]]);
const cyK = K([[0, 1500], [300, 640], [700, 640], [960, 620], [1070, 620], [1200, 650], [1330, 650], [1460, 680], [1960, 680], [2100, 650], [2250, 650]]);
const tmK = K([[0, 0], [700, 0], [960, 1], [1070, 1], [1200, 0], [2250, 0]]);
const rOrbK = K([[0, 3.2], [700, 3.2], [960, 6], [1070, 6], [1200, 3.2], [2250, 3.2]]);
const rSunK = K([[0, 1], [700, 1], [960, 1.8], [1070, 1.8], [1200, 1], [2250, 1]]);

export const scene = (f: number) => {
  const alpha = chain(f, ALPHA);
  const rOrb = rOrbK(f);
  const earth: V = [rOrb * Math.cos(alpha), rOrb * Math.sin(alpha), 0];
  const L = norm(mul(earth, -1));
  const tm = tmK(f);
  const target: V = mul(earth, 1 - tm);
  // a slow drift so the frame is never still
  const cam: Cam = {
    yaw: yawK(f) * D,
    pitch: pitchK(f) * D,
    s: Math.exp(logSK(f)),
    cx: cxK(f) + 5 * Math.sin(f / 131),
    cy: cyK(f) + 4 * Math.sin(f / 97 + 1),
    target,
  };
  const b = basis(cam.yaw, cam.pitch);
  return { alpha, earth, L, cam, b, theta: thetaAt(f), rOrb, rSun: rSunK(f) };
};

// overlays
const townA = K([[0, 1], [690, 1], [770, 0]]);
const axisP = K([[1180, 0], [1245, 1], [1300, 1], [1345, 0]]);
// the Sun fades only while it is out of frame (below it in June, above it in December), never half-seen
const sunA = K([[0, 1], [1700, 1], [1716, 0], [1936, 0], [1952, 1], [2250, 1]]);
const gridA = K([[1280, 0], [1400, 1], [1960, 1], [2080, 0]]);
const poleA = K([[1170, 0], [1220, 1], [2250, 1]]);
const orbitA = K([[740, 0], [830, 1], [1060, 1], [1160, 0]]);
const dayArc = K([[514, 0], [566, 1], [618, 1], [640, 0]]);
const nightArc = K([[626, 0], [678, 1], [736, 1], [764, 0]]);

const Space: React.FC = () => {
  const f = useCurrentFrame();
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.clearRect(0, 0, W, H);
    const st = scene(f);
    const { cam, b, earth, L, theta } = st;
    const ePos = project(earth, cam, b);
    const sPos = project([0, 0, 0], cam, b);
    const rE = cam.s;
    const rS = st.rSun * cam.s;
    // the orbit: back half, then the Sun, then the front half, then the Earth on it
    const oa = orbitA(f);
    const orbit = (front: boolean) => {
      if (oa <= 0.001) return;
      const pass = (from: number, to: number, alphaK: number, width: number) => {
        ctx.strokeStyle = `rgba(243,245,248,${alphaK * oa})`;
        ctx.lineWidth = width;
        ctx.beginPath();
        let pen = false;
        const n = Math.max(2, Math.ceil(((to - from) / (2 * PI)) * 360));
        for (let i = 0; i <= n; i++) {
          const t = from + ((to - from) * i) / n;
          const p = project([st.rOrb * Math.cos(t), st.rOrb * Math.sin(t), 0], cam, b);
          const vis = front ? p.z >= 0 : p.z < 0;
          if (vis) {
            if (!pen) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
            pen = true;
          } else pen = false;
        }
        ctx.stroke();
      };
      pass(0, 2 * PI, 0.13, 1.5);
      const trailEnd = Math.min(st.alpha, 3 * PI);
      if (trailEnd > PI + 0.01) pass(Math.max(PI, trailEnd - 2 * PI + 0.02), trailEnd, 0.6, 2.5);
    };
    const sa = sunA(f);
    const sunVisible = sa > 0.001 && sPos.x + rS * 2.3 > 0 && sPos.x - rS * 2.3 < W && sPos.y + rS * 2.3 > 0 && sPos.y - rS * 2.3 < H;
    const earthNode = () =>
      drawEarth(ctx, ePos.x, ePos.y, rE, b, L, theta, { grid: gridA(f), arctic: gridA(f) }, W, H);
    orbit(false);
    if (ePos.z < sPos.z) {
      earthNode();
      if (sunVisible) {
        ctx.globalAlpha = sa;
        drawSun(ctx, sPos.x, sPos.y, rS, f);
        ctx.globalAlpha = 1;
      }
      orbit(true);
    } else {
      if (sunVisible) {
        ctx.globalAlpha = sa;
        drawSun(ctx, sPos.x, sPos.y, rS, f);
        ctx.globalAlpha = 1;
      }
      orbit(true);
      earthNode();
    }
    // the lit half and the dark half, traced along the limb
    const da = dayArc(f);
    const na = nightArc(f);
    if (da > 0.001 || na > 0.001) {
      const phi = Math.atan2(-dot(L, b.U), dot(L, b.R));
      const arc = (centre: number, p: number, col: string) => {
        if (p <= 0.001) return;
        ctx.strokeStyle = col;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ePos.x, ePos.y, rE + 18, centre - (PI / 2) * p, centre + (PI / 2) * p);
        ctx.stroke();
      };
      arc(phi, da, SUN_RGBA(Math.min(1, da * 1.5)));
      arc(phi + PI, na, `rgba(243,245,248,${0.85 * Math.min(1, na * 1.5)})`);
    }
    // the tilt: the axis, the orbit's upright and the angle between them
    const ap = axisP(f);
    if (ap > 0.001) {
      const tip = (d: V, k: number) => project(add(earth, mul(d, k)), cam, b);
      const up: V = [0, 0, 1];
      ctx.setLineDash([10, 12]);
      ctx.strokeStyle = `rgba(243,245,248,${0.45 * ap})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const u0 = tip(up, 1.02);
      const u1 = tip(up, 1.02 + 0.5 * ap);
      ctx.moveTo(u0.x, u0.y);
      ctx.lineTo(u1.x, u1.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = `rgba(243,245,248,${0.95 * Math.min(1, ap * 1.4)})`;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (const sgn of [1, -1]) {
        const a0 = tip(mul(AXIS, sgn), 1.0);
        const a1 = tip(mul(AXIS, sgn), 1.0 + 0.55 * ap);
        ctx.beginPath();
        ctx.moveTo(a0.x, a0.y);
        ctx.lineTo(a1.x, a1.y);
        ctx.stroke();
      }
      // the arc from upright to the axis
      ctx.strokeStyle = `rgba(243,245,248,${0.7 * ap})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const n = 24;
      for (let i = 0; i <= n * ap; i++) {
        const t = (i / n) * TILT;
        const p = tip([Math.sin(t), 0, Math.cos(t)], 1.38);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
    // the town
    const ta = townA(f);
    if (ta > 0.001) {
      const n = surface(TOWN.lat, TOWN.lon, theta);
      if (dot(n, b.B) > 0.05) {
        const p = project(add(earth, n), cam, b);
        const vis = Math.min(1, (dot(n, b.B) - 0.05) * 8) * ta;
        // a ring that answers the crossing into night, once
        const since = f - T.cross;
        if (since >= 0 && since < 50) {
          const q = since / 50;
          ctx.strokeStyle = `rgba(243,245,248,${0.7 * (1 - q) * vis})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 12 + 40 * (1 - Math.pow(1 - q, 3)), 0, 2 * PI);
          ctx.stroke();
        }
        ctx.fillStyle = `rgba(10,18,34,${0.55 * vis})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 13, 0, 2 * PI);
        ctx.fill();
        ctx.fillStyle = `rgba(243,245,248,${vis})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 8, 0, 2 * PI);
        ctx.fill();
      }
    }
    // the North Pole: gold while the Sun is up, grey once it is down
    const pa = poleA(f);
    if (pa > 0.001 && dot(AXIS, b.B) > 0) {
      const p = project(add(earth, AXIS), cam, b);
      const lit = Math.max(0, Math.min(1, 0.5 + dot(AXIS, L) * 12));
      const col = lit > 0.5 ? '255,185,56' : '160,174,198';
      const ph = (((f - 1100) % 80) + 80) % 80 / 80;
      ctx.strokeStyle = `rgba(${col},${0.6 * (1 - ph) * pa * (0.3 + 0.7 * lit)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 12 + 30 * (1 - Math.pow(1 - ph, 3)), 0, 2 * PI);
      ctx.stroke();
      ctx.fillStyle = `rgba(10,18,34,${0.5 * pa})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13, 0, 2 * PI);
      ctx.fill();
      ctx.fillStyle = `rgba(${col},${pa})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 8.5, 0, 2 * PI);
      ctx.fill();
    }
  }, [f]);
  return <canvas ref={ref} width={W} height={H} style={{ position: 'absolute', inset: 0 }} />;
};

// ---------------------------------------------------------------- words
const LINE: React.CSSProperties = { fontFamily: fonts.inter, fontWeight: 500, fontSize: 64, letterSpacing: '-0.015em', color: INK, whiteSpace: 'nowrap' };
const Top: React.FC<{ children: React.ReactNode; y?: number }> = ({ children, y = 96 }) => (
  <div style={{ position: 'absolute', top: y, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>{children}</div>
);
const gold = { color: SUN };

/** A Build line that leaves behind a closing mask (Build has no leave of its own). */
const MaskOut: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const f = useCurrentFrame();
  if (f >= at + 14) return null;
  const t = Math.max(0, f - at) / 14;
  const y = -120 * Math.pow(t, 2.2);
  return (
    <div style={{ overflow: 'hidden', padding: '6px 0 14px', width: 1600, display: 'flex', justifyContent: 'center' }}>
      <div style={{ transform: `translateY(${y}%)` }}>{children}</div>
    </div>
  );
};

const Hours: React.FC = () => {
  const f = useCurrentFrame();
  if (f < 225 || f > 476) return null;
  const turns = (thetaAt(f) - thetaAt(232)) / (2 * PI);
  const h = Math.max(0, Math.min(24, Math.floor(turns * 24)));
  const a = Math.min(1, (f - 225) / 8) * (f > 466 ? Math.max(0, (476 - f) / 10) : 1);
  return (
    <Top y={196}>
      <div style={{ fontFamily: fonts.mono, fontSize: 40, color: 'rgba(243,245,248,0.78)', opacity: a, fontVariantNumeric: 'tabular-nums' }}>
        {String(h).padStart(2, ' ')} h
      </div>
    </Top>
  );
};

const TiltLabel: React.FC = () => {
  const f = useCurrentFrame();
  const ap = axisP(f);
  if (ap < 0.05) return null;
  const st = scene(f);
  const t = TILT / 2;
  const p = project(add(st.earth, mul([Math.sin(t), 0, Math.cos(t)], 1.58)), st.cam, st.b);
  return (
    <div
      style={{
        position: 'absolute',
        left: p.x,
        top: p.y,
        transform: `translate(-30%, -50%) translateY(${(1 - Math.min(1, ap * 1.2)) * 14}px)`,
        opacity: Math.min(1, ap * 1.5),
        fontFamily: fonts.inter,
        fontWeight: 500,
        fontSize: 40,
        color: INK,
      }}
    >
      23.4°
    </div>
  );
};

// the months, each named as the Earth passes it on the orbit
const MONTHS: { name: string; a: number }[] = [
  { name: 'June', a: PI },
  { name: 'September', a: 1.5 * PI },
  { name: 'December', a: 2 * PI },
  { name: 'March', a: 2.5 * PI },
];
const Months: React.FC = () => {
  const f = useCurrentFrame();
  const oa = orbitA(f);
  if (oa < 0.02 || f < 800 || f > 1170) return null;
  const st = scene(f);
  return (
    <>
      {MONTHS.map((m) => {
        // the frame the Earth reaches this month on its first lap
        let at = 800;
        while (at < 1060 && chain(at, ALPHA) < m.a + (m.a === PI ? 0.02 : 0)) at++;
        const p = Math.max(0, Math.min(1, (f - at) / 18));
        if (p <= 0) return null;
        const e = 1 - Math.pow(1 - p, 3);
        const out = st.rOrb + (Math.abs(Math.cos(m.a)) > 0.5 ? 2.1 : 1.35);
        const q = project([out * Math.cos(m.a), out * Math.sin(m.a), 0], st.cam, st.b);
        return (
          <div
            key={m.name}
            style={{
              position: 'absolute',
              left: q.x,
              top: q.y,
              transform: `translate(-50%, -50%) translateY(${(1 - e) * 16}px)`,
              opacity: e * oa,
              fontFamily: fonts.inter,
              fontWeight: 500,
              fontSize: 34,
              color: 'rgba(243,245,248,0.82)',
              whiteSpace: 'nowrap',
            }}
          >
            {m.name}
          </div>
        );
      })}
    </>
  );
};

const Copy: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <Top>
        <MaskOut at={186}>
          <div style={{ position: 'relative', width: 1600, height: 84 }}>
            <BlurSweep text="Why does night come?" at={4} speed={0.55} size={64} color={INK} x={800} y={40} font={fonts.inter} weight={500} />
          </div>
        </MaskOut>
      </Top>
      <Top>
        <Words text="Earth spins once a day" start={212} gap={5} arrive="rise" leaveAt={466} leave="rise" style={LINE} />
      </Top>
      <Top>
        <Words text="Sun side: day" start={488} gap={6} dur={20} arrive="rise" accent={['day']} accentStyle={gold} leaveAt={616} leave="rise" style={LINE} />
      </Top>
      <Top>
        <Words text="Far side: night" start={626} gap={6} dur={22} arrive="slide" leaveAt={756} leave="fall" style={LINE} />
      </Top>
      <RiseLine text="It also circles the Sun" at={792} gap={5} dur={24} leaveAt={914} size={64} weight={500} color={INK} y={132} />
      <Top>
        <Words text="once a year" start={928} gap={6} arrive="rise" leaveAt={1060} leave="rise" style={LINE} />
      </Top>
      <Top>
        <Words text="Its axis is tilted" start={1150} gap={7} dur={22} arrive="blur" leaveAt={1292} leave="rise" style={LINE} />
      </Top>
      <Top>
        <Words text="At the North Pole" start={1322} gap={5} arrive="rise" leaveAt={1446} leave="rise" style={LINE} />
      </Top>
      <Top>
        <Words text="the Sun never sets" start={1456} gap={5} arrive="rise" leaveAt={1580} leave="rise" accent={['Sun']} accentStyle={gold} style={LINE} />
      </Top>
      <Top>
        <Words text="for about six months" start={1590} gap={5} arrive="rise" leaveAt={1712} leave="rise" style={LINE} />
      </Top>
      <RiseLine text="Then six months of night" at={1726} gap={6} dur={24} leaveAt={1952} size={64} weight={500} color={INK} y={132} />
      <InkLine text="One day, six months long" times={[T.lockup, T.lockup + 14, T.lockup + 26, T.lockup + 38, T.lockup + 50]} tint="heat" accents={{ 1: SUN }} size={64} weight={500} color={INK} y={132} font={fonts.inter} />
    </>
  );
};

export const Film: React.FC = () => (
  <AbsoluteFill style={{ background: SPACE }}>
    <Space />
    <TiltLabel />
    <Months />
    <Hours />
    <Copy />
    <Sound />
  </AbsoluteFill>
);

export const duration = T.end;
