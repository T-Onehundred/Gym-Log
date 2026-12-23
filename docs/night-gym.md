# Night gym

The look of the app: one dark gym, seen from a different spot on every screen.

It is a layer. The logic, the saved data and the backup codes are the same as before.

| Part | Where |
| --- | --- |
| Styles | `<style id="night">` in `index.html`, just before `</head>` |
| Behaviour | the `NIGHT GYM` block in `index.html`, just before the app starts |
| Pictures | `night/` |
| Extra lettering | `fonts/barlow-500.woff2`, `barlow-600.woff2`, `barlow-700.woff2` |

**To go back to the earlier look**, delete those two blocks. The log is not touched.

## How it hangs together

- The block swaps drawing functions such as `renderHome`, `renderSets` and `renderPlan` for its own. Each one calls the original first or fills the same boxes, so `tick`, `commitDraft` and the rest still do the saving.
- Each room has a lights-on picture, a `-off` picture and a `-depth` picture. A small WebGL shader mixes them, so the lights can flicker, run down with the rest timer and shift as you drag. Without WebGL it falls back to the plain pictures.
- Every picture is drawn in lime. The `--nf` filter turns it to the colour a person picked in **Colours**.
- **Reduce motion** stops all of it. Everything still works by tapping.
- `sw.js` keeps the pictures in `gym-log-night-v1`. If you change a picture but keep its name, raise that number.

## What counts as logged

The big number is what gets saved. If you don't type anything, **Log set** saves the weight and reps on screen.
