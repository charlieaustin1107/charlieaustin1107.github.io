# Risk and stops

- MNQ is $2 a point. A tick is 0.25 points, $0.50. Spec: [`data/mnq.json`](../data/mnq.json).
- The factory survivor gate is a worst drawdown under $2,000 on 1 MNQ. None of the 11 Dec 5-year passes cleared it. The best drawdown among those passes was $3,142.
- The evening expansion-day lead reported a $1,678 drawdown on the windows that were run. That is under the cap and still not a promotion, because PBO, deflated Sharpe and a neighbour grid were not run.
- Paper engines check the stop before the target when both are inside one bar.
- An integrity pass (next-bar fills, gap fills, no look-ahead, stop-first) held. A 20-candle drawdown fix failed a one-candle-delay test. The vol breakout result leans on FOMC days (about 20% weaker without them).

See [2026-12-11 evening](../decisions/2026-12-11-evening-two-year-window.md).
