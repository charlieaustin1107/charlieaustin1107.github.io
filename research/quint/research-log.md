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

## 2026-12-11 batch: forward set, 2y hourly proxy, walk-forward — `runs/2026-12-11/`
### Data
- 5m MNQ=F refreshed (old file < 10-02 + new Yahoo 60d). IS 2026-10-01..11-17 (34d) / OOS 11-18..12-09 (15d) frozen. **FORWARD = 2026-12-10 only** (1 complete session). 12-11 excluded (session still open at run time ~14:59 NY).
- Long history: ^NDX 1h, 09:30-based, 493 sessions 2024-12-12..2026-12-10 (cash index, no rolls). OR60 = first hourly candle; signal = hourly close beyond OR (needs 10:30 candle, entry 11:30 open, i.e. a single chance/day, a coarser version of the 5m rule); stop = opposite OR side; stop checked BEFORE target in the same bar (conservative). Exit 16:00 (last candle close) or 12:30 open. NDX points treated 1:1 with MNQ points. OR30/OR35 cannot be mapped to hourly bars -> not tested long-run (15m data only 60d).

### Results
- Survivors, frozen split + forward (5m): OR60 2R IS +$1,211 PF1.49 | OOS +$2,213 PF2.62 (9 tr, ex-best +$664, DD $496) | FWD 12-10 +$845 (1 trade). OR30 1.5R: IS +$2,037 | OOS +$437 PF1.21, ex-best −$735 | FWD +$1,117. OR35 2R: IS +$41 PF1.01 (ex-best −$1,298) | OOS +$1,301, ex-best −$461 | FWD +$1,117. (IS/OOS numbers reproduce the 12-10 batch exactly after the refresh.)
- **Long history kills OR60** (NDX 1h, both sides, 2R, flat16, 210 trades): +$1,790, PF 1.08, DD $3,814, **ex-best day +$289**; year 1 +$1,856 PF1.21, year 2 −$66 PF1.00 (ex-best −$1,487). Quarters positive 6/9 with ±$1.4–2.9k swings (2026Q3 −$2,894, 2026Q4 +$2,497). Not a robust edge; the 5m "survival" is regime/luck.
- Neighborhood (hourly, 2y): 12:30 exit both sides +$1,051 PF1.09 (yr2 −$1,446); long-only is negative over 2y in every variant (−$1.2k to −$2.5k). 1.5/2/2.5R barely differ (targets rarely hit pre-close). 5m neighborhood (short): 12:00 exit improves IS (PF 3.0) but OOS only 8 trades; long-only 4 OOS trades — untestable.
- Adaptive wild-day filter (skip if prior ATR14% > rolling p70/80/90 of past 250d ATRs only): 5m -> still removes ALL OOS days (0 OOS trades; recent vol sits above its own past), so untestable again. Hourly 2y: filter does not help (p80 −$291 PF0.98; p70 −$1,016; p90 −$1,231).
- Walk-forward (hourly, pick best of 12 OR60 configs on trailing 4 quarters, trade next quarter, 5 windows, 134 trades): **−$2,410 PF0.80**, ex-best −$3,302. Fails.
- study.md hourly overnight drift after down day (rule complete; MNQ 1h, 02:00→03:00, 0.5% stop): 176 trades, −$141 PF0.98; yr1 −$597 PF0.78, yr2 +$455 PF1.13. Fails (no stable edge; costs eat it).

### Verdict
- OR60 2R: demote from "held" to **fragile/likely regime artifact**: positive 5m IS/OOS/forward but 2y hourly proxy ≈ flat after costs and walk-forward negative. Caveat: hourly proxy is coarser than 5m, so it's evidence, not proof.
- OR30 1.5R and OR35 2R: unchanged fragile (negative without best OOS day); forward = 1 day.
- New drops: hourly overnight drift, long-only OR60, adaptive-ATR wild filter as defined (useless / untestable).
### Next
- Need 5m/1m multi-year MNQ (paid data or ES/NQ 5m from other free source) to test OR30/35/60 properly; Yahoo 5m is 60d max.
- Accumulate forward days untouched; re-evaluate survivors at ≥20 forward days.
- Unclipped rule text for vol breakout / open-45 / ATR band still needed; idea-vid-orb-trend-retest-5m rule is clipped.
- Consider trend/volatility-regime conditioned tests with multi-year data instead of fixed-parameter ORBs.
