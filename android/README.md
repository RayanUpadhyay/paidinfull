# Paid in Full for Android

A native app: a full-screen WebView that runs the one-file Part 1 build from inside the APK, so it plays offline and never opens a browser. Back closes a panel or pauses the game, and leaves the app from the title screen.

Build it:

1. `python3 tools/build-download.py` (from the repo root), then copy `dist/paid-in-full.html` to `android/app/src/main/assets/index.html`.
2. In `android/`, with the Android SDK set in `local.properties` (`sdk.dir=...`): `gradle assembleRelease`.
3. Align and sign `app/build/outputs/apk/release/app-release-unsigned.apk` with `zipalign` and `apksigner`, using the release key (package `com.rayanupadhyay.paidinfull`). The key is kept outside every repo; an update must be signed with the same key and have a higher `versionCode`.
