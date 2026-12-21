# PHASE

**One tap. Two worlds.**

A minimalist one-button endless runner. Every obstacle exists in only one of two layers — **LIGHT** or **DARK**. One tap swaps your layer. Mistime it and you are gone.

[Play in the browser](https://moonspiid.github.io/phase/)

![PHASE](shots/itch-cover.png)

## How to play

The world is split in two. LIGHT buildings exist only in the LIGHT layer, DARK buildings only in the DARK layer. Your character sits in one layer at a time: the other layer's buildings pass straight through it, your own layer's buildings kill it.

Tap at the right moment, right before a building reaches you, and you slip into the other layer. Tap too early and a building in the layer you jumped into takes you out.

- **Tap / click / Space** — swap layer
- **P** or the pause button — pause
- **M** or the speaker button — mute
- **←** — back to the title screen

## Features

- One input, two worlds — readable in one second
- Glowing neon skyline, drifting moon, parallax stars
- Combo system: perfect phases build a multiplier
- Best distance saved locally, shareable challenge text
- Portrait and landscape layouts, touch and keyboard
- No engine, no libraries, no build step, no network calls after load

## Files

```
index.html    markup and UI
style.css     layout, HUD, screens
game.js       everything else: loop, physics, floor generation, audio, saves
shots/        cover art and screenshots (press kit)
```

Open `index.html` in a browser. That is the whole build process.

## Press kit

| File | Size | Use |
| --- | --- | --- |
| `shots/itch-cover.png` | 630 × 500 | itch.io cover |
| `shots/itch-shot-1.png` | 1280 × 720 | itch.io screenshot, LIGHT world |
| `shots/itch-shot-2.png` | 1280 × 720 | itch.io screenshot, DARK world |
| `shots/itch-shot-3.png` | 1280 × 720 | itch.io screenshot, title screen |
| `shots/cover.png` | 1080 × 1920 | vertical poster |
| `shots/screen-1.png` … `screen-3.png` | 1080 × 1920 | raw vertical screenshots |

## License

MIT. See [LICENSE](LICENSE).

Made by [moonspiid](https://x.com/moonspiid).
