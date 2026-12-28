# WIP: Doly + 3D cards (not published)

This branch keeps the work that was finished locally but never went live. `main` is
untouched, and GitHub Pages serves `main` only, so the live site does not change
while this branch exists.

Base: `main` at commit `5a46988` (the published games hero: full-width island scene,
heading pill, eight cards below the fold, Kahoot card last).

## What is here

- `main.js` - the published file plus one appended block: the games playroom
  pointer-driven 3D tilt (`window.__gtTiltBound`, sets `--gt-rx/--gt-ry/--gt-mx/--gt-my`
  on `.game-card` and `.feature.kahoot-card` on pointer move).
- `main.css` - the published file plus one appended block (740 lines): the CSS-3D
  playroom (`.play-scene`, `.gt-*`, per-game accent colours) and the Doly stage-one
  styles (`.doly-*`: water islands, sun and rays, bubbles, the chip, the party card).
- `doly.js` - Doly stage one: a hand-written WebGL dolphin, speech bubbles for right
  and wrong answers, the reward party and the learning path panel. It mounts into
  `.play-scene` / `.doly-scene` / `.game-stage`, so it needs the playroom markup to be
  on the page and a `<script src="doly.js"></script>` tag in `index.html`; neither is
  wired here yet. The file itself is unchanged from the local copy.

## Deliberately left out

- The games-hero markup and CSS from the same local snapshot: that work was published
  separately as `5a46988`, and the snapshot predates it.
- The `.gt-deco` decorative markup that sat inside the Kahoot card in the snapshot;
  the published card has a different layout, so it was not carried over.

## Before this can ship

1. Put the playroom / Doly markup on the games page and add the `doly.js` script tag.
2. Re-check the tilt against the published eight-card grid.
3. Preview it to the teacher's account owner and get an explicit yes, then publish
   from `main` as usual (index.html `?v=` hashes must be regenerated).
