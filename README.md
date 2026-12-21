![PHASE cover: the small glowing creature above the PHASE title on a dark starry background](store/cover-630x500.gif)


# PHASE

**A free browser game about one tap and two worlds.** Every building exists in only
one of two layers, LIGHT or DARK. You are always in one of them: buildings in the other
layer pass straight through you, buildings in yours kill you. One tap swaps your layer.
Mistime it and the run is over.

**[Play PHASE in your browser](https://moonspiid.github.io/phase/)** —
no download, no install, works on desktop and on a phone.

**[Download PHASE](https://github.com/moonspiid/phase/releases/tag/v1.0.0)** —
Android APK, Windows x64 and Linux x64. The browser build is on itch.io and GitHub Pages,
not in the release.

## What's new in v1.0

- **First release** — the full game in three files: title screen, endless run, pause,
  sound toggle and game over screen.
- **Two layers** — LIGHT and DARK. A building only exists in one of them, so the only
  way past it is to stand in the other one when it arrives.
- **One input** — tap, click or `Space` swaps your layer. That is the whole game.
- **Perfect phase** — swap at the last moment and a PERFECT PHASE bar fills; chaining
  them multiplies the points.
- **Distance and best** — every metre counts, and your best run stays on the device.
- **Challenge** — the game over screen copies a short message with your score, ready to
  paste to a friend.
- **Orientation** — one button switches the game to landscape and fullscreen, with the
  HUD kept in the bottom band.
- **Audio** — music and effects have separate volumes, and the Mute button silences both.

![PHASE cover: the glowing creature above the PHASE title, shifting from cyan to magenta](store/cover-630x500.gif)

Landscape captures, 1280x720:

![Landscape capture: a LIGHT run at 316 m with a PERFECT PHASE bonus](store/screenshot-1.png)

![Landscape capture: the DARK layer at 143 m](store/screenshot-2.png)

![Landscape capture: the title screen](store/screenshot-3.png)

Portrait captures, 720x1280:

![Portrait capture: a LIGHT run at 98 m](store/screenshot-portrait-1.png)

![Portrait capture: a DARK run at 115 m](store/screenshot-portrait-2.png)

![Portrait capture: the title screen](store/screenshot-portrait-3.png)


## What it is

A one-button endless runner you understand in one second and lose in ten. The sky is
quiet, the moon does not move, and the only thing that changes is which of the two
worlds you are standing in. Every run is a rhythm: tap, tap, tap, and then one tap too
many.

## How a run works

- **Run** — the world scrolls past and the distance climbs; the speed rises slowly.
- **Two worlds** — LIGHT buildings (cyan) exist only in the LIGHT layer, DARK buildings
  (magenta) only in the DARK layer. You see both, you can only crash into yours.
- **Swap** — tap, click or press `Space` to move to the other layer. The creature
  changes colour: cyan in LIGHT, violet in DARK.
- **Perfect phase** — swap right before a building reaches you and the PERFECT PHASE
  bar fills; keep the chain going and the multiplier climbs past +40.
- **Crash** — touching a building in your own layer ends the run. The score screen
  shows the distance, your best, and a NEW BEST! line when you beat it.
- **Challenge** — COPY CHALLENGE puts your score on the clipboard as a short message.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Swap layer | `Space` | tap anywhere, or the TAP button |
| Pause / resume | `P` or `Esc` | Pause button |
| Mute | `M` | Speaker button |
| Back to the title | — | Arrow button |
| Landscape + fullscreen | — | Rotate button |

The TAP button sits in the middle of the bottom band. The four small buttons are on the
right — rotate, pause, speaker, back — with the LIGHT / DARK indicator on the left.

## Install it as an app

The game is a web page, so there is nothing to download. Chrome can still install it:
open the link, then use the install icon in the address bar (or **Menu → Cast, save and
share → Install page as app**, or **Add to Home screen** on Android and iOS). It then
opens in its own window.

## Download the apps

The desktop and Android builds are not published yet; the web version above is the
only one for now. When they ship, they will land on the
[releases page](https://github.com/moonspiid/phase/releases).

## Running it locally

No build step, no dependencies. Open `index.html` in a browser, or serve the folder
over HTTP:

```bash
python3 -m http.server 8080
```

Then open http://127.0.0.1:8080/.

## Sound

Everything is synthesised live with the Web Audio API: a low pad under the sky, a short
blip on every swap, a brighter chime on a perfect phase and a falling tone on the crash.
Music and effects have separate volumes; the Mute button silences both.

## Under the hood

Canvas and plain JavaScript, no engine and no external asset: the sky, the moon, the
hills, the buildings, the creature and the particles are drawn in code, and every sound
is synthesised. There is no network call at runtime.

```
index.html        the complete game: HTML, CSS, canvas, game loop and audio
favicon.svg       the creature icon
manifest.json     installable app manifest
sw.js             offline cache with versioned precache
icon-192.png      app icon (192x192)
icon-512.png      app icon (512x512)
store/            cover and screenshots used in this README
```

## Credits

Game, code, art and sound by **moonspiid** — [@moonspiid on X](https://x.com/moonspiid).

## License

MIT, see [LICENSE](LICENSE). © 2026 moonspiid.
