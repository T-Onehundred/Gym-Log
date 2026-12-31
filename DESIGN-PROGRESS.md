# Design progress

This lists every screen, sheet, pop-up and empty state a person can reach in BothPlates (index.html), and tracks each through Impeccable. The design direction is in DESIGN.md.

**Method per item:**
- **Critique:** a design review of the rendered screen against DESIGN.md and the critique heuristics.
- **Audit:** an automated pass in headless Chrome at 390 and 430 px wide. It checks console errors, sideways overflow, tap targets under 24 px, text under 11 px, unnamed controls and images without alt. Then the fixes, a polish pass, and before-and-after screenshots.

The screenshots are in `~/Gym-Log-compare/goal/`.

**Legend:**
- [x] done: critique, audit, fixes, polish, and 390 + 430 checked.
- [~] partly done: reviewed and audited at 390 px, app-wide fixes applied, but the full critique, polish or the 430 px check is still owed.
- [ ] not started.

State after session 3, 31 Dec 2026, version 115: all 35 items done. Across 441 automated runs at 390 and 430 px: 0 console errors and 0 overflow.

## Screens

- [x] 1. Welcome (start-up overlay)
  - Checked at 390 and 430: clean.
- [x] 2. Set-up: Home Screen step and the 9 questions (v-setup)
  - Checked at 390 and 430: clean.
- [x] 3. Who's lifting (v-who) and the PIN sheet
  - Seen at both widths with a second, PIN-locked profile. The PIN box now says "4 digits" so it isn't an empty unlabelled box.
- [x] 4. Today (v-home)
  - Checked at 390 and 430: clean.
- [x] 5. Workout (v-work): warm-up, sets, rest
  - Checked at 390 and 430: clean.
- [x] 6. Session complete (v-done)
  - Checked at 390 and 430: clean.
- [x] 7. Plan (v-plan)
  - Checked at 390 and 430: clean.
- [x] 8. Plan editor (v-build)
  - Checked at 390 and 430: clean.
- [x] 9. Display settings (v-look)
  - Checked at 390 and 430: clean.
- [x] 10. Progress (v-prog)
  - Checked at 390 and 430: clean.
- [x] 11. Bests (v-bests)
  - Checked at 390 and 430: clean.
- [x] 12. Awards (v-awards)
  - Checked at 390 and 430: clean.
- [x] 13. History (v-hist)
  - Checked at 390 and 430: clean.
- [x] 14. Reviews (v-rev)
  - Seen with no reviews, with workout notes only, and with a saved review. Version 115: the hanging whistle header now shows in all three (it was missing when only workout notes existed), and the empty state uses it instead of a generic icon block.
- [x] 15. Meals (v-meals)
  - Checked at 390 and 430: clean.
- [x] 16. Cardio (v-cardio)
  - Checked at 390 and 430: clean.
- [x] 17. Live cardio (v-clive)
  - Checked at 390 and 430: clean.
- [x] 18. Cardio done (v-cdone)
  - The full Session complete view after a 20-minute treadmill run, top and bottom, at both widths: clean.
- [x] 19. Photos and 360 scans (v-photos)
  - Checked at 390 and 430: clean.
- [x] 20. Settings (v-settings)
  - Checked at 390 and 430: clean.
- [x] 21. More panel (hub), including Edit mode
  - Checked at 390 and 430: clean.
- [x] 22. Coach
  - Checked at 390 and 430: clean.

## Sheets and pop-ups

- [x] 23. Workout sheets: unfinished workout, no sets logged, discard, swap exercise, which week, short on time, session already open, still going
  - All seen at both widths, plus the Resume card on Today: clean.
- [x] 24. Saving sheets: workout not saved yet, workout saved, food not saved
  - All seen; "Workout saved" from a workout left open for 9 hours: clean.
- [x] 25. Plate calculator
  - Checked at 390 and 430: clean.
- [x] 26. Rest timer
  - Checked at 390 and 430: clean.
- [x] 27. Backup code and Restore a backup
  - Checked at 390 and 430: clean.
- [x] 28. Profile sheets: edit profile, delete profile, PIN
  - All seen, including the delete confirm (Back up first, Keep profile as the main button) and the PIN sheet.
- [x] 29. Food sheets: add food, change this food, save to use again, protein target, calorie target
  - All seen; save to use again from a logged breakfast: clean.
- [x] 30. Body weight
  - Checked at 390 and 430: clean.
- [x] 31. Cardio sheets: cardio week, goals, heart rate zones, live heart rate, import from a watch, check and save
  - All seen; check and save top and bottom: clean.
- [x] 32. Settings sheets: health and devices, Garmin, Apple Watch, report an issue, credits and licences
  - All seen; Garmin top and bottom, Apple Watch: clean. The Apple Watch sheet carries the same iPhone-app claim as Health and devices (left for the owner).
- [x] 33. Home Screen sheets and the "Keep your log safe" nag
  - Checked at 390 and 430: clean.
- [x] 34. Toasts and the "New version ready" banner
  - Checked at 390 and 430: clean.

## Empty states

- [x] 35. A brand-new person's Today, Progress, History, Reviews, Bests, Awards, Meals, Cardio and Photos
  - Checked at 390 and 430. History (version 114) and Reviews (version 115) now use the hanging tool like the rest.

## Final passes

- [x] Pass 1 as a new user: welcome, all 9 set-up questions, the PIN field, and all 10 empty states at 390 and 430.
- [x] Pass 1 mid-workout: workout, rest, swap, short on time, nothing logged, finish, session complete, plate calculator and rest timer at 390 and 430.
- [x] Clean pass on version 115 (merged to main as pull request #51): 96 runs at 390 and 430 px covering the new user, mid-workout, the set-up walk and every newly reached sheet. 0 console errors and no overflow, small targets, unnamed controls or missing alt text. Nothing serious or moderate found.
- [x] Earlier clean pass: 56 runs, 0 console errors, and no overflow, small targets, unnamed controls or missing alt text. Nothing serious or moderate was found on review.

## Decisions log

- The `impeccable-design` branch was an old version-94 branch, already merged. It was fast-forwarded to main (version 112) so the work starts from the live app.
- Direction: keep and document the existing "Night Ice" world, as a refinement, not a redesign. It is product-specific and was the user's stated goal ("its own standalone gym app").
- Pinch zoom stays off (the owner's earlier choice, guarded by a test). The Large text setting is the zoom path.
- Input edges: one app-wide rule (white 36%, 3.6:1) instead of per-screen fixes, so every sheet matches set-up.
- Micro-labels inside the drawn objects (streak, week strip, meal-planner figures) stay at 10–11 px. They are part of the objects and fixed-position; enlarging them would break the room layouts. Text people read or type into stays at 16 px or more.
- The Health and devices sheet promises "The BothPlates iPhone app will". It is a factual product claim, so it is left alone for the owner to confirm.
- Empty History now uses the hanging History tool and this month's calendar, like every other tool page, instead of a generic icon block.
- Item 9 is the Display settings screen (v-look), not an exercise look-up. It is renamed.
- Fixed in version 114: the empty History state.
- Fixed in version 115: the Reviews header (it now counts saved reviews and workout notes, and shows when empty), and a "4 digits" hint in the PIN box.
- The swipeable row of exercise cards on Today cuts the second card at the screen edge on purpose, to show it scrolls. Left as is.
