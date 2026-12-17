// The film's one world: shared by every chapter. Never redefine these in a chapter file.
// Ground: deep space navy (never pure black). Ink: near white. ONE accent: starlight gold, used only for light
// itself (a star, starlight, the glowing disk, the word "light"). One light direction per shot.
import { fonts } from '../../kit';

export const W = 1920;
export const H = 1080;
export const FPS = 60;

// ---------------------------------------------------------------- tokens
export const SPACE = '#0A1222'; // the ground, everywhere
export const SPACE_DEEP = '#060C18'; // only inside a black hole's shadow or a wormhole's throat (darker, still not black)
export const INK = '#F3F5F8'; // words, diagrams
export const INK_DIM = 'rgba(243,245,248,0.55)'; // secondary diagram lines, labels that are not the read
export const GOLD = '#FFB938'; // starlight: the accent, about a tenth of the frame or less
export const GOLD_HOT = '#FFE2A8'; // the white-hot centre of a star or the photon ring
export const COOL = '#9FB4D8'; // cold gas, dust, the far side of things (a tint of the ground's hue, not a second accent)
export const EMBER = '#E2683A'; // ONLY for a red giant's surface and the outer accretion disk (cooler light of the same family)

export const gold = (a: number) => `rgba(255,185,56,${a})`;
export const ink = (a: number) => `rgba(243,245,248,${a})`;
export const cool = (a: number) => `rgba(159,180,216,${a})`;

// ---------------------------------------------------------------- type
// Captions: one short centred line at a time, Inter 500, 64 px, sentence case, no full stop.
export const CAPTION = {
  fontFamily: fonts.inter,
  fontWeight: 500,
  fontSize: 64,
  letterSpacing: '-0.012em',
  color: INK,
  whiteSpace: 'nowrap' as const,
};
// The caption band: lines are centred on this y. Keep the picture's subject above ~820 px.
export const CAPTION_Y = 930;
// Small labels on diagrams (element names, distances): Inter 500, 36-40 px, INK or INK_DIM. Never under 32 px.
export const LABEL = { fontFamily: fonts.inter, fontWeight: 500, fontSize: 38, letterSpacing: '-0.005em', color: INK, whiteSpace: 'nowrap' as const };
// Numbers that count (odometers, clocks): Geist Mono only for figures.
export const FIGURE = { fontFamily: fonts.mono, fontWeight: 500, fontSize: 44, color: INK, fontVariantNumeric: 'tabular-nums' as const };

// ---------------------------------------------------------------- composition
// The subject's centre in every handoff picture (above centre: the caption owns the bottom band).
export const CX = 960;
export const CY = 470;

// ---------------------------------------------------------------- deterministic randomness
export const rnd = (i: number, seed = 1) => {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

// ---------------------------------------------------------------- the shared starfield
// One sky for the whole film. Stars live on a virtual plane (units: px at zoom 1, centred on the frame's centre);
// the camera zooms about (CX, CY) and rotates slowly. Every chapter draws the same sky with drawStars so the joins
// match. Cost: ~1200 arcs a frame, cheap.
export type Sky = {
  zoom?: number; // 1 = the handoff framing; >1 pushes in (stars spread out and get brighter)
  rot?: number; // radians
  alpha?: number; // 0..1 overall
  dx?: number; // pan in px (screen)
  dy?: number;
  count?: number; // default 1200
  seed?: number; // default 1 (the film's sky); a different seed is a different place (inside a wormhole)
  f?: number; // frame, for a slow twinkle
};
export const drawStars = (ctx: CanvasRenderingContext2D, s: Sky = {}) => {
  const zoom = s.zoom ?? 1;
  const rot = s.rot ?? 0;
  const alpha = s.alpha ?? 1;
  const n = s.count ?? 1200;
  const seed = s.seed ?? 1;
  const f = s.f ?? 0;
  if (alpha <= 0.002) return;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const span = 2600; // the plane is wider than the frame so a rotation never shows an edge
  for (let i = 0; i < n; i++) {
    const u = rnd(i, seed) - 0.5;
    const v = rnd(i + 5000, seed) - 0.5;
    const m = Math.pow(rnd(i + 9000, seed), 3.2); // most stars faint, a few bright
    const px = u * span;
    const py = v * span;
    const x = CX + (px * cr - py * sr) * zoom + (s.dx ?? 0);
    const y = CY + (px * sr + py * cr) * zoom + (s.dy ?? 0);
    if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
    const tw = 0.82 + 0.18 * Math.sin(f / (40 + 60 * rnd(i + 3000, seed)) + i);
    const r = (0.55 + 1.5 * m) * Math.min(1.8, Math.sqrt(zoom));
    const a = (0.22 + 0.78 * m) * tw * alpha;
    const hue = rnd(i + 7000, seed);
    ctx.fillStyle = hue > 0.9 ? `rgba(255,214,160,${a})` : hue < 0.12 ? `rgba(190,208,255,${a})` : `rgba(243,245,248,${a})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
};

// ---------------------------------------------------------------- one star (the film's motif)
// A star as a point of light: a hot core and a soft gold glow. The handoff pictures use exactly these values.
export const drawStar = (ctx: CanvasRenderingContext2D, x: number, y: number, core: number, glow: number, a = 1, tint = GOLD) => {
  if (a <= 0.002) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, glow);
  const t = tint === GOLD ? '255,185,56' : tint === EMBER ? '226,104,58' : '243,245,248';
  g.addColorStop(0, `rgba(${t},${0.55 * a})`);
  g.addColorStop(0.25, `rgba(${t},${0.18 * a})`);
  g.addColorStop(1, `rgba(${t},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, glow, 0, Math.PI * 2);
  ctx.fill();
  const c = ctx.createRadialGradient(x, y, 0, x, y, core);
  c.addColorStop(0, `rgba(255,248,232,${a})`);
  c.addColorStop(0.55, `rgba(255,226,168,${a})`);
  c.addColorStop(1, `rgba(${t},0)`);
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.arc(x, y, core, 0, Math.PI * 2);
  ctx.fill();
};

// ---------------------------------------------------------------- the handoff pictures (joins between files)
// At a chapter's first frame it must draw exactly what the previous chapter drew on its last frame; both read these.
// Every handoff: ground SPACE, drawStars(ctx, { zoom, rot: 0, f }) behind, no caption on screen (the last line has
// left at least 12 frames before the boundary; the next one starts at least 12 frames after).
export const HANDOFF = {
  // opening -> ch1 (film frame 900): the lone star the opening pushed in on, about to become the cloud's heart
  star: { x: CX, y: CY, core: 9, glow: 90, skyZoom: 1.35 },
  // ch1 -> ch2 (film frame 6300): a heavy blue-white star, which ch2 collapses into a black hole
  heavy: { x: CX, y: CY, core: 30, glow: 170, skyZoom: 1, tint: INK },
  // ch2 -> ch3 (film frame 12600): the black hole seen face-on with no disk: a dark shadow and its thin bright photon
  // ring of lensed light; ch3 turns the ring into the mouth of a wormhole
  ring: { x: CX, y: CY, shadow: 190, ring: 206, width: 7, color: GOLD_HOT, skyZoom: 1 },
  // ch3 -> ending (film frame 17100): the lone star again, as the opening began
  lone: { x: CX, y: CY, core: 9, glow: 90, skyZoom: 1 },
} as const;

/** The photon ring as ch2 ends and ch3 begins: dark shadow, thin gold-white ring, a soft inner and outer glow. */
export const drawRing = (ctx: CanvasRenderingContext2D, x: number, y: number, shadow: number, ring: number, width: number, a = 1) => {
  if (a <= 0.002) return;
  ctx.fillStyle = SPACE_DEEP;
  ctx.globalAlpha = a;
  ctx.beginPath();
  ctx.arc(x, y, shadow, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(x, y, ring - 40, x, y, ring + 60);
  g.addColorStop(0, 'rgba(255,185,56,0)');
  g.addColorStop(0.4, 'rgba(255,185,56,0.28)');
  g.addColorStop(1, 'rgba(255,185,56,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, ring + 60, 0, Math.PI * 2);
  ctx.arc(x, y, Math.max(0, ring - 40), 0, Math.PI * 2, true);
  ctx.fill();
  ctx.strokeStyle = GOLD_HOT;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, ring, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
};

/** Minimum on-screen frames for a caption: (words / 3 + 0.5) s at 60 fps. */
export const readFrames = (text: string) => Math.ceil((text.trim().split(/\s+/).length / 3 + 0.5) * FPS);
