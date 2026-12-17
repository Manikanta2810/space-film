// Sound locked to picture (film frames). Three licensed beds, each entering on its chapter's first idea and
// overlapping the previous one for about a second and a half at the boundary; a few dry effects on visual events.
// Levels: the beds are matched by measured loudness of the segments used (Daniel & Me -13.8, Sonor 03 -8.8,
// Home -11.2 LUFS); mux sets the master to -16 LUFS.
import React from 'react';
import { Cues, db, Music } from '../../kit';
import { sfx } from '../../sfx';
import { T } from './Film';

export const Sound: React.FC = () => (
  <>
    {/* opening + stars: spacious piano; its first lift (track 58 s) lands near the supernova */}
    <Music src="music/mixkit-daniel-me-566.mp3" startFrom={4} volume={0.6} fadeIn={30} enterAt={0} fadeOut={110} endAt={T.ch2 + 60} />
    {/* black holes and time: sparse and futuristic; its lift at track 80 s lands on "is seven years on Earth" */}
    <Music src="music/mixkit-sonor-03-561.mp3" startFrom={0} volume={0.33} fadeIn={40} enterAt={T.ch2 - 30} fadeOut={110} endAt={T.ch3 + 60} />
    <Cues
      cues={[
        { at: 1800, ...sfx['kenney-interface-bong_001'], rate: 0.7, volume: db(-14) }, // the cloud's core ignites
        { at: 2130, ...sfx['kenney-interface-click_001'], volume: db(-18) }, // helium forms
        { at: 3192, ...sfx['mixkit-2070'], rate: 0.6, volume: db(-10) }, // supernova peak
        { at: 4085, ...sfx['kenney-interface-bong_001'], rate: 0.8, volume: db(-16) }, // the new Sun lights
        { at: 5530, ...sfx['kenney-interface-tick_001'], volume: db(-16) }, // the light-year count reaches 365 days
        { at: 6515, ...sfx['mixkit-2070'], rate: 0.5, volume: db(-11) }, // the heavy star's last light: a black hole
        { at: 7300, ...sfx['kenney-interface-click_001'], volume: db(-18) }, // the probe crosses the horizon
        { at: 11280, ...sfx['mixkit-1049'], volume: db(-14) }, // one hour there, seven years on Earth
        { at: 13390, ...sfx['kenney-interface-bong_001'], rate: 0.8, volume: db(-15) }, // space folds shut
        { at: 13490, ...sfx['kenney-interface-click_001'], volume: db(-17) }, // the tunnel connects
        { at: 14500, ...sfx['mixkit-2070'], rate: 0.7, volume: db(-14) }, // the throat pinches shut
        { at: 15710, ...sfx['kenney-interface-bong_001'], rate: 0.9, volume: db(-16) }, // the tesseract unfolds
      ]}
    />
    {/* wormholes and the ending: hopeful; placed so its natural decay (track ~129 s) is the film's last seconds */}
    <Music src="music/mixkit-home-551.mp3" startFrom={39} volume={0.44} fadeIn={50} enterAt={T.ch3 - 30} fadeOut={150} />
  </>
);
