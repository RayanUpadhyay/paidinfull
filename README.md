# Paid in Full

![Paid in Full](promo/paidinfull-part1-wide.png)

A first-person stealth, shooting and driving thriller, drawn in the same style as the 3D city on rayanupadhyay.com.

**What it's about:** Leo is in debt. His father signed for a loan the family can't pay, and a man in Dubai, Kesar, says Leo can work it off. Leo flies out, and the number keeps growing (damages, interest, costs) until the only way to pay it off is to take the ledger itself. A prologue, eight chapters and an epilogue.

- **The story:** Leo paying off the debt, from Bangalore to Dubai and the port at Jebel Ali.
- **Free roam:** Dubai after Part 1, with side jobs, fist fights, doors to go through, a day and night, and people on the streets.

The story notes are in `STORY.md`.

## Past Due: the sequel

*Past Due* is the sequel to Paid in Full. It's in the `pastdue/` folder, with its own page, save and Android app, and it's drawn in the site's 3D style.

It has its own site, **[pastdue.rayanupadhyay.com](https://pastdue.rayanupadhyay.com)**: the Vercel project `pastdue`, deployed from this repo's `main` branch. Its build is `tools/build-pastdue-site.sh`, named in the project's settings (Build Command `sh tools/build-pastdue-site.sh`, Output Directory `out`), not in a `vercel.json`, so it doesn't touch Paid in Full's site. It puts `pastdue/` at the top with `js/`, `vendor/` and the theme (`music/`) beside it; without `music/` the theme 404s there and the old music plays instead. `node tests/theme.js` checks the theme starts on both title screens, and with `PD_SITE` set, on Past Due's site as that script builds it.

The page's `../js/` paths still work there, because at the top of a domain `../` stays at the top. paidinfull.rayanupadhyay.com/pastdue/ keeps working too.

**What it's about:** Leo paid off a debt that was never meant to be paid. The Registry, a polite agency of helmeted agents who step out of seams of white light and close files, says a zero balance is an error, and errors get reconciled. Its head wants Leo gone, and sends Assessor Vance to do it. Leo doesn't know his flight home came down in the wrong Bangalore: on the other of the last two Earths. The man who runs it is only ever a voice, a shape, and at the very end a mask.

| # | Chapter | How it plays |
|---|---|---|
| 0 | The Registry | A cinematic: the Registry's headquarters, and the order to find Leo |
| 1 | A Room to Chill | A quiet evening in the room with Vox: talk, cook dinner at the desk (and burn the first pan), fall asleep to the lo-fi |
| 2 | The Knock | The power goes and two agents search the room in the dark. Hide by noise and their lights, with Vox whispering where they'll look |
| 3 | Behind the Bookshelf | A chase through the passage behind the bookshelf and the server room, cornered by Vance at the moon gate |
| 4 | Mandalink Island | A fist fight at the gate, then the floating islands: meet Wukong and get the islands ready as the seams open |
| 5 | The Siege | A gunfight across the burning islands with Wukong's copied rifle and clones, then Vance from cover, and an ending on the summit of the Far Range |

After the credits comes one short scene, with its own Skip.

**Scenes:** the main menu has a Scenes list (`PD_SCN` in `js/pastdue.js`) with every cutscene in story order, grouped by chapter: the Prologue (Registry HQ, Dubai, the order, the title), each chapter's scenes, the ending and the one after the credits. A scene stays "Locked", with no title, until you've seen it in your own save (kept as `pif-pd-scenes`); seeing it once unlocks it for good. Picking one plays just that scene with the game's own cameras, letterbox, music, Skip (X) and reduced-motion behaviour, then brings you back to the list. Watch all plays every unlocked scene in order. A replay runs the real chapter code from the nearest checkpoint, silently and behind a black cover, up to the scene, so it never changes your progress, checkpoints or achievements. It works with a keyboard, a controller and touch, and on phones.

To play it locally, serve the folder (see *Play it*) and open http://localhost:8000/pastdue/. The plan and the rules it's written to are in `docs/part2-ch-home-ground.md`; Part 3, Collateral (a working title), is planned in `docs/part3-collateral.md`.

## Play it

It's a static web game with no build step. Serve the folder and open it in a browser:

```bash
python3 -m http.server 8000
```

Then go to http://localhost:8000. The game used to live in the `paidinfull/` folder of the site's repo. To put it online, host this folder anywhere static (GitHub Pages, Vercel, Netlify) and update the URLs in the install steps below. From 13 January 2027, rayanupadhyay.com offers the game as a single-file download (see *The download*).

## The story

| # | Chapter | Where | How it plays |
|---|---|---|---|
| 0 | The Ledger | Bangalore, then the plane | Painted cutscenes |
| 1 | Arrivals | Dubai International and the city | Walk to the van. There's a pistol in the glovebox. Then drive three deliveries around police posts. Get seen and the police chase and shoot. If they box you in, officers get out, and you can drive or fight. At the third drop, a crew who want the parcels box the van in: fight them or drive away. |
| 2 | The Serenade | Dubai Marina | A yacht full of armed crew. Go quiet (torch beams, takedowns, coins) or loud. Find the key card and the locked cabin. Raise the alarm and the crew radio the marina: a heavy and a runner come up the gangway. |
| 3 | Deira | Spice Souk | A chase and gunfight on foot through the alleys to the abra dock |
| 4 | Dhow Wharf | Al Ras | The abra puts in at the dhow wharf with Imran's crew already there: two runners, two spotters with rifles and the rest of his men. Get through the cargo yard, then fight Imran and a heavy at the gate. |
| 5 | Karama | Noor's family flat | Hide at Nani's. On the way out, two big men take Leo into the back room of a tea stall, where the man who runs that corner is waiting. Then walk the streets past Kesar's men (some with knives) to the all-night pharmacy for her medicine, then come back. Quiet scenes about Leo and his father. |
| 6 | Desert Road | City to dunes | A car chase. Kesar's SUVs ram you, their gunmen shoot at the pickup, and they lose grip in the sand. |
| 7 | The Camp | Hamid's camp in the desert | The second night, the headlights slow down. Hold the camp through three cars of Kesar's men (Hamid gives you his father's shotgun after the first), then drive out in the truck. |
| 8 | Paid in Full | Jebel Ali Port | Four beats, a checkpoint before each. Through the hole in the fence and past two patrols in the container yard; into the Kesar Freight office past the night man asleep at his desk, to take your passport and send the ledger; Kesar walks in, and the ledger has already taken his men from him, so you walk out past him; then Imran holds the west gate. What happens next is told without showing it: Imran reads page twelve and walks back to the office, a cut to black, one shot heard from far off. |

Then an epilogue at Bangalore arrivals, where Frank is waiting.

After the credits (or with **After the credits** on the credits screen) comes a short teaser for Past Due: Dubai at night, where the people of the story vanish one by one, quietly, each leaving behind what they were holding, until the lights go out. It ends on Leo in Bangalore, whose text to Noor isn't delivered, then "Past Due · Coming soon". X skips it, and with reduced motion it cuts instead of flickering. Vox and Frank aren't in it: both are in Bangalore that night.

Leo's own thread runs through it all: voice notes to his dad that he records and never sends, Nani asking why he didn't pick up his father's call, the call he finally takes in the desert, and the homecoming. Kesar's debt counter (Owed, top left) goes up through the game whatever Leo pays (damages after the souk, interest after Karama, costs after the camp), which is the point of the story. Saves from before the two new chapters move along to the same chapter. The cutscenes follow the bible's dialogue rules: short lines, subtext and no monologues.

## Files

- `index.html`: the page, HUD, menus and styles.
- `js/core.js`: utilities, saving (`pif-*` keys in localStorage), input (keyboard, touch stick, gamepad), audio (the theme, the score, the recorded tracks and sounds, and the synthesised warning tones), the 2.5D canvas, lights and particles.
- `js/world.js`: tiles, collision, line of sight, the ground painter and the 2.5D buildings. It also builds the four maps: the city, the marina, the souk and the port.
- `js/actors.js`: people, guard AI (sight cones, light, hearing, suspicion, search, A* paths), cars, traffic on the road graph, and pursuit.
- `js/story.js`: dialogue, scenes, phone texts, painted cutscene cards and the six chapters.
- `js/roam.js`: free roam's fist fights, quests and postcards.
- `js/life.js`: free roam's city life: the clock and weather, pedestrians and cats, doors and interiors, stalls, transit, encounters, ambient sound and the radio.
- `js/r3d.js`: the 3D renderer.
- `js/main.js`: game state, chapters and checkpoints, the update loop, the 2.5D renderer, HUD and menus.
- `sw.js` and `manifest.webmanifest`: offline support and installing. Bump `VERSION` in `sw.js` whenever a file changes.
- `vendor/three-0.187.0.min.js`: Three.js r187 as one minified ES module, with its licence alongside.

## The map and free roam

- **Size:** the city is 150 by 150 tiles (about 750 m by 750 m), as big as the site's city.
- **Districts:** Marina, Downtown and the highway towers, Deira and the creek, the airport and its airfield, new districts to the east, and a desert that fills the south. Mountain ridges along its edges mark where the map ends, so there are no invisible walls.
- **Free roam:** on the title screen. Leo starts at the airport, armed. You can walk anywhere and take any car with E or Action. The police posts still react.

### Free roam

Free roam has its own save (`pif-roam`): cash, quest steps, postcards and the time of day. Everything here is in `js/roam.js` (fights, quests, postcards) and `js/life.js` (the city around them). The story chapters don't run any of it.

- **Fist fights** (`brawl`): punch with fire (jab, jab, hook), hold to block (right mouse, Q, LB or LT, or the Block button), tap to dodge (Space, B, or the Dodge button). Opponents wind up before they swing. BLOCK means a normal punch is coming, and blocking just before it lands parries it and staggers them. DODGE (in red) means a heavy one you can't block. Hitting someone mid wind-up is a counter.
- **Fights you're meant to lose:** the first bout with the Accountant at the ring, and the jump in Old Debts. The opponent can't be knocked out and ends it on his own terms.
- **Quests** (❗ on the map): *The ring in the dunes* (three fights, then a rematch once you've done other work or sparred at the boxing club), *The abra ledger* (a yard full of Kesar's men in Deira), *Night fares* (three taxi fares against the clock) and *Old debts* (the jump, then Daoud in the collectors' garage).
- **Postcards:** eight, each a small nod to rayanupadhyay.com: Mandalink, AgriBridge, the AftërLyfe review, the site itself, both papers, a pool timetable and the lake in the site's Bangalore. Six glint in the streets, one is at the record shop's listening post, and one is a laptop in the café.
- **Doors:** Bin Ali Records (a turntable), Qahwa Corner (karak tea heals), Al Ras Boxing Club (the heavy bag and sparring with Karim), the flat (sleep eight hours, save your spawn point, see your progress) and the collectors' garage (only during Old Debts). The city is kept exactly as it was while you're inside, car and quest included. Doors are locked during a police chase.
- **The clock:** an hour passes every real minute. Sunrise over the dunes, a hot white afternoon, the city lighting up at dusk. The sky, fog, sun, window lights, street lamps and the floor's baked lighting all follow it. Now and then a sandstorm comes in. The call to prayer sounds from the mosques at five set times.
- **Streets:** pedestrians (commuters, delivery riders, workers, tourists, and families by the creek at night) walk, stop, talk and scatter from gunfire and fast cars. There's a hard cap of 7, 14 or 22 by graphics quality. There are stray cats in the alleys, street names in Arabic and English, and billboards that cycle their ads.
- **Places:** six street stalls (shawarma, karak and juice heal you; phone repair fixes your screen), abras across the creek for AED 1, the elevated metro one stop for AED 4, and a tower going up with a crane turning over it.
- **Sound:** real CC0 recordings (`sound/`, credited in [MUSIC.md](MUSIC.md)) for footsteps, doors, guns, punches and hits, the interface and the ambient beds by district (traffic downtown, water by the creek, the souk, desert wind, the storm), a different take each time. Footsteps change on sand, stone, metal and wood. The warning tones stay synthesised. In a car, R or the Radio button cycles three made-up stations, each playing a recorded CC0 track. The theme (`music/`, see [MUSIC.md](MUSIC.md)) plays on the title screen, at the ending and over the credits, in both games, and at a couple of story beats; otherwise it only comes in as a sting on chapter cards and, once or twice a chapter, a quiet hint. The score under the game is three CC0 tracks: one for exploring Dubai at night, one for sneaking, one for chases and fights, and some stretches have no music, just the city, the creek or the souk. Past Due's Leo plays a recorded CC0 track on his speakers. The downloads carry all of it inside them, and the web versions fetch each file the first time it plays.
- **Encounters:** every couple of minutes something may happen: a breakdown on the road ahead, a pickpocket to chase, a street race from a standstill, or a tourist who needs walking somewhere. Each pays a little.

## First person and shooting

- **Looking:** the mouse after you click the view (pointer lock), a look pad on the right half of a touch screen, or a controller's right stick. Look speed and invert are in Settings.
- **The pistol:** 12-round magazine, reloading (R or the Reload button) and recoil. Aim at the head for one-shot takedowns. Guards drop magazines.
- **Picked-up guns** (`GUNS`, `pickGun` in `main.js`): heavies drop a shotgun (6 shells, seven pellets that lose punch with distance) and spotters a carbine (30 rounds, fast). Picking one up swaps it for what you hold, which is left on the floor to come back for. Each chapter starts you with the pistol again.
- **Gunfire is loud:** guards within earshot come for you. Quiet takedowns from behind still work.
- **Health:** 100. It comes back after a few seconds out of fire. At 0 the chapter fails with "Down".
- **Guards:** they fire in short bursts, and only after a tell: the gun comes up and the muzzle glints for half a second (`FIRE`, `fireTell` in `actors.js`). No more than two of them shoot at Leo at once (`fireSlot`); the rest hold their aim. They're less accurate at range, against a crouching or moving target, and when you're behind cover. Chapters with a lot of shooting (the yacht, the souk, the desert chase, the camp, the port) ease their gunfire further with `L.fireK`. Half the ordinary guards fight from cover: they run somewhere you can't see them, wait, lean out for one burst and move on (`coverStep`). Up close they hit you.
- **The pistol whip:** F (or the Whip button on touch) swings whatever gun Leo holds at whoever is in front of him, about a step and a half away (`pistolWhip` in `main.js`). It's quiet, like a takedown. Most go down at once; heavies and shield men take two. Catching someone with his gun up knocks it out of his hand. Clicking still fires.
- **Shoving things over:** crates and chairs near some guard posts go over with E (`addShove`, `scatterProps`); whoever is where it lands goes down, or reels if he's big.
- **Other kinds** (`KINDS`, `kindAlert` in `actors.js`): **heavies** (big, 260 health, a shotgun; they walk straight at you firing and shove you back up close), **spotters** (a rifle at long range; a red line shows for about a second before each shot, so move or get behind something), **runners** (fast; they close the distance round your side and go for you up close), **shield men** (bullets from the front spark off the shield; whip it out of his hands or get round his side) and **night guards with torches** (a longer, narrower beam that sweeps as they walk). Imran fights as a runner with a lot more health.
- **The knife:** press 1 or 2, scroll the mouse wheel, or tap Swap to switch. It's silent and drops a guard at once from behind or before they've noticed you. Some of Kesar's men in the souk carry knives and rush you.
- **Holstering:** H or 3 (L3 on a controller, Holster on touch) puts the gun away at any point on foot, cutscenes and standoffs included, and pressing it again, or the trigger, draws it (that press doesn't fire). Holstered, nothing is in Leo's hands and the HUD says so (`P.wpn = 'none'`, in `weaponStep`). In Past Due's siege the same keys and a Holster button put Wukong's rifle away (`PD.sg.hol`). `tests/holster.js` checks every chapter with a gun, a scene, touch at 390 px, walking past Kesar, and the siege on both.
- **Police:** two armed officers stand at every post. In a chase they shoot at the van, and if they box you in, officers get out (`deployOfficers`).
- **Driving:** from the driver's seat (left-hand drive). V or the View button switches to a chase camera.

## 3D and 2.5D

The game logic is all 2D (x, y on the ground). Two renderers read it:

- **3D (default):** Three.js r187 in first person, in the style of the site's city:
  - Real-world scale: 1 m is 8 units.
  - PBR materials, and the site's night palette (sky dome, stars, fog, moonlight), with reflections from the sky.
  - Facade shaders with lit windows and shopfronts at street level. Some shops have their shutters down.
  - Dubai: towers of 50 to 300 m, with the highway lined by skyscrapers and a 375 m spire. An elevated metro with stations and a moving train. Mosques with domes and minarets, wind towers on old Deira roofs, palm-lined roads and Arabic signage. A warm glow of city light on the horizon.
  - The airport: a terminal with two gates and jet bridges, real-size planes (about 40 m), a parking garage, a control tower, and a runway that runs on past the city with a plane coming in to land.
  - Kerbs and traffic lights.
  - Each building's window layout is picked from its centre, rounded to a whole metre. A centre on .5 used to flicker between two layouts pixel by pixel, which showed as streaks and static on facades.
  - Against flicker: a logarithmic depth buffer, a shadow camera snapped to its texel grid in the light's own space (so shadows don't swim over the floor), street-lamp lights that fade between lamps instead of jumping, enough ground tiles loaded that none pop in and out, a low-resolution painting of the whole map under the detailed ground, and window detail that softens with distance.
  - Water is a real surface a little below the ground, with ripples, stone quay walls and railings where roads cross it. A sea or creek that reaches the map's edge carries on past it.
  - Characters built like the site's avatars.
  - Leo's hand and pistol, drawn in their own pass.
  - The ground is the painter's tiles with the street lights baked in as a light map. A few real lights follow the nearest lamps.
  - Cutscenes switch to a cinematic camera.
  - **Quality:** Auto, Low, Medium or High in Settings.
  - **Frame-rate governor (`R3.govern`):** on Auto it drops a step (pixel ratio first, then shadows and lights) when frames fall below 45 fps, and climbs back after sustained 57+ fps. Phones start at Medium.
- **2.5D (fallback):** a canvas renderer with pseudo-3D roofs. It's used automatically if WebGL or the Three.js module fails, and you can choose it in Settings (turn off "3D world").

## The download

```bash
python3 tools/build-download.py
```

This builds `dist/paid-in-full.html`: the game as one self-contained file (about 6.8 MB) that runs by double-clicking it, offline, in any modern browser. Every script is inlined, Three.js goes into an inline module, the theme, the score's beds, the sting and the hint, the radio's tracks and the recorded sounds go in as base64 text blocks that are decoded only when each first plays, and the manifest and service worker are left out. The build fails if anything from Past Due is left in the page apart from the title card after the credits. rayanupadhyay.com serves a copy at `downloads/paid-in-full.html` from 13 January 2027. Rebuild and copy it there after any change.

`python3 tools/build-download.py --pastdue` builds Past Due's own download, `dist/past-due.html`.


## Promo art

`promo/` has key art for Paid in Full, each at 1920×1080 (16:9) and 1080×1350 (4:5 for social posts). It's drawn from the game's own painted scenes and logo.

## Installing

- **iPhone and iPad:** open the site in Safari, then Share, then Add to Home Screen. It runs full screen and offline.
- **Android:** wrap it as a Trusted Web Activity, the same way the Mandalink APK is made. For example, with Bubblewrap:

  ```bash
  npx @bubblewrap/cli init --manifest https://rayanupadhyay.com/paidinfull/manifest.webmanifest
  ```

  Then add the signing key's fingerprint to `/.well-known/assetlinks.json` on the domain.
- **Windows:** package it with PWABuilder (pwabuilder.com) as an MSIX for the Microsoft Store or for sideloading. Or wrap the folder with Tauri for a standalone `.exe`. Edge and Chrome can also install it directly.

## Testing

There's no test suite, but there are headless playthroughs in `tests/`. Each one plays through, mostly by teleporting, and prints each step and any page errors. They need Node and Playwright with Chromium. Serve the folder first (`python3 -m http.server 8000`), then run any of:

```bash
node tests/part1.js
```

```bash
node tests/freeroam.js
```

```bash
node tests/postcredits.js
```

```bash
node tests/pastdue.js
```

```bash
node tests/scenes.js
```

```bash
node tests/placement.js
```

```bash
node tests/ch8.js
```

- **`part1.js`:** the prologue to the credits.
- **`postcredits.js`:** Past Due's scene after the credits (Vox wakes), played to the end and then skipped. It checks that Vox, the island and the Spire are all in frame at the end of the pull-back, and takes a screenshot at each beat. Add `phone` or `reduce` after the screenshot folder for a phone or reduced-motion run.
- **`ending.js`:** Past Due's ending from checkpoint 8: the aftermath, the holding cell, the agents waking, Wukong sending Leo back, the summit with the masked man, the end card and the scene after the credits. Add `phone` or `reduce` after the screenshot folder.
- **`pastdue.js`:** Past Due's chapters from the prologue to the credits. Pass `1`, `2`, `5` or `v` after the folder and the mode (`phone`, `reduce` or `-`) to start later.
- **`scenes.js`:** the Scenes menu. It checks that unseen scenes are locked with no titles, then unlocks them all and plays every one (a few to the end, the rest skipped with X), checking each comes back to the list and leaves the save unchanged, then Watch all and quitting a replay. Set `SCENES=id,id` to try just a few. Add `phone` or `reduce` after the screenshot folder.
- **`placement.js`:** starts every Part 1 chapter at each checkpoint, plays its scenes for a while, and fails if anyone who's up (a guard or another character) or the objective marker is on a solid tile, or someone is inside a crate or chair. It runs game time four times faster (`FAST`) so the scenes reach their objectives; `CPS` and `SECS` set how many checkpoints and how long each, and `CH=5,8` checks just those chapters.
- **`ch8.js`:** Chapter 8 start to finish: every beat and checkpoint, holstering in each beat and scene, the face-off, the climax shot by shot (a screenshot of every shot), the walk to Noor's car, the ending cards and the credits; then Skip on every scene with each one's end state checked, and the chapter at 390 px with touch and reduced motion.
- **`freeroam.js`:** every quest (with both scripted losses and the rematch), the postcards, every interior, stalls, the abra, the metro, the radio, the call to prayer and the four encounters.

Set `BASE` to test somewhere other than localhost:8000. Screenshots go to the folder given as the first argument. Software rendering is slow, so each one takes 10 to 25 minutes.

For a quick look, `index.html?ch=N&cp=M` jumps to a chapter and checkpoint. `window.PIF` exposes the game state.
