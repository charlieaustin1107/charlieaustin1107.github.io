# Strategies

Paper research only. Nothing here is approved to trade.

Each folder is one bot that this repo has actually scored. `origin` is `found` (a Quint recorded rule), `adapted` (a neighbourhood or filter on a found rule), or `Grok bot creation` (a rule Grok designed). None of the folders below are Grok originals.

There is no NinjaScript and no equity-curve PNG in this repo. Bot source stays in `Quint-AI/Quint` and was not moved. See [CONFLICTS.md](../CONFLICTS.md).

| Bot | Origin | Status |
|---|---|---|
| [Volatility breakout](vol-breakout/README.md) | found | watch |
| [Volatility breakout after an expansion day](vol-breakout-expansion/README.md) | adapted | watch |
| [60-minute opening range, 2R](or60-2r/README.md) | adapted | watch |
| [30-minute opening range, 1.5R](or30-1.5r/README.md) | adapted | rejected |
| [35-minute opening range, 2R](or35-2r/README.md) | adapted | rejected |
| [Open 45-minute momentum](open-45/README.md) | found | rejected |
| [NY open breakout](ny-open-breakout/README.md) | found | rejected |
| [Hourly overnight drift after a down day](overnight-drift/README.md) | found | rejected |

Other 5-year session passes that the 11 Dec evening gate also rejected (same status, `found` or `adapted`, no separate folder because the evening note treated them as one failed gate): ATR-band overlay, botlab-12, 20-candle breakout, first-hour direction, trend FVG 15m. Their 5-year figures are in the decision [2026-12-11 five-year session](../decisions/2026-12-11-five-year-session.md).
