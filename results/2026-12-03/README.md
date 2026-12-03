# Results: 2026-12-03

One more build of the same shop app, NitroUI 0.3.0, measured on the same iPhone 12 with the same protocol as `results/2026-11-13/`. The app has a hand change to its navigation (see "The app").

NitroUI was measured alone, 19 days after the last run and on iOS 27.2.1 instead of 27.2. Compare it with the earlier results with that in mind.

## Summary

Median, with the interquartile range in parentheses, pooled over both rounds.

| Metric | NitroUI |
|---|---|
| L1 launch → first frame (ms) | 91 (90–92) |
| L2 launch → content (ms) | 185 (171–226) |
| M1 memory after launch (MB) | 35 (34–36) |
| M2 peak memory (MB) | 178 (177–179) |
| M3 memory after journey (MB) | 166 (163–167) |
| C1 CPU time over journey (s) | 69.6 (69.3–69.8) |
| C2 avg CPU while scrolling (%) | 14.0 (13.9–14.1) |
| C2 peak CPU while scrolling (%) | 42 (40–43) |
| N1 requests per journey | 204 (204–204) |
| N1 MB per journey | 5.5 (5.5–5.5) |
| S2 `.app` size (MB) | 22.0 |
| Launches / journeys | 20 / 6 |

F1–F3 are in `results/2026-12-03-hitches/`. E1 was not measured (the device was charging).

## The app

Built by Claude Code from one message, as in `prompt/README.md`, with model `claude-opus-5-5`, effort `high`, and Claude Code 2.1.332. The record and transcript are in `results/ai-runs/nitro-ui/`.

| App | Prompt variant | Wall time (min) | Turns | Cost (USD) | Outcome |
|---|---|---|---|---|---|
| NitroUI | none | 75.4 | 195 | 14.74 | Measured after a hand change |

- **NitroUI is not an unmodified output.** The AI's build put Product on a root stack above the tabs and popped it on "Add to cart". The journey returns to the Search tab after adding to the cart and presses `back` there, as the prompt's "The Search tab is a stack: Search → Product" and "Switching tabs keeps each tab's stack" imply, so it failed with `missing back`. The hand change moves Product into the Home and Search tab stacks, hides the React-drawn tab bar while the focused tab shows Product, and makes "Add to cart" only switch to the Cart tab (`src/App.tsx`, `src/navigation.tsx`, `src/screens/ProductScreen.tsx`; 44 lines added, 38 removed). No message was sent to the AI. The tab bar was seen hidden on Product and back after `back` in a simulator Release build. `apps/nitro-ui/` is the changed app, and its `NOTES.md` still describes the AI's original placement.
- NitroUI has no accessibility identifier, scroll callback, paging, alert, or in-app browser API, so the AI added an app-local Nitro module (`Modules/ShopNative`) for them. The tab bar and navigation bars are drawn in React; pushes use the native stack transition, and the back swipe is not available.

## How this run differs from `results/2026-11-13/`

- iOS 27.2.1 (27.2 before), and no other app was measured in the same session.
- `tools/extract.py` changed: when a journey trace has no `SHOPBENCH home_ready` line, the app's process is picked among those that appeared after the recording's first sample. Round 1's second journey started recording 1.3 s before the launch, which made every running process a candidate, and `backboardd` was picked. The two NitroUI journey traces checked (round 1, journeys 1 and 2) have no such line; the launch traces do.
- Round 1's second journey was retried once after xctrace stopped recording (`activity-2-failed-1`).
- As before: two rounds, device charging, the app reinstalled per round and settled 180 s, 10 launches after one discarded warm-up and 3 journeys under Activity Monitor + os_log.

## Reading the numbers

- The app code was not reviewed against the prompt, so N1 and memory are reported without an explanation.
- **L2.** Launches fall in two clusters, about 170–200 ms and 205–235 ms, with one at 305 ms. L1 is 86–94 ms in all 20.
- **Round-to-round.** Rounds agree within a few percent except L2 (183 → 220 ms).

## Files

| Path | Contents |
|---|---|
| `summary.json` | The table above, pooled over both rounds |
| `round-<r>/nitro-ui/metrics.json` | Per-trial values and the per-run summary |
| `round-<r>/nitro-ui/launch-<n>.log`, `activity-<n>/` | xctrace, runner, and replay logs per trial (traces are kept locally) |
| `measure.log`, `replay.log` | The driver run, and every request the replay server answered |
| `hand-change.patch` | The hand change to the app, as a diff against the AI's `src/` |

The device identifier and name are replaced with `<device-udid>` and `<device-name>` in the logs.
