# Beats

## Story
- **Person:** a viewer looking up at one star.
- **Goal:** know what that point of light is, where it came from and where its story can end.
- **Input:** one gold point of light in a navy sky.
- **Actions:** the point rewinds into the cold cloud it was born from; the cloud collapses and ignites; fusion makes light; stars swell and fade, or explode; the debris makes the atoms in us; the camera pulls back to the Milky Way, then measures light-years and finds that looking out is looking back; a heavy star collapses into a black hole; its horizon, its glowing disk, its bending of light and of time (GPS, then the *Interstellar* scenario); its ring opens as the mouth of a wormhole; space folds; a fifth dimension is proposed (theory, fiction); everything shrinks back to the point of light.
- **Result:** the same point of light, now read as a clock and a message from the past.
- One sentence: A star is born from a cloud, *but* the heaviest ones collapse, *so* they bend light and time, *and* if space can fold, *then* the story might go further than physics has proven.

Concept: **hero relay (one star's light carried through every chapter)**, because the three topics are the life story of one object: star -> black hole -> wormhole; rejected: a lecture of separate diagrams (nothing carried between chapters), a journey on a ship (would need a vehicle, too close to the film it explains).

## Devices
- **Opening:** frame 0 already moving: the shared sky drifting, one gold star at the centre, the camera creeping in; the question builds word by word.
- **Type treatment:** one caption voice for the whole film (`caption.tsx`: Inter 500 64 px, words rise in, the line leaves upward behind a closing mask), gold only on words that are light. Labels on diagrams sit on the object (Inter 38 px), never on plates.
- **Joins** (all carry the star or its remains at the frame centre (960, 470), the shared sky behind; `world.ts HANDOFF`):
  - opening -> ch1 (f900): **camera into the object**: the push into the lone star continues; its glow opens into the cloud it was born from.
  - ch1 -> ch2 (f6300): **carry the subject**: the heavy blue-white star at the centre collapses into the black hole.
  - ch2 -> ch3 (f12600): **match on shape**: the photon ring (radius 206 px) becomes the rim of the wormhole's mouth.
  - ch3 -> ending (f17100): **camera out of the object**: the tesseract shrinks to the lone gold star.
  - Inside chapters: continuous camera moves (pull-backs, pushes, tilts) through one scene each; no cross-fades.
- **Spectacle:** ch1 the supernova (1.5-2.5 s, debris filling the frame); ch2 the lensed accretion disk (the poster).
- **Scale jump:** ch1 the pull-back from the Sun to the whole Milky Way.
- **Data:** Odometer counters (Geist Mono) for the light-year ruler and the *Interstellar* clocks (1 hour vs 7 years).
- **Living ground:** faint cold gas (`nebula.tsx`, cool tints only, screen-blended over every chapter) drifts outward from the centre as if the camera flies slowly forward, and turns round for the ending's pull-back (f17060-17180). It keeps every half second of the film changing while the subjects stay small and centred.
- **Ending:** the lone star returns; the sky drifts; the closing line holds with music only, no effect.

## Script and beats (60 fps; captions in local seconds, `cap(at, out, text)`; global frame = chapter start + local s x 60)

### Opening — film 0-900 (0:00-0:15), owner: lead
| # | local s | composition | sees | captions | moves |
|---|---|---|---|---|---|
| O1 | 0-6.6 | object (one star) | the shared sky, one gold star at the centre | 0.15-3.3 "Every point of light up there" (gold: light) / 3.7-6.6 "is a star, like our Sun" | slow push (sky zoom 1.0 -> 1.12), gentle rotation |
| O2 | 6.8-15 | macro (the star grows) | the star brightens, its rays turn | 7.0-10.0 "Each one is born, shines and dies" / 10.4-13.8 "So where does a star's story end?" | push accelerates into the star (zoom to 1.35 at f900, `HANDOFF.star`) |

### Chapter 1 — Stars and galaxies — film 900-6300 (local 0-5400), owner: ch1 agent, `ch1-stars.tsx`
| # | local s | composition | sees | captions | moves / join |
|---|---|---|---|---|---|
| 1.1 | 0-15 | object -> macro | the star's glow opens into a cold cloud of gas and dust (cool blue-grey particles); the star fades into it as if rewound; the cloud swirls and falls inward; its core warms from cool to gold; at 15 s it ignites | 0.3-3.1 "It began as a cold cloud" / 3.5-5.8 "of gas and dust" / 6.2-8.6 "Gravity pulls it in" / 9.0-11.8 "The core gets hotter and denser" / 12.2-15.0 "until it starts to fuse hydrogen" | receives `HANDOFF.star` at local 0 (sky zoom 1.35); camera pulls back as the cloud forms; particles accelerate inward (exponential) |
| 1.2 | 15.4-25 | macro diagram (scale jump in: inside the core) | four hydrogen nuclei ("H") meet and fuse into one helium ("He"); gold light leaves as rays | 15.4-17.9 "Hydrogen fuses into helium" / 18.3-21.2 "and the energy escapes as light" (gold: light) / 21.6-24.8 "The Sun's core: about 15 million °C" | camera dives into the core, nuclei drift and collide (each collision before/during/after) |
| 1.3 | 25-45 | object -> split | back out: a Sun-like star swells into a red giant, sheds a shell and leaves a white dwarf; then a heavier blue-white star beside it collapses and explodes (supernova, the spectacle 1.5-2.5 s), leaving two outcomes labelled "neutron star" and "black hole" | 25.0-28.4 "The Sun will shine for billions of years" / 28.8-31.6 "then swell into a red giant" / 32.0-34.8 "and shrink to a white dwarf" / 35.2-37.8 "Heavier stars end violently" / 38.2-40.6 "in a supernova" / 41.0-44.6 "leaving a neutron star or a black hole" | swell with slow surface life; the supernova's debris fills the frame and carries into 1.4 |
| 1.4 | 45-55 | quantity | debris particles become labelled element tokens (C, O, Ca, Fe); they drift together into a new star with a small blue planet | 45.0-47.6 "Stars forge the elements" / 48.0-50.6 "carbon, oxygen, calcium, iron" / 51.0-54.6 "The atoms in you were made in stars" | tokens arrive in a compressing cadence and flow inward |
| 1.5 | 55-68.4 | wide (the scale jump) | log pull-back from the new Sun (gold marker) out to the whole Milky Way, tilted spiral; a line from the Sun to the centre labelled "26,000 light-years" | 55.2-57.6 "Our Sun is one star" / 58.0-60.8 "among 100 to 400 billion" / 61.2-63.6 "in the Milky Way" / 64.0-67.8 "26,000 light-years from the centre" | `logScale` pull-back, galaxy turning slowly |
| 1.6 | 68.4-79 | diagram (a ruler of light) | a pulse of gold light runs along a ruler; an Odometer counts days to 1 year; label "9.5 trillion km" | 68.6-71.2 "A light-year is a distance" (gold: light-year) / 71.6-74.8 "how far light travels in a year" (gold: light) / 75.2-78.4 "about 9.5 trillion kilometres" | the pulse moves at constant speed (a real rate), camera follows it |
| 1.7 | 79-90 | split -> object | Sun -> Earth with light taking "8 min 20 s"; the far small spiral of Andromeda with "2.5 million years"; then the camera settles on one star at the centre: the heavy blue-white star (`HANDOFF.heavy`) | 79.0-81.84 "Sunlight takes 8 minutes to reach us" (gold: Sunlight) / 82.2-85.2 "Andromeda's light: 2.5 million years" (gold: light) / 85.6-89.0 "Looking out is looking back in time" | ends on `HANDOFF.heavy` at local 5400 (no caption after 89.0 + 12 f) |

### Chapter 2 — Black holes and time — film 6300-12600 (local 0-6300), owner: ch2 agent, `ch2-blackholes.tsx`
| # | local s | composition | sees | captions | moves / join |
|---|---|---|---|---|---|
| 2.1 | 0-10.8 | object | the heavy star collapses inward; its light goes out; a dark shadow appears and the sky around it starts to lens (shader); a few gold rays fall in and do not come back | 0.4-3.2 "The heaviest stars collapse" / 3.6-6.4 "into a black hole" / 6.8-10.6 "gravity so strong not even light escapes" (gold: light) | receives `HANDOFF.heavy`; collapse accelerates (expo-in) then the lensing settles |
| 2.2 | 10.8-17.6 | diagram on the object | a dashed ink circle drawn round the shadow, labelled "event horizon"; a small probe crosses it and its signal never returns | 11.0-13.8 "Its edge is the event horizon" / 14.2-17.4 "Past it, there is no way back" | the circle traces on; the probe accelerates in |
| 2.3 | 17.6-28 | object (tilt) | gas spirals in and forms a glowing gold/ember disk; the camera tilts from face-on to about 75 degrees so the far side of the disk appears lensed over the top; one side brighter (Doppler beaming) | 17.8-20.6 "Gas spirals in around it" / 21.0-23.8 "heated until it glows" (gold: glows) / 24.2-27.6 "This is the accretion disk" | camera tilt with `chain`; disk rotates |
| 2.4 | 28-49 | **spectacle / poster** -> diagram | the lensed disk at full size (poster frame); gold light paths drawn bending over the hole; then a small diagram: a star's light bending past the Sun at an eclipse (1919); then our own soft ring of light round a shadow labelled "2019" | 28.0-30.8 "Its gravity also bends light" (gold: light) / 31.2-34.2 "Light from behind curves around it" (gold: Light) / 34.6-38.2 "so we see the far side of the disk" / 38.6-41.4 "Einstein predicted this in 1915" / 41.8-45.0 "An eclipse confirmed it in 1919" / 45.4-48.8 "In 2019 we photographed one" | slow orbit of the camera round the disk; the poster frame is about local 30 s (film 8100) |
| 2.5 | 49-71 | split (two clocks) | gravity bends time: two clocks, one far, one near the hole, hands at different speeds; GPS: a satellite round a small Earth, "+38 µs a day"; the near clock moves closer and slows almost to a stop | 49.4-52.2 "Gravity bends time too" / 52.6-55.8 "Near a strong mass, clocks run slower" / 56.2-59.0 "GPS satellites feel it daily" / 59.4-62.8 "Their clocks gain 38 microseconds a day" / 63.2-66.0 "Closer to a black hole" / 66.4-70.6 "the effect grows enormous" | clocks tick at real ratios; camera pushes toward the hole |
| 2.6 | 71-105 | split (planet / Earth) -> object | a small planet orbits close to the black hole; beside it Earth; the planet's clock counts 0 -> 60 min while an Odometer on Earth counts 0 -> 7 years; then the disk fades and the camera returns face-on, leaving only the shadow and the photon ring (`HANDOFF.ring`) | 71.0-73.6 "In the film Interstellar" / 74.0-76.8 "a planet orbits close to one" / 77.2-79.6 "One hour there" / 80.0-82.8 "is seven years on Earth" / 83.4-86.2 "The effect is real physics" / 86.6-89.8 "The number is the film's scenario" / 90.2-93.6 "It needs a huge, fast-spinning black hole" / 94.0-97.0 "Time does not run the same everywhere" | ends on `HANDOFF.ring` at local 6300; last caption leaves by 103.5 s |

### Chapter 3 — Wormholes and the fifth dimension — film 12600-17100 (local 0-4500), owner: ch3 agent, `ch3-wormholes.tsx`
| # | local s | composition | sees | captions | moves / join |
|---|---|---|---|---|---|
| 3.1 | 0-17.4 | object -> diagram sheet | the photon ring becomes the rim of a mouth with a different sky inside (seed 2); pull back: space drawn as a sheet (ink grid in perspective) with two gold points far apart; light goes the long way; the sheet folds until they nearly touch; a tunnel joins them | 0.4-3.2 "What if space could fold?" / 3.6-6.4 "Picture space as a sheet" / 6.8-9.4 "Two places, far apart" / 9.8-12.6 "Fold it, and they nearly touch" / 13.0-16.2 "A tunnel could join them" | receives `HANDOFF.ring`; sheet folds with `chain` |
| 3.2 | 17.4-39 | object (embedding diagram) | the tunnel as a wormhole: two flared funnels joined at a throat, a turning wireframe; label "1935"; the throat pinches shut; a cool ring labelled "exotic matter" props it open | 17.4-19.8 "This is a wormhole" / 20.2-23.6 "Einstein and Rosen found it in 1935" / 24.0-26.6 "in the maths of gravity" / 27.0-30.0 "None has ever been observed" / 30.4-33.6 "It would collapse in an instant" / 34.0-38.2 "unless something exotic held it open" | wireframe turns slowly; pinch accelerates |
| 3.3 | 39-75 | object (4D) -> object (the star) | pull out from the wormhole to our world as a cube with a time arrow; the fifth dimension as a direction beyond it; a tesseract (4D hypercube, projected wireframe) turning; moments laid out as slices along an axis ("time as a place"); then everything shrinks into one gold point of light (`HANDOFF.lone`) | 39.4-42.2 "Interstellar goes one step further" / 42.6-45.6 "a fifth dimension beyond our four" / 46.0-49.2 "Three of space, one of time" / 49.6-52.6 "A tesseract is a 4D cube" / 53.0-56.2 "seen here as its 3D shadow" / 56.6-60.0 "In the film, time becomes a place" / 60.4-63.4 "This part is science fiction" / 63.8-67.2 "Extra dimensions are only theory" / 67.6-71.6 "None has ever been detected" | hypercube rotates in the xw and zw planes; ends on `HANDOFF.lone` at local 4500 |

### Ending — film 17100-18000 (0:04:45-0:05:00), owner: lead
| # | local s | composition | sees | captions | moves |
|---|---|---|---|---|---|
| E1 | 0-6 | object (the lone star) | the opening's star returns; the sky drifts; a thin gold thread of its light reaches toward the viewer | 0.3-2.8 "Look up again" / 3.2-6.0 "That light left long ago" (gold: light) | slow pull-back (zoom 1.0 -> 0.92) |
| E2 | 6-15 | object (lockup) | the star, the sky around it; the closing line holds while the sky keeps turning; music rings out, no effect | 6.4-14.6 "Every star is a clock, and a story" | creep; last 1.5 s nearly still |

Poster frame: film 8100 (ch2 local 1800), the lensed gold disk round the shadow, one side brighter, the sky bent around it.

## Join test
Checked on the final master (`frames.mjs joins --file out/main.mp4`, every move sampled from 2 frames before to 4 after):
- f780+360 opening -> ch1: the push into the lone star continues without a cut; the glow opens into the cloud. Pass.
- f6025+420 ch1 -> ch2: the camera settles on the heavy star at the centre and it collapses in place. Pass.
- f12200+640 ch2 -> ch3: face-on photon ring at (960, 470) holds its size and becomes the mouth rim; "What if space could fold?" lands on it. Pass.
- f16900+260 ch3 -> ending: the tesseract shrinks to the lone gold star at the centre; the reversed flight and "Look up again" follow. Pass.

## Fix log
- Opening measured 75 % still (a sub-pixel sky drift does not register): added the forward flight layer, turning rays and a wider log zoom.
- ch1 caption "Sunlight takes 8 minutes to reach us" was 2 frames short of its read time: out moved to 81.84 s.
- ch3's opening push did not match ch2's end speed (0.16 vs 0.126 in log distance): matched, part re-rendered.
- First full `check`: 7 FIX lines. Pace: 516 of 599 half-seconds almost unchanged (21 stretches over 2.5 s, longest 49 s), because the film is small bright subjects on a large still ground; dead holds at 872, 1183, 3680, 3710, 4917, 5961, 6264, 16977; 8 s sparse at 202.5 s (the ring alone); 3.5 s near-empty at 282 s (the lone star). Fix: the living ground (`nebula.tsx`), tuned on the measured frames before rendering (pace of the layer alone at least 0.014 every half second). Whole film re-rendered.
- The music lines were false: `check` divided `enterAt` by 30 for a 60 fps film and wanted every bed to reach the end of the film, ignoring `endAt` (the first two beds hand over on purpose). Fixed in `scripts/frames.mjs` (reads the film's fps from `src/films.ts`, a bed must last until its `endAt`); the bed frames in `sound.tsx` are written as literal numbers so the checker can read them. Measured on the master (1-second RMS): no gap anywhere; the quietest second is -36 dBFS (the final fade), the bed handovers at 104-106 s and 209-211 s stay between -19 and -25 dBFS.
- Second full `check`: pass, no FIX lines (stillness 8.9 %, longest still 11 f at 17080; 2 slow half-seconds at 284.5 s).
- Remaining LOOK lines, accepted: no motion-library pieces imported (every visual is drawn in canvas/WebGL for this subject); all captions arrive by the same rise (one caption voice is a deliberate choice for a 5-minute captioned explainer).
