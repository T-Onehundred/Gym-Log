# BothPlates

**One for the bar. One for the table.**

BothPlates combines meal planning and workout tracking. Features include one exercise per screen, set logging, an automatic rest timer, swaps, suggested weights, cardio sessions with a live timer, progress charts, personal bests, a food and water log, private progress photos, 360 scans you can spin and compare, and a plate calculator.

This folder is the standalone version. It runs as a normal website, installs to a phone's Home Screen with its own icon, and works offline after the first visit. The exercise pictures for each person's plan (about 1 to 2 MB) are saved in the background on that visit, unless the phone is set to save data.

## Put it online with GitHub Pages
1. Create a new **public** repository on GitHub, for example `bothplates`.
2. Upload every file in this folder (including `.nojekyll`) to the repository's main branch.
3. In the repository, open **Settings → Pages**, choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.
4. After a minute or two the app is live at `https://<your-username>.github.io/bothplates/`.

## Install it on an iPhone or iPad

Requires **iOS 18 or later** on iPhone or **iPadOS 18 or later** on iPad. This is a web app. When the browser reports an older Apple mobile version, the app shows update instructions and lets existing users export a backup code for each profile. Photos are excluded. Browsers that hide the version can still open the app. Android and desktop browsers are unaffected.

Open the address in Safari, tap the three dots, then **Share → Add to Home Screen**, and tap **Add**. On iOS 18, Share is on the bar at the bottom.

This matters on an iPhone. Safari can clear a site's storage once it hasn't been opened for seven days of browsing, and the whole log lives there. An app on the Home Screen is left alone, but it starts with an empty store of its own. So BothPlates shows the steps before the first setup question, and someone who already has a log in Safari gets a reminder on Today that carries it across in a backup. `HOMEWARD` in `index.html` holds all of it, including the steps for other browsers and for pages opened inside apps like Instagram.

## The iPhone app

`ios/` is a real iPhone app that carries this same page and adds what a website can't do: GPS behind a locked screen, Apple Health, the Lock Screen, a rest alert and Instagram stories. [ios/README.md](ios/README.md) explains it, and [docs/app-store.md](docs/app-store.md) has the listing and the steps to launch.

## Sign in and your own plan
The first time someone opens the app, a short questionnaire (age, height, weight, goal, experience, days a week, session length, equipment, focus areas, anything to go easy on) builds their plan and protein target. After that the app opens straight to their next workout. Each person gets their own profile with an optional 4-digit PIN, so two people can even share one phone. The PIN is asked for when switching person, not each time the app opens, and every fifth wrong try brings a longer wait. Use the round button at the top right to switch person, add a person, or redo the questions.

## Editing the plan and saved workouts

- **Plan → Edit this plan** changes days, exercises, order, sets, reps and rest. **Build a new one** starts from blank. Nothing changes until you save, and unsaved changes are kept if the app closes.
- Any exercise in the app can be added, and so can your own: a name, a main muscle and what you lift. Own exercises get their own history, bests and suggested weights.
- During a workout, **Add an exercise here** puts one after the exercise on screen, for today or for good.
- **History → a workout → Edit workout** corrects the date, time, sets, effort and note. Personal bests are worked out again for the exercises that changed.
- Editing a plan never touches the log. Each workout stores the sets and reps it was asked for (`tg`), a renamed day remembers its old names (`was`), and medals already earned are kept. When a rep range changes, the next weight is worked out from your last sets.

## Share cards

After a workout, tap **Share workout**, or open any session in History. Small see-through cards go on top of your own photo: **Copy** one, then paste it on your story.

- **Gym:** Plate (everything you lifted, a light for each set), Bar (your best lift, loaded with the plates it takes), Session and Week.
- **Cardio:** Map (the outline of your route, for GPS sessions with route maps on), Track (a line of light for each lap), Speed, Strip and Time.

Cards are drawn on the phone. They never show notes, heart rate or body weight. The Map card has no streets. It names the town in the corner, which you can change or clear under **Place**.

Town names come from [GeoNames](https://www.geonames.org/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), towns of 10,000 people or more.

## Customise navigation

The four default shortcuts are Today, Progress, Plan and Meals. The centre button, More, opens Cardio, Photos, 360 scans, History, Settings, Plate calculator, Coach, Rest timer, Personal bests and Achievements.

- Tap **More → Edit** or press and hold a shortcut. You can also open **Settings → Customise navigation**.
- Tap any two shortcuts to swap them, including between the bar and More.
- Select a shortcut in More and tap **Hide**. To hide a pinned shortcut, swap it into More first. Today and Settings always remain available. Tap a hidden shortcut to bring it back.
- Tap **Done** to save for this profile. The close button cancels the edits. **Reset → Done** restores the default layout.

## Cardio

Open **Cardio** from More or the card on Today.

- **Start cardio** times a session: open, to a time, to a distance or in intervals. The clock stays right if the phone locks or the app closes.
- **Log one you've already done** saves a session without the timer. It can also import activity files from Garmin Connect and other watch apps (`.fit`, `.tcx`, `.gpx` or `.zip`).
- In **Plan**, pick a lifting day and tap **Add cardio** for a warm-up or a finisher. **Cardio week** holds single sessions and training plans.
- **Progress** has Strength, Cardio and Combined views. Cardio bests sit under your lifting bests.
- After an outdoor GPS session, a **route map** shows where you went. It stays on the phone and can be turned off in **Settings → Cardio**.
- To leave cardio out, use **Settings → Cardio**: turn off **Cardio on Today** and **Cardio in workouts**.

Cardio never changes lifting volume, bests or streaks. On iPhone, the web version needs the screen on for GPS and can't reach Apple Health. The iPhone app does both. [docs/cardio.md](docs/cardio.md) has the details, and the plan for Garmin and Apple Watch.

A Bluetooth chest strap, or a Garmin set to broadcast its heart rate, shows live heart rate during lifting and cardio and is saved with the session. It works in the iPhone app and in Chrome on Android and computers. Strength files from a watch go in the lifting log with their sets, reps and weights. **Settings → Cardio → Connect your Garmin** says what syncs and what doesn't.

## Food log

Open **Meals → Food log → Add food**.

- **Search** forgives typos and knows other names, such as "spag bol". Each food opens on its variations, such as grilled or fried, with portions and any weight in grams.
- **Scan** reads a barcode on the phone, then looks the number up on [Open Food Facts](https://world.openfoodfacts.org). That number is the only thing sent. Products scanned before work offline.
- **Meal tubs:** tap an empty tub to add to that meal, or a filled one to see what is in it.
- **Earlier days:** use the arrows on **Today's food**, or tap one of the seven small plates under it. Tap any logged food to change it.
- **Body weight** keeps weigh-ins and draws a smoothed trend. **Settings → Daily targets → Body units** switches to stones, pounds and feet.
- **Edit goals** suggests calories from the setup answers and shows the sums.

The list is `food/uk.json`, made by `tools/food/build.py` from the UK government's [Composition of Foods Integrated Dataset 2021](https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid). Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Open Food Facts data is under the [Open Database Licence](https://opendatacommons.org/licenses/odbl/1-0/), so scanned products are stored apart from the UK list and must stay that way.

To add or change a food, edit `tools/food/list.txt` and run the script again. Less common foods are in `tools/food/more.txt`, in the same format: they only show up when someone searches, after everyday foods that match as well. Both files hold names, portions and official food codes only, so every nutrition value comes from the tables. Portion weights are typical UK sizes, not official ones. Plates such as fish and chips are added up from their parts. The tables count carbohydrate as its sugar equivalent, so starchy foods can read a few percent higher than a pack label.

## Dinners

**Meals → Dinners** has real recipes, such as fajitas, curries and pies, with grams for each food, steps and a shopping list.

- **They follow training.** `TRAIN` grades the day from the log: rest, training, hard, or hard legs (8 leg sets or more). A hard day brings bigger carbs and smaller toppings. A rest day brings fewer carbs and more veg. The day's calorie target never changes.
- **Sized to the day.** A dinner fits what is left of the calorie goal. The person can make it bigger or smaller, and cook for up to eight.
- **Diet choices:** halal, gluten-free, dairy-free, vegetarian, vegan, pescatarian, and single foods to leave out. Choices made in the planner count here too. Each recipe's `sub` says what is swapped or dropped, and a recipe that can't be changed isn't shown. **Keep the "check the label" warning (`LABEL`) wherever these choices appear.**
- **In the planner,** dinner is one of these recipes, built round a protein picked in My foods. The week is matched to an approved training week, or to the weekdays the person usually trains, and any day can be changed by hand. **Real dinners with steps** turns it off.

`DISHES` in `index.html` holds the recipes, in grams for one person at raw or dry weight. Their foods are listed in `tools/food/dinner-foods.txt`, and `python3 -I tools/food/dinners.py the-download.xlsx` fills in `DISH_FOOD` from the UK tables, so no nutrition value is typed by hand. Tamari uses the soy sauce entry, and Thai curry paste the general curry paste one. `tools/version-125.test.cjs` checks that no recipe holds or mentions a food that was left out.

## 360 scans

Open **360 scans** from More to turn a short film into a picture you can spin. The room is taken away and you stand on a turntable: slide across to turn, slide up and down to move through the months.

- **Film a turn**: prop the phone up, tap **Start countdown**, step back, then turn slowly to your right. Each beep is a quarter turn, 16 seconds in all. **Use a video** takes one you already have, up to 90 seconds.
- **Side by side** stands the first scan next to the latest, always at the same angle. **Play** runs through every date.
- **Measure** builds you from the turn as a stack of plates. Pull one out to see its shape then and now, with an estimate of the tape there.
- **All scans** has the plain list, with Compare, Adjust and Delete.
- Scans stay on the phone and follow the photo PIN and **Hide saved photos**. Backup codes leave them out, so clearing site data removes them.

[docs/360-scans.md](docs/360-scans.md) has the details.

## Progress photos

- **Step in** is a hands-free booth. It says which way to move, lines you up with last month, counts you in and takes the front, side and back.
- Photos hang as strips, every pose at the same height. Tap one to slide through the months.
- **Compare** is a steamed-up mirror: you now, and wherever you wipe, you then.
- **All photos** has the plain gallery, with Match pose, Timeline, the monthly card and the PIN.

[docs/photo-booth.md](docs/photo-booth.md) has the details.

## Food typed in words, saved meals and the weekly check-in

- **Type a whole meal** (Meals, Add food) turns "two eggs on toast and a flat white" into foods from the UK list. `FOOD.parse` does it on the phone. Nothing is logged until the person has seen each line. A loose match is marked, and foods the list has no figures for, such as oat milk and protein shakes, are named and never swapped for something else (`NOT`). Ask Coach reads food the same way.
- **Saved** holds foods and whole meals for one-tap adding, under `gl-saved`. Backups carry them.
- **Weekly check-in** compares food logged with the weight trend over the same days (`weekCheck`) and suggests a new calorie target. It needs ten full days of food and four weigh-ins over ten days or more, moves the target by 150 kcal at most, never goes under the lowest figure `energyPlan` allows, and changes nothing without a tap. Decisions are kept under `gl-checkin`.
- **Ask Coach follow-ups**: `coachLog.follow` turns "what about tomorrow?" back into a whole question using the one before it, and the answer shows how it was read. The chat is kept in memory only. Crisis messages are checked first, on the person's own words, and nothing carries on past one.

## The AI coach

Ask Coach answers from rules on the phone. `AIC` in `index.html` can pass on the questions those rules mark `unsure` or answer only loosely (`covers`), and any general answer the person taps **Ask the AI instead** on, to a small Cloudflare Worker in `coach-ai/` that asks a Workers AI model.

- **Off by default.** `COACH_AI`, at the top of `index.html`, holds the Worker's address, and also lets the page contact it. If it is emptied nobody can turn the AI on. A person taps **AI coach** in Ask Coach, or **Ask the AI coach** under a reply that didn't know, reads what is sent, and turns it on. The same button turns it off.
- **Ask AI.** Typing "Ask AI", or tapping the button, makes the AI the only one who replies (`aiChat`) until the person taps **Back to local coach** or types it. If the AI can't be reached or the day's questions run out, the chat says so and never swaps in a local answer. Health questions and crisis messages still get the app's own safety replies. `localAnswer` marks those `safety`.
- **Hand-over.** With the AI on and the local coach replying, a question goes to the AI by itself when the coach is `unsure`, only shares a word with the question (`covers`, `STRAY`), or would have to ask which movement is meant.
- **Units.** `convert` works out weights, lengths, volumes and energy on the phone.
- **Crisis messages never go to the AI.** `CARE` runs first, on the phone. Nothing is sent after a crisis message in the same chat, and the AI can hand a message back to the same helplines.
- **No made-up numbers.** An answer with a calorie figure, a weight in kg or a dose that is in neither the question nor the facts isn't shown (`AIC.honest`).
- **Limits.** 50 AI questions a day on each phone, counted on the phone. The Worker answers any copy of the app while its `OPEN` setting is `1`, up to 8 questions a minute from one internet address. Without `OPEN` it needs a code, typed in the coach as `ai code` and the code. It stores and logs nothing.

The Worker is up at the address in `COACH_AI`, on Cloudflare's free plan. When the free daily amount runs out, it stops until the next day. To update it, run `npx wrangler deploy` in `coach-ai/`. The code is the Worker's secret `CODE`. It never goes in this repository.

## The tutorial video

A two-minute video of a first workout. It opens by itself as soon as someone new finishes the questionnaire, before they see Today, and it is fetched in the background while they answer. Anyone who skips it sees **New here?** on Today, which goes once they have watched it, closed it or logged something. Everyone can find it under **Settings → Help → How to use BothPlates**.

- The bar at the top is split into parts. Slide along it, or use the arrows, to jump. The list button shows every step as words, which also work with no signal.
- It starts silent unless app sounds are on. The speaker button turns on the app's own sounds.
- The whole video is fetched before it plays and is kept on the phone after that.

`TOUR` in `index.html` is the player. `tutorial/` holds the video, its words (`steps.json`), a poster and the small picture on the card. All four are made from the app itself by the scripts in [tools/tutorial](tools/tutorial/README.md), so **when the look of the app changes, run them again** and raise `V` in `TOUR`.

## Report an issue

**Settings → Help → Report an issue** takes a few words and an optional screenshot, shows what goes with them (version, phone, system, last screens and any error) and sends it from the person's own phone. Nothing from the log is included, and there is no server.

`SUPPORT` in `index.html` is the address reports go to. It is public, and the privacy and support pages show it too. Change all three with `node tools/contact.cjs <address>`. While it is empty, the phone's share sheet opens and the person picks who gets it.

## Credits and licences

`credits.html` names every outside source: food tables, maps, town names, effort values, software and fonts. It is a public page, and **Settings → Help → Credits and licences** shows the same text inside the app, offline too. Add a line there whenever something new from outside goes in.

## Minimum age

BothPlates is for people aged 18 and over. `MIN_AGE` in `index.html` is checked on the first step of setup. The privacy page, the support page and `docs/app-store.md` say the same, and `tools/version-80.test.cjs` fails if they disagree.

## The picture in a shared link

`link.jpg` shows when someone sends the address. Its source is `tools/link/card.html`, and `node tools/link/shoot.cjs` takes it again.

## Your log

Workouts and navigation preferences are saved in the browser on each device, separately for each person. To move your log, open **Settings → Your data → Back up**. On a new device, choose **I have a backup code** when BothPlates asks for your name: it sets up your profile, plan and history. If you already have a profile there, use **Settings → Your data → Restore a backup**. The code includes your setup answers, such as age and weight, so keep it private. Your medals come across too. Photos, 360 scans, route maps, any open workout and your PIN stay on the original device.

If BothPlates is open in two tabs, each one picks up what the other saves.

To remove someone from a device, open their profile and choose **Delete this profile**.

Run `node --test tools/*.test.cjs` before pushing to `main`. It checks workout logic, cardio, history, backups, shortcut layouts and script syntax. GitHub runs the same tests on every push and pull request.

## Exercise pictures

Every exercise has a start and a move picture in `guides/b`, made for BothPlates. Those are drawn in lime; the icy blue ones the app shows are made from them by `tools/relight.py` and live in `guides-ice/b`. The bright colour marks the main muscle, the same one the muscle map in Progress counts. The paler one marks the muscles that help. `tools/guides.test.cjs` fails if an exercise has no picture or the two disagree. If a picture changes but keeps its file name, raise the `GUIDES` number in `sw.js` so phones fetch the new one.

`tools/figure` draws them all: `render.cpp` renders, `figure.py` holds the body and the kit, and `poses.py` and `lifts.py` have one short function per exercise. To add or change a picture (needs g++, and pillow, numpy, fonttools and brotli for Python):

```
g++ -O3 -march=native -ffast-math -fopenmp -o tools/figure/render tools/figure/render.cpp
python3 tools/figure/draw.py guides/b front-squat     # leave the name out to draw them all
python3 tools/relight.py front-squat                  # the icy blue ones
python3 tools/figure/draw.py --moving guides-ice/s front-squat   # 13 steps from start to move, side by side
```

Then add it to `GA` in `index.html`, with the strip as `v`. The app shows one moving picture: it plays the strip, or fades between the two pictures while the strip can't be loaded.

## Updates

`BUILD` in `index.html` and the cache number in `sw.js` go up together with every release (a test checks this). Each time the app starts or comes back to the front it looks at `sw.js`. If the number there is higher, it shows **New version ready** with an **Update** button, except during a workout, a rest or the start screen. **Settings → App → Check for updates** shows the version in use.

## Brand assets

The app is static. No build or runtime dependency is needed to serve it.
For a rebrand, edit `brand/identity.json` and run `node tools/brand.cjs` from the repo root (Node 22+ with Sharp 0.35.6 installed). The two name parts also drive the split launch title and curved plate lettering. The symbol and outlined wordmark are separate artwork. Replace both paths when changing names and review the header and plate at small sizes. The app header uses the active theme, while the installation icons always use the brand colours. The icon is the lit sign from the gym wall: `accent` letters, a `glow` round them and `backlight` on the wall behind. An iPhone keeps the icon it had when the app was added to the Home Screen.

Commit the generated SVGs, PNGs, HTML, manifest and service worker together. The generator versions the icon URLs and offline cache. Keep the app path, manifest start URL, profile storage keys, photo database names and backup identifiers stable across releases. No external marketing URL is configured.
