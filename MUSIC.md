# Music

## The theme

The theme: original, made for these games, cleared for use.

| File | What it is | Where it's used |
| --- | --- | --- |
| `music/theme-instrumental.webm` | The instrumental (Opus, 40 kbps, 2:48) | Paid in Full and Past Due: the title screen and its menus, the credits, and each game's ending; and the four cues below are cut from it. The one-file downloads and the Android apps carry this file inside them. |
| `music/theme-instrumental.mp3` | The same instrumental as an MP3 (96 kbps) | The web versions, only in a browser that can't play Opus. |
| `music/theme-full.mp3` | The full version, with vocals | Neither game. It's kept for Paid in Full 3 (Collateral). |

Where it plays in each game:

- **Paid in Full:** the title screen and every menu on it (Chapters, Scenes, Settings), the dawn at Dubai International after the last job through arrivals in Bangalore and the 04:30 stamp, and the credits. It stops for the scene after the credits.
- **Past Due:** the title screen and its menus, the title card at the end of the prologue, and the summit (from the first view over the patchwork, through Ranger's lines, to the end card). It stops for the scene after the credits.

## The score: cues cut from the instrumental

The instrumental is also cut into four cues that play under the games themselves (`js/core.js`, `AU.CU`, `AU.mood`). Each loop starts and ends on a bar line (beats found with librosa) and is baked to join on itself: its last 1.5 s are crossfaded into its start, and the game loops it on its exact length (`AU.AF_LEN`, in samples at 44.1 kHz). Opus at 64 kbps, with an MP3 at 96 kbps where a browser can't decode Opus.

| File | Cut from the instrumental | Length | What it's for |
| --- | --- | --- | --- |
| `music/cue-explore.webm` | 0:07.1 to 0:35.0 (eight bars of the quiet opening), softened above 3.2 kHz and 3 dB down | 27.9 s loop | Exploring: Paid in Full's chapters when nothing's after Leo (mood 1); Past Due's taxi ride home, Chapter 1 in the flat, Mandalink Island, the quiet after the siege |
| `music/cue-stealth.webm` | 1:30.9 to 1:44.9 (four bars of the dark middle), muffled to a pulse below 900 Hz | 14.0 s loop | Stealth: Paid in Full's tense stretches (mood 2); Past Due's prologue at Registry HQ and in Dubai, the Knock with the agents in the room, Chapters 2 to 4 in the room, the tunnel |
| `music/cue-chase.webm` | 0:59.5 to 1:27.4 (eight bars of the full middle section), 1 dB down | 28.0 s loop | Chases and fights: police pursuits, the brawls (mood 3); Past Due's run through the passage, the portal fight, the siege and the fight with Vance |
| `music/cue-sting.webm` | 2:29.4, the hit after the breakdown, 4.2 s with a fade from 2.6 s | 4.2 s | Chapter cards (both games, and Past Due's "Next" cards) and checkpoints |

The beds crossfade over two seconds when the mood changes, rest while the theme, the car radio or Leo's speakers play, step back under a line of dialogue and under a sting, and go through the music setting. A sting doesn't play over the theme, or more than once in two seconds. If a cue can't be loaded, the old synthesised music plays for that mood instead.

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

The one-file downloads carry their music inline (base64 text blocks the game decodes the first time each is wanted): both have the theme and the four cues; Paid in Full also has the three radio tracks, Past Due Leo's speakers' track. The vocal version is in neither. The Android apps carry the downloads, so they have the same.

Every other sound in both games (footsteps, doors, guns, hits, the interface, the ambience) is still synthesised in code (`js/core.js`, `AU`), with no files.
