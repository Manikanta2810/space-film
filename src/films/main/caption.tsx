// The film's one caption voice. Every chapter uses <Captions lines={...} /> with frames in its own local time.
// One short centred line at a time in the bottom band; words rise in one by one and the line leaves upward behind a
// mask that closes. A line shorter than its reading time (words / 3 + 0.5 s) throws, so it can never ship.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Words } from '../../kit';
import { CAPTION, CAPTION_Y, GOLD, readFrames } from './world';

export type Line = {
  /** local frame the first word starts to arrive */
  at: number;
  /** local frame the line starts to leave (it is gone 12 frames later) */
  out: number;
  text: string;
  /** words drawn in starlight gold (only words that ARE light: "light", "starlight", "glows") */
  gold?: string[];
};

export const Captions: React.FC<{ lines: Line[] }> = ({ lines }) => {
  lines.forEach((l, i) => {
    if (l.out - l.at < readFrames(l.text)) {
      throw new Error(`Caption "${l.text}" holds ${l.out - l.at} f, needs ${readFrames(l.text)} f`);
    }
    const next = lines[i + 1];
    if (next && next.at < l.out + 12) throw new Error(`Caption "${next.text}" starts before "${l.text}" has left`);
  });
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {lines.map((l) => (
        <div
          key={`${l.at}-${l.text}`}
          style={{ position: 'absolute', left: 0, right: 0, top: CAPTION_Y - 44, height: 88, display: 'flex', justifyContent: 'center', alignItems: 'center' }}
        >
          <Words
            text={l.text}
            start={l.at}
            gap={5}
            dur={22}
            arrive="rise"
            leaveAt={l.out}
            leave="rise"
            leaveDur={12}
            accent={l.gold ?? []}
            accentStyle={{ color: GOLD }}
            style={CAPTION}
          />
        </div>
      ))}
    </AbsoluteFill>
  );
};

/** Seconds to a caption line: cap(1.2, 3.8, 'Gravity pulls it in'). Times are local seconds at 60 fps. */
export const cap = (atS: number, outS: number, text: string, goldWords?: string[]): Line => ({
  at: Math.round(atS * 60),
  out: Math.round(outS * 60),
  text,
  gold: goldWords,
});
