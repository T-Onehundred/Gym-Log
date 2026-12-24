# Night gym

The look of the app: one dark gym, seen from a different spot on every screen.

It is a layer. The logic, the saved data and the backup codes are the same as before.

| Part | Where |
| --- | --- |
| Styles | `<style id="night">` in `index.html`, just before `</head>` |
| Behaviour | the `NIGHT GYM` block in `index.html`, just before the app starts |
| Pictures | `night-ice/` (the default), `night-blue/` and `night/` (lit in lime) |
| Extra lettering | `fonts/barlow-500.woff2`, `barlow-600.woff2`, `barlow-700.woff2` |

**To go back to the earlier look**, delete those two blocks. The log is not touched.

## How it hangs together

- The block swaps drawing functions such as `renderHome`, `renderSets` and `renderPlan` for its own. Each one calls the original first or fills the same boxes, so `tick`, `commitDraft` and the rest still do the saving.
- Each room has a lights-on picture, a `-off` picture and a `-depth` picture. A small WebGL shader mixes them, so the lights can flicker, run down with the rest timer and shift as you drag. Without WebGL it falls back to the plain pictures.
- Every picture comes in three sets. `night-ice/` is the default, Joe's pick: things that light up are icy blue (`#77effd`, `--nb`) and throw a deeper blue glow (`--ng`), while buttons and text are electric blue (`#2e9bff`). Don't flatten the two into one blue. `night-blue/` is lit in deep blue and serves the other deep colours (Blaze, Cobalt, Ember); `night/` is lit in lime and serves the pale ones. `GLA.base()` picks the set. The `--nf` filter then turns it to the exact colour a person picked in **Colours**; for the default and for lime it is `none`. A filter alone can't do it, because it keeps the brightness: lime turned to blue comes out pale, and blue turned to lime comes out olive.
- The exercise pictures work the same way: `guides-ice/b`, `guides-blue/b` and `guides/b`.
- The BP mark at the top is `--mark` with a `--rim`, the same blue as the sign on the wall.
- Made or changed a picture? Render it in lime into `night/` or `guides/b`, then run `python3 tools/relight.py NAME` to make the other two. It swaps only the lime light and leaves steel, skin and gold alone. The tests fail if the folders don't match.
- **Reduce motion** stops all of it. Everything still works by tapping.
- `sw.js` keeps the pictures in `gym-log-night-v1`. The page tells it which set is in use (`nKeepPics`) and only that one stays on the phone. If you change a picture but keep its name, raise that number.

## What counts as logged

The big number is what gets saved. If you don't type anything, **Log set** saves the weight and reps on screen.

## Hub and Cardio

- **Medals** are drawn while the app runs, in one small WebGL canvas: the name, the date and the numbers come from the log. Nothing is a picture except the press. Without WebGL the earlier badges show instead.
- There are 18: the original nine from `milestones`, and nine more from `nMoreMedals`. The new ones, and which medals have been struck, are kept in `gl-medals`. Workouts are never changed.
- **360 scans** keep their own code. A watcher adds the turntable, the figure to follow while filming, and the date slider. The slider reads the saved scans and never writes to them.
- **Cardio** also keeps its own code. The page reads it through `CV.n`. The figure's speed is the belt speed, the GPS pace, or a typical pace for the machine.
- The road distances are by car and rounded. They show for people in the Perth time zone; everyone else sees race distances.
- Moving figures come in two builds. The profile's sex picks which: `run-00` for men, `runF-00` for women, and so on.
- **Colours.** Anything drawn by hand inside a tinted box must be in the colour of the set in use, or it is tinted twice: `rgb(var(--nb))` in styles, `nB.hex`, `nB.rgb` and `nPale()` in script. The cardio start lights always use the lime lamps, because red then green means the same in every colour. Where the tint sits in a list with other filters use `--nfx`, because `none` is not allowed in a list.
- In the light theme the Hub's rooms (medals, scans, photos, bests, history, cardio) stay dark, like Today and Plan. Settings and Progress are light.

## Which phone it is on

- `nDevice` is the first script in the page. It works out the phone before anything is drawn: the size that can really be seen, iPhone or Android, Home Screen or browser, and whether it is short of power. It measures instead of looking phones up, so new ones fit too. The iPhone names are only for the line at the bottom of Settings.
- Use `nVH()` (or `nDevice.h`), never `innerHeight`. An app opened from an iPhone's Home Screen can be told at first that the screen is taller than it is (62 points on a Pro Max), which pushed the welcome off the bottom.
- Classes on `<html>`: `d-ios d-android d-home d-short d-tall d-slim d-wide d-flat d-lite`. `nDevice.on` holds what to run when the size changes.
- `d-lite` draws moving pictures less sharp and with half the sparks. It is set for phones with little memory, or when the start screen cannot keep up.
- Everything is drawn for 440 points wide and scaled by `--k`. Below 650 points tall the lifting screen draws in, so the button that logs the set is always in view.

## Start screen

- A bar with a plate at each end (`bar-00` to `bar-31`, `bar-lit`), the two halves of the name above it and the welcome below. The three are one group in the middle of the screen with room all round; on a short screen only the bar gets smaller.
- One touch anywhere starts it, and more touches change nothing. The first time each day it waits for the touch; after that it opens by itself, but never before the welcome can be read (`READ`, from the number of words). `gym.opened` holds the date. Half way through a workout it is skipped. The glow round the edge says the whole screen is the button.
- When the halves of the name touch it is like splitting an atom, but no atom is ever drawn: the two words are the thing that splits. `nSeam` lights the join; the words press together and buckle, light and dust are dragged in, there is a breath of dark from `BREATH` to `SPLIT` seconds, and then `nBlast` (a small WebGL shader) runs a wave out from the join that takes the black away and throws the words apart. Then they fly up and meet again as the name at the top. All of it runs off one clock, `fx.t`. Without WebGL the black fades.
- `nWelcome` writes the message from the log. It never says what is next, because the next screen does.
- With reduced motion nothing moves: the plates are already on and there is a button.
- It listens on the whole window and goes when the finger lands. It needs only the first picture to start, and slides on whichever pictures have arrived (`bar-00`, `bar-31`, then the ones that halve the gaps).

## Hub rail

- A hook is two pictures, `hook-back2` and `hook-front2`, with the rail (`rail-bar1`, the same picture on every row) laid between them. That is what makes the wire go round it. Both are cut from **one** render of one unbroken wire and overlap at the top of the arch, so there is no join to see. Never render the halves apart: their light won't match and the wire looks snapped.
- `hook-cast` is what the wire does to the rail: the shade where it touches and its bent reflection. It sits exactly over the rail, slides with the hook and leans (`skewX`) with the swing.
- From back to front: the lit wall and the rows (-4), tool shadows (-3), hook backs (-2), rails and `hook-cast` (-1), then the buttons. The lit wall once sat at -1 and painted over the backs of the top row of hooks.
- **Never put `overflow-x: clip` on the Hub.** Safari then draws the buttons a point too high or too low, row by row, so the front of a hook comes away from its back and the labels stop lining up. Chrome is not affected, so check the Hub in WebKit (`webkit2gtk-driver` and `gir1.2-webkit2-4.1` on Ubuntu are the same engine) before calling it done.
- Each tool is a strip of 13 renders, 5 degrees apart (`tool-*.webp`). `nTurn` mixes the two nearest.
- `nSway` moves everything: `a` is the swing, `t` the turn on the swivel, `x` the slide along the rail, `p` the press. The hook's front, back, tool and shadow always get the same move in the same frame. A press only shrinks the tool below the swivel; nothing may scale the button itself, or the front of the hook comes away from the rail.
- Hooks on one rail can touch but never pass (`nBump`, 88 points apart). Let go of one and it keeps its speed, knocks its neighbours and glides home.
- Swapping two shortcuts in Edit slides them along the rail to their new places.
- `rail-up` is the wall above the light. It fills the gap when the list is pulled down on an iPhone.
- The settings tool is `tool-set.webp` and the shadows are `tool-shades2.webp`. A changed picture gets a new name, so phones fetch only that one.

