# Progress photos

Two ways in: the booth and the mirror. Both live in `body/`. If that folder can't be loaded, the plain gallery in `index.html` takes over.

## The booth

1. The camera starts and a dashed outline shows where you stood last time, or a free space if this is the first.
2. `look` finds you a few times a second and `advise` says what to do: step in, step back, come closer, or move a touch. Left and right are always yours, so they swap when your back is turned, and side on it says forward or back.
3. It is fussy at first and gets easier the longer it takes. Everyone is brought to the same size afterwards, so a rough match will do.
4. Five good looks in a row, then 3, 2, 1. Front, side, back.
5. Nothing is saved until **Keep these**. Unsaved shots outlast the cover and the PIN, as a single photo always has.

If the model can't be loaded, the booth still works on a timer.

## Strips and poses

A photo row has an optional `pose`: 0 front, 1 side, 2 back. Older photos have none, so the wall asks once which way each one faces. Going back to an older version of the app loses nothing: it ignores the extra field.

## The mirror

You now, behind steam. Wiping shows you then, in the same place at the same size. The steam creeps back after about 40 seconds.

## Limits

- Tested on a computer-drawn figure and a pretend camera, not on real people or a real iPhone.
- Hair, loose clothes and clothes the colour of the wall make a rougher edge.
