# 360 scans

A 360 scan is a set of up to 36 still pictures from one slow turn. Dragging picks the picture for that angle, like the spinning product photos in online shops. It is not a 3D model and it measures nothing.

## How it works

1. **Filming.** The camera shows a guide and a countdown (5, 10 or 20 seconds). Pictures are then taken 5 times a second for 20 seconds: 16 for the turn and 4 to spare. No video or sound is recorded. **Use a video** reads pictures from a chosen file instead, 3 to 90 seconds long.
2. **Finding the turn.** Tiny grey copies (30 by 54 pixels) are compared with the first one to find where the turn starts and where the same view comes round again. `SPIN.turn` does this. It allows for some sway and for the camera changing brightness. If there is no clear full turn, the screen asks for the start and end.
3. **Checking.** **Adjust the turn** sets the start, the end, which view is the front and which way the person turned.
4. **Saving.** Up to 36 evenly timed JPEG pictures, at most 960 pixels tall, usually 3 to 4 MB in all.

## Comparing

Both scans follow one angle, measured from each scan's own front, so they always show the same side. People turn at slightly different speeds, so **Line up After** nudges the later scan by 10 degrees at a time. The nudge is not saved.

## Storage and privacy

- Scans have their own IndexedDB database, `gym-log.spins:<path>:<profile>`, next to the photo database. The photo database is unchanged, so going back to an older version of the app loses nothing.
- Pictures are stored as plain bytes, because Safari's engine refused to store picture objects when tested in a private session.
- The photo PIN and **Hide saved photos** cover scans too. Switching apps stops the camera, and an unsaved turn is kept until the PIN is entered.
- Scans never enter backup codes and are never sent anywhere. Deleting a profile deletes them.

## Limits

- The preview and the tests used a computer-drawn mannequin. Filming has not been tried on a real iPhone.
- The phone must stay unlocked with the app open while filming. The app asks the phone to keep the screen on if **Keep screen on** is set.
- On iPhone the beeps follow the silent switch.
- Clearing website data removes scans.

## Tests

`tools/spin.test.cjs` covers the angles, picking the pictures, finding the turn, cropping, storage rules and styles.
