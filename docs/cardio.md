# Cardio

How cardio is stored, where each number comes from, what a web app can't do, and how a future iPhone app would plug in.

The code is in `index.html` in two parts. `CARDIO` holds the plain data and sums, with no screen code, and is what `tools/cardio.test.cjs` runs. `CV` holds the screens.

## Storage

Cardio has its own keys for each profile. Nothing cardio does writes to the lifting log.

| Key | Holds |
| --- | --- |
| `p.<id>.gl-cardio` | Finished sessions, newest first |
| `p.<id>.gl-cardio-set` | Favourites, custom activities, goals, plan, weekly sessions, cardio on lifting days, heart rate settings |
| `p.<id>.gl-cardio-live` | The open session, or `null` |

People who never use cardio have none of these keys. There is no migration: the version before this one ignores them, and older backup codes still restore.

A session looks like this. Only `id`, `act`, `n`, `ts`, `start`, `secs` and `src` are always there. An empty box in a form is left out of the record, never filled in.

| Field | Meaning |
| --- | --- |
| `id`, `act`, `n` | Unique ID, activity ID, name when it was saved |
| `start`, `ts`, `secs` | Start and end (epoch ms), moving time without pauses |
| `dist`, `distSrc` | Metres, and `gps`, `speed` (belt speed the person set) or `typed` |
| `inc`, `res`, `elev`, `floors` | Percent, machine level, metres climbed, floors |
| `hr` | `{avg, max, src}` with `src` `strap`, `device` or `typed` |
| `zones` | Seconds in zones 1 to 5, only when heart rate was recorded live |
| `kcal`, `kcalSrc` | Active kcal, and `est`, `typed` or `device` |
| `cont` | Longest stretch without a pause, in seconds |
| `iv` | Interval settings, rounds done and seconds of work done |
| `laps` | `[metres, seconds]` at each split |
| `sid`, `slot` | The lifting workout it belongs to, and `warm` or `post` |
| `plan` | The planned session it was started from |
| `src`, `ext` | `live`, `log` or `health`, and the health app's own ID |
| `rpe`, `note` | Effort from 1 to 10, notes |

Every record is checked field by field when it is read, because it can come from a backup, another tab or a native app. Damaged fields are dropped. Activities this version doesn't know are kept.

### Lifting stays separate

A lifting workout with cardio in it gains one field, `cmins`, the minutes of cardio. Average workout length subtracts it. Volume, sets, estimated maximums, lifting bests, streaks, achievements and plan progress never see cardio.

Deleting a lifting workout keeps its cardio, which then shows on its own in History.

## The live timer

Time is worked out from the start and stop times saved in `gl-cardio-live`, not by counting ticks. A lock, a slow phone, a reload or a crash can't make it drift. Interval rounds are worked out from the same elapsed time.

The session is saved at every pause, resume, lap and setting change, every 10 seconds, and when the app goes to the background. If it was closed for 20 minutes or more, the app asks whether the person was still going and offers to finish at the time it was last open.

## Where the numbers come from

- **Distance:** GPS outdoors, belt speed on a treadmill, or typed in. With none of these the app shows no distance. GPS readings worse than 35 m, impossible jumps and drift while standing still are ignored. Gaps are reported when the session ends. The route is never saved.
- **Heart rate:** a Bluetooth strap where the browser allows it, a number the person types, or a native app. A live reading disappears 12 seconds after the last beat.
- **Zones:** the person's own maximum, or 208 − 0.7 × age (Tanaka and others, 2001). The formula version is always labelled as an estimate.
- **Active calories:** (METs − 1) × 3.5 × kg ÷ 200 × minutes, with METs from the [2024 Adult Compendium of Physical Activities](https://pacompendium.com) and the ACSM walking and running equations for speed and slope. Resting calories are left out because a daily target already covers them. A figure from a machine or device replaces the estimate.
- **Meals:** cardio never changes a calorie target. The person can add a day's cardio to that one day, and only after saying their target doesn't already allow for exercise.

### Personal bests

- A distance time needs recorded splits, or a whole session within 0.25% under and 10% over the distance. An average pace is never turned into a time.
- Speeds beyond world-record level don't count.
- The first record is a starting point, not a celebration.
- A distance or duration more than half as long again as the last best still counts. The app suggests an easy day instead of confetti.
- There is no best for high heart rate, calories or weekly volume. Streaks count weeks, so a rest day never breaks one.

## What a web app can't do

| | iPhone Home Screen app | Chrome on Android or a computer | Native iPhone app (not built) |
| --- | --- | --- | --- |
| Timer correct after a lock | Yes | Yes | Yes |
| Interval tones while locked | No | Not reliable | Yes |
| Screen stays on during a session | Yes, from iOS 18.4 | Yes | Yes |
| GPS distance | While the screen is on | While the screen is on | Yes |
| Vibration | No | Android only | Yes |
| Bluetooth heart rate strap | No | Yes | Yes |
| Apple Health, Apple Watch | No | No | Yes |

The app never shows Apple Health as connected on the web. **Settings → Health and devices** lists what works on the current device.

## Adding a native iPhone app later

A native app can load BothPlates in a web view and talk to it through one small interface. No other code needs to change.

**From the app to the page**, `window.BothPlatesHealth`:

```js
version                      // 1
importWorkouts([workout])    // returns {added, skipped}
heartRate(bpm)               // live reading; returns false when no session is open
status()                     // {live, running, sessions}
```

A `workout` is:

```js
{ uuid,                      // HKWorkout.uuid: the key that prevents a second import
  type,                      // HKWorkoutActivityType name, for example "running"
  start, end,                // ISO dates
  duration,                  // seconds
  distance, elevation,       // metres
  energy,                    // active kcal
  avgHeartRate, maxHeartRate, indoor }
```

Types it accepts: `running`, `walking`, `hiking`, `cycling`, `rowing`, `swimming`, `elliptical`, `stairClimbing`, `stairs`, `highIntensityIntervalTraining`, `jumpRope`, `crossCountrySkiing`, `mixedCardio`. Anything else, including strength training, is skipped.

**From the page to the app**, `webkit.messageHandlers.bothplates` receives `{type: "saved", data: session}` and `{type: "deleted", data: {id}}`, so the app can write a workout to Health or remove it.

**Duplicates:** a workout is skipped when its `uuid` is already stored, or when it covers at least half of a session of the same kind that was logged here. The app should also leave out workouts whose source is BothPlates itself.

**Permissions:** ask when the person taps connect, not at launch.

- Read: workouts, heart rate, resting heart rate, active energy, and walking, running, cycling and swimming distance.
- Write: workouts only, and only if the person turns it on.
- Don't ask for body weight, sleep, cycle tracking or anything else. Cardio doesn't use them.

**Live Apple Watch heart rate** needs a watch app that runs a workout session and mirrors it to the phone. The phone then calls `heartRate(bpm)`.

**Moving people across:** a native web view does not share storage with Safari or the Home Screen app. Existing users move with a backup code.

## Tests

`node --test tools/*.test.cjs` covers the clock, intervals, GPS, bests, goals, plans, zones, energy, damaged data, imports and backups. Bluetooth has only been tested with a simulated strap.
