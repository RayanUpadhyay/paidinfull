# Music

## The theme

The theme: original, made for these games, cleared for use.

| File | What it is | Where it's used |
| --- | --- | --- |
| `music/theme-instrumental.webm` | The instrumental (Opus, 40 kbps, 2:42) | Paid in Full and Past Due: the title screen and its menus, the credits, each game's ending, and the two story beats below. The one-file downloads carry it inline. |
| `music/theme-instrumental.mp3` | The same instrumental as an MP3 (96 kbps) | The web versions, only in a browser that can't play Opus. |
| `music/theme-full.mp3` | The full version, with vocals | Neither game. It's kept for Paid in Full 3 (Collateral). |

**How the instrumental was made.** There's no instrumental export from the session, so it's separated from the full version. The first version used Spleeter's two-stem model, and traces of the vocals came through: in the stealth cue's loop (1:36.0 to 1:37.5), the chase cue's (1:22.5), the full instrumental at 2:22.5 to 2:29, and the last seconds (2:44 to 2:48). The current one combines Spleeter's 2-, 4- and 5-stem separations, keeping, at each frequency and moment, the quietest of the three (so a voice any one model missed is cut by the others), with the first one's phase. Measured against the original's vocal track, that leaves no vocal anywhere but the very end, which no separation got clean: the instrumental now fades out over 2:38 to 2:42, before the voice comes in. No filtering was needed. Demucs would have been the next thing to try, but its model host (dl.fbaipublicfiles.com) isn't reachable from where these were made.

Where it plays in each game. The theme is kept for the big moments, so it doesn't wear out:

- **Paid in Full:** the title screen and every menu on it (Chapters, Scenes, Settings); two story beats, softer (`AU.theme('beat')`): Karama, Nani and Leo talking about his father (it stops on the knock), and the port, from the lanyard dropping (the debt's end) through to the ending; the dawn at Dubai International through arrivals in Bangalore and the 04:30 stamp, at full level; and the credits. It stops for the scene after the credits.
- **Past Due:** the title screen and its menus, the title card at the end of the prologue, and the summit (from the first view over the patchwork, through Ranger's lines, to the end card). It stops for the scene after the credits.

From the theme there's also:

| File | Cut from the instrumental | Length | Where |
| --- | --- | --- | --- |
| `music/cue-sting.webm` | 2:29.4, the hit after the breakdown, with a fade from 2.6 s | 4.2 s | Chapter cards only (both games, and Past Due's "Next" cards). Not checkpoints. |
| `music/cue-hint.webm` | 0:07.1 to 0:35.0, the quiet opening, muffled above 3.2 kHz, 6 dB down, with a slow fade in and out | 27.9 s, once | The quiet hint (`AU.hint()`), at most once or twice a chapter. Paid in Full: the first voice note to Dad (Arrivals), and "Page forty" (The Serenade). Past Due: once, when Leo gets home in Chapter 1 ("Somewhere quiet is all I wanted."). The bed rests while it plays. |

## The score: CC0 beds, not the theme

What plays under the games themselves (`js/core.js`, `AU.CU`, `AU.mood`, `AU.score`) is six CC0 tracks from OpenGameArt, none of them built from the theme. Each is cut on bar lines (beats found with librosa), with its last 1.5 s crossfaded into its start so it joins on itself, and levelled to the loudness the old cues had; Opus at 64 kbps and MP3 at 96 kbps.

| File | Title | Artist | Source | Licence | Section | What it's for |
| --- | --- | --- | --- | --- | --- | --- |
| `music/cue-explore.webm` | Lights at Night | Tsorthan Grove | https://opengameart.org/content/lights-at-night | CC0 1.0 | 24 bars from 1:02.9, 47.9 s loop | Exploring Dubai at night (mood 1): Paid in Full's chapters when nothing's after Leo; Past Due: the flat in Chapter 1, Mandalink island, the quiet after the siege |
| `music/cue-stealth.webm` | Espionage | HaelDB | https://opengameart.org/content/espionage | CC0 1.0 (the page also offers OGA-BY 3.0) | 20 bars from 0:04.2, 40.4 s loop | Sneaking (mood 2): Paid in Full's stealth; Past Due: Registry HQ, the agents in the room, the tunnel |
| `music/cue-hunt.webm` | The Hunt | Sudocolon | https://opengameart.org/content/the-hunt | CC0 1.0 | 16 bars from 0:30.2, 42.4 s loop | Chases and fights in both games (mood 3): "Dark action track. Distorted bass and compressed drums." Paid in Full: police pursuits, the café ambush, the souk, the desert road, the camp. Past Due: the run through the passage, the siege |
| `music/cue-dread.webm` | Unsolved Investigation | isaiah658 | https://opengameart.org/content/unsolved-investigation | CC0 1.0 | 20 bars from 0:00.4, 39.1 s loop | Paid in Full, hunted on foot: "a dark mysterious vibe… allows for dialogue and other sound effects to be heard over it". The cargo yard (Chapter 4), the streets of Karama (Chapter 5) |
| `music/cue-imran.webm` | Vicegrip of Pursuit | Sudocolon | https://opengameart.org/content/pursuit | CC0 1.0 | 24 bars from 0:04.2, 44.3 s loop | One-on-one fights (mood 4): "Piano solo, tense. Chase/battle music." Paid in Full: Imran at the wharf gate (Chapter 4) and at the port's west gate (Chapter 8). Past Due: the duel at the gate, the fight with Vance |

`music/licences/` keeps a copy of each page (and Adiutorium's two originals) as it stood when it was downloaded. The three new ones were cut and levelled the same way, to the old beds' average loudness. The darbuka chase remix (glitchart's "Blow the day with a darbuka + Chase", tagged upbeat by its author) was taken out of both games: it was too light for a chase with lives at stake. Its licence pages stay in `music/licences/`.

### The score follows the story (`AU.score`)

A chapter sets the music for each story beat over the gameplay mood: `AU.score('cue-dread')` for a cue, `AU.score('')` for no music (just the place's ambience), `AU.score(null)` to go back to the mood. A new level clears it, the fail screen and the title clear it, and a scene's tape records it, so a Scenes replay sounds the same (older tapes replay with the explore bed, as before). `tests/score.js` checks the beats below by how each bed feels (quiet, tense, urgent, upbeat, silence).

Paid in Full, beat by beat:

| Chapter | Beat | Mood | Music |
| --- | --- | --- | --- |
| 1 Arrivals | The airport road | quiet | none, the city |
| | The van and the parcels, Dubai at night | quiet | Lights at Night |
| | The men from the café want the van | urgent | The Hunt (was Lights at Night) |
| | Kesar's text, the first message home | quiet | none, then the hint (was Lights at Night) |
| 2 The Serenade | Aboard, the key card, the tender coming back | tense | Espionage |
| | Off the boat: "My dad's name is in it." | grim | none, the marina (was Espionage) |
| 3 Deira | The souk | tense | none, the souk |
| | Imran's men, the run to the abra | urgent | The Hunt (was the darbuka chase) |
| | On the creek: "Where do you go…" | quiet | none (was the darbuka chase) |
| 4 Dhow Wharf | The abra puts in; the boat with its lights off | tense | none, the creek |
| | The cargo yard: runners, a rifle | tense | Unsolved Investigation (was the darbuka chase) |
| | Imran at the gate | urgent | Vicegrip of Pursuit (was the darbuka chase) |
| | "He apologised both times." The white SUV | sad | none, the creek (was the darbuka chase) |
| 5 Karama | Nani's flat | quiet | none (was Lights at Night) |
| | The pharmacy and back, Kesar's men in the streets | tense | Unsolved Investigation (was Lights at Night) |
| | "You walk like a boy who misses his father." The knock | sad | the theme, softly, then none |
| 6 Desert Road | Three white SUVs, the dunes | urgent | The Hunt (was the darbuka chase) |
| | Lost them; the dawn; the call with his father | sad | none, the desert (was Espionage) |
| 7 The Camp | The second night, the headlights | quiet | none, the desert |
| | Holding the camp, driving out | urgent | The Hunt (was the darbuka chase) |
| 8 Paid in Full | The port, the office, the passport, the laptop | tense | Espionage |
| | The alarm, Imran at the west gate | urgent | Vicegrip of Pursuit (was the darbuka chase) |
| | The climax | grim | none |
| | The lanyard, the dawn, the credits | sad | the theme |

Past Due's fights and chases (`pdMood` in `js/pastdue.js`):

| Beat | Mood | Music |
| --- | --- | --- |
| The run through the passage | urgent | The Hunt (was the darbuka chase) |
| The duel at the gate | urgent | Vicegrip of Pursuit (was the darbuka chase) |
| The siege on the island | urgent | The Hunt (was the darbuka chase) |
| The fight with Vance | urgent | Vicegrip of Pursuit (was the darbuka chase) |
| After the siege | quiet | Lights at Night (unchanged) |

**No music, just the place.** Paid in Full: every "none" in the table above. Past Due: the taxi through Bangalore at night, and Dubai once it's been emptied in the prologue. The ambience beds carry those.

The beds crossfade over two seconds when the mood changes, rest while the theme, the hint, the car radio or Leo's speakers play, step back under a line of dialogue and under a sting, and go through the music setting. A sting doesn't play over the theme, nor twice within two seconds. A scene's tape keeps whether the theme was playing, and how (a soft beat or full), so a Scenes replay plays it the same way. If a bed can't be loaded, the old synthesised music carries on for that mood.

## Recorded tracks, where the theme doesn't fit

Music you'd hear in the world isn't the theme. These are real tracks, all **CC0 1.0** (public domain), from OpenGameArt. CC0 asks for no credit; here it is anyway. `music/licences/` keeps a copy of each track's page as it stood when it was downloaded (December 2026, showing the CC0 licence) and the CC0 legal text.

| File | Title | Artist | Source | Licence | Where it plays |
| --- | --- | --- | --- | --- | --- |
| `music/radio-creek.mp3` | Freeway Fumes | Zane Little Music | https://opengameart.org/content/freeway-fumes | CC0 1.0 | Paid in Full, the car radio: Creek 94.1 |
| `music/radio-gulf.mp3` | Midnight Cruiser | Zane Little Music | https://opengameart.org/content/midnight-cruiser | CC0 1.0 | Paid in Full, the car radio: Gulf Drive 101 |
| `music/radio-dune.mp3` | lofi hip hop | omfgdude | https://opengameart.org/content/lofi-hip-hop | CC0 1.0 | Paid in Full, the car radio: Dune Lo-fi 88.6 |
| `music/lofi-room.mp3` | Chills | Holizna | https://opengameart.org/content/chills | CC0 1.0 | Past Due: Leo's speakers ("Put a record on", and the start of the Knock) |

- The two radio tracks are 24-bar sections (57.0 s from 0:19.1, and 60.6 s from 0:30.4), cut on bar lines, with their last 1.5 s crossfaded into their start, levelled to -16 dB RMS, mono MP3 at 56 kbps.
- `radio-dune.mp3` and `lofi-room.mp3` are the same loops as rayanupadhyay.com's room speakers (`downloads/lofi/loop-3.mp3` and `loop-2.mp3` there): 48.0 s and 50.0 s sections, mono MP3 at 56 kbps.
- If a track can't be loaded, the old synthesised station or loop plays instead.

## In the downloads

The one-file downloads carry their music inline (base64 text blocks the game decodes the first time each is wanted): both have the theme, their beds (Paid in Full: explore, stealth, dread, Imran's and The Hunt; Past Due: explore, stealth, The Hunt and Imran's), the sting and the hint; Paid in Full also has the three radio tracks, Past Due Leo's speakers' track. Both carry the recorded sounds (the sprite; Paid in Full all six ambience beds, Past Due the city's, the only one it uses). The vocal version is in neither. The Android apps carry the downloads, so they have the same.

## Recorded sounds

The short sounds and the ambience are real recordings, all **CC0** from OpenGameArt, with a copy of each page in `sound/licences/` (and the CC0 deed, `sound/licences/cc0-1.0.txt`). They were cut once with librosa (each take trimmed of silence, faded out and peaked at −1 dB) into one sprite, `sound/sfx-all.webm` (Opus, with `sfx-all.mp3` for browsers without it), whose takes are listed in `AU.SPR` in `js/core.js`. A sound plays a different take from last time, a touch higher or lower.

| Sound | What it is | By | Source |
| --- | --- | --- | --- |
| Footsteps on stone (`foot_stone`, and `step`) | 6 steps from Fantozzi's Footsteps (Grass/Sand & Stone): Stone L1–R3 | qubodup | [fantozzis-footsteps-grasssand-stone](https://opengameart.org/content/fantozzis-footsteps-grasssand-stone) |
| Footsteps on sand (`foot_sand`) | 6 steps from the same set: Sand L1–R3 | qubodup | [fantozzis-footsteps-grasssand-stone](https://opengameart.org/content/fantozzis-footsteps-grasssand-stone) |
| Footsteps on metal (`foot_metal`) | the first 6 of Metal footsteps on concrete | thimras | [metal-footsteps-on-concrete](https://opengameart.org/content/metal-footsteps-on-concrete) |
| Footsteps on wood (`foot_wood`) | wood01–03 from Different steps on wood, stone, leaves, gravel and mud, and 4 steps cut from Steps in wood floor | tinyworlds; mikeask | [different-steps-on-wood-stone-leaves-gravel-and-mud](https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud) |
| Doors (`door`) | DoorOpen01–04 from Door Open, Door Close Set | qubodup | [door-open-door-close-set](https://opengameart.org/content/door-open-door-close-set) |
| A knock (`knock`) | wood_hit_01–04 from 100 CC0 metal and wood SFX | rubberduck | [100-cc0-metal-and-wood-sfx](https://opengameart.org/content/100-cc0-metal-and-wood-sfx) |
| Gunshots (`shot`, and `shotE` quieter and lower) | 3 shots cut from Gunshots: 22 Pistol | kurt | [gunshots](https://opengameart.org/content/gunshots) |
| Reloading and cocking (`reload`, `cock`) | gunreload1 and shotguncock from Gun reload sounds | springyspringo | [gun-reload-sounds](https://opengameart.org/content/gun-reload-sounds) |
| Clicks, typing, the interface and presses (`click`, `type`, `ui`, `press`) | 20 single keystrokes from Keyboard Soundpack #1 | unicaegames | [keyboard-soundpack-1-typing-and-single-keystrokes](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes) |
| Punches (`hit`) | Punch01–05 from Punch | qubodup | [punch](https://opengameart.org/content/punch) |
| A heavy blow (`whip`) | hit01–04 from 37 hits/punches | qubodup | [37-hitspunches](https://opengameart.org/content/37-hitspunches) |
| Getting hurt (`hurt`) | ImpactMeat01–02 from Impact | qubodup | [impact](https://opengameart.org/content/impact) |
| A stamp (`stamp`) | ImpactWood from Impact | qubodup | [impact](https://opengameart.org/content/impact) |
| Crashes and things falling over (`crash`, `topple`) | metal_falling_01–03 and falling_02–04 from 75 CC0 breaking / falling / hit sfx | rubberduck | [75-cc0-breaking-falling-hit-sfx](https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx) |
| Clangs (`clang`) | markers 2–4 from 33 metal clang sounds from cast iron pans | bart | [33-metal-clang-sounds-cast-iron-pans](https://opengameart.org/content/33-metal-clang-sounds-cast-iron-pans) |
| Whooshes and slashes (`whoosh`, `slash`) | swish-1–4 and swish-5–8 from Swishes Sound Pack | artisticdude | [swishes-sound-pack](https://opengameart.org/content/swishes-sound-pack) |
| Cash and coins (`cash`, `coin`) | 6 jingles cut from coin sounds | syncopika | [coin-sounds](https://opengameart.org/content/coin-sounds) |
| Picking something up (`pick`) | keys_01–03 from 100 CC0 metal and wood SFX | rubberduck | [100-cc0-metal-and-wood-sfx](https://opengameart.org/content/100-cc0-metal-and-wood-sfx) |
| Switching (`swap`) | switch_01–02 from 100 CC0 SFX #2 | rubberduck | [100-cc0-sfx-2](https://opengameart.org/content/100-cc0-sfx-2) |
| A car horn (`horn`) | car_horn from Car Sound Effects Pack (Low Quality) | ggbotnet | [car-sound-effects-pack-low-quality](https://opengameart.org/content/car-sound-effects-pack-low-quality) |
| Done, and a message (`ok`, `msg`) | bell_01 and bell_02 from 100 CC0 SFX | rubberduck | [100-cc0-sfx](https://opengameart.org/content/100-cc0-sfx) |

The ambience beds are 24-second loops (the last two seconds crossfaded into the start, levelled to −24 dB RMS), `sound/amb-<name>.webm` and `.mp3`, mixed by where you are as before:

| Sound | What it is | By | Source |
| --- | --- | --- | --- |
| The city (`amb-city`) | 24 s of High traffic road sounds (gatve Varniu 2), from 10 s | ignasd | [high-traffic-road-sounds](https://opengameart.org/content/high-traffic-road-sounds) |
| Air conditioners (`amb-ac`, under the city) | loop_machine_02 from 100 CC0 SFX #2, whole | rubberduck | [100-cc0-sfx-2](https://opengameart.org/content/100-cc0-sfx-2) |
| The creek (`amb-creek`) | 24 s of Park ambiences: river, from 120 s | thimras | [park-ambiences](https://opengameart.org/content/park-ambiences) |
| The souk (`amb-souk`) | 24 s of AMB Outside 1 (an outdoor bed: there's no CC0 market crowd on OpenGameArt), from 2 s | kresiek-the-furry | [amb-outside-1](https://opengameart.org/content/amb-outside-1) |
| The desert (`amb-desert`) | 24 s of Park ambiences: wind, from 60 s | thimras | [park-ambiences](https://opengameart.org/content/park-ambiences) |
| The storm (`amb-storm`) | 24 s of Storm Arwen 2022, from 40 s | tsorthan-grove | [storm-arwen-2022](https://opengameart.org/content/storm-arwen-2022) |

Still synthesised, on purpose: the warning tones (`alert`, `sus`, `buzz`, `fail`), a ricochet (`ric`), a hit marker (`hitm`), the engine, sirens, gulls, the far shot through walls, the held note and the room hum. They're signals rather than things in the world. If the recordings can't be loaded, every sound falls back to its old synthesised version.

## Pictures

Past Due's Registry hall shows other universes on its screens. Five of them are CC0 pictures from OpenGameArt.org, cropped to 448x280 and inlined in `js/pastdue.js` (`PD_UNI`), so the download carries them; the game draws the captions and the Two Suns' suns on top. Earth (Dubai) is drawn.

| Screen | Picture | By | Source |
|---|---|---|---|
| Two Suns | "Clouds in the desert", from Oil painting landscapes | jap | [oil-painting-landscapes](https://opengameart.org/content/oil-painting-landscapes) |
| Tide Line | Beach background, the sky and sea | bevouliin.com | [bevouliin-free-beach-game-background-for-game-developers](https://opengameart.org/content/bevouliin-free-beach-game-background-for-game-developers) |
| Winter Line | "Cold mountain", from Oil painting landscapes | jap | [oil-painting-landscapes](https://opengameart.org/content/oil-painting-landscapes) |
| Night Market | The skyline from Warped City's cover, below the title | ansimuz | [warped-city](https://opengameart.org/content/warped-city) |
| Ember | The background layers of 2D Platformer Volcano Pack 1.1, warmed | Tio Aimar | [2d-platformer-volcano-pack-11](https://opengameart.org/content/2d-platformer-volcano-pack-11) |
