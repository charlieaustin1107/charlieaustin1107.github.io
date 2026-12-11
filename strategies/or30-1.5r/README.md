# 30-minute opening range, 1.5R

- **Origin:** adapted
- **Status:** rejected
- **Code:** not in this repo. Quint's engines stay in `Quint-AI/Quint` (`lab/factory`, `quint-control`). No NinjaScript file is stored here.
- **Equity curve:** no PNG in this repo.

## Rules

30-minute opening range, target 1.5R, stop at the other side of the range, both sides.

## Stops

Stop at the opposite side of the opening range.

## Results

Passed a thin out-of-sample check only with its best day. Negative without that day. Failed the evening 2-year gate. Drawdown $6,854 on the 5-year run.

Numbers are in [`results.json`](results.json). Parameters are in [`params.json`](params.json). Contract math is in [`data/mnq.json`](../../data/mnq.json).

Back to the [strategy index](../README.md).
