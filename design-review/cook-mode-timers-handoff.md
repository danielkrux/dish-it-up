# Cook mode timer sheets — implementation handoff

The [interactive HTML](./cook-mode-timers.html) is a prototype, not an app implementation. Review scenarios **3, 5 and 6** for timer states and **7–9** for creation. Start with **C · Compact kitchen** and **Wheel** as proposed defaults. The alternative layouts, typed input and scenario switches are for review, not app settings.

## Timers

- Keep a stable, scrollable list with subtle dividers. Show the task and useful step context; omit repeated recipe names for a single recipe. Show a jump affordance only when the source step is reachable.
- Pair a prominent tabular countdown with **+1 min** and a circular pause/resume control. Its ring shows remaining time divided by total time. Freeze the ring, mute the time and show **Paused** when paused. Use warm amber, **Done** and a checkmark to dismiss completed timers. Reserve red for delete.
- Replace expanding row actions with an anchored overflow menu: **−1 min** (disabled at 60 seconds or less), **Restart** (full duration, running) and **Delete** (keep five-second Undo). Keep **+ New timer** secondary.

## New timer

Use one editable form for all entry points. Remove the separate range sheet, preset grid and stepper. Use an hours/minutes/seconds wheel and an editable label. Show a recipe chooser only if multiple recipes are available.

| Entry | Initial form |
| --- | --- |
| Manual | 10:00, optional blank label, no suggestions. |
| Range: 2–3 minutes | 2:00 with two [Chip](../src/components/Chip.tsx) suggestions for the endpoints. Tapping one updates the wheel. At 2:30 neither is selected. Allow durations outside the range. |
| Exact: 3 minutes | 3:00, no suggestions. Allow changes; **do not auto-start**. |

Prefill recipe labels from the task. Only **Start** creates a timer. Cancel discards the draft; ticks must not reset edits. Tapping an existing linked timer opens the list instead of creating a duplicate.

## Duration picker

- Use the [universal Picker](https://docs.expo.dev/versions/v58.0.0/sdk/ui/universal/picker/) from the installed `@expo/ui` 58.0.21. It selects one value, not a whole duration. Inside `Host` and `Row`, compose three labeled `Picker` controls with numeric `Picker.Item` values: hours 0–23, minutes 0–59 and seconds 0–59. No new dependency or custom wheel is needed.
- Set `appearance="wheel"` for native SwiftUI wheels on iOS. Android and web use dropdowns with the same API. Check that each column is independently operable and its unit is clear to screen reader users.
- Derive each `selectedValue` from the draft `durationSeconds`. In `onValueChange`, replace only that unit and recompute `hours * 3600 + minutes * 60 + seconds`. Verify that choosing **3 min** after **2:30** resets seconds to zero, and changing seconds again clears the chip selection.

## Native integration

- In [cook.tsx](<../src/app/(app)/(tabs)/recipes/[id]/cook.tsx>), route exact and range taps into [TimersSheet](../src/features/cook-mode/components/TimersSheet/index.tsx) and [CustomTimerForm](../src/features/cook-mode/components/TimersSheet/CustomTimerForm.tsx). Retire [RangeTimerSheet](../src/features/cook-mode/components/RangeTimerSheet.tsx) and its minute-only draft. Keep seconds as the source of truth. Preserve `defId`, `recipeId`, `recipeName` and `stepIndex` even after edits; manual timers have no definition or step.
- Update [TimerList](../src/features/cook-mode/components/TimersSheet/TimerList.tsx) and [TimerRow](../src/features/cook-mode/components/TimersSheet/TimerRow.tsx). Keep scheduling, permissions, persistence and Undo in [useCookTimers](../src/features/cook-mode/hooks/useCookTimers.ts). Add restart there; do not simulate it with a UI interval. Keep the form open if starting fails.
- **Resolve duration limits:** HTML allows 1 second through 23:59:59; the app currently clamps to 10 seconds minimum. Until changed, disable Start below 10 seconds and explain the minimum rather than silently rounding up.
- Verify manual, range and exact starts, cancel/reopen, linked-step navigation, pause/resume, restart, completion and delete/Undo. Follow the [mockup implementation guide](../agent.md).
