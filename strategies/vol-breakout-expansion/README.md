# Volatility breakout after an expansion day

- **Origin:** adapted
- **Status:** watch
- **Code:** not in this repo. Quint's engines stay in `Quint-AI/Quint` (`lab/factory`, `quint-control`). No NinjaScript file is stored here.
- **Equity curve:** no PNG in this repo.

## Rules

Same vol-breakout variation as vol-breakout, traded only after an expansion day. This filter was added in the 11 Dec evening session. It is not promoted: its own neighbour grid, PBO and deflated Sharpe have not been run.

## Stops

Same stop as the parent rule (stopK 0.75 ATR).

## Results

Lead of the evening session. Worst drawdown is under $2,000 on the 2-year and 5-year windows that were reported. Not a pass until the missing gates are run.

Numbers are in [`results.json`](results.json). Parameters are in [`params.json`](params.json). Contract math is in [`data/mnq.json`](../../data/mnq.json).

Back to the [strategy index](../README.md).
