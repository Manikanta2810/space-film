# space-film

A Remotion film project made with the Cinetic kit. The task, decisions and delivery steps are in `SPACE_BRIEF.md`: read it first. The skills are in `.claude/skills/cinetic` and `.claude/skills/cinetic-studio`.

- Install: `npm install` (Remotion downloads its own headless Chromium on the first render). ffmpeg must be on the PATH.
- Every command runs from this folder: `node scripts/frames.mjs ...`, `node scripts/sfx.mjs ...`.
- `reference/earth-film/` is a finished 37.5 s film from the same kit (60 fps, one camera, per-pixel canvas globe). It is outside `src/`, so it is not compiled.
