// Space film: stars, black holes and time, wormholes and the fifth dimension. 5:00 at 60 fps (18,000 frames).
// One timeline T (film frames). Each chapter is one component in its own file, working in LOCAL frames (0 = its
// first frame). Chapters hand over through the pictures in world.ts (HANDOFF) at the boundary frames below.
import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { SPACE } from './world';
import { Opening } from './opening';
import { ChStars } from './ch1-stars';
import { ChBlackHoles } from './ch2-blackholes';
import { ChWormholes } from './ch3-wormholes';
import { Ending } from './ending';
import { Sound } from './sound';
import { Nebula } from './nebula';

export const T = {
  open: 0,
  ch1: 900, // 0:15 stars and galaxies
  ch2: 6300, // 1:45 black holes and time
  ch3: 12600, // 3:30 wormholes and the fifth dimension
  ending: 17100, // 4:45 the opening image returns, changed
  lockup: 17490, // the closing line starts (measured as the ending by frames.mjs check)
  end: 18000,
} as const;

// Every join as the first frame of its move and its length (film frames). Chapter agents report their exact frames.
export const JOINS: { at: number; len: number }[] = [
  { at: 780, len: 360 }, // opening -> ch1: the push into the lone star; its glow opens into the cloud
  { at: 6025, len: 420 }, // ch1 -> ch2: the camera settles on the heavy star, which collapses into a black hole
  { at: 12200, len: 640 }, // ch2 -> ch3: face-on return to the photon ring, which becomes the wormhole mouth
  { at: 16900, len: 260 }, // ch3 -> ending: the tesseract shrinks into the lone star; the ending eases back
];

export const Film: React.FC = () => (
  <AbsoluteFill style={{ background: SPACE }}>
    <Sequence from={T.open} durationInFrames={T.ch1 - T.open} name="Opening">
      <Opening />
    </Sequence>
    <Sequence from={T.ch1} durationInFrames={T.ch2 - T.ch1} name="1 Stars and galaxies">
      <ChStars />
    </Sequence>
    <Sequence from={T.ch2} durationInFrames={T.ch3 - T.ch2} name="2 Black holes and time">
      <ChBlackHoles />
    </Sequence>
    <Sequence from={T.ch3} durationInFrames={T.ending - T.ch3} name="3 Wormholes and the fifth dimension">
      <ChWormholes />
    </Sequence>
    <Sequence from={T.ending} durationInFrames={T.end - T.ending} name="Ending">
      <Ending />
    </Sequence>
    <Nebula />
    <Sound />
  </AbsoluteFill>
);

export const duration = T.end;
