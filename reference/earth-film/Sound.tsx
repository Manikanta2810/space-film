// Sound locked to picture: a quiet bed that lifts on the pole reveal, and three dry effects where something changes.
import React from 'react';
import { Cues, Music, db } from '../../kit';
import { sfx } from '../../sfx';
import { thetaAt } from './Film';

// the frame the hour count reaches 24 (one whole turn after frame 232)
const fullTurn = () => {
  for (let f = 232; f < 480; f++) if (thetaAt(f) - thetaAt(232) >= 2 * Math.PI) return f;
  return 430;
};

export const Sound: React.FC = () => {
  const turn = React.useMemo(fullTurn, []);
  return (
    <>
      <Music src="music/bed.mp3" startFrom={20.93} volume={0.6} fadeIn={30} fadeOut={170} breaths={[1460]} breathLen={28} duck={[110, 1830]} />
      <Cues
        cues={[
          // the town crosses into night
          { at: 110, ...sfx['kenney-interface-bong_001'], volume: db(-12) },
          // 24 h: one spin done
          { at: turn, ...sfx['kenney-interface-tick_001'], volume: db(-15) },
          // "day" rolls to "night"
          { at: 628, ...sfx['kenney-interface-click_001'], volume: db(-16) },
          // the tilt arc closes
          { at: 1245, ...sfx['kenney-interface-click_001'], volume: db(-17) },
          // the pole's light goes out (equinox)
          { at: 1830, ...sfx['kenney-interface-bong_001'], volume: db(-13) },
        ]}
      />
    </>
  );
};
