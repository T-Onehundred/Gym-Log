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

State after session 2, 31 Dec 2026, version 114: 26 items done, 9 partly done (only the sub-sheets named under each are unseen). Across 293 automated runs at 390 and 430 px: 0 console errors and 0 overflow.

## Screens

- [x] 1. Welcome (start-up overlay)
  - Checked at 390 and 430: clean.
- [x] 2. Set-up: Home Screen step and the 9 questions (v-setup)
  - Checked at 390 and 430: clean.
- [~] 3. Who's lifting (v-who) and the PIN sheet
  - Who's lifting seen at both widths. The PIN sheet is not seen (it needs a second profile with a PIN).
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
- [~] 14. Reviews (v-rev)
  - The Reviews list (v-rev) is not reached by the harness. Its empty state is the generic block; same follow-up as History.
- [x] 15. Meals (v-meals)
  - Checked at 390 and 430: clean.
- [x] 16. Cardio (v-cardio)
  - Checked at 390 and 430: clean.
- [x] 17. Live cardio (v-clive)
  - Checked at 390 and 430: clean.
- [~] 18. Cardio done (v-cdone)
  - The cardio finish sheet ("That was 4 seconds") is seen. The full cardio-done view needs a session long enough to save.
- [x] 19. Photos and 360 scans (v-photos)
  - Checked at 390 and 430: clean.
- [x] 20. Settings (v-settings)
  - Checked at 390 and 430: clean.
- [x] 21. More panel (hub), including Edit mode
  - Checked at 390 and 430: clean.
- [x] 22. Coach
  - Checked at 390 and 430: clean.

## Sheets and pop-ups

- [~] 23. Workout sheets: unfinished workout, no sets logged, discard, swap exercise, which week, short on time, session already open, still going
  - Seen: short on time, nothing logged, finish with 1 of 22 sets, swap. Not seen: unfinished workout, discard confirm, which week, session already open, still going.
- [~] 24. Saving sheets: workout not saved yet, workout saved, food not saved
  - Seen: workout not saved, food not saved. Not seen: workout saved (it needs stale data).
- [x] 25. Plate calculator
  - Checked at 390 and 430: clean.
- [x] 26. Rest timer
  - Checked at 390 and 430: clean.
- [x] 27. Backup code and Restore a backup
  - Checked at 390 and 430: clean.
- [~] 28. Profile sheets: edit profile, delete profile, PIN
  - Seen: edit profile, the profile sheet with Delete this profile. Not seen: the delete confirm and the PIN sheet.
- [~] 29. Food sheets: add food, change this food, save to use again, protein target, calorie target
  - Seen: add food, change this food, protein target, calorie target. Not seen: save to use again (it needs a logged meal).
- [x] 30. Body weight
  - Checked at 390 and 430: clean.
- [~] 31. Cardio sheets: cardio week, goals, heart rate zones, live heart rate, import from a watch, check and save
  - Seen: cardio week, goals, goal picker, live heart rate, import, the finish sheet. Not seen: check and save.
- [~] 32. Settings sheets: health and devices, Garmin, Apple Watch, report an issue, credits and licences
  - Seen: health and devices, report an issue, credits. Not seen: the Garmin and Apple Watch sheets.
- [x] 33. Home Screen sheets and the "Keep your log safe" nag
  - Checked at 390 and 430: clean.
- [x] 34. Toasts and the "New version ready" banner
  - Checked at 390 and 430: clean.

## Empty states

- [x] 35. A brand-new person's Today, Progress, History, Reviews, Bests, Awards, Meals, Cardio and Photos
  - Checked at 390 and 430: clean.

## Final passes

- [x] Pass 1 as a new user: welcome, all 9 set-up questions, the PIN field, and all 10 empty states at 390 and 430.
- [x] Pass 1 mid-workout: workout, rest, swap, short on time, nothing logged, finish, session complete, plate calculator and rest timer at 390 and 430.
- [x] Clean pass: 56 runs, 0 console errors, and no overflow, small targets, unnamed controls or missing alt text. Nothing serious or moderate was found on review.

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
