# Getting BothPlates into the App Store

## The order

1. **Join the Apple Developer Program** at developer.apple.com/programs, US$99 a year. An individual account shows your legal name as the seller. To show a business name instead, join as an organisation, which needs a registered business and a D-U-N-S number.
2. **Make a support address** and run `node tools/contact.cjs name@example.com`. Apple needs a support page with a way to reach you, and a privacy page. Both are written: `support.html` and `privacy.html`.
3. **App Store Connect → Apps → New App.** Platform iOS, name **BothPlates**, language English (U.K.), bundle ID `com.bothplates.app`, SKU `bothplates`. If the bundle ID isn't in the list, add it first under developer.apple.com → Identifiers, with HealthKit ticked. This is also where you find out whether the name is free.
4. **Add the four secrets** in `ios/README.md`, then **Actions → Send to TestFlight → Run workflow**.
5. **TestFlight** on your own phone. Go through the list at the bottom of this page.
6. **Friends on TestFlight**, for at least a week of real training.
7. Fill in the listing below, choose the build, and **Submit for Review**.

## The listing

**Name** (30 at most)

    BothPlates

**Subtitle** (30 at most)

    Lift, run, eat. One log.

**Promotional text** (170 at most)

    One for the bar. One for the table. Your lifting, cardio and meals in one place, in a gym that comes alive as you train. No account, no ads, nothing collected.

**Keywords** (100 at most, commas, no spaces)

    gym,workout,tracker,strength,lifting,protein,macros,meal,planner,running,cardio,rest,timer,weights

**Description**

    One for the bar. One for the table.

    BothPlates keeps your training and your food in one log, in a gym that feels like one. Load the bar and the plates slide on. Rest and the lights run down. Hit a best and you get a medal struck with your name on the back.

    LIFT
    • A plan built around your days, your time and your kit, or a ready-made five-day split
    • One lift on screen at a time, with last session's numbers waiting
    • Suggested weights, supersets, swaps and warm-up sets
    • A rest timer that carries on to your Lock Screen
    • Bests, charts and a map of what you've trained

    RUN, RIDE, ROW
    • GPS distance, pace and routes that keep going with your phone locked
    • Intervals, targets and training plans
    • Apple Watch through Apple Health: cardio arrives by itself, and heart rate and calories join the sets you log
    • Live heart rate from a chest strap, or a Garmin set to broadcast it, while you lift or do cardio
    • Garmin and other watch files, with sets, reps and weights for strength

    EAT
    • Plan a week of meals around foods you like
    • Protein, calories and water, a tap at a time
    • A shopping list that writes itself

    SEE IT
    • Progress photos behind a PIN
    • 360 scans you can spin and compare
    • Small see-through cards for your story

    YOURS
    Everything stays on your phone. No account, no ads, nothing collected.

    BothPlates is for people aged 18 and over. It gives general training and food information, not medical advice.

**Category** Health & Fitness. Second: Food & Drink.
**Support URL** https://t-onehundred.github.io/Gym-Log/support.html
**Privacy policy URL** https://t-onehundred.github.io/Gym-Log/privacy.html
**Copyright** 2026 and the name on your developer account

**Screenshots.** One set at 1320 × 2868 covers every iPhone. The test build takes them at that size with a made-up log.
Joe picked these ten, in this order. Apple takes ten at most. `node tools/store/make.cjs <test pictures> <output folder>` makes them.

1. Today
2. Workout
3. Rest on the Lock Screen
4. A run with the phone locked
5. Meals
6. Plan
7. Records board
8. Medals
9. Hub
10. The run after unlocking

## Apple's questions

| Question | Answer |
|---|---|
| App privacy: do you collect data? | No. Nothing reaches a server of yours. A report is an email the person writes and sends. A scanned barcode goes to Open Food Facts with nothing that says who scanned it, only to answer that one look-up. |
| Tracking | No |
| Encryption | Already answered in the app: none beyond what iOS provides |
| Age rating | None for violence, mature themes, gambling, web access and chat. Say yes to health or wellness topics. BothPlates is for 18 and over, so then choose **Override to Higher Age Rating** and pick **18+**. In the UK, Apple may ask people to confirm they are adults before they download it. |
| Regulated medical device | No |
| Content rights | Maps are © OpenMapTiles and © OpenStreetMap and town names are from GeoNames (CC BY 4.0). Food values are from the UK government's CoFID 2021 (Open Government Licence v3.0) and Open Food Facts (ODbL). Two foods use Tesco pack labels. All are credited in the app under Settings > Help > Credits and licences, and at https://t-onehundred.github.io/Gym-Log/credits.html. |
| Trader status (European Union) | Yours to answer. A trader's address, phone and email are shown on the listing there. You can also leave the EU out. |

## Notes for the reviewer

    BothPlates needs no account. On first launch, type any name and an age of 18 or over, then tap "Skip the questions and use the 5-day muscle program instead", or answer the questions.

    Everything runs from inside the app and works offline. Native features to try:
    • Background location: Hub > Cardio > Running > Start. Allow location, then lock the phone and walk. Distance continues on the Lock Screen and in the app. Location stops when the session is finished.
    • Live Activity and rest alert: Today > Start, log a set, then lock the phone during the rest.
    • Apple Health: Today > Connect Apple Watch, or Settings > Cardio > Your Apple Watch > Connect. Cardio workouts are read into the log with their heart rate, and with their route if route maps are on. Strength workouts add heart rate and active calories to sets logged at the same time. Workouts finished in BothPlates are saved to Health. Health data never leaves the phone.
    • Haptics on every control, 360 scans with the camera, and share cards.

## Check on a real iPhone

- [ ] A run of 2 km or more with the phone locked in a pocket. Compare the distance with a watch or a known route.
- [ ] The rest alert with the phone locked, with sound and on silent.
- [ ] Taps: logging a set, the weight steppers, the start screen.
- [ ] Apple Watch, lifting: start Strength Training on the watch and a workout here, log a few sets, end both. The sets show heart rate and calories, and the Health app has one workout, not two. Try ending the watch first, then ending it last.
- [ ] Apple Watch, outdoors: a run or ride comes in once, with its heart rate line, and its route with route maps on.
- [ ] Apple Watch, rest: the countdown shows on the watch, and it taps the wrist when rest is over with the phone locked.
- [ ] Progress photo, 360 scan, share card to Instagram, backup saved to Files.
- [ ] Restore a backup from the website version.
- [ ] Report an issue arrives with its screenshot.
- [ ] Low Power Mode, large text, reduced motion.

## Bluetooth in the background

The app asks for the `bluetooth-central` background mode. If the reviewer asks why, or to fill in the review notes:

    The app reads live heart rate from a standard Bluetooth heart rate sensor (service 0x180D), such as a chest strap or a watch set to broadcast heart rate, during a workout the person has started. The background mode keeps readings coming while the phone is locked between sets or during a run. Connect it from a lift (the heart at the top left) or from Settings, Cardio, Health and devices. The sensor is let go when the workout ends.

**Check on a real iPhone before release.** The simulator has no Bluetooth, so none of this can be tested without a phone and a sensor:

1. Connect a Garmin set to Broadcast Heart Rate, and a chest strap.
2. Lock the phone for ten minutes mid-workout. The line on the finish screen should have no gap.
3. Walk out of range and back. It should pick up by itself.
4. Start a second workout. It should connect without asking.
