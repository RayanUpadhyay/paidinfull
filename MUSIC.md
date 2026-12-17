# Music

Past Due's lo-fi (the room's speakers in Chapters 1 and 2) is three real tracks, all **CC0 1.0** (public domain), from OpenGameArt. CC0 asks for no credit, but here it is anyway. Copies of each track's page as it stood when the tracks were downloaded (December 2026, showing the CC0 licence) and the CC0 legal text are in `music-licences/`.

| # | Title | Artist | Source | Licence | In the game |
|---|---|---|---|---|---|
| 1 | Chill lofi inspired [loop edit] | omfgdude (track), qubodup (loop edit) | https://opengameart.org/content/chill-lofi-inspired-loop-edit (from https://opengameart.org/content/chill-lofi-inspired) | CC0 1.0 | The whole loop edit, 97.2 s |
| 2 | Chills | Holizna | https://opengameart.org/content/chills | CC0 1.0 | A 50.0 s section, baked into a loop |
| 3 | lofi hip hop | omfgdude | https://opengameart.org/content/lofi-hip-hop | CC0 1.0 | A 48.0 s section, baked into a loop |

## How they're made
- Each is decoded to mono 44.1 kHz. Tracks 2 and 3 are cut where the rhythm matches best (the onset envelope correlated over a range of loop lengths, then refined on the waveform), and the last 1.5 s are crossfaded into the start with an equal-power fade, so the end runs straight into the beginning.
- Loudness is evened out (RMS 0.12, peak under 0.97), then each is encoded as MP3 at 56 kbps mono: 681 KB, 351 KB and 337 KB, 1.37 MB together.
- `js/pdlofidata.js` holds them as base64 written in an alphabet with no vowels (`PD_LOFI_A`, 1.8 MB), so no word can turn up in the data by chance, with each loop's exact length in samples. It loads only when the speakers first go on; the one-file build and the APK inline it.
- `pdLofi` in `js/pastdue.js` loops each one on the sample (`loopStart`/`loopEnd`, skipping any MP3 encoder delay the browser doesn't trim), plays it round twice, then crossfades over 3 s into the next.
