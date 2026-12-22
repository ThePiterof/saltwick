# Saltwick

An original top-down action-adventure that runs in the browser. You are Tamsin, a lamplighter in a yellow raincoat, and the Great Lamp has gone out.

**[Play it in your browser](https://thepiterof.github.io/saltwick/)**

To run it from a download instead, open `index.html`. There is nothing to install or build.

## Controls

| Action | Keys |
|---|---|
| Move | Arrows or WASD |
| Swing, talk, open | Space (hold, then release for a flare) |
| Use item / swap item | X / Q |
| Dash | Shift |
| Map / pause / sound | M / Esc / N |

Touch controls appear on phones, and standard gamepads are supported. Progress saves in the browser.

## Code

- `index.html`: page, styles and menus
- `js/maps.js`: room layouts as text grids, dialogue, shop and items
- `js/game.js`: engine, enemies, bosses and interface
- `js/art.js`: sprites and tiles, drawn in code
- `js/audio.js`: music and sound effects, synthesised in code

The text font, Pixelify Sans, loads from Google Fonts, with a monospace fallback offline.
