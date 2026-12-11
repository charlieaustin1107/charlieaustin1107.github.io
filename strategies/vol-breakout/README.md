# Volatility breakout

- **Origin:** found
- **Status:** watch
- **Code:** not in this repo. Quint's engines stay in `Quint-AI/Quint` (`lab/factory`, `quint-control`). No NinjaScript file is stored here.
- **Equity curve:** no PNG in this repo.

## Rules

Quint vol-breakout rule: enter when the open breaks a k * ATR band, stop at stopK * ATR, flat by the last-entry time if nothing triggers, no fixed target on the selected variation. Both sides.

## Stops

stopK 0.75 ATR. Stop is checked before the target when both sit in the same bar in the paper engine.

## Results

Best held-out result of the 11 Dec 5-year session. Fails the 11 Dec evening 2-year gate only on deflated Sharpe (0.90 vs 0.95). Drawdown stays above the $2,000 gate.

Numbers are in [`results.json`](results.json). Parameters are in [`params.json`](params.json). Contract math is in [`data/mnq.json`](../../data/mnq.json).

Back to the [strategy index](../README.md).
