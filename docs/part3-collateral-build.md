# Collateral: the build plan

Waiting for Rayan's OK. No code until he says yes. It builds the script in `docs/part3-collateral-script.md`, with the
rules in `docs/part3-collateral.md`.

## The shape
- **Its own game, like Past Due.** It has its own page (`part3/index.html`), its own save, its own Scenes menu, a
  one-file download (`tools/build-download.py --part3`) and its own Android app, all in this repo. It starts with
  `?p3=1`, and `&ch=` and `&cp=` work as they do in Past Due.
- **The same engine.** It uses three.js r187 and the shared classic scripts (`core`, `world`, `actors`, `story`,
  `roam`, `life`, `r3d`, `cine`, `main`).
- **One file per act** (`js/p3.js` for the shell, then `js/p3a1.js` to `js/p3a7.js`). `js/pastdue.js` is already
  6,500 lines, and one file per act keeps each review small.

## Step 0: the shared parts, moved without changing them
A few things Collateral needs live inside `js/pastdue.js`, tied to Past Due's state. Step 0 moves them into
`js/fight.js`, which both games load:
- the gun, health and hit code;
- the agent kinds;
- the HUD and the phone buttons;
- Wukong's powers and their ring;
- the Registry's look;
- Ranger's model (`pdRanger`);
- Dubai from Paid in Full's map (`pdDubaiBuild`);
- the two-Earths sky from Past Due's scene after the credits.

Past Due must play exactly as before. Its own tests (`tests/pastdue.js`, `tests/scenes.js` and the rest) run one at a
time before and after the move, and must give the same results. This is its own PR.

## The shell (before Act 1)
- **Title screen:** Continue, New game, Scenes, Settings (shared with Past Due), Controls and Install.
- **Save** `pif-p3` (with a version field): the chapter, the checkpoint, who you're playing, who has fallen, and the
  cards you've seen. Scenes you've seen go in `pif-p3-scenes`. Nothing is saved while a scene is being replayed.
- **Name cards** (`[CARD]`): the scene pauses for about two seconds on the character, and their name and role come in
  as a torn paper label in the game's sticker look.
  - Tap or Esc skips it.
  - It's sized for 390 px.
  - Under reduced motion it appears without animating in.
- **Switching who you play:** a small row of portraits (keys 1 to 6, or tap a portrait).
  - Each character has its own moves on the same controls: walk, jump or dodge, one main action, one ability on a
    cooldown.
  - Whoever you're not playing follows and fights on their own.
  - Switching is off in cutscenes and wherever the script gives you one person.
- **The Scenes menu** works like Past Due's (`PD_SCN`):
  - scenes in story order, grouped by act, under the script's titles;
  - a scene stays Locked until you've seen it in your own save;
  - Watch all plays every unlocked scene in order;
  - a replay runs the real chapter code behind a black cover and leaves the save alone;
  - the Act 5 replay plays the full theme.

## The heroes
| Who | Played in | Main action | Ability |
|---|---|---|---|
| Leo | Acts 1 to 5 | Punch, then the rifle from Act 2 | Dodge roll |
| Wukong (giant, then one-armed from Act 3) | Acts 2, 4, 5 | Staff | His Past Due powers; fewer once he's one-armed |
| Kestrel | Acts 1 and 4 | Guide people to a door | Hearing: a whistle timer and soft outlines through walls |
| Ghost | Acts 2 and 4 | Run and hide | Phases through walls when danger is high, which you can't control |
| Brick, Vane, Ward, Ember, Thorn, Talon | Act 4 (four to six of them in Act 5) | One each: grow rock, a beam of light, a shield, a burst of heat, a root wall, claws | One defensive move each |
| Rania | Act 4, on the Long Gun's deck | Hold the deck | None |

Nobody else is playable. Past Due's Story, Normal and Brutal difficulty settings carry over.

## The war and the cannons
- **The Spire** is stone grown out of the hill, with a glowing firing core you pull out in Act 1. **The Long Gun** is
  a cannon the size of a tower block on the desert floor, with a fire-control deck, load-suit crews and a breech; you
  jam it in Act 1, and in Act 4 it's repaired and then taken apart.
- **Shells:** a rising whistle and a shadow you can see on the ground before one lands. The Registry's faster shells in
  Act 4 give less warning.
- **The battlefield in Act 4** is the terraced town and the fields below it, in four stretches, one checkpoint each:
  - the cellars;
  - the root wall;
  - the ridge;
  - the crawler.
  Gifted and soldiers go down on both sides and the camera doesn't stay on them. Named deaths are cutscenes only,
  never something you fail into.

## The places, act by act
| Act | Where | From |
|---|---|---|
| 1 | The terraced hill town at dawn | New: terraces, washing lines, cellars, stairs |
| 1 | The Long Gun and its crew camp, the desert at night | New gun; the desert reused from Paid in Full's Desert Road |
| 1 | The wrong Bangalore's outskirts, and the Spire's hill | Reused from Past Due's Bangalore; the Spire is new |
| 1, 3 | The crossing (a line of light) | New |
| 2 | Dubai: a border district under curfew, Deira Creek, the customs shed, a rooftop | Paid in Full's Dubai map (`pdDubaiBuild`), one new block and the shed |
| 3 | Hollowmere, asleep | Exported from the site like the room and Mandalink (`tools/export-hollowmere.js`), so it looks the same |
| 3, 5 | The Registry's spire, and the light between the worlds | New, in the Registry's look from Past Due |
| 4 | The terraced town as a front line, the fields, the ridge, the barn | Act 1's town, changed; the rest is new |
| 6, 7 | The field, space, Mandalink | The field is new; Mandalink is `js/pdmlwdata.js` |

## Characters
- **About twenty new looks** (`LOOK.*`) in the sticker style. Wukong's giant form comes from Past Due's cell scene.
- **One-armed Wukong** from Act 3, and the stone arm as a prop that stays where it fell.
- **Vox coming apart** by the rules in the plan: his own blocks lift, turn seam-white and close, with no dust or
  particles.
- **Ranger** keeps Past Due's model until Act 3.

**Ranger's face is built only for the unmasking in Act 3,** and only from Rayan's reference. The image is never stored
in any repo or file. No copy of it is kept here, so when Act 3 comes up I'll ask Rayan to upload it
again. The face is modelled from it, and the image is deleted again once that's done.

## Sound
- The theme's full vocal version plays only in Act 5, start to finish, with no dialogue over it.
- The credits play the instrumental.
- Everything else uses the CC0 cues the games already have, and any new sound is CC0 and credited in `MUSIC.md`.

## Phones and reduced motion
- Touch controls work for every character: the portrait row, a main-action button and an ability button.
- Everything works at 390 px.
- Under reduced motion:
  - cuts replace camera moves;
  - there's no shake;
  - every line is kept;
  - Vox coming apart and the arm are still shots;
  - name cards don't animate in.

## Tests (run one at a time)
- `tests/p3shell.js` checks the save, the cards, switching and the Scenes menu.
- Then there's one solver per act (`tests/p3a1.js` …). Each plays its act with the game's own controls at 1280 px and
  390 px, and once more with reduced motion.
- `tests/p3scenes.js` replays every scene and checks the save is unchanged.
- Past Due's tests run after every step, so that nothing shared breaks.
- The word scan runs before every commit, file names included.

## Build order (each is its own PR, not merged without Rayan's OK)
| # | What | Before it moves on |
|---|---|---|
| 0 | The shared parts moved into `js/fight.js` | Past Due's tests all match |
| 1 | The shell: title, save, cards, switching, Scenes, the page and its icons | Screenshots of each screen |
| 2 | Act 1 | Before and after screenshots, Rayan's OK |
| 3 | Act 2 | The same |
| 4 | Act 3 (Rayan uploads the reference for Ranger's face) | The same |
| 5 | Act 4 | The same |
| 6 | Act 5 (only after Rayan says yes or no to Brick's and Noor's deaths) | The same |
| 7 | Acts 6 and 7, and the credits | The same |
| 8 | The download, the Android app, the game's site, and the card on rayanupadhyay.com | Rebuilt files, the APK signature checked |

"Before" for a new place is the nearest thing that already exists (Past Due's Bangalore, Paid in Full's Dubai or
desert, the site's Hollowmere), or a blank stage where nothing does.

## What needs Rayan
1. An OK on this plan.
2. Brick's and Noor's deaths: yes or no (before step 6).
3. The reference for Ranger's face, uploaded again (at step 4).
4. The open questions in `docs/part3-collateral.md`:
   - Are the site's Hollowmere people among the sleepers?
   - What's the new reading of Paid in Full's scene after the credits, now Noor is alive?
   - How does Leo know Asha woke?
