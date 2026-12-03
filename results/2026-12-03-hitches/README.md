# Results: 2026-12-03, hitches

F1–F3 for NitroUI on the same iPhone 12 (iOS 27.2.1, 60 Hz), complementing `results/2026-12-03/` and measured as in `results/2026-11-13-hitches/`.

## Summary

Median of three runs, with each run in brackets.

| Metric | NitroUI |
|---|---|
| F1 hitch time while scrolling (ms/s) | 0.0 [0.0, 0.0, 0.0] |
| F2 hitches while scrolling | 0 [0, 0, 0] |
| F3 hitch time on Product push/pop (ms/s) | 0.9 [0.9, 0.0, 0.9] |

Apple's guidance for the hitch time ratio: under 5 ms/s good, 5–10 warning, over 10 critical.

## Method

- The same `testHitches` journey and Hitches + os_log recording as `results/2026-11-12-hitches/README.md`.
- One round. The app was installed alone, settled 180 s, run three times, and uninstalled.
- The app is the hand-changed one described in `results/2026-12-03/README.md`. `testHitches` does not reach the cart, but the change affects F3: Product is pushed on the tab's stack instead of a root stack, and the React-drawn tab bar is removed and restored around the push and pop.

## Files

| Path | Contents |
|---|---|
| `summary.json` | Median and quartiles of F1–F3 |
| `round-1/nitro-ui/metrics.json` | Per-run values and phase durations |
| `round-1/nitro-ui/hitches-<n>/` | Runner, xctrace, and replay logs per run (traces are kept locally) |
| `measure.log`, `replay.log` | The driver run, and every request the replay server answered |

The device identifier and name are replaced with `<device-udid>` and `<device-name>` in the logs.
