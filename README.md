# Paid in Full

A stealth and driving thriller set in the same world as rayanupadhyay.com. It follows Leo during Season 3, when `SEASON_PLANS.md` says he's in Dubai working off his family's debt to the Marigold Syndicate.

It's a static web game with no build step. Serve the folder and open `index.html`:

```bash
python3 -m http.server 8000
```

On GitHub Pages it's served at `rayanupadhyay.com/paidinfull/`.

## The story

| # | Chapter | Where | How it plays |
|---|---|---|---|
| 0 | The Ledger | Bangalore, then the plane | Painted cutscenes |
| 1 | Arrivals | Dubai International and the city | Walk to the van, then drive three deliveries around police posts. Get seen and you have to lose the police. |
| 2 | The Serenade | Dubai Marina | Stealth on a yacht: torch beams, takedowns, coins, a key card and a locked cabin |
| 3 | Deira | Spice Souk | A chase on foot through the alleys to the abra dock |
| 4 | Desert Road | City to dunes | A car chase. Kesar's SUVs ram you and lose grip in the sand. |
| 5 | Paid in Full | Jebel Ali Port | A stealth heist (passport, ledger), the confrontation with Kesar, then the escape |

Kesar's debt counter (Owed, top left) goes up through the game whatever Leo pays, which is the point of the story. The cutscenes follow the bible's dialogue rules: short lines, subtext and no monologues.

## Files

- `index.html`: the page, HUD, menus and styles.
- `js/core.js`: utilities, saving (`pif-*` keys in localStorage), input (keyboard, touch stick, gamepad), synthesised audio, the 2.5D canvas, lights and particles.
- `js/world.js`: tiles, collision, line of sight, the ground painter and the 2.5D buildings. It also builds the four maps: the city, the marina, the souk and the port.
- `js/actors.js`: people, guard AI (sight cones, light, hearing, suspicion, search, A* paths), cars, traffic on the road graph, and pursuit.
- `js/story.js`: dialogue, scenes, phone texts, painted cutscene cards and the six chapters.
- `js/r3d.js`: the 3D renderer.
- `js/main.js`: game state, chapters and checkpoints, the update loop, the 2.5D renderer, HUD and menus.
- `sw.js` and `manifest.webmanifest`: offline support and installing. Bump `VERSION` in `sw.js` whenever a file changes.
- `vendor/three-0.187.0.min.js`: Three.js r187 as one minified ES module, with its licence alongside.

## 3D and 2.5D

The game logic is all 2D (x, y on the ground). Two renderers read it:

- **3D (default):** Three.js r187 with a tilted top-down camera.
  - The ground is the 2.5D painter's tiles with the static lights baked into the textures.
  - Buildings are one merged mesh with lit-window textures, plus neon trims and a dithered see-through hole around Leo.
  - Characters and cars are low-poly. Torch beams and headlights are additive light fans on the ground.
  - **Quality:** Auto, Low, Medium or High in Settings.
  - **Frame-rate governor (`R3.govern`):** on Auto it drops a step (pixel ratio first, then shadows and lights) when frames fall below 45 fps, and climbs back after sustained 57+ fps. Phones start at Medium.
- **2.5D (fallback):** a canvas renderer with pseudo-3D roofs. It's used automatically if WebGL or the Three.js module fails, and you can choose it in Settings (turn off "3D world").

## Installing

- **iPhone and iPad:** open the site in Safari, then Share, then Add to Home Screen. It runs full screen and offline.
- **Android:** wrap it as a Trusted Web Activity, the same way the Mandalink APK is made. For example, with Bubblewrap:

  ```bash
  npx @bubblewrap/cli init --manifest https://rayanupadhyay.com/paidinfull/manifest.webmanifest
  ```

  Then add the signing key's fingerprint to `/.well-known/assetlinks.json` on the domain.
- **Windows:** package it with PWABuilder (pwabuilder.com) as an MSIX for the Microsoft Store or for sideloading. Or wrap the folder with Tauri for a standalone `.exe`. Edge and Chrome can also install it directly.

## Testing

There's no test suite. For a quick check, open `index.html?ch=N&cp=M` to jump to a chapter and checkpoint. `window.PIF` exposes the state for headless runs.
