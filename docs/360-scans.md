# 360 scans

A 360 scan is a set of up to 72 still pictures from one slow turn. Dragging shows the view at that angle, and the app draws the views in between so the turn is one smooth motion. It is not a 3D model and it measures nothing.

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

## Storage and privacy

- Scans have their own IndexedDB database, `gym-log.spins:<path>:<profile>`, next to the photo database. The photo database is unchanged, so going back to an older version of the app loses nothing.
- Pictures are stored as plain bytes, because Safari's engine refused to store picture objects when tested in a private session.
- The photo PIN and **Hide saved photos** cover scans too. Switching apps stops the camera, and an unsaved turn is kept until the PIN is entered.
- Scans never enter backup codes and are never sent anywhere. Deleting a profile deletes them.

## Limits

- The tests used a computer-drawn figure and a pretend camera that turns its picture as an iPhone does. Filming has not been tested on a real iPhone.
- A view between two pictures is an estimate. Fine detail such as fingers can blur for a moment where the turn was fast.
- The phone must stay unlocked with the app open while filming. The app asks the phone to keep the screen on if **Keep screen on** is set.
- On iPhone the beeps follow the silent switch.
- Clearing website data removes scans.

## Tests

`tools/spin.test.cjs` covers the angles, picking the pictures, finding the turn, cropping, the upright check, storage rules and styles.
