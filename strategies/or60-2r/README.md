# 60-minute opening range, 2R

- **Origin:** adapted
- **Status:** watch
- **Code:** not in this repo. Quint's engines stay in `Quint-AI/Quint` (`lab/factory`, `quint-control`). No NinjaScript file is stored here.
- **Equity curve:** no PNG in this repo.

## Rules

Opening range is the first 60 minutes. Enter on a break, stop at the other side of the range, target 2R, both sides. The 5-minute research used a 12:00 entry cutoff and a 16:00 flat. The 5-year session selected cutoff 12:30.

## Stops

Stop at the opposite side of the opening range.

## Results

Positive on the short 5-minute sample and on the 5-year session bar. The 2-year hourly proxy was about flat and its walk-forward lost. The evening 2-year gate did not pass it. Drawdown is well above $2,000.

Numbers are in [`results.json`](results.json). Parameters are in [`params.json`](params.json). Contract math is in [`data/mnq.json`](../../data/mnq.json).

Back to the [strategy index](../README.md).
