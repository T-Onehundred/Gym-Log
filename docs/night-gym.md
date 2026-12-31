# Night gym

The look of the app: one dark gym, seen from a different spot on every screen.

It is a layer. The logic, the saved data and the backup codes are the same as before.

| Part | Where |
| --- | --- |
| Styles | `<style id="night">` in `index.html`, just before `</head>` |
| Behaviour | the `NIGHT GYM` block in `index.html`, just before the app starts |
| Pictures | `night-ice/`, made from the lime originals in `night/` |
| Extra lettering | `fonts/barlow-500.woff2`, `barlow-600.woff2`, `barlow-700.woff2` |

**To go back to the earlier look**, delete those two blocks. The log is not touched.

## How it hangs together

- The block swaps drawing functions such as `renderHome`, `renderSets` and `renderPlan` for its own. Each one calls the original first or fills the same boxes, so `tick`, `commitDraft` and the rest still do the saving.
- Each room has a lights-on picture, a `-off` picture and a `-depth` picture. A small WebGL shader mixes them, so the lights can flicker, run down with the rest timer and shift as you drag. Without WebGL it falls back to the plain pictures.
- **There is one look, for everyone.** The colour, background and light or dark choices were taken out so the app always looks like itself. Things that light up are icy blue (`#77effd`, `--nb`) and throw a deeper blue glow (`--ng`), while buttons and text are electric blue (`#2e9bff`). Don't flatten the two into one blue. An old saved colour, or one in a backup code, is ignored. **Display** in Settings keeps text size and the order of Today.
- The app shows the pictures in `night-ice/` and `guides-ice/b`. The ones in `night/` and `guides/b` are the lime originals they are made from; of those the app only uses the start lights (`lamp-`).
- The BP mark at the top is `--mark` with a `--rim`, the same blue as the sign on the wall.
- Made or changed a picture? Render it in lime into `night/` or `guides/b`, then run `python3 tools/relight.py NAME` to make the icy blue one. It swaps only the lime light and leaves steel, skin and gold alone. The tests fail if the folders don't match.
- **Reduce motion** stops all of it. Everything still works by tapping.
- `sw.js` keeps the pictures in `gym-log-night-v1` and clears out sets from when colours could be picked. If you change a picture but keep its name, raise that number.

## What counts as logged

The big number is what gets saved. If you don't type anything, **Log set** saves the weight and reps on screen.

## Hub and Cardio

- **Medals** are solid coins drawn while the app runs, in one small WebGL 2 canvas (`nMint`). The rim and edge are a real mesh. The face is cut dot by dot out of a height map, and the graphics chip does the perspective, so a medal keeps its shape at every angle. Never divide by depth in the vertex shader: that is what made the old ones bend. Never turn on anisotropic filtering: Safari's engine leaves dots with it. Without WebGL 2 the earlier badges show instead.
- The 18 faces are sculpted by `tools/medals` (`scenes.js` and `art.js` hold the designs) and saved in `medals/`: two files each at full size, fetched when a medal is taken out, and one small sheet of all of them for the cabinet. The back is engraved on the phone with the name, date and numbers from the log. The three coins in Personal bests are pressed on the phone too, because their number changes.
- `MEDALS` holds what each one is called and what it says. The key on the left, such as `First Blood`, is what a phone keeps an earned medal under. **Never change a key**, only the title.
- There are the original nine from `milestones`, and nine more from `nMoreMedals`. The new ones, and which medals have been struck, are kept in `gl-medals`. Workouts are never changed.
- Changed a medal picture but kept its name? Raise the number on `gym-log-medals-v1` in `sw.js`.
- **360 scans** keep their own code. A watcher adds the turntable, the figure to follow while filming, and the date slider. The slider reads the saved scans and never writes to them.
- **Cardio** also keeps its own code. The page reads it through `CV.n`. The figure's speed is the belt speed, the GPS pace, or a typical pace for the machine.
- The road distances are by car and rounded. They show for people in the Perth time zone; everyone else sees race distances.
- Moving figures come in two builds. The profile's sex picks which: `run-00` for men, `runF-00` for women, and so on.
- **Colours.** Anything drawn by hand uses `rgb(var(--nb))` in styles, or `nB.hex`, `nB.rgb` and `nPale()` in script. The cardio start lights stay red then green, because everyone knows what that means.

## The bar along the bottom

- Five steel keys under a strip of light, with the Hub button in the middle. It goes right to the bottom edge. `--dock-h` is how tall it is without the arch over the Hub, and `--dock-space` is how much room a page leaves for all of it.
- The Hub code still draws the buttons and looks after shortcuts, editing and the rest time. `nNav` dresses them: it swaps in the solid icons, moves the light to the lit tab and runs the ring round the Hub down while you rest.
- A new shortcut needs a solid icon in `nNav` as well as its entry in `destinations`. A test checks this.
- The metal is made by `tools/nav/scene.py`. The path of the light in `nNav` is the same line as `arch()` in there, so change both together.

## Meals: both plates

- The big plate is a gym plate's rim round a dinner plate. The number in it is what is left to eat, the ring is how much of the target is eaten, and the target is stamped on the rim like a plate's weight.
- Each meal has a tub (`MEALS`, `nTUB`). A tub holding a third of the day's target is full. The food drawn in it is only a picture: it never claims to be what was logged. Tapping an empty tub adds to that meal, and a full one goes to its food.
- `tools/fuel/scene.py` makes `fuel` (all empty), `fuel-full` (all full) and `fuel-plate`. `nShelf` shows `fuel-full` through a hole as tall as each level (`nLiqs`), so the two must be the same room. Move something in the scene and move it in `nLiqs`, `nTUB` and the `.nshelf` styles too.
- The water is see-through: a lit card behind the bottle, which only the water sees, gives it its colour. `nSurf` draws the top of it, which tips as it sloshes.
- The same two liquids everywhere: clear water in the +250 ml button on the rest screen (`#nRest .nfill i`), and a creamy shake in the shaker on Today (`.pshk i`). Neither is ever the app's blue.
- The seven small plates open that day. An earlier day uses the same shelf, without the water and protein buttons.
- These pictures are icy blue from the start, so the copies in `night/` are the same files.

## Which phone it is on

- `nDevice` is the first script in the page. It works out the phone before anything is drawn: the size that can really be seen, iPhone or Android, Home Screen or browser, and whether it is short of power. It measures instead of looking phones up, so new ones fit too. The iPhone names are only for the line at the bottom of Settings.
- Use `nVH()` (or `nDevice.h`), never `innerHeight`. An app opened from an iPhone's Home Screen can be told at first that the screen is taller than it is (62 points on a Pro Max), which pushed the welcome off the bottom.
- Classes on `<html>`: `d-ios d-android d-home d-short d-tall d-slim d-wide d-flat d-lite`. `nDevice.on` holds what to run when the size changes.
- `d-lite` draws moving pictures less sharp and with half the sparks. It is set for phones with little memory, or when the start screen cannot keep up.
- Everything is drawn for 440 points wide and scaled by `--k`. Below 650 points tall the lifting screen draws in, so the button that logs the set is always in view.

## Start screen

**The split.** It won a round of four on 26 December 2026, against the bar and plates it replaced and two others.

- It opens on the BP logo, lit, in the middle of the screen at the size of `LaunchMark` in the iPhone app, so the launch picture turns into it with no join. The light goes out and it comes forward as a slab of black chrome with a crack of light in it.
- **It waits for a touch on the logo, every time.** Joe asked for that on 26 December 2026: nothing on this screen may start it on a timer, not even on the second opening of the day. A touch beside the logo only makes the crack flare, to show where (`X.hit` is the logo and a thumb's width round it). The current runs from the finger to the crack for as long as the screen is held, and holding makes a bigger split. A quick tap is enough. After an early touch it holds on until the welcome can be read (`READ`, from the number of words). Half way through a workout the start screen is skipped. At rest only the light in the crack breathes.
- It splits like an atom, but no atom is ever drawn. It strains, there is a breath of dark from `BREATH` to `SPLIT` seconds, then B goes one way and P the other. A wave runs out from the crack, takes the dark away and blows the welcome off letter by letter. **Both** leaves the B and **Plates** leaves the P, and they meet again as the name at the top.
- The halves then turn round, fly to the wall and lock in. That is what turns the lights on, in that order. `POSE` and `WALL` say where the sign hangs. Until then the wall has to be bare, so `wall-*.webp` covers the painted sign, one for each corner of the gym. All of it runs off one clock, `fx.t`.
- `nSlab` draws it live in WebGL 2: the two halves (`nHalves`), then the floor, the dark and the wave in one flat pass, then the sparks. No pictures of the logo are used. `tools/start/make.py` works out `nHalves` and `POSE` and makes the bare walls. Run it again if the logo or a room changes.
- `nWelcome` writes the message from the log. It never says what is next, because the next screen does.
- Someone new has no gym behind the page yet, so they are lent the bench for the length of the start.
- With reduced motion nothing moves: the slab is already there and there is a button. Without WebGL 2 it is the same with the plain logo, and so it is if the phone takes the drawing away while it waits.
- It goes when the finger lands, not when it lifts.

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

## Version 66: the one against one round

Every screen, pop-up and button met a challenger, and Joe kept 26 of them. They live in one place, under the
`VERSION 66` heading right before the app starts, and their styles sit under the same titles at the end of the
night styles. Each is its own block, so any one can be removed on its own.

- **The review after a workout** (`xReview`) compares with the last normal week of the same day. A lighter week is
  never called a slip and never becomes the mark to beat. It is worked out on the phone each time and not stored.
  What to do next comes from `aim`, the same rule the lifting screen reads through `hint`. Change the rule there, never
  in one of the two. "Matched" is only said when no set dropped and none was under the rep range.
- **Backups** are still the same code, now saved as a text file. `gl-backup-at` is when the last one was made and
  `gl-backup-nag` is when the reminder was last put off. The reminder shows after 10 workouts or cardio sessions without
  a backup, under the greeting on Today, or below the Start button's screen when there is no room for it.
  Copying the code counts only if the copy worked. A restore onto a phone with nothing logged takes the backup's own date.
- **Medals** go in the backup as `MD` (`medalsOf`), without the dates of 360 scans. `nMedMerge` only ever adds: the
  earliest day wins and nothing earned is locked again.
- **Undo for a removed set** (`dropSet`) is a row above the Swap button for 6 seconds. It brings back every logged set
  taken off in that time.
- **The cardio medals** read `CV.n.C` and `dist`. `CV.history()` follows the History filter, so never count with it.
- **Next** in a workout is lit by the class `xrdy`, only once every set of the lift is logged.

## Version 70: the faults left from the audit of 66

- **Lift picture** (`xMove`) waits for **Play the lift** when motion is reduced. The button is a real one, so the pictures keep their descriptions.
- **Pinch zoom** stays blocked. The owner decided that on 26 December 2026: an app should not zoom.
- **Medal dates** for the nine newer medals come from the log (`nExtraWhen`). A later date saved before is corrected once; an earlier one is kept.
- **Restoring to a new phone** carries the backup over the reload as plain JSON, not as the code, which is a third longer.

## Dinners

- `dishArt` draws each plate from the recipe's own foods and grams, in the food's own colours. A new kind of food needs a shape there, or it is left off the picture.
- The plate rim is `--nb`. The page has no room of its own: it uses the planner's plain wall.
