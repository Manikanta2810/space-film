# Space film: the brief

Make a 5-minute explainer film, rendered as an MP4, with the Cinetic skills in `.claude/skills/` (`cinetic` for the Remotion kit, the rules and the scripts; `cinetic-studio` for directing, pacing, effects and review). Read both SKILL.md files first, then the references they point to as each step needs them.

## Decisions already made with the user
- **Length and format:** 5:00 (300 s), 1920 x 1080, **60 fps** (18,000 frames). Register the film in `src/films.ts` with `fps: 60`.
- **Narration:** on-screen captions only, no voice. One short centred line at a time (2-6 words, Inter 500 about 64 px, sentence case), read time at least words / 3 + 0.5 s. Music and a few dry sound effects.
- **Topics (only these three):**
  1. **Stars and galaxies:** how a star is born (a nebula collapsing), fusion, how stars live and die (red giant, supernova, neutron star or black hole), elements made in stars, the Milky Way, our Sun's place in it, light-years, looking back in time.
  2. **Black holes and time:** what a black hole is, the event horizon, the accretion disk, gravity bending light (lensing), time dilation, the Interstellar idea of a planet near a black hole where 1 hour equals 7 years on Earth (the film's premise; say clearly that the effect is real physics and the number is the film's scenario).
  3. **Wormholes and the fifth dimension:** folding space to make a shortcut, Einstein-Rosen bridges, why none has ever been observed, and the extra-dimension / tesseract idea from Interstellar, clearly labelled as theory or science fiction.
- **Interstellar:** explain the science behind the film's ideas in our own visuals. Never use footage, stills, music, characters or a recreation of the film's look (no copy of its black hole "Gargantua", its ship or its tesseract set). Name the film only in captions.
- **Facts:** check every number against a reliable source (NASA, ESA, university pages) and list sources in `CREDITS.md`. Mark theory as theory.

## Suggested structure (adjust after writing the story)
| Chapter | Time | Frames (60 fps) |
|---|---|---|
| Opening (a question that sets up the film) | 0:00-0:15 | 0-900 |
| 1. Stars and galaxies | 0:15-1:45 | 900-6300 |
| 2. Black holes and time | 1:45-3:30 | 6300-12600 |
| 3. Wormholes and the fifth dimension | 3:30-4:45 | 12600-17100 |
| Ending (the opening image returns, changed) | 4:45-5:00 | 17100-18000 |

## How to build it quickly (the user asked for agents in parallel)
1. Write `BRIEF.md` and `BEATS.md` (story, concept, devices, one row per beat) for the whole film, and one shared world: deep space ground (never pure black, a deep navy like `#0A1222`), ink `#F3F5F8`, ONE accent with a meaning (for example starlight gold `#FFB938`), Inter for all words, one light direction per shot. Put the tokens in `src/films/main/world.ts`.
2. Put the timeline `T` and the film shell in `src/films/main/Film.tsx`: each chapter is a `<Sequence from={...}>` holding one component from its own file (`src/films/main/ch1-stars.tsx`, `ch2-blackholes.tsx`, `ch3-wormholes.tsx`, `opening.tsx`, `ending.tsx`). Chapter components work in local frames.
3. Spawn one subagent per chapter **in parallel**. Each owns only its own file(s), reads `world.ts`, never edits another chapter's file, type-checks with `npx tsc --noEmit`, and checks its own frames with `node scripts/frames.mjs sheet --frames ...` and `still --frame N --full`. Give each agent the chapter's beats, frame range and the joins in and out (what it receives from the previous chapter, what it hands to the next).
4. Heavy visuals: draw with canvas or WebGL in code. A black hole with lensing needs a fragment shader (WebGL through the kit's `GLView` or a three.js full-screen quad), not per-pixel JavaScript. `reference/earth-film/earth.ts` shows a per-pixel canvas globe (Natural Earth outlines from `world-atlas`) if an Earth shot is wanted.
5. Joins between chapters carry an object across (a star collapsing into the black hole, the lensed ring becoming the wormhole mouth). No cross-fades, no hard cut without a reason.

## Tooling notes learned on the Earth film (`reference/earth-film/`)
- `frames.mjs sheet` labels times as frame / 30 even for a 60 fps film; the real time is frame / 60.
- `sfx.mjs fit` also assumes 30 fps: pass `--hit` and `--len` in 30 fps frames (frame / 2).
- `frames.mjs check` and `motion` read the real fps from the file and are right.
- Music: `node scripts/sfx.mjs shortlist --mood "..."`, then `sfx.mjs music <id>`. The tracks run 1.5-3 min, so a 5-minute film needs two or three tracks, changed at chapter boundaries (each enters on a chapter's first idea). Calm, wondering beds suit this; the Earth film used "A New Life", so choose others.
- Render in parts to keep each job short: `node scripts/frames.mjs render --final --muted --range A-B --out out/part-N.mp4` per chapter, then `frames.mjs audio` and `frames.mjs mux out/part-*.mp4 --audio out/audio.wav --out out/main.mp4`.
- Run `frames.mjs check out/main.mp4` and fix every FIX line. Look at full-size stills of every beat with words and at strips of every join before calling it done.

## Delivery
- The full-quality master will be about 190 MB, too big for a normal git commit (100 MB limit). If `gh` is signed in, upload it as an asset of a GitHub release named `v1` in this repository.
- Also commit a web copy under 95 MB to `delivery/space-film-web.mp4` (H.264, yuv420p, AAC, about 2.3 Mbit/s: `ffmpeg -i out/main.mp4 -c:v libx264 -preset slow -b:v 2300k -maxrate 2600k -bufsize 5000k -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart delivery/space-film-web.mp4`). Check its size before committing.
- Commit the source, `BRIEF.md`, `BEATS.md`, `CREDITS.md` and a contact sheet (`delivery/contact-sheet.png`). Never commit `node_modules`, `out/`, `public/sfx` or `public/music` (already in `.gitignore`).
