# Lanternwick

**Status: Finished (v1.0, December 2026).** Playable on desktop and phones, installable, plays offline.

Wick is a small candle sprite lost in a moonlit forest strung with paper lanterns. Run and jump through six hand-built levels, gather ◆ embers, light the lanterns, and reach the glowing moon gate. Wick's flame is the key: dotted shade blocks only turn solid while your light touches them, so the path appears as you move. Hide the flame and it turns around: shade blocks vanish and pale moon blocks turn solid, which is the way to the moonflower hidden in each level.

**Play:** https://lanternwick-game.vercel.app · also in the [Foundry Arcade](https://foundry-arcade.vercel.app)

![Lanternwick: branches and embers in level 1](docs/screenshot.png)

## How to play

- Keyboard: ← → or A / D to move, Space / ↑ / W to jump (hold for a higher jump), ↓ / S / Shift to hide or show your flame, P or Esc to pause, Enter to continue on the end screen.
- Touch: arrow buttons on the left, 🌙 (hide your flame) and jump on the right.
- On a block that would vanish, the change waits until you jump off it, so nothing has to be swapped in mid-air (you still can).
- Wick has three flames. Thorns, water and moths each cost one. Hop on a moth from above to bop it.
- Touch a paper lantern to light it. It becomes your restart point and refills your flames.
- Each level has three stars: reach the moon gate, gather 75% of the embers, and beat the par time. Your best score per level is saved.
- Each level also hides one moonflower, reached by swapping between light and dark. Find all six and Wick burns blue. They don't change stars or scores.
- Levels: Lantern Path, Shadow Steps, Thorn Hollow, Lily Pond, Moth Grove, Moon Gate. Each one unlocks when you finish the one before.

## Run it locally

```
npm install
npm run dev        # http://127.0.0.1:5401
npm test
npm run build      # base "/"
BASE_PATH=/play/lanternwick/ npm run build   # or: npx vite build --base=/play/lanternwick/
```

On Git Bash for Windows, set `MSYS_NO_PATHCONV=1` before passing `BASE_PATH`.

## How it works

Vite and TypeScript, drawn on a 2D canvas, with no runtime dependencies. Levels are written with a small builder in `src/level.ts` (ground, branches, shade blocks, moon blocks, thorns, water, lily pads, embers, lanterns, moths) and live in `src/levels.ts`. `src/game.ts` holds the platforming rules apart from drawing: coyote time, jump buffering, variable jump height, one-way branches, moving lily pads and the light test for shade blocks. `src/render.ts` paints parallax lantern trees, mist, the moon and the tiles, then lays a darkness pass over everything with holes cut out around Wick and each lit lantern. All music and sound effects are synthesised in code with Web Audio (`src/audio.ts`): an original music-box waltz over a soft pad. `build/pwa-plugin.ts` writes a service worker that precaches the build relative to its own scope.

## Verification

- `npm test` (37 tests): a reachability search over each level's tiles confirms that each level's moon gate can be reached with Wick's real jump height and distance, and that no ember is buried in stone. A second search plays the real movement rules and shows every moonflower can be reached, but only by hiding the flame, and without ever swapping in mid-air. Movement tests cover standing, jump height and gap distance, falling into a pit and respawning, shade blocks holding Wick only when lit, jumping up through branches, lanterns as checkpoints, hiding the flame, bopping or bumping a moth, and thorns.
- Headless Chromium (Playwright): menu, how-to screen, play, pause (Space can't press a button by accident and Enter resumes), reaching the gate, the stars and score screen, the best score being saved, moving to the next level, every level's opening view, the 812×375 touch layout, and an offline reload under `/play/lanternwick/` served by the service worker. No console errors.
- A separate AI agent play-tested the live site in a browser.
- Not tested: real phones and how the music sounds on phone speakers.

## Known limitations

- Best scores are stored per device (localStorage). There's no online leaderboard.
- Built for landscape. Phones held upright show a smaller view of the level.

## Story

Part of Foundry's Arcade Classics set: quick, original takes on well-known genres for the Foundry Arcade, a hub of browser games aimed at roughly 11 to 13 year olds. A short side-scrolling platformer is a familiar genre. Lanternwick's own pieces are Wick, the paper-lantern forest, the light-revealed shade blocks, and all six levels.

## AI assistance and Zach's role

Claude Code (Anthropic) wrote the code, levels, synthesised audio and tests. Zach Shirley chose to build a quick set of original genre games for his arcade, set the rules for originality and publication, and owns the project.

## Attribution

- No third-party assets. Fonts come from the visitor's own system.

## License

All rights reserved; source is public to read.
