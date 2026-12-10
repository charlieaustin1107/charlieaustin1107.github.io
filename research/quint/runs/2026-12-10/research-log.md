# Quint research log — 2026-12-10 (batch 2, paper/research only)

Nothing traded, deployed, committed or pushed. 1 MNQ contract, $2/pt.

**Hypothesis.** Batch 1 (18 NY-open ORB variants) showed 5- and 15-min opening ranges failing out of sample while all six 30-min OR variants were ≥$0 OOS. Test (a) whether that 30-min edge survives in its neighborhood (OR length, R target, entry cutoff, stop placement, regime/volatility filters), and (b) the artifact's **recorded** rules for the top Quint strategies on the same data.

**Data & split.** Same file and split as batch 1: Yahoo `MNQ=F` 5m, RTH 09:30–15:55 ET, 49 sessions. IS 34 days 2026-10-01→11-17, OOS 15 days 2026-11-18→12-09. Not refreshed (today's session is incomplete, so a refresh adds no full day and would change nothing). New: Yahoo `MNQ=F` daily, 2 years, for the 200-day SMA, daily ATR and "wild day" filters (only completed daily candles before each session are used).

**Costs.** 1 tick (0.25 pt) adverse slippage on every fill + $0.74/side commission+fees (assumed) = **$2.48 per round turn**. Stress column: OOS net with **+$2.50 more per trade**. Stops are checked before targets inside a bar; a stop-entry (vol breakout) whose candle also touches the stop counts as stopped.

**Verdict rule.** *held* = IS net >0, OOS net >0, OOS PF ≥1.2, still >0 with +$2.50/trade, and ≥8 OOS trades; *thin* = same but <8 OOS trades; *weak-OOS* = OOS >0 but fails PF/stress; *IS-fail* = OOS >0 but IS ≤0 (not selectable without hindsight).

## Results (net of costs)
| ID | Variation | IS n | IS win% | IS net $ | IS PF | IS DD $ | OOS n | OOS win% | OOS net $ | OOS PF | OOS DD $ | OOS net +$2.50/tr | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A01 | OR30 2R flat16 (batch-1 V16 ref) | 29 | 48 | -1 | 1 | 3,457 | 10 | 40 | 1,102 | 1.54 | 1,554 | 1,077 | IS-fail |
| A02 | OR30 time-only flat16 (V18 ref) | 29 | 48 | -842 | 0.87 | 3,457 | 10 | 40 | 2,236 | 2.09 | 1,554 | 2,211 | IS-fail |
| A03 | OR30 1.5R flat16 | 29 | 52 | 2,037 | 1.46 | 1,149 | 10 | 40 | 437 | 1.21 | 1,554 | 412 | held |
| A04 | OR30 3R flat16 | 29 | 48 | -842 | 0.87 | 3,457 | 10 | 40 | 1,928 | 1.94 | 1,554 | 1,903 | IS-fail |
| A05 | OR25 2R flat16 | 29 | 52 | 2,528 | 1.58 | 1,853 | 11 | 36 | 428 | 1.17 | 1,078 | 401 | weak-OOS |
| A06 | OR35 2R flat16 | 28 | 46 | 41 | 1.01 | 3,457 | 10 | 40 | 1,301 | 1.64 | 1,554 | 1,276 | held |
| A07 | OR45 2R flat16 | 25 | 48 | -742 | 0.86 | 2,422 | 8 | 50 | 2,763 | 3.76 | 514 | 2,743 | IS-fail |
| A08 | OR60 2R flat16 | 22 | 55 | 1,211 | 1.49 | 690 | 9 | 56 | 2,213 | 2.62 | 496 | 2,190 | held |
| A09 | OR30 2R entries<=11:00 | 27 | 44 | -1,198 | 0.81 | 3,457 | 10 | 40 | 1,102 | 1.54 | 1,554 | 1,077 | IS-fail |
| A10 | OR30 2R entries<=13:00 | 31 | 45 | -292 | 0.96 | 3,642 | 14 | 43 | 1,698 | 1.57 | 1,516 | 1,663 | IS-fail |
| A11 | OR30 2R stop=OR mid | 29 | 45 | 1,648 | 1.45 | 1,458 | 10 | 40 | 198 | 1.1 | 1,341 | 173 | weak-OOS |
| A12 | OR30 2R with 200d-SMA regime | 16 | 50 | -73 | 0.97 | 1,350 | 7 | 29 | 1,334 | 2.01 | 1,322 | 1,316 | IS-fail |
| A13 | OR30 2R skip wildest 20% | 17 | 53 | 1,290 | 1.6 | 910 | 0 | – | 0 | – | 0 | 0 | no-OOS-trades |
| A14 | OR30 time-only skip wildest 20% | 17 | 53 | 984 | 1.46 | 910 | 0 | – | 0 | – | 0 | 0 | no-OOS-trades |
| B01 | NY open breakout OR15 2R <=11:30 flat16 (control) | 33 | 36 | -105 | 0.98 | 2,092 | 13 | 38 | -883 | 0.79 | 1,610 | -916 | OOS-fail |
| B02 | Bull mode calm: OR15 long>200d skip wild 2R | 10 | 50 | 49 | 1.06 | 337 | 0 | – | 0 | – | 0 | 0 | no-OOS-trades |
| B03 | Crash mode: OR15 short<200d 2R | 3 | 67 | 635 | 2.76 | 361 | 5 | 40 | -434 | 0.74 | 1,034 | -446 | OOS-fail |
| B04 | Opening candle breakout tv-ocb | 23 | 35 | 3,923 | 2.85 | 764 | 13 | 8 | -2,138 | 0.21 | 2,138 | -2,171 | OOS-fail |
| B05 | Opening candle direction botlab-2 | 34 | 29 | 3,050 | 1.81 | 1,447 | 15 | 7 | -3,027 | 0.16 | 3,027 | -3,065 | OOS-fail |
| B06 | Vol breakout k0.6 stop0.5 flat16* | 18 | 61 | 3,492 | 3.51 | 746 | 6 | 33 | 466 | 1.31 | 1,196 | 451 | thin |
| B07 | Vol breakout k0.4 stop0.5 flat16* | 26 | 54 | 3,238 | 1.92 | 1,136 | 10 | 30 | -1,136 | 0.62 | 1,369 | -1,161 | OOS-fail |
| B08 | ORB retest tv-orb-retest | 11 | 18 | -1,257 | 0.26 | 1,257 | 5 | 20 | -760 | 0.25 | 760 | -772 | OOS-fail |
| B09 | Open-45min direction in 10:15 flat close* | 34 | 38 | -1,146 | 0.84 | 2,705 | 15 | 60 | 1,432 | 1.38 | 3,698 | 1,394 | IS-fail |
| B10 | Open +-0.5 daily ATR band, simplified* | 17 | 53 | 1,625 | 1.66 | 1,240 | 3 | 100 | 2,785 | inf | 0 | 2,777 | thin |

\* Rule text clipped in the artifact; the missing part was assumed: B06/B07 flat at 16:00, no target; B09 flat at close, no stop; B10 enters on the first 15-min close outside the band (the "5-min counter-move entry" is skipped), flat 15:55, no stop. A13/A14/B02 "wildest 20%" = prior-day 14-day ATR above the 80th percentile of the previous 250 days' values. Every OOS day was flagged wild (28 of 49 days overall), so those filters got **no OOS trades**.

## What held up / what didn't
- **Held (by the rule, all ≤10 OOS trades):** A08 OR60 2R (IS +$1,211 PF 1.49, OOS +$2,213 PF 2.62, DD $496; still +$664 OOS without its best day). A03 OR30 1.5R and A06 OR35 2R also pass, but each goes **negative without its single best OOS day** (−$735, −$461), and A06's IS is flat (+$41).
- **30-min OR neighborhood is unstable in-sample:** small changes (1.5R vs 2R vs 3R, OR25/30/35/45, cutoff 11:00/13:00) swing IS between −$1,198 and +$2,528, while OOS stays positive across all 12 that traded. The OOS gain comes from a few strong trend days in late Nov–Dec, not a stable parameter. Rank correlation of IS vs OOS net across all 24: −0.43 (batch 1: −0.47).
- **Recorded rules that failed OOS:** NY open breakout as recorded (B01, again −$883), Crash mode (B03), Opening candle breakout tv-ocb (B04, IS +$3,923 → OOS −$2,138, 1 win in 13), Opening candle direction botlab-2 (B05, 1 win in 15), Vol breakout k0.4 (B07), ORB retest (B08, loses both halves).
- **Thin:** Vol breakout k0.6 (B06, 6 OOS trades, negative without its best day). ATR band (B10, 3 OOS trades).
- **Regime filters:** the 200-day SMA filter (A12) halved trades without improving IS. The wild-day filter improved IS (A13 PF 1.60 vs 1.00) but could not be judged OOS.

## Next
1. Get longer history (the artifact's 5-year 1-min store / NinjaTrader export). 49 days cannot separate any of these from noise. Re-test A08 (OR60) and OR30 1.5R first.
2. Make the wild-day threshold adaptive (e.g. percentile of the last 60 days) so it can trade in the current high-volatility regime, then retest A13 and Bull mode calm (B02).
3. Drop: 5/15-min OR, tv-ocb, botlab-2, ORB retest, vol-break k0.4. Get the unclipped rule text for vol breakout, open-45min and ATR band before testing them again.
4. Use walk-forward (rolling IS/OOS) instead of one 15-day OOS window.

Files: `batch.py`, `results.csv`, `trades.csv` (per-trade, all variants), `run_output.txt`, `mnq_1d_raw.json`.
