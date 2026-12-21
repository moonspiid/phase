# Building PHASE

The game is the root `index.html` plus `manifest.json`, `sw.js`, `favicon.svg` and the two icons.
Every package below embeds exactly those files; nothing is compiled.

Build outputs land in `dist/` (git-ignored).

## Web, for itch.io

Zip the six files with `index.html` at the root and upload it as the HTML5 project.

## Windows and Linux, Electron

```
cd pack/electron
npm install
mkdir -p app && cp ../../index.html ../../manifest.json ../../sw.js ../../favicon.svg ../../icon-192.png ../../icon-512.png app/
npx electron-packager . PHASE --platform=linux --arch=x64 --out=../../dist/electron --prune
```

`main.js` opens a 1280x820 window on `app/index.html`, no menu, no Node in the renderer.

Windows, without Wine: download `electron-v31.7.7-win32-x64.zip`, rename `electron.exe` to
`PHASE.exe`, drop `main.js`, `package.json` and `app/` into `resources/app`, then run
`node patch-win.js <path>/PHASE.exe build/icon.ico` to set the icon and version resources
(resedit is pure JavaScript, so it runs on Linux). `electron-builder --win dir` needs Wine
and stops at that step.

Linux users run `./PHASE`; the bundled `run.sh` adds `--no-sandbox` for systems whose
`chrome-sandbox` is not setuid.

## Android

No Gradle: `aapt2`, `javac`, `d8`, `zipalign`, `apksigner` from build-tools 34, JDK 17.

```
cd pack/android
mkdir -p app  # see below
aapt2 compile --dir res -o build/res.zip
aapt2 link -o build/base.apk -I $ANDROID_HOME/platforms/android-34/android.jar \
      --manifest AndroidManifest.xml -A assets --java build/gen build/res.zip
javac -source 11 -target 11 -classpath $ANDROID_JAR -d build/classes build/gen/io/moonspiid/phase/R.java src/io/moonspiid/phase/MainActivity.java
d8 --lib $ANDROID_JAR --min-api 24 --output build/dex $(find build/classes -name '*.class')
# add classes.dex to base.apk, then
zipalign -p -f 4 build/unsigned.apk build/aligned.apk
apksigner sign --ks .secrets/phase-release.jks --ks-key-alias phase --out dist/PHASE-android.apk build/aligned.apk
```

`assets/` holds the six web files. `MainActivity` serves them from
`https://appassets.androidplatform.net/` through `shouldInterceptRequest`, so the page gets a
real https origin (local storage works) without any network permission. The app requests no
Android permission at all. Signing key: `../.secrets/phase-release.jks`, alias `phase`.
