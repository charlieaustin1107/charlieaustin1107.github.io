# Regime and volatility

- A fixed wild-day filter (skip the top 20% of daily ATR) removed every out-of-sample day on the short 5-minute sample, so it could not be tested.
- An adaptive filter (skip when the prior ATR was above a rolling percentile of past ATRs only) did the same on 5-minute data, and on the 2-year hourly proxy it made the OR60 result worse.
- Trading the vol breakout only after an expansion day is the evening lead, and it is not promoted. See [vol-breakout-expansion](../strategies/vol-breakout-expansion/README.md).

Decisions: [2026-12-11 hourly proxy](../decisions/2026-12-11-hourly-proxy.md), [2026-12-11 evening](../decisions/2026-12-11-evening-two-year-window.md).
