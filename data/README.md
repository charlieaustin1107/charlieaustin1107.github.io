# MNQ specs (config only)

No candles, no vendor files. Those are gitignored (`*.dbn`, `data/**/*.csv`, and the other patterns in `.gitignore`).

Read [`mnq.json`](mnq.json) for point value, tick, costs, margin placeholders, account-size placeholder, and the $2,000 drawdown cap.

Saved TradingView candles and NinjaTrader history stay in `Quint-AI/Quint` (`lab/data`, `quint-brain/backtest/data`) and are not copied here. See [CONFLICTS.md](../CONFLICTS.md).
