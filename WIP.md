# Doly + the 3D games page (published)

This branch was parked while the work was unfinished. It is now live on `main`, so
this file only records what shipped and how it hangs together.

## What is live

- `doly.js` - Doly, the dolphin guide: a hand-written WebGL dolphin on a water-islands
  banner (`.play-scene` on the games page), the learning-path strip under it, the
  encouragement chip in the game stage head, speech bubbles for right and wrong
  answers, and the end-of-game celebration with stars and "play again".
  It follows the page language: switching language rebuilds the scene and the strip.
  Without WebGL it falls back to a flat SVG Doly.
- `main.js` - the pointer-driven 3D tilt for the eight game boxes (`.gh-tile`) and the
  Kahoot card, plus the playroom markup hooks the CSS expects.
- `main.css` - the playroom and Doly styles (`.play-scene`, `.doly-*`, `.gt-*`,
  the `.gh-tile` tilt) appended to the published sheet.

## How the page is put together now

Heading pill over the island scene -> the eight chests and their eight boxes -> Doly's
banner and the learning path -> the game stage (opens in place when a box is clicked)
-> the Kahoot card. The old static learning-path strip was removed: Doly's strip
carries the same steps plus the three later stages.

## Publishing

Bump the `?v=` hashes in `index.html` for `main.css`, `main.js` and `doly.js` on every
change; GitHub Pages serves `main` only.

## Owner tools (local, not published yet)

- `content.json` + loader in `js/main.js` (`applyContent`): lesson slots, home notice,
  extra YouTube videos, all overridable without touching the page code.
- `admin.html`: password + GitHub token, edits that file and commits it.
- Lesson time card on the home page: teacher's Cairo time and the visitor's own zone,
  with a country picker and daylight-saving handled on both sides.
- Book reader (`html/lesson.html`): right-click, long-press, dragging and selecting are
  no longer blocked; a zoomed page pans sideways instead of turning.
