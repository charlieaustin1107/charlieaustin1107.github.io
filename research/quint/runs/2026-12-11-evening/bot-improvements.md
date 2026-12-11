# Bot-improvement research, 11 Dec 2026 evening (Grok Bot, paper only)

Two bots, one simulator (`code/improve.js`) with Quint's fill rules: stop-entries at the level or at the open if a candle opened past it, +1 tick; market orders at the next candle's open +1 tick; stop counted first; gap-through stops filled at the open; $0.50 a side per contract; flat by the 15:55 candle's close. The baselines reproduce Quint: vol breakout 814 trades / +$31,878 over 5 years (exact); open-45 1,285 / +$29,109 (Quint's 15-minute run: 1,240 / +$28,582; small day-coverage difference).
Primary window = 28 Nov 2024 to 27 Nov 2026; "held-out" = 28 May to 27 Nov 2026. 25 changes tried per bot (47 runs), so treat any single winner as one of 47 trials. Full table: `bot_improvements.csv`.

## Vol breakout (k 0.5, stop 0.75 x prior-day range, last entry 13:30, no target)
| Change | 2y trades | 2y net | Held-out 6m | Worst DD 2y | Under $2k? | Net/DD | R² | Sharpe | 5y DD |
|---|---|---|---|---|---|---|---|---|---|
| Baseline | 334 | +$20,094 | +$5,736 | $3,731 | no | 5.39 | 0.90 | 1.86 | $3,731 |
| **Only after an expansion day (prior-day range > 20-day average)** | 112 | +$14,864 | +$6,326 | **$1,678** | **yes** | **8.86** | 0.86 | 1.79 | **$1,678** |
| Up to 2 trades a day | 361 | +$21,359 | +$7,688 | $3,192 | no | 6.69 | 0.91 | 1.97 | $3,192 |
| Fixed 2R target | 334 | +$21,008 | +$6,240 | $3,564 | no | 5.89 | 0.91 | 2.04 | $3,564 |
| Scale out (half at 1R, rest to breakeven; 2 MNQ, shown per 1) | 334 | +$19,300 | +$4,924 | $3,130 | no | 6.17 | 0.92 | 2.03 | $3,130 |
| Trail 1.5R on closes | 334 | +$20,936 | +$6,774 | $3,641 | no | 5.75 | 0.93 | 1.91 | $3,641 |
| Skip FOMC days + payroll Fridays | 311 | +$19,590 | +$5,234 | $2,992 | no | 6.55 | 0.90 | 1.91 | $2,992 |
| Time stop 12:00 | 334 | +$15,067 | +$6,003 | $2,428 | no | 6.21 | 0.92 | 1.97 | $3,223 |
| Breakeven after 1R | 334 | +$20,042 | +$5,476 | $3,926 | no | 5.10 | 0.91 | 1.86 | $3,926 |
| 20-day trend only | 172 | +$8,624 | +$3,258 | $3,404 | no | 2.53 | 0.51 | 1.09 | $3,404 |
| Daily loss cap $300 / profit lock $400 (with up to 3 trades) | 345 | +$19,469 | +$5,898 | $3,695 | no | 5.27 | 0.90 | 1.79 | $3,695 |
| Volatility sizing ($200 / $300 risk per trade) | 10 / 73 | +$10 / +$3,548 | — | $534 / $1,964 | yes | weak | — | — | — |

- **Best change: trade only after an expansion day.** It is the only change that gets the worst drawdown under $2,000 on both the 2-year window and the full 5 years, while staying clearly profitable: +$14,864 over 112 trades in 2 years, +$6,326 in the held-out 6 months, +$5,292 on the older 3 years, profit factor 2.2, Lucid 50K 76% pass / 0% fail on the 2 years (90% / 0% over 5 years). The 16,000-variant screen found the same cluster independently (vol breakout + expansion filter dominates its under-$2k survivors). **Not promoted yet**: it is one of 47 trials and still needs its own neighbour grid, PBO and deflated Sharpe. First job for the next session.
- Volatility sizing doesn't work for this bot on 1 MNQ: its stops are wide (0.75 x the prior day's range), so a fixed $150-$300 risk budget skips most days.
- The daily loss cap and profit lock change nothing because the bot rarely gets a second trade.
## Open-45 momentum (2 x hourly ATR(20) stop, 3R target)
| Change | 2y trades | 2y net | Held-out 6m | Worst DD 2y | Under $2k? | Net/DD | R² |
|---|---|---|---|---|---|---|---|
| Baseline | 513 | +$13,075 | +$1,156 | $7,320 | no | 1.79 | 0.81 |
| Only after an expansion day | 220 | +$12,673 | +$3,638 | $2,556 | no | 4.96 | 0.88 |
| Volatility sizing, $300 risk | 263 | +$8,870 | −$1,208 | $1,996 | yes (barely) | 4.44 | 0.87 |
| 20-day trend only | 252 | +$10,882 | +$2,011 | $5,364 | no | 2.03 | 0.54 |
| Breakeven after 1R | 513 | +$9,064 | −$1,278 | $8,373 | no | 1.08 | 0.70 |
| Scale out | 513 | +$7,004 | −$2,957 | $7,786 | no | 0.90 | 0.66 |
| Time stop 12:00 | 513 | +$1,904 | −$1,252 | $7,076 | no | 0.27 | 0.22 |
- Open-45 needs its winners to run: breakeven stops, scaling out and early time stops all hurt. The expansion filter helps here too (drawdown $7,320 → $2,556), but not enough for the gate. The volatility-sized $300 version gets under $2k but loses on the held-out 6 months.
- News days: the FOMC and first-Friday payroll dates in `improve.js` were written from memory and **not checked against an official calendar**, so treat that row as rough. No news calendar exists on the box or in the repo.
