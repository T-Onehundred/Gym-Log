# Cardio

How cardio is stored, where each number comes from, how watches fit in, what a web app can't do, and how a future iPhone app would plug in.

The code is in `index.html` in three parts. `CARDIO` holds the plain data and sums, and `WATCH` reads activity files. Neither has screen code, and both are what `tools/cardio.test.cjs` runs. `CV` holds the screens.

## Storage

Cardio has its own keys for each profile. Nothing cardio does writes to the lifting log.

| Key | Holds |
| --- | --- |
| `p.<id>.gl-cardio` | Finished sessions, newest first |
| `p.<id>.gl-cardio-set` | Favourites, custom activities, goals, plan, weekly sessions, cardio on lifting days, heart rate settings |
| `p.<id>.gl-cardio-live` | The open session, or `null` |
| `p.<id>.gl-map-<session id>` | One session's route, only for people who turn route maps on |

People who never use cardio have none of these keys. There is no migration: the version before this one ignores them, and older backup codes still restore.

A session looks like this. Only `id`, `act`, `n`, `ts`, `start`, `secs` and `src` are always there. An empty box in a form is left out of the record, never filled in, and a target is never taken as a result.

| Field | Meaning |
| --- | --- |
| `id`, `act`, `n` | Unique ID, activity ID, name when it was saved |
| `start`, `ts`, `secs` | Start and end (epoch ms), moving time without pauses |
| `dist`, `distSrc` | Metres, and `gps`, `speed` (belt speed the person set), `typed` or `device` (a watch file) |
| `inc`, `res`, `elev`, `floors` | Percent, machine level, metres climbed, floors |
| `elevSrc` | `belt` when the climb was worked out from a treadmill's speed and incline |
| `hr` | `{avg, max, src}` with `src` `strap`, `device` or `typed` |
| `zones`, `zest` | Seconds in zones 1 to 5, only from recorded heart rate, and whether the maximum behind them was an estimate |
| `trace` | Average heart rate for each half minute, 0 where nothing was heard, up to four hours |
| `kcal`, `kcalSrc` | Active kcal, and `est`, `typed` or `device` |
| `cont` | Longest stretch without a pause, in seconds |
| `iv` | Interval settings, rounds done and seconds of work done |
| `laps` | `[metres, seconds]` at each split |
| `km` | Seconds at each whole kilometre, kept beside the splits for people who use miles |
| `sid`, `slot`, `wsecs` | The lifting workout it belongs to, `warm` or `post`, and how many of its seconds fell inside that workout |
| `plan` | The planned session it was started from |
| `src`, `ext` | `live`, `log`, `health` or `file`, and the source's own ID |
| `rpe`, `note` | Effort from 1 to 10, notes |

Every record is checked field by field when it is read, because it can come from a backup, another tab or a native app. Damaged fields are dropped. Activities this version doesn't know are kept.

### Heart rate in a lifting workout

A workout can carry `hr`, `zones`, `zest` and `trace` too, in the same shape and checked by the same code (`hrRead`). While it is open the count is in the draft (`D.hr`). It stops ten minutes after the last set, where the workout's own duration stops. `LOGIN` is the only code that writes a sensor's or a file's figures into the lifting log. Heart rate never changes volume, bests or what the app suggests to lift, and it is shown as a training guide, not medical advice.

### Lifting stays separate

A lifting workout with cardio in it is saved exactly as it would be without. The cardio session points at the workout, not the other way round. Average workout length subtracts `wsecs`, so only cardio done during the workout comes off, and deleting that cardio puts the figure back. Volume, sets, estimated maximums, lifting bests, streaks, achievements and plan progress never see cardio.

If the workout is finished while its cardio is still being timed, that session joins the workout when it is saved. Deleting a lifting workout keeps its cardio, which then shows on its own in History.

## The live timer

Time is worked out from the start and stop times saved in `gl-cardio-live`, not by counting ticks. A lock, a slow phone, a reload or a crash can't make it drift. Interval rounds are worked out from the same elapsed time.

The session is saved at every pause, resume, lap and setting change, every 10 seconds, and when the app goes to the background. If it was closed for 20 minutes or more, the app asks whether the person was still going and offers to finish at the time it was last open. When two tabs are open, only one of them does the regular saving, and neither can overwrite heart rate or distance the other has counted.

Distance, climb and heart rate are also noted once a minute, and at the moment a timed target ends. If the clock ran on after the person stopped, shortening the time on the save form takes those figures back to that point. Figures they typed themselves are left alone.

## Where the numbers come from

- **Distance:** GPS outdoors, belt speed on a treadmill, or typed in. With none of these the app shows no distance. GPS readings worse than 35 m, impossible jumps and drift while standing still are ignored. More than 25 seconds without GPS counts as a gap, including one at the very end, and the total is shown before saving. If more than a quarter of the session is missing, the distance is left for the person to add. A belt speed counts from when it was typed in, or from the start if that was in the first minute. The route is only kept if route maps are on.
- **Heart rate:** a Bluetooth sensor, a watch file, or a number the person types. Readings more than 5 seconds apart leave a gap, and a sensor that says it isn't touching skin is ignored. A live reading disappears 12 seconds after the last beat.
- **Zones:** the person's own maximum, or 208 − 0.7 × age (Tanaka and others, 2001). The formula version is always labelled as an estimate, and sessions recorded with it keep that label after a real maximum is entered.
- **Active calories:** (METs − 1) × 3.5 × kg ÷ 200 × minutes, with METs from the [2024 Adult Compendium of Physical Activities](https://pacompendium.com) and the ACSM walking and running equations for speed and slope. Resting calories are left out because a daily target already covers them. A figure from a machine or device replaces the estimate. Watch files give total calories, so resting calories are taken off.
- **Meals:** cardio never changes a calorie target. The person can add a day's cardio to that one day, and only after saying their target doesn't already allow for exercise.

### Personal bests

- A distance time needs recorded splits, or a whole session within 0.25% under and 10% over the distance. An average pace is never turned into a time.
- A time quicker than the world record for that distance, with a little room, doesn't count. Rides and swims have one speed limit for every distance.
- Whole kilometres are recorded for people who use miles too, so their splits can still set a 1, 5 or 10 km best.
- A climb worked out from a treadmill's incline is kept, but doesn't count as the highest elevation gain.
- The longest non-stop session is the longest measured stretch, so correcting the total time of a session with a pause doesn't make it non-stop.
- The first record is a starting point, not a celebration.
- A distance or duration more than half as long again as the last best still counts. The app suggests an easy day instead of confetti.
- There is no best for high heart rate, calories or weekly volume. Streaks count weeks, so a rest day never breaks one.

## Route maps

After an outdoor GPS session, the summary shows the route on a street map with the start, the finish and a marker at each kilometre or mile. The same map is in the session's details, with distance, time, pace and climb under it. Activity files from a watch bring their route too.

**During a session** the map takes the moving figure's place on the live screen and draws the route so far (`liveMap`). It works from the positions the distance is already made of, so it uses no extra GPS. The view only moves when the person nears an edge, so the map stays easy to read at a glance. **Hide map** brings the figure back. Until the first position it says Finding GPS.

**Labels.** `tagSpot` puts the Start and Finish names wherever they cover the least of the distance markers, each other and the map credit.

**Off until chosen.** Turning GPS on shows a second switch, **Save a route map**, already on. Anyone who had GPS on before maps existed keeps it off until they turn it on. With it off, no positions are recorded and no map server is contacted: a route saved earlier shows on a plain grid. **Settings → Cardio → Route maps** turns it off again and offers to delete the saved maps.

**Where it is kept.** Each route has its own key on the phone, a few hundred bytes to a few kilobytes. It is left out of the session record, backup codes and the CSV, and goes in a backup file only if the person includes it (`CV.maps`, `CV.putMaps`), because a route shows where someone lives. The **Map** share card draws only its shape, scaled to fit, with no streets. The town in its corner is worked out on the phone from a list (`cards/places.txt`, from GeoNames), so the position is never sent anywhere, and it can be changed or cleared. Deleting a session or a profile deletes its maps. Moving to a new phone with a backup code brings the sessions but not their maps.

**What the line shows.** Only positions that counted towards the distance. A dashed line joins the ends of a pause or a stretch with no GPS signal. If a session is cut short before saving, the map is cut at the same point. Sessions from before this feature have no map, because their routes were never kept.

**The streets** come from [OpenFreeMap](https://openfreemap.org), which is free, allows commercial use and needs no account or key. It sees which area is being looked at, not the line. [MapLibre](https://maplibre.org) draws them on the phone in the app's own dark blue (`mapStyle`): saved routes from the side with buildings, the live map flat. It is kept in `map/` and loaded only when there is a map to show. The credit to OpenMapTiles and OpenStreetMap must stay visible.

OpenFreeMap [promises nothing about staying up](https://openfreemap.org/tos/). If it can't be reached, or the phone can't draw 3D, the line is drawn on a plain grid. Any server with OpenMapTiles data can replace it, such as MapTiler (paid): change `MAPS.from`, the Content-Security-Policy at the top of `index.html`, and the address in `ios/App/BundleFiles.swift`. In the iPhone app every request goes through `BundleFiles`, which only passes on the three kinds of file a map needs.

## Garmin and other watches

Garmin doesn't need a native app to be useful. There are four ways in, and the first works on iPhone today. The app explains them under **Settings → Cardio → Connect your Garmin**.

| Route | What people get | What it needs | Status |
| --- | --- | --- | --- |
| Activity file | Cardio: time, distance, splits, heart rate, zones, climb, calories. Strength: sets, reps, weights, heart rate | Exporting each activity from Garmin Connect's website | Built |
| Broadcast Heart Rate | Live heart rate and zones | The iPhone app, or Chrome on Android or a computer | Built, tested with a simulated sensor only |
| Apple Health or Health Connect | Workouts arrive by themselves | The iPhone app | Built for Apple Health |
| Garmin Connect Developer Program | Workouts arrive by themselves, on any phone | Garmin's approval and a server | Planned |

### 1. Activity files

**Log one you've already done → Import from a watch**, or **Settings → Health and devices → Import**. It reads `.fit`, `.tcx` and `.gpx` files, including the `.zip` Garmin Connect gives, so it also covers Polar, Suunto, Coros, Wahoo and Strava exports in those formats.

- The file is read in the browser and never uploaded. The route is only kept if route maps are on.
- The start time is the ID, so the same activity is added once whether it comes as FIT, TCX or GPX. A copy of a session already logged here, or already imported from Apple Health, is skipped.
- Strength goes in the lifting log, see below. Yoga and other sports are left out. A sport the app can't name is asked, not guessed.
- The FIT reader was checked against Garmin's own SDK on 36 activities recorded by Garmin, Wahoo and Coros devices. Start, time, distance, heart rate and climb all matched.

Garmin's guides describe exporting on its website, one activity at a time. The website also works in a phone's browser.

**Strength.** A FIT file lists every set (message 225) with reps, weight and two numbers for the exercise.

- `LIFTS` in `WATCH` turns the numbers into BothPlates' own lift names. It is written by hand and covers the common lifts, with a plain name for the rest of each kind. Garmin's full list isn't shipped, because its SDK licence doesn't allow that.
- The person sees each lift before anything is saved and can change it or leave it out. Sets the watch couldn't name have to be chosen. A lift with the same name as one in the plan, or one lifted before, joins its history.
- Timed sets without reps are skipped, and the sheet says so. Weights come in exactly as the watch saved them, within a rounding of 0.03 kg.
- The workout is `day: "watch"`, `src: "file"`, with no week or block. It counts towards bests, volume and streaks, but doesn't tick off a day of the plan.
- If a BothPlates workout covers at least half of the same time, its sets are kept and only the heart rate is added.
- Only FIT files have sets. The sheet was tested with files made by Garmin's own encoder, not yet with one from a real watch.

### 2. Broadcast Heart Rate

Many Garmin watches can act as a standard Bluetooth heart rate sensor (service `180D`), found the same way as a chest strap. The watch has to be set to broadcast first: hold the middle left button, then Watch Settings, Health & Wellness, Wrist Heart Rate, Broadcast Heart Rate. It can also be switched on in the settings of one activity, such as Strength. [Garmin's manual](https://www8.garmin.com/manuals/webhelp/GUID-0221611A-992D-495E-8DED-1DD448F7A066/EN-US/GUID-D8D363C2-0690-48D4-95E2-A3557E7D53C2.html) warns that it uses more battery. Older watches that only broadcast over ANT+ can't be heard by a phone.

- One sensor serves cardio and lifting. Readings go to the cardio session that is running, or else to the open workout.
- In a browser the page holds the connection, so it stops when the phone sleeps. It reconnects by itself.
- In the iPhone app, `Heart.swift` holds it. iOS wakes the app for each reading, and readings wait there until the page is awake. The sensor used last is taken again without asking when a workout opens. **Disconnect** forgets it.
- The sensor is let go when nothing is open.

### 3. Through Apple Health and Health Connect

Garmin Connect can write workouts to Apple Health on iPhone and to Health Connect on Android. The iPhone app therefore picks up Garmin workouts with no extra work. [The copy in Apple Health is thinner than the file](https://askvora.com/blog/does-garmin-sync-with-health-connect): no route, and only the highest and lowest heart rate for an activity. Distance bests that need splits will still need the file.

### 4. Garmin Connect Developer Program

This is the only fully automatic route that works on every phone without a native app. [Garmin's tiers](https://developer.garmin.com/gc-developer-program/overview), checked in December 2026:

| Tier | Delivery | History | Users |
| --- | --- | --- | --- |
| Personal | Pull | Not stated | One person's own data |
| Starter | Push only | None | Limited |
| Enterprise | Push, or ping and pull | A month or more | Unlimited |

- BothPlates is a static site, so it has nothing for Garmin to push to. Starter needs a small server that holds each person's permission, receives their activities and passes them to the app.
- Starter needs a business application with a website and a privacy policy. [Garmin charges no licence fee for the program](https://developer.garmin.com/gc-developer-program/program-faq), though some metrics can carry one.
- A Personal key [is not meant for apps that serve other people](https://the5krunner.com/garmin-features/platform/garmin-connect-api/), so it can't be used as a shortcut.
- The Activity API includes FIT files, so `WATCH` can read them as it is.
- The Training API works the other way: BothPlates could send planned cardio to the watch.

**Suggested order:** files now, Health import with the iPhone app, then Garmin's Starter tier once BothPlates has a server and enough Garmin users to justify it.

## What a web app can't do

| | iPhone Home Screen app | Chrome on Android or a computer | iPhone app |
| --- | --- | --- | --- |
| Timer correct after a lock | Yes | Yes | Yes |
| Interval cues while locked | No | Not reliable | Yes, as alerts |
| Screen stays on during a session | Yes, from iOS 18.4 | Yes | Yes |
| GPS distance | While the screen is on | While the screen is on | Yes |
| Vibration | No | Android only | Yes |
| Bluetooth heart rate strap, or a Garmin broadcasting | No | While the screen is on | Yes |
| Import a watch's activity file | Yes | Yes | Yes |
| Workouts arriving by themselves | No | No | Yes |
| Apple Health, Apple Watch | No | No | Yes |

Apple Health is never shown as connected on the web. **Settings → Health and devices** lists what works on the current device.

## The iPhone app

It is built: see [ios/README.md](../ios/README.md). The page is the same file, and talks to the app through `window.BPApp`.

**From the app to the page**, `window.BothPlatesHealth`:

```js
version                      // 2
importWorkouts([workout])    // returns {added, skipped, jobs}, plus full: true if the phone had no room
join(job, more)              // adds the heart rate line, route and calories the app found for one job
heartRate(bpm)               // live reading; returns false when no session is open
status()                     // {live, running, sessions}, plus seconds and metres while one is open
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

Types it accepts: `running`, `walking`, `hiking`, `cycling`, `rowing`, `swimming`, `elliptical`, `stairClimbing`, `stairs`, `highIntensityIntervalTraining`, `jumpRope`, `crossCountrySkiing`, `mixedCardio`. Anything else is skipped, except strength (below).

**Strength:** `traditionalStrengthTraining`, `functionalStrengthTraining` and `coreTraining` never become a workout, because they have no sets. When one shares at least half its time with a workout logged here, `LOGIN.watch` adds its heart rate, zones and active calories. A chest strap's heart rate is kept.

**Jobs:** `importWorkouts` lists the sessions worth asking more about. For the newest thirty the page sends `health.more` and gets back `{beats: [[ms, bpm]], route: [[[lat, lon]]]}`. The route is asked for only with route maps on. A watch can save it late, so it is asked for again for three days.

**From the page to the app:** `HK` in `index.html` sends `health.save` when a session timed or typed in BothPlates is saved, and when a lifting workout is finished. It sends `health.delete` when one is deleted. Sessions that came from Health or a watch file are never sent back.

**Duplicates:** a workout is skipped when its `uuid` is already stored, or when it overlaps at least half of a session of the same kind that was logged here or came from a watch file. The app leaves out workouts BothPlates saved. One that was deleted here stays deleted. Apple Health is kept to one copy as well: `Health.swift` doesn't save a session another app already recorded, and when the watch's workout turns up later, the copy from here is deleted. A joined session keeps the watch's ID in `ext` (cardio) or `hk` (lifting).

**One profile:** Apple Health belongs to whoever owns the phone, so it is switched on for one profile at a time.

**GPS behind a lock:** the page sleeps, so `ios/App/Track.swift` keeps every position. When the page wakes it collects them before drawing anything, each with the time it was taken, and runs them through the same `gpsStep`. The Lock Screen shows a distance worked out by the same rules.

**Permissions:** asked when the person taps Connect, not at launch.

- Read: workouts, heart rate, active energy, and walking, running, cycling, swimming and rowing distance.
- Write: workouts, active energy, and walking, running and cycling distance.
- Don't ask for steps, body weight, sleep or anything else. BothPlates has nothing that uses them.

**Not yet:** live heart rate from Apple Watch, which needs a watch app that mirrors its session to the phone, and Bluetooth straps in the iPhone app.

**Moving people across:** the app does not share storage with Safari or the Home Screen version. Existing users move with a backup.

## Tests

`node --test tools/*.test.cjs` covers the clock, intervals, GPS, bests, goals, plans, zones, energy, activity files, damaged data, imports, backups, and that cardio styles don't reach other screens. Bluetooth has only been tested with a simulated sensor, not with a real strap or Garmin watch.
