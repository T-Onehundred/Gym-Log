# The BothPlates iPhone app

The same BothPlates as the website, carried inside a real app, plus what a website can't do on an iPhone:

- **GPS behind a locked screen.** Runs, walks, hikes and rides keep measuring in your pocket.
- **The Lock Screen and Dynamic Island.** The rest countdown and your next set, or the clock and distance of a run.
- **A rest alert** when the phone is locked or you are in another app.
- **Apple Health.** Cardio from Apple Watch comes in. Its strength workouts add heart rate and calories to the sets logged here. Finished sessions go out, unless the watch recorded them too.
- **The rest timer on a paired Apple Watch**, which iOS shows there by itself. There is no watch app.
- **Real taps** for every place the web version asks for vibration.
- **Sharing.** The share sheet, Save to Files, Mail, printing and Instagram stories.
- **A second copy of the log**, put back if web storage is ever found empty.

`index.html` is one file for both. In the app it finds `window.BPApp` and turns those parts on. Everything else is identical, so a change to BothPlates only has to be made once.

## How it fits together

| File | What it does |
|---|---|
| `App/WebViewController.swift` | The one screen. Opens the page and answers its questions about cameras, links and alerts. |
| `App/BundleFiles.swift` | Serves the page from inside the app at `bothplates://app/`. Nothing comes from the website, so it opens with no signal and Apple reviews exactly what people run. |
| `App/Shim.js` | Runs before the page. Swaps in location, vibration, sharing, copying, saving and printing. |
| `App/Bridge.swift` | The one door between the page and the phone. |
| `App/Track.swift` | GPS. Positions wait here while the phone is locked, then go to the page with the times they were really taken. |
| `App/Heart.swift` | Live heart rate over Bluetooth. Readings wait here while the phone is locked, each with the time it came. |
| `App/Health.swift` | Apple Health, in and out. |
| `App/LiveBoard.swift`, `Live/` | The Lock Screen and Dynamic Island. |
| `App/RestAlert.swift`, `App/rest.wav` | The rest alert and its sound. |
| `App/Sharing.swift` | Share sheet, copy, Mail, print, Instagram. |
| `App/Vault.swift` | The second copy of the log. |
| `project.yml` | The project itself. XcodeGen makes `BothPlates.xcodeproj` from it. |

## Building it

No Mac is needed. Every push builds it on a Mac at GitHub and uses it on a simulated iPhone (**Actions → iPhone app**). The pictures it takes are under **Artifacts**.

On a Mac with Xcode 26 or later: `brew install xcodegen`, then `cd ios && xcodegen && open BothPlates.xcodeproj`.

## Sending it to Apple

**Actions → Send to TestFlight → Run workflow** builds, signs and uploads it. It needs four secrets under **Settings → Secrets and variables → Actions**:

| Secret | Where it comes from |
|---|---|
| `APPLE_TEAM_ID` | developer.apple.com → Membership details |
| `ASC_KEY_ID`, `ASC_ISSUER_ID` | App Store Connect → Users and Access → Integrations → App Store Connect API → a team key with the **Admin** role |
| `ASC_KEY` | The whole text of the `.p8` file that key gives you, once |

Type them into GitHub yourself. Never paste them into a chat, a file or a commit.

The app's ID is `com.bothplates.app`, and the Lock Screen part is `com.bothplates.app.live`. They can't change after the first upload.

[docs/app-store.md](../docs/app-store.md) has the listing, the answers to Apple's questions and the order to do things in.

## Instagram

Meta only lets an app open the story editor if it has an app number from developers.facebook.com (free). Put it in `INSTAGRAM_APP_ID` in `project.yml`. Until then the button stays away, and Copy and Share still work.

## Testing

`Tests/Page` runs inside the app against the real page. `Tests/Flow` uses it like a person: it answers the permission questions, starts a run, locks the phone, moves, and expects the distance to be there.

On iOS 18 the simulator hands an app one position and never another, so there the locked run is fed by `App/Feed.swift`, which is in test builds only. The newest iOS uses the simulated GPS. **GPS behind a lock on iOS 18 has to be checked on a real iPhone.**

A simulator can't show: real GPS under trees, the feel of the taps, workouts from a real Apple Watch, Mail, or Instagram. Check those on a phone through TestFlight.
