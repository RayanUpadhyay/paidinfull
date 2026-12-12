# Paid in Full and Past Due for Android

Two separate apps from one project (product flavours `paidinfull` and `pastdue`: their own package, name, icon and game file). Each is a native app: a full-screen WebView that runs the one-file Part 1 build from inside the APK, so it plays offline and never opens a browser. Back closes a panel or pauses the game, and leaves the app from the title screen.

Build it:

1. From the repo root: `python3 tools/build-download.py`, then copy `dist/paid-in-full.html` to `android/app/src/paidinfull/assets/index.html`. For Past Due: `python3 tools/build-download.py --pastdue`, then copy `dist/past-due.html` to `android/app/src/pastdue/assets/index.html`.
2. In `android/`, with the Android SDK set in `local.properties` (`sdk.dir=...`): `gradle assemblePaidinfullRelease` or `gradle assemblePastdueRelease`.
3. Align and sign `app/build/outputs/apk/<flavour>/release/app-<flavour>-release-unsigned.apk` with `zipalign` and `apksigner`, using the release key (packages `com.rayanupadhyay.paidinfull` and `com.rayanupadhyay.pastdue`). The key is kept outside every repo; an update must be signed with the same key and have a higher `versionCode` (set per flavour in `app/build.gradle`).

Past Due's launcher icons are rendered from `pastdue/icons/icon.svg` by `tools/build-pastdue-icons.js`.
