# Part 2, new opening chapter: Home Ground (plan, build after the release)

Part 2 currently opens on "Collected" (Prime's Bangalore, the tear). This chapter goes in front of it, so Part 2 becomes
six chapters: **1 Home Ground**, then Collected, The Fixer, The Cost, Two Clocks and The Last Night (renumbered 2 to 6).
The prologue/eight chapters/epilogue count is Part 1's and doesn't change.

Rules for this chapter:
- No tear, no time or ageing mechanic (Leo stays 19, `p2SetAge(19)` once, no `AGE_AT` step), and no debt plot.
  Nobody mentions what Leo owes; the enforcers only want *him*.
- Nothing graphic: enforcers are knocked down, tied up, dropped in water or locked out. No blood and no deaths.
- Rayan's character keeps every rule: no name ("Rayan's character" in captions and the speaker label), Rayan in the
  third person ("This is Rayan's room", never "my room"), its own voice, short lines. Rayan himself never appears.
- Dialogue follows SEASON_PLANS.md: short lines, subtext, no monologues, no catchphrases.
- All new code goes in the game (a new `js/part2home.js`, loaded after `part2.js`). mywebsite's frozen Mandalink
  regions aren't touched or copied; the island is rebuilt from scratch in the game's engine to *look* like the site's.

## Why it fits the story
- Plant: Prime's enforcers (`LOOK.collector`, already in Part 2) followed Leo from Dubai. They fail here.
- Payoff: Collected opens with Prime walking through the market himself, choosing. The new reading: he comes in
  person because his men couldn't bring Leo in. Collected's "That one." now lands harder; no line there changes.
- Rayan's character meets Leo here first, so its role in the Traveller's seasons has a quiet origin.

## Beats (about 15 to 20 minutes)

### 1. BLR, arrivals (cold open, then play)
- Scene `blrland`: wide on the runway at night, a plane's lights; cut to Leo at the window, close; cut on movement as
  he stands. Letterbox, Skip, replayable from Scenes.
- Kempegowda arrivals hall built in the engine: a long hall, the belt, glass to the kerb, a taxi rank outside.
- Leo spots two men from the Dubai flight at the belt who don't wait for bags. Silence, then:
  - Leo: "They were on my flight."
- Play: get out of the hall without being seen (the existing sight cones), using crowds as cover, out to an auto.
- Line from the driver: "Where to?" / Leo: "Just go."

### 2. The ride and the tower
- Short driving scene (reuse the car/auto code) with a black SUV behind; lose it in traffic or it rams the auto
  (a stun, no injury), and Leo runs.
- He ducks into a residential tower (the site's tower: lobby, the steel lift). The lift only goes to floor 7.
- Floor 7 is the site's hallway, rebuilt from the same look: 3 x 6 m, floor #3A3530, walls #2A2D35, the warm light,
  the attic hatch and cord, the steel lift doors, the ladder at the end, and the yellow "Rayan's room" door in its
  white frame. It's the only door on the floor, and it's open a crack.

### 3. Rayan's room
- Rebuilt to match the site's bedroom: desk with the laptop and papers, the bookshelf, the record crate and
  turntable, the window onto Bangalore, the wall clock, the swim medals, the portrait frame (a blank frame here,
  no photo), the AgriBridge map on the wall. Everything drawn on canvases.
- Rayan's character is on the bottom shelf (its little figure) and climbs down.
  - Rayan's character: "Hi. This is Rayan's room."
  - Leo: "Is he here?"
  - Rayan's character: "He's out. You look like you're being followed."
- A short, quiet beat: Leo looks round (one of the existing project references can sit here as a prop, at most one).
- Knock. Then the door gives. Enforcers invade: a fight in a small room with the existing melee, furniture as cover,
  the character throwing blocks from the shelf (as on the site: it never gets hurt, it ducks when Leo's health is low).
- The character opens the bookshelf (the red book): "Rayan keeps a back way. Come on."

### 4. The passage, the server room and the courtyard
- Chase sequence, the enforcers a few seconds behind:
  - the dark corridor with warm and cool sconces;
  - the **server room**: racks of blinking lights; pull a rack door shut behind you, or knock a cable tray down to
    block the way (a timed button prompt; reduced motion keeps the prompt, drops the shake);
  - the **courtyard**: wooden floor, the grey tiled roof edge, the white wall with the **moon gate** and its plaque.
- Rayan's character bows at the moon gate, as it does on the site. Leo, after a beat, bows too.
- Through the circle: the sky and floating islands.

### 5. Mandalink island: the fight and the finale
- A new open level in the engine in the site's Mandalink look: a warm peach sky (fog #F7C9B0), a green hub island with
  a cream plaza, pink-blossom trees, the stone Mandalink tablet, a shrine with a yellow crystal, and smaller islands
  you hop between. No radical game, no Hanzi data; the tablet just reads "Mandalink" and "mandalink.org".
- The enforcers come through after them. The fight uses the islands: hop between them, knock enforcers off the edge
  into the soft clouds below (they drift down and are gone; nobody is hurt), use the blossom trees as cover.
- The boss: the enforcers' lead from the Dubai belt. Three phases: he holds the shrine; he cuts the hop between two
  islands so you go round; he and two others on the hub. He ends tied to the tablet, not hurt.
- Finale scene `mlfinal`: quiet. Wide on the islands at dusk. Close on the character.
  - Leo: "Who are you?"
  - Rayan's character: "Rayan's character. That's all."
  - Leo: "They'll send someone else."
  - Rayan's character: "Then don't be here when they do."
- Back through the moon gate to an empty room. Leo leaves the room tidy. Cut to black: the sky over the city turns a
  shade too red for one frame, and Collected begins.

## Engine work (new code only)
- `js/part2home.js`: `buildBlrArrivals()`, `buildTowerHall()`, `buildRayanRoom()`, `buildVaultRun()`,
  `buildMlIsland()` as level builders in the same shape as Part 2's (`marks`, `guards`, `traps`).
- r3d.js: an island deco (a cylinder top, a tapering underside, blossom trees), a sky gradient and fog per level, a
  "fall off the edge" rule for enforcers (a drift-down tween, then removed).
- The character: `R3.blocky` (already built from the full 64x64 skin) as an ally (`P2.buddy`), with block throws
  reusing the thrown-item code.
- Scenes on the cine.js director (`blrland`, `roomknock`, `moongate`, `mlfinal`), all with letterbox, Skip, replay
  and reduced-motion cuts.
- Chapter list: insert before `p2c1`; renumber the chapter cards and the Story panel.

## Checks before it ships
- tests/part2.js gets a run to the end of Home Ground and into Collected.
- Screenshots at 390px and desktop of the room, the server room, the moon gate and the island.
- Scan for filtered words.
- mywebsite: Latest's Part 2 card says six chapters (done now, with this plan).
