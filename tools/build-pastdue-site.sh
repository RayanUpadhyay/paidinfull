#!/bin/sh
# The pastdue Vercel project's build (its Build Command is "sh tools/build-pastdue-site.sh", Output Directory "out"):
# Past Due's folder at the top of the site, with the shared engine (js/, vendor/) and the theme (music/) beside it,
# where the page's ../js/ and ../music/ paths find them at the top of a domain. The score's cues and Leo's speakers'
# track go with the theme; the car radio's stations are Paid in Full's alone. The recorded sounds (sound/) go beside them.
set -e
rm -rf out
mkdir out
cp -r pastdue/. out/
cp -r js vendor out/
mkdir out/music
cp music/theme-instrumental.webm music/theme-instrumental.mp3 music/cue-*.webm music/cue-*.mp3 music/lofi-room.mp3 out/music/
cp -r sound out/
