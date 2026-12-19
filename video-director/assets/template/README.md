# Edit generator template

Copy this template at the start of the Build phase whenever the edit has more than one scene, more than one aspect ratio, or more than one music version; for a single short scene, hand-write one composition instead.

The generator was tested with HyperFrames 0.8.114 in 16:9 and 9:16. The local launcher refuses missing or mismatched project dependencies and does not install or update skills.

## Use

1. Create the video project directory. If the exact local dependency is missing, ask before running `npm install --save-dev --save-exact hyperframes@0.8.114` in it. Install missing HyperFrames skills separately only with approval (see the main SKILL.md).
2. Copy `kit.mjs`, `hyperframes-local.mjs`, `render-all.sh` and `build.example.mjs` (renamed `build.mjs`) into the project. This template does not need `init`; the generator creates its project files. For a standalone scaffold, run `node hyperframes-local.mjs init <new-directory> --non-interactive --example=blank --skill=general-video` from an already set up tool project, not from the destination. `init` requires an empty destination and can fetch a template from GitHub if it is not bundled; ask before that network access.
3. Put assets where `build.mjs` expects them (fonts, `assets/vendor/gsap.min.js`, clips, art, music, SFX). Reuse a local GSAP copy or obtain it from jsDelivr after approval. Set `HYPERFRAMES_BROWSER_PATH` to an existing Chrome/Chromium binary for browser checks, snapshots and renders.
4. Replace copy, ranges, focus points, sizes and timings with real values from your contact sheets, beat grid and font measurements.
5. `node build.mjs && node hyperframes-local.mjs check`, then snapshot each aspect, then `./render-all.sh`, then master.

## What kit.mjs gives you

- `configure({ accent, text, ink, display, body, grade, sourceW, sourceH, fps })`
- Markup: `vid(id, src, start, dur, mediaStart)`, `camWrap(id, inner)`, `line(id, text, { size, top, accent, split, ghost, font })`
- Scene runtime (inside every scene script): `cam(fx, fy, scale, {y})`, `camMove(sel, t, dur, from, to, ease)`, `slam`, `slamEach`, `out`, `chroma`, `flash`, `shake`, `alive`, `pulse`, `fadeIn`, and `ft()` (a fromTo that never pre-renders accents)
- Audio: `music(id, src, start, dur, mediaStart, lanePoints, gain)`, `sfx(id, src, start, dur, mediaStart, volume)`
- `writeProject({ duration, aspects, scenes, versions, sfx, index })` writes `compositions/<aspect>/`, `versions/`, `index.html` and `work/audio-plan.json` (input for `scripts/simmix.py`)

Aspect keys: `L` 1920x1080, `P` 1080x1920, `S` 1080x1080, `F` 1080x1350.
