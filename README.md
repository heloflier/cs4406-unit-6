# Virtual Laboratory

Unit 6 assignment for CS 4406 Computer Graphics (University of the People).
A small three.js scene of a physics lab bench: a glass beaker with liquid, test objects at different depths, a ring stand and a spinning helicopter rotor. It shows depth testing, hidden surface removal and antialiasing, and what antialiasing costs.

**Live demo:** https://codepen.io/editor/heloflyer/pen/01a28f86-f907-73e0-8c28-b217e2d849d2

## Run it

The scene uses three.js r160, loaded from esm.sh, so it needs an internet connection.

- **CodePen:** put the `#app` div and the `#hud` pre from `index.html` in the HTML panel, `style.css` in the CSS panel and `main.js` in the JS panel.
- **Locally:** browsers do not load modules from `file://`, so serve the folder, for example `python -m http.server`, and open `http://localhost:8000`.

## Files

| File | Purpose |
|---|---|
| `index.html` | the canvas container and the on-screen text box |
| `style.css` | page and text box styling |
| `main.js` | the whole scene, one section per task |
| `screenshots/` | the output of each task |

## Tasks and where to find them

| Task | What it shows | Section in `main.js` | Keys |
|---|---|---|---|
| 2a | Overlapping objects: steel ball inside a glass beaker with liquid | 2a | 2 |
| 2b | Depth test on and off on three objects at different distances | 2b | 3, D |
| 2c | Depth buffer view and the painter's algorithm on two crossing boards | 2c | 3, V, P |
| 3a, 3b | Ring stand without and with antialiasing | 3a, 3b | 4, A |
| 3c | Animated rotor and render-time benchmark, antialiasing on vs off | 3c | 5, B |

## Controls

| Key | Action |
|---|---|
| Drag, wheel | orbit and zoom |
| 1 to 5 | jump to a view: overview, beaker, depth test, antialiasing, rotor |
| D | depth test on or off |
| V | depth buffer view on or off |
| P | painter's algorithm (no depth test) on or off |
| A | antialiasing on or off |
| B | run the render-time benchmark |

The text box in the corner shows the current state of every toggle, the triangles and draw calls, the antialiasing sample count and the benchmark result.

## Notes

- Antialiasing can only be chosen when a WebGL renderer is created, so pressing `A` rebuilds the renderer and keeps the camera where it was.
- The pixel ratio is fixed at 1, so jagged edges stay visible on high-DPI screens.
- The benchmark alternates antialiasing on and off over 5 rounds, times batches of renders plus a GPU wait, and reports the median. Plain frame time is capped by the screen refresh rate.
- On a GTX 1050 Ti in Chrome, repeated runs gave an antialiasing cost of about 13 to 15%, for example 0.46 ms with it on and 0.40 ms off.
- Every screenshot pair uses the same camera view, so the only difference is the toggle.
