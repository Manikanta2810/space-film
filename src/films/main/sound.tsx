// Sound locked to picture (film frames). Three licensed beds, each entering on its chapter's first idea and
// overlapping the previous one for about a second and a half at the boundary; a few dry effects on visual events.
// Levels: the beds are matched by measured loudness of the segments used (Daniel & Me -13.8, Sonor 03 -8.8,
// Home -11.2 LUFS); mux sets the master to -16 LUFS.
import React from 'react';
import { Music } from '../../kit';
import { T } from './Film';

export const Sound: React.FC = () => (
  <>
    {/* opening + stars: spacious piano; its first lift (track 58 s) lands near the supernova */}
    <Music src="music/mixkit-daniel-me-566.mp3" startFrom={4} volume={0.6} fadeIn={30} enterAt={0} fadeOut={110} endAt={T.ch2 + 60} />
    {/* black holes and time: sparse and futuristic; its lift at track 80 s lands on "is seven years on Earth" */}
    <Music src="music/mixkit-sonor-03-561.mp3" startFrom={0} volume={0.33} fadeIn={40} enterAt={T.ch2 - 30} fadeOut={110} endAt={T.ch3 + 60} />
    {/* wormholes and the ending: hopeful; placed so its natural decay (track ~129 s) is the film's last seconds */}
    <Music src="music/mixkit-home-551.mp3" startFrom={39} volume={0.44} fadeIn={50} enterAt={T.ch3 - 30} fadeOut={150} />
  </>
);
