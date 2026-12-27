# The tutorial video

Made from the real app, one frame at a time, so it always shows what people will see. Nothing is recorded by hand.

You need Node 22+ with `playwright`, Google Chrome, Python 3 with `opencv-python-headless` and `numpy`, and `ffmpeg`. From the repo root:

```sh
node tools/tutorial/film.cjs film                                   # opens the app as a new person and does a first workout (about 20 minutes)
node tools/tutorial/words.cjs film                                  # the captions, in the app's lettering
node tools/tutorial/sound.cjs film                                  # the sounds the app made
python3 tools/tutorial/cut.py film tutorial/first-workout.mp4       # camera, finger, spotlight and captions
python3 tools/tutorial/cut.py film tutorial --extras                # steps.json, the poster and the card picture
```

Then raise `V` in `TOUR` (`index.html`), so phones fetch the new one, and keep the `?v=` of `tutorial/thumb.webp` in the styles in step.

- **The story** is `story()` at the bottom of `film.cjs`: what is tapped, where the camera looks and what each caption says. `--quick` keeps two frames a second, to check a change in about six minutes.
- **`clock.js`** takes over the app's clocks, so every animation is smooth however slow the computer is. It also writes down each sound the app asks for.
- **To change only the words**, edit them in `film.cjs` and in `film/film.json`, then run everything after the first line again.
- `python3 tools/tutorial/cut.py film --still 90,400 stills/` draws single frames to look at.
