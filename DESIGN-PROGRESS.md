# Design progress

This lists every screen, sheet, pop-up and empty state a person can reach in BothPlates (index.html), and tracks each through Impeccable. The design direction is in DESIGN.md.

**Method per item:**
- **Critique:** a design review of the rendered screen against DESIGN.md and the critique heuristics.
- **Audit:** an automated pass in headless Chrome at 390 and 430 px wide. It checks console errors, sideways overflow, tap targets under 24 px, text under 11 px, unnamed controls and images without alt. Then the fixes, a polish pass, and before-and-after screenshots.

The screenshots are in `~/Gym-Log-compare/goal/`.

## Screens

- [ ] 1. Welcome (start-up overlay)
- [ ] 2. Set-up: Home Screen step and the 9 questions (v-setup)
- [ ] 3. Who's lifting (v-who) and the PIN sheet
- [ ] 4. Today (v-home)
- [ ] 5. Workout (v-work): warm-up, sets, rest
- [ ] 6. Session complete (v-done)
- [ ] 7. Plan (v-plan)
- [ ] 8. Plan editor (v-build)
- [ ] 9. Exercise look-up (v-look)
- [ ] 10. Progress (v-prog)
- [ ] 11. Bests (v-bests)
- [ ] 12. Awards (v-awards)
- [ ] 13. History (v-hist)
- [ ] 14. Reviews (v-rev)
- [ ] 15. Meals (v-meals)
- [ ] 16. Cardio (v-cardio)
- [ ] 17. Live cardio (v-clive)
- [ ] 18. Cardio done (v-cdone)
- [ ] 19. Photos and 360 scans (v-photos)
- [ ] 20. Settings (v-settings)
- [ ] 21. More panel (hub), including Edit mode
- [ ] 22. Coach

## Sheets and pop-ups

- [ ] 23. Workout sheets: unfinished workout, no sets logged, discard, swap exercise, which week, short on time, session already open, still going
- [ ] 24. Saving sheets: workout not saved yet, workout saved, food not saved
- [ ] 25. Plate calculator
- [ ] 26. Rest timer
- [ ] 27. Backup code and Restore a backup
- [ ] 28. Profile sheets: edit profile, delete profile, PIN
- [ ] 29. Food sheets: add food, change this food, save to use again, protein target, calorie target
- [ ] 30. Body weight
- [ ] 31. Cardio sheets: cardio week, goals, heart rate zones, live heart rate, import from a watch, check and save
- [ ] 32. Settings sheets: health and devices, Garmin, Apple Watch, report an issue, credits and licences
- [ ] 33. Home Screen sheets and the "Keep your log safe" nag
- [ ] 34. Toasts and the "New version ready" banner

## Empty states

- [ ] 35. A brand-new person's Today, Progress, History, Reviews, Bests, Awards, Meals, Cardio and Photos

## Final passes

- [ ] Pass 1 as a new user
- [ ] Pass 1 mid-workout
- [ ] Clean pass (no serious or moderate issues)

## Decisions log

- The `impeccable-design` branch was an old version-94 branch, already merged. It was fast-forwarded to main (version 112) so the work starts from the live app.
- Direction: keep and document the existing "Night Ice" world, as a refinement, not a redesign. It is product-specific and was the user's stated goal ("its own standalone gym app").
- Pinch zoom stays off (the owner's earlier choice, guarded by a test). The Large text setting is the zoom path.
