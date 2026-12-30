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

State after the first session, 31 Dec 2026, version 113: 0 items fully done, 33 partly done, 2 not reached (9 and 18), and some sheets inside items not seen yet. No console errors in 109 automated runs.

## Screens

- [~] 1. Welcome (start-up overlay)
  - Round 18 (version 112): welcome button, backup link. Clean at 390.
- [~] 2. Set-up: Home Screen step and the 9 questions (v-setup)
  - Round 18: step count, visible boxes, pinned Next. Questions 3–9 not yet seen on screen (the harness filled the wrong field IDs).
- [~] 3. Who's lifting (v-who) and the PIN sheet
  - Reached through Settings > Manage profiles. Clean at 390.
- [~] 4. Today (v-home)
  - Clean at 390. Dock labels 10→11px.
- [~] 5. Workout (v-work): warm-up, sets, rest
  - Clean at 390; Rest state checked. Units 10→11px.
- [~] 6. Session complete (v-done)
  - Session complete reached. Clean at 390.
- [~] 7. Plan (v-plan)
  - Clean at 390.
- [~] 8. Plan editor (v-build)
  - Clean at 390.
- [ ] 9. Exercise look-up (v-look)
  - Not reached: the plan's exercise cards didn't open the look-up.
- [~] 10. Progress (v-prog)
  - Clean at 390.
- [~] 11. Bests (v-bests)
  - Clean at 390.
- [~] 12. Awards (v-awards)
  - Clean at 390.
- [~] 13. History (v-hist)
  - Clean at 390.
- [~] 14. Reviews (v-rev)
  - Coach opens as a chat over Today. Clean at 390.
- [~] 15. Meals (v-meals)
  - Clean at 390. A full look pass is still owed.
- [~] 16. Cardio (v-cardio)
  - Clean at 390.
- [~] 17. Live cardio (v-clive)
  - Clean at 390.
- [ ] 18. Cardio done (v-cdone)
  - Not reached: the harness couldn't finish a live session.
- [~] 19. Photos and 360 scans (v-photos)
  - Photos and 360 scans clean at 390.
- [~] 20. Settings (v-settings)
  - Clean at 390.
- [~] 21. More panel (hub), including Edit mode
  - More clean at 390; Edit mode looked unchanged in the capture, so needs a recheck.
- [~] 22. Coach
  - Same item as 14.

## Sheets and pop-ups

- [~] 23. Workout sheets: unfinished workout, no sets logged, discard, swap exercise, which week, short on time, session already open, still going
  - Short on time, nothing logged and the finish sheet seen. Nothing logged yet: OK is now blue.
- [~] 24. Saving sheets: workout not saved yet, workout saved, food not saved
  - Seen: workout not saved, food not saved. Not seen: workout saved (needs stale data).
- [~] 25. Plate calculator
  - Box edge fixed.
- [~] 26. Rest timer
  - Rest timer opens. Clean.
- [~] 27. Backup code and Restore a backup
  - Clean; the restore box edge is fixed.
- [~] 28. Profile sheets: edit profile, delete profile, PIN
  - Edit profile and the profile sheet seen; box edge fixed. The PIN sheet is not seen.
- [~] 29. Food sheets: add food, change this food, save to use again, protein target, calorie target
  - Add food and the calorie target seen; box edges fixed. Change this food and save to use again not seen.
- [~] 30. Body weight
  - Box edge fixed.
- [~] 31. Cardio sheets: cardio week, goals, heart rate zones, live heart rate, import from a watch, check and save
  - Cardio goals, import and cardio week seen; clean at full size. Zones and live heart rate not seen.
- [~] 32. Settings sheets: health and devices, Garmin, Apple Watch, report an issue, credits and licences
  - Health and devices, report an issue and credits seen. The credits links are inline in text, so the WCAG target-size rule exempts them.
- [~] 33. Home Screen sheets and the "Keep your log safe" nag
  - Move to your Home Screen sheet seen. Clean.
- [~] 34. Toasts and the "New version ready" banner
  - Toast seen. The update banner was not reached.

## Empty states

- [~] 35. A brand-new person's Today, Progress, History, Reviews, Bests, Awards, Meals, Cardio and Photos
  - All 10 empty states captured at 390. Not yet reviewed one by one.

## Final passes

- [ ] Pass 1 as a new user
- [ ] Pass 1 mid-workout
- [ ] Clean pass (no serious or moderate issues)

## Decisions log

- The `impeccable-design` branch was an old version-94 branch, already merged. It was fast-forwarded to main (version 112) so the work starts from the live app.
- Direction: keep and document the existing "Night Ice" world, as a refinement, not a redesign. It is product-specific and was the user's stated goal ("its own standalone gym app").
- Pinch zoom stays off (the owner's earlier choice, guarded by a test). The Large text setting is the zoom path.
- Input edges: one app-wide rule (white 36%, 3.6:1) instead of per-screen fixes, so every sheet matches set-up.
- Micro-labels inside the drawn objects (streak, week strip, meal-planner figures) stay at 10–11 px. They are part of the objects and fixed-position; enlarging them would break the room layouts. Text people read or type into stays at 16 px or more.
- The Health and devices sheet promises "The BothPlates iPhone app will". It is a factual product claim, so it is left alone for the owner to confirm.
