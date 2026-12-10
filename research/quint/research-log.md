# Quint research log (cumulative, paper/research only — MNQ, 1 contract)

Data for all batches so far: Yahoo `MNQ=F` 5m RTH, 49 sessions. IS 2026-10-01→11-17 (34 days), OOS 2026-11-18→12-09 (15 days). Costs $2.48/round turn (1 tick slippage per fill + $0.74/side assumed commission). Rules come from the Quint Mobile artifact (study.md). Some rule texts are clipped there, and those gaps are flagged as assumptions.

## 2026-12-10 batch 1: NY-open ORB grid (18 variants) — `report.md`
- OR 5/15/30 min × target 1R/2R/time × exit 12:00/16:00.
- 5-min and 15-min OR: **failed OOS** (all 12 lost OOS, −$15 to −$3,691).
- 30-min OR: all 6 ≥$0 OOS, but only 10 trades each.
- IS-vs-OOS rank correlation −0.47 (overfit signature).

## 2026-12-10 batch 2: 30-min OR neighborhood + recorded rules (24 variants) — `runs/2026-12-10/`
- **Held (thin, ≤10 OOS trades):**
  - OR60 2R: IS +$1,211 PF 1.49; OOS +$2,213 PF 2.62; DD $496. Still positive without its best day.
  - OR30 1.5R and OR35 2R also passed, but each turns negative without one OOS day.
- **Unstable:** the 30-min OR neighborhood. IS swings from −$1,198 to +$2,528 with small parameter changes, while OOS is positive in all 12 that traded. That points to the recent trend regime, not a robust parameter. Rank correlation −0.43.
- **Failed OOS (recorded rules):**
  - NY open breakout OR15 2R (−$883)
  - Crash mode
  - Opening candle breakout tv-ocb (IS +$3,923 → OOS −$2,138)
  - Opening candle direction botlab-2 (−$3,027)
  - Vol breakout k0.4
  - ORB retest (loses both halves)
- **Untestable OOS:** the wild-day filter (skip the top 20% daily ATR) flagged every OOS day, so Bull mode calm and the OR30 wild-skip variants got 0 OOS trades.
- **Next:**
  - Get longer history (5-yr 1-min).
  - Run walk-forward tests.
  - Use an adaptive wild-day threshold.
  - Get the unclipped rule text for vol breakout, open-45min and ATR band.
  - Drop 5/15-min ORB and the opening-candle families.
