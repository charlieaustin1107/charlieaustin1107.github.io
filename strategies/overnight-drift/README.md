# Hourly overnight drift after a down day

- **Origin:** found
- **Status:** rejected
- **Code:** not in this repo. Quint's engines stay in `Quint-AI/Quint` (`lab/factory`, `quint-control`). No NinjaScript file is stored here.
- **Equity curve:** no PNG in this repo.

## Rules

After a down day, buy the 02:00 open and sell the 03:00 open. Stop 0.5% below entry. Complete rule text from the Quint study notes.

## Stops

0.5% below the entry.

## Results

No stable edge. Costs eat it.

Numbers are in [`results.json`](results.json). Parameters are in [`params.json`](params.json). Contract math is in [`data/mnq.json`](../../data/mnq.json).

Back to the [strategy index](../README.md).
