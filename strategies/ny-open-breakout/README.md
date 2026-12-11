# NY open breakout

- **Origin:** found
- **Status:** rejected
- **Code:** not in this repo. Quint's engines stay in `Quint-AI/Quint` (`lab/factory`, `quint-control`). No NinjaScript file is stored here.
- **Equity curve:** no PNG in this repo.

## Rules

Recorded NY open breakout. The 15-minute, 2R variation lost on the short out-of-sample window. The 5-year tuned variation also lost on the held-out year.

## Stops

Stop at the opening range on the variation that was scored.

## Results

Held-out year was negative. Dropped.

Numbers are in [`results.json`](results.json). Parameters are in [`params.json`](params.json). Contract math is in [`data/mnq.json`](../../data/mnq.json).

Back to the [strategy index](../README.md).
