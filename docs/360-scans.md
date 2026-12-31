# 360 scans

A 360 scan is a set of up to 72 still pictures from one slow turn. Dragging shows the view at that angle, and the app draws the views in between so the turn is one smooth motion. On top of that, the turntable takes the room away and the stack estimates the shape and size of a body. Both live in `body/`, and the plain screens in `index.html` still work without them.

## How it works

1. **Filming.** The camera shows a guide and a countdown (5, 10 or 20 seconds). Pictures are then taken 10 times a second for 20 seconds: 16 for the turn and 4 to spare. No video or sound is recorded. **Use a video** reads 7 pictures a second from a chosen file instead, 3 to 90 seconds long.
2. **Finding the turn.** Tiny grey copies (30 by 54 pixels) are compared with the first one to find where the turn starts and where the same view comes round again. `SPIN.turn` does this. It allows for some sway and for the camera changing brightness. If there is no clear full turn, the screen asks for the start and end.
3. **Checking.** **Adjust the turn** sets the start, the end, which view is the front and which way the person turned.
4. **Saving.** Up to 72 evenly timed JPEG pictures, at most 960 pixels tall, usually 6 to 8 MB in all, with the moment each one was taken.

## Filming upright

iPhones read the width and height a web page asks for off the camera chip, which lies sideways, so asking for a tall picture gives a wide one. Which way round it comes also changes between iOS versions and even between tries. So `uprightCamera` never trusts the answer: it asks for the long side as the width, looks at the picture that really arrives, and asks again the other way round if the phone is upright and the picture is not. The Match pose camera uses the same check. Scans filmed wide before this stay wide. They need filming again.

## The smooth turn

`TWEEN` draws the views between two pictures:

1. In the background (a Web Worker) it works out how far each part of the picture moved from one still to the next, on small grey copies.
2. The graphics chip then slides both pictures part of the way and blends them. This is used for spinning, dragging, comparing, **Play your progress** and the figure on the intro.
3. Until a pair has been worked out, or if the phone has no WebGL, the two pictures are faded instead.

**Spin** speeds up and slows down gently, and the side buttons glide to the next view. Older scans with 36 pictures work the same way.

The small figure that turns with you while filming is drawn ahead of time, during set-up. Drawing it live made the camera miss pictures in testing.

## Comparing

Both scans follow one angle, measured from each scan's own front, so they always show the same side. People turn at slightly different speeds, so **Line up After** nudges the later scan by 5 degrees at a time. The nudge is not saved.

## Taking the room away

`body/` is loaded the first time either section opens. A small model (`body/cut/`, MediaPipe Selfie Segmentation) says roughly where the person is. Its edges are several pixels out, so `MATTE` settles each edge pixel from the picture's own colours. A film also shows the wall behind someone bit by bit as they turn, so most edge pixels can be checked against the empty room. The model is weakest at feet, so below the shins `feet` decides by colour: the shoe and shin against the floor and wall to either side, with a darker floor still counting as floor. Nothing is sent anywhere.

The first look at a scan takes a few seconds on a phone and longer on an old one. After that the cut-outs are kept in `gym-log.cuts:<path>:<profile>`. They can always be made again, and they go when the scan, the photo or the profile goes.

## Measuring

`SOLID` crosses the outlines from every side and slices the result into 70 plates. The tape round a plate bridges the hollows, as a real one does. Four things made the first version read up to 12 cm small, and each has its own step:

1. **Toes point at the phone,** so the lowest sole is seen lower than the floor under the body, and everyone seemed 4% taller than they are. `stood` works out how far away and how high the phone was.
2. **Nobody turns evenly.** `settle` finds the turn and the drift that let one shape fit every picture. `align` then lines each picture up with the shape, limbs included.
3. **Phones lean.** Seen from the wrong height, near and far parts of a body slide past each other the wrong way. `solve` keeps the lean that leaves the least over. No sensor is used.
4. **Crossing outlines keeps the smallest answer,** so noise only ever shaves. `field` uses the third smallest, and `fit` then grows or shrinks each part until it fits its edges on average.

Checked on a computer-drawn figure whose true shape is known, filmed 2.5 m away in a cluttered room, turning unevenly and swaying up to 2 cm. Five months apart, in centimetres:

| | Read | True |
|---|---|---|
| Chest | 86.7 to 92.7 | 86.0 to 90.8 |
| Upper arm | 24.8 to 27.0 | 24.7 to 26.4 |
| Waist | 80.9 to 74.8 | 81.1 to 74.8 |
| Thigh | 42.5 to 46.0 | 42.1 to 45.2 |
| Calf | 32.0 to 33.3 | 32.2 to 33.6 |

The same figure filmed four messier ways, with the phone leaning up to 6 degrees, read up to 2.6 cm apart at the chest, 1.9 at the waist, 1.3 at the arm and 0.6 at the thigh and calf. Over 14 films with known leans up to 12 degrees, the lean came out within 1.6 degrees. So a small change is called "about the same" (`LEAST`). It has not been checked on a real person with a real tape.

## Storage and privacy

- Scans have their own IndexedDB database, `gym-log.spins:<path>:<profile>`, next to the photo database. The photo database is unchanged, so going back to an older version of the app loses nothing.
- Pictures are stored as plain bytes, because Safari's engine refused to store picture objects when tested in a private session.
- The photo PIN and **Hide saved photos** cover scans too. Switching apps stops the camera, and an unsaved turn is kept until the PIN is entered.
- Scans never enter backup codes and are never sent anywhere. A backup file carries them if the person leaves them in. Deleting a profile deletes them.

## Limits

- The tests used a computer-drawn figure and a pretend camera that turns its picture as an iPhone does. Filming has not been tested on a real iPhone.
- A view between two pictures is an estimate. Fine detail such as fingers can blur for a moment where the turn was fast.
- The phone must stay unlocked with the app open while filming. The app asks the phone to keep the screen on if **Keep screen on** is set.
- On iPhone the beeps follow the silent switch.
- Clearing website data removes scans.

## Tests

`tools/body.test.cjs` covers the edges, the lean, the uneven turn, the tape, the booth's directions and what happens to cut-outs. `tools/spin.test.cjs` covers the angles, picking the pictures, finding the turn, cropping, the upright check, storage rules and styles.
