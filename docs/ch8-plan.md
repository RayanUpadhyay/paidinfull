# Paid in Full, Chapter 8 "Paid in Full": the new chapter (plan, for approval)

This replaces the current Chapter 8 completely: a new, smaller port map, a new script and new code. None of the old chapter's mechanisms, rooms, final sequence or deaths are kept.

## 1. What the story needs from the old chapter (all of it is kept, nothing else)

| Fact | Why it has to stay |
|---|---|
| Jebel Ali Port, the Kesar Freight office, 05:20 | the place and time the chapter card names |
| Noor drives Leo there and waits with the car at the west gate | she's with him at the airport the next morning ("My phone hasn't stopped") |
| **Leo takes his passport back from Kesar's desk** | the payoff at home: it goes on the table in front of Frank ("…They gave it back." / "When the book said zero.") |
| **Leo sends the ledger from Kesar's laptop: "Sent. 209 phones, all at once."** | it's what decides everything after it, Kesar's end included |
| Kesar's reason, said once: he came at nineteen and they kept his passport for eleven years; "Nobody has to. Everyone does." | a villain with a reason; his last words turn this line on himself |
| Leo never fights or shoots Kesar | STORY.md: Kesar's death is Imran's alone |
| Imran at the west gate, beaten a second time ("Twice."); his phone fills with the ledger, he finds himself on page twelve, he walks back to the office | the wharf plant ("collected from Frank twice") pays off here |
| Kesar's end: "Page twelve." / "…Everyone does.", never shown, a shot heard from far off, then "I sent it to everyone." | the climax as STORY.md describes it |
| The debt reaches zero; the unknown number texts "Huh. You actually did it." | the debt counter's end, and the Vox payoff in Past Due |
| Then, unchanged: the airport card (Dubai International, 07:05, with the theme), the home card with Frank, the 04:30 stamp card, the credits and the Past Due teaser | the ending and the sequel's hook |

## 2. What's cut

- The shift change: the timer, the six o'clock toasts and the five extra guard kinds (spotter, torch, heavy, runner, shield).
- The records room, the back door and the safe alcove: the office goes from four rooms to three.
- The "Kesar is between you and the door" standoff, where the trigger silently did nothing until you holstered (`G.holdFire`).
- The voice note to Dad, the scattered pickups and crates, and the passport-then-laptop ordering flags.
- The old `buildPort`, `chPort` and `kesarEnd`, and the old chapter's tests (`tests/ch8.js`, `ch8end.js`, `ch8mech.js`, and `office.js`, if nothing else uses it).

## 3. The map

The port is about two-thirds the old size (44 × 30 tiles instead of 60 × 40). There's one clear way through, lit in amber all the way:

```
 north road ───────────────────────────────────────────────────────────
 ║ fence                    ┌──────── KESAR FREIGHT ──────┐  (sign above the roof, seen from the hole)
 ║                          │ vestibule │  hall  ║ office │  window on the north wall
 ║                          └─────┬─────┴────────┴────────┘
 ║                                │ front door (amber)
 ║=== west road ==================╪====================================  floodlight
 G  ◄ Noor's car       [cont][cont] ┊ amber [cont][cont][cont]
 A    (west gate)      [cont][cont] ┊ lane  [cont][cont]
 T                     [crate]      ┊       [cont]   [crate]
 E                                  ┊
 ║  hole ► ════ quay lane: amber work lights ════════════════════════════  floodlight
 ║~~~~~~~~ crane ~~~~~~~~~~~~~~~~ the ship ~~~~~~~~~~~~ crane ~~~~~~~~~~~~
```

- **The landmarks:** the KESAR FREIGHT sign (from everywhere in the yard), the two cranes and the ship on the quay, two floodlights, and the amber work lights from the hole along the quay, up the middle lane, to the front door.
- **The office, three rooms:** a low vestibule with a counter and two chairs; the dispatch hall, taller, with two pillars and a desk of screens; then Kesar's office through an amber-lit door, with his desk (the passport, in a small gold light), the side table with the laptop, the sofa, and the window looking south over the yard to the gate.

## 4. Checkpoints and beats

Four beats. Each uses something that already works in an earlier chapter:

| # | Checkpoint (before it) | Beat | Mechanism already in use | Music |
|---|---|---|---|---|
| 0 | the chapter's start | **The card and the hole.** Card: "Paid in Full · Jebel Ali Port · 05:20". Noor at the hole in the fence: "I'll be at the west gate." / "Be quick." / Leo: "I will." She drives off. | a scene, as at every chapter start | the sting on the card, then the stealth cue |
| 1 | at the hole | **The yard.** Along the quay lane under the cranes, then up the amber lane to the front door, past two patrols: one walks the quay, one crosses the middle lane with a torch. Crates and containers are cover. | guard patrols, sight cones, sneaking (Deira, Dhow Wharf) | stealth cue |
| 2 | at the front door, inside | **The office.** The vestibule has one night man dozing in a chair (walk past quietly). Take the passport (hold, 1.2 s) and send the ledger (hold, 4 s: "Sending to 209 numbers…" → "Sent. 209 phones, all at once."). Either can go first. | hold-to-use items (the Serenade's key card and phone) | stealth cue |
| 3 | in Kesar's office, the ledger sent | **Kesar.** He comes in, with one of his men behind him. A short face-off (below); then Leo walks out past him. | a scene, then free movement | the score rests; room tone only |
| 4 | on the west road, out of sight of the gate | **The gate.** The alarm is up. Imran and two men hold the open west gate. Fight or get round them; Imran goes down when he's hurt enough, as at the wharf. | the wharf gate fight (Imran's health, knockdown) | chase cue |

Then the climax (section 6), a short walk to Noor's car, the text from the unknown number, and the ending cards as they are now.

**When Leo is caught or downed,** it's the usual fail and a retry from the last checkpoint. Nobody dies.

## 5. The face-off with Kesar (beat 3), decided by the ledger

Kesar walks in from the hall. His man stops in the doorway behind him.

- If Leo has his gun out, Kesar: "You won't." If it's away: "No gun?" Nothing else changes.
- Kesar: "I came here at nineteen. They kept my passport eleven years."
- Kesar: "I paid every dirham."
- Leo: "You don't have to do it to anyone else."
- Kesar: "Nobody has to. Everyone does."
- Phones buzz: his man's, then Kesar's, then a third somewhere outside.
- Leo: "I sent the book to everyone in it."
- **The reaction:** his man reads his phone, looks at Kesar for a long moment, and walks away, leaving the door open.
- Kesar looks at the open door. A beat. Then Kesar: "…Go on, then." He turns to the window.

Nothing is fought out: the ledger has taken his men from him. The player walks out past him. Holstering is optional. Kesar isn't a target, and the gun stays exactly as the player left it.

## 6. The climax, shot by shot

It starts the moment Imran goes down at the gate. Every exterior camera sits outside walls and container stacks. Every interior shot is a cutaway from above the wall height of the office, so no camera is ever inside a wall or a prop. Gameplay is paused throughout and everyone stands on a mark set before the shot.

| Shot | Camera | Length | Line | Music and sound |
|---|---|---|---|---|
| 1 | Low angle on Imran, down on one knee in the gateway, Leo standing over him | 2.5 s | Imran: "Twice." | the chase cue cuts out on the knockdown; wind |
| 2 | Close on Imran's hand: his phone buzzing on the ground | 2 s | — | two buzzes |
| 3 | Close on Imran's face, reading | 3 s | — | — |
| 4 | Over Leo's shoulder onto Imran | 2.5 s | Imran: "…Page twelve." | — |
| 5 | Reverse, over Imran's shoulder onto Leo | 3 s | Leo: "Everyone's in it. You too." | — |
| 6 | Close on Imran | 2.5 s | Imran: "He never said." | — |
| 7 | Close on Leo | 2 s | Leo: "He wouldn't." | — |
| 8 | High and wide over the gate: Imran picks up his gun and walks past Leo towards the office; his two men step back | 4 s, tracking him | — | the held note comes in; the world sound drops |
| 9 | The office, from above the south wall: Kesar at the window, his back to the door | 3 s | — | held note |
| 10 | From the office's far corner, above the wall: Imran in the doorway, walking in | 3 s | — | held note; slow motion from here (not under reduced motion) |
| 11 | Low on Kesar; he half turns his head | 2.5 s | Imran: "Page twelve." | — |
| 12 | Close on Imran | 2 s | — | — |
| 13 | Low on Kesar | 2.5 s | Kesar: "…Everyone does." | — |
| 14 | Black | 2.4 s, then 2 s of silence | — | one shot, heard from far off; the held note fades out |
| 15 | Wide from the quay side of the gate: Leo and Imran's two men. **The reaction:** one man takes off his Kesar Freight lanyard, drops it and walks out through the gate | 4 s | — | gulls |
| 16 | Close on Leo | 3 s | Leo: "I sent it to everyone." | the explore cue comes back in, quietly |

Then Noor flashes her headlights at the west gate. The player walks to the car, the unknown number's text arrives, and the airport card plays, with the theme.

**The one death.** Kesar's is the only death in the chapter:
- **The reason:** he kept Imran's family in his ledger too, and never told him.
- **Who reacts:** Leo, who hears it from the gate, and Imran's man, who drops his lanyard and walks off.
- **What's shown:** nothing. It's a cut to black, with no body and nothing graphic. The men at the gate are knocked down in the fight, not killed: they ease into a fixed knocked-down pose and stay there, with no flopping.

## 7. The rules the build follows

- **Holstering:** H and the Holster button work in every beat, the face-off and the climax included. No scene draws or holsters the gun for the player. In a scene, Leo is shown as the player left him.
- **Skip:** Skip works on every scene, the climax included. It jumps to the scene's end state: everyone on their final marks, the flags set, and the music for what comes next.
- **Reduced motion:** plain cuts, no slow motion and no tracking; every line still plays.
- **Phones:** 390 px wide, with the touch controls the earlier chapters have (stick, Action, Holster, fire).
- **Replays:** every scene is recorded as before, so the Scenes list and the tape replays play the new chapter.
- **Nothing pops in or out:** people walk on and off, or appear only while the screen is black.

## 8. Checks once it's built

- A new `tests/ch8.js` that plays the chapter from start to finish: every beat, the face-off, all 16 shots of the climax and the ending cards, with no errors. It also checks that holstering works in each beat and that Skip works on each scene.
- `tests/part1.js` played to the credits.
- Screenshots of every beat and every shot, on desktop and at 390 px.
- The download and the APK rebuilt, and copied to mywebsite in a small separate PR.
