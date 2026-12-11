# Quint research session, 11 Dec 2026 (first extended session, Grok Bot)

Paper research only. Nothing was traded, deployed, merged or pushed. The 5-year candles stay on the box and are never committed.

## Data and engine
- **Data:** Quint's own `lab/history/build.js` functions (`buildMnq`, MNQ part only; the ES files weren't needed) run on the 7 SHA-verified source files. The result is **1,771,660 one-minute bars, SHA-256 `e86bc8ef…76c2`, identical to `lab/history/manifest.json`**, covering 29 Nov 2021 to 27 Nov 2026. The 5m, 15m and 1h candles were built with `lab/lib/history.js` `frames()` (without the nightly-saved TradingView candles, so the data ends 27 Nov 2026).
- **Engine:** `quint-control/botlab/botlab.js` `runBot`, `lab/bots/intraday.js`, `lab/factory/volbreak.js`, `families.js` makers, and `quint-control/proof/noise_momentum.js`, all copied unchanged from `lab/nightly` (sizes match the tree). Fills are on the next candle, the stop counts first when stop and target hit the same candle, costs are $0.50 a side plus 1 tick on 1 MNQ, and every trade is flat by 15:59 New York. The sanity check reproduces `HISTORY.md`: ATR bands +$19,388 (exact), NY open breakout +$18,180 vs +$17,119, vol breakout +$17,893 vs +$17,223, open-45 +$20,314 vs +$20,152. The small gaps come from HISTORY.md's extra nightly candles.
- **Held-out year:** sessions from **28 Nov 2025 to 27 Nov 2026**. For grids, the variation was **chosen on pre-holdout net profit only** (needing at least 80 pre-holdout trades), then read on the held-out year.
- **Yearly walk-forward:** 5 segments of 12 months each, starting 28 Nov. For years 2 to 5, the setting with the best cumulative result in the earlier years is picked and its next-year result is recorded. `wf` is the sum of those 4 out-of-sample years.
- **Multiple testing:** neighbours are settings one step away on one parameter, and their median held-out and 5-year results must be positive. PBO uses Quint's own method (8 blocks, 70 splits) and must be 50% or lower. The table also gives the share of the grid that was positive on the held-out year.
- **Session pass bar (fixed before results):** 5-year net above 0 and still above 0 with an extra $2.50 a trade; held-out year above 0; at least 100 trades; still positive without the best day; at least 3 of 5 years positive; neighbours positive; PBO 50% or lower; walk-forward above 0.
- **Lucid 50K** = `lab/lib/prop.js` `chronological()` pass / fail, replaying an evaluation from every start date.

## Results (513 variations and settings in total)
| Strategy | Strand | Variations | Selected setting | Trades | 5-yr net | Held-out yr (trades) | Without best day | Max DD | Years 1–5 | Grid +ve held-out | PBO | Walk-forward | Lucid 50K pass/fail | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| or30-1.5r | retest | 18 | `rangeMin=30, cutoffMin=120, stop=range, targetR=1.5, side=both` | 1154 | +$10,034 | +$1,848 (224) | +$8,862 | +$6,854 | 3503 / 1172 / 2306 / 1207 / 1848 | 8/18 | 0.01 | +$8,933 | 50% / 47% | **PASS**  |
| or35-2r | retest | 18 | `rangeMin=35, cutoffMin=120, stop=range, targetR=2, side=both` | 1097 | +$9,228 | +$968 (214) | +$7,466 | +$7,510 | 5109 / 3314 / 62 / -226 / 968 | 9/18 | 0.1 | +$3,532 | 47% / 50% | **PASS**  |
| or60-2r | retest | 18 | `rangeMin=60, cutoffMin=180, stop=range, targetR=2, side=both` | 1034 | +$13,711 | +$4,324 (197) | +$12,141 | +$5,390 | 5338 / 1486 / 1587 / 976 / 4324 | 18/18 | 0.24 | +$8,693 | 36% / 62% | **PASS**  |
| turtle-1h | retest | 36 | `n=20, exitN=20, stopAtr=2, ma=200, atrN=14, side=both` | 478 | -$2,756 | -$2,226 (106) | -$4,591 | +$10,461 | 1688 / 1130 / 2160 / -5509 / -2226 | 22/36 | 0.54 | -$327 |  | **DISCARD** loses over 5 years (-2,756); held-out year negative (-2,226 over 106); negative without its best day; neighbours weak (median held-out -1,315, 5-yr +418); PBO 54%; yearly walk-forward of the best-so-far setting lost -327 |
| judas-swing | retest | 32 | `mode=cisd, win=15, targetR=2` | 108 | +$29 | -$736 (16) | -$478 | +$2,016 | -564 / 694 / 497 / 138 / -736 | 7/32 | 0.86 | -$1,766 |  | **DISCARD** gone with +$2.50/trade extra costs (-241); held-out year negative (-736 over 16); negative without its best day; neighbours weak (median held-out -702, 5-yr -513); PBO 86%; yearly walk-forward of the best-so-far setting lost -1,766 |
| app-ny-open-breakout | variation | 54 | `rangeMin=15, cutoffMin=180, stop=range, targetR=2, side=both` | 1275 | +$17,962 | -$3,038 (255) | +$16,178 | +$9,147 | 5804 / 3871 / 3334 / 7991 / -3038 | 17/54 | 0.27 | +$10,163 |  | **DISCARD** held-out year negative (-3,038 over 255); neighbours weak (median held-out -1,890, 5-yr +16,700) |
| idea-vol-breakout-open | variation | 54 | `k=0.5, stopK=0.75, lastEntry=810, side=both, targetR=none` | 814 | +$31,878 | +$10,494 (172) | +$29,137 | +$3,731 | 6578 / 3945 / 1262 / 9600 / 10494 | 54/54 | 0.06 | +$17,565 | 70% / 28% | **PASS**  |
| botlab-12 | variation | 24 | `lookbackDays=14, volatilityMultiplier=0.8, checkEvery=30` | 1303 | +$21,856 | +$2,455 (252) | +$18,834 | +$5,658 | 7472 / 5819 / 3348 / 2763 / 2455 | 23/24 | 0.37 | +$12,539 | 62% / 32% | **PASS**  |
| app-20-candle-breakout | variation | 54 | `n=15, stopAtr=1.5, targetR=4, side=both, maxTrades=2` | 1352 | +$21,171 | +$6,462 (250) | +$17,441 | +$6,120 | 7846 / 836 / 4590 / 1437 / 6462 | 42/54 | 0.19 | +$12,393 | 46% / 50% | **PASS**  |
| idea-atr-band-trend-overlay-5m | variation | 60 | `k=0.4, atrN=14, overlay=false, closeMin=955` | 810 | +$22,335 | +$3,251 (152) | +$18,858 | +$4,762 | 7472 / 3604 / 2716 / 5292 / 3251 | 57/60 | 0.43 | +$11,011 | 58% / 36% | **PASS**  |
| idea-open-45min-momentum-15m | variation | 60 | `stopAtr=2, targetR=3, atrN=20` | 1240 | +$28,582 | +$4,978 (248) | +$25,316 | +$7,294 | 7080 / 3879 / 4672 / 7972 / 4978 | 47/60 | 0.01 | +$21,501 | 81% / 16% | **PASS**  |
| tv-orb-retest | variation | 60 | `stopShare=1, targetR=1.25, side=both` | 278 | +$4,666 | +$1,063 (59) | +$4,088 | +$2,750 | 726 / 1640 / 1543 / -308 / 1063 | 49/60 | 0.66 | +$2,231 |  | **DISCARD** PBO 66% |
| idea-vid-ema-9-21-cross-5m | video | 1 | `stop=20, tgt=40` | 3825 | -$7,550 | -$2,630 (817) | -$7,862 | +$8,376 | -1793 / -162 / -2649 / -316 / -2630 | 0/1 |  |  |  | **DISCARD** loses over 5 years (-7,550); held-out year negative (-2,630 over 817); negative without its best day; only 0/5 years positive |
| idea-vid-gap-day-orb-5m | video | 1 | `gapShare=0.3333333333333333, tpR=10` | 586 | +$7,972 | -$779 (142) | +$5,814 | +$3,825 | 2402 / 1332 / 3506 / 1512 / -779 | 0/1 |  |  |  | **DISCARD** held-out year negative (-779 over 142) |
| idea-vid-rsi-reversal-5m | video | 1 | `stop=20, tgt=40` | 3006 | -$16,333 | -$3,106 (611) | -$16,572 | +$16,333 | -6148 / -1566 / -2422 / -3090 / -3106 | 0/1 |  |  |  | **DISCARD** loses over 5 years (-16,333); held-out year negative (-3,106 over 611); negative without its best day; only 0/5 years positive |
| idea-vid-vwap-pullback-5m | video | 1 | `dist=20, stop=5, maxTrades=3` | 2378 | -$7,719 | -$2,326 (530) | -$8,466 | +$9,304 | -72 / -1965 / -1011 / -2344 / -2326 | 0/1 |  |  |  | **DISCARD** loses over 5 years (-7,719); held-out year negative (-2,326 over 530); negative without its best day; only 0/5 years positive |
| idea-vid-rumers-9ema-retest-5m | video | 1 | `look=10` | 4995 | -$3,594 | +$2,682 (993) | -$5,405 | +$10,868 | 852 / -4742 / 929 / -3315 / 2682 | 1/1 |  |  |  | **DISCARD** loses over 5 years (-3,594); negative without its best day |
| idea-vid-macd-cross-5m | video | 1 | `stop=20, tgt=40` | 6326 | -$20,346 | -$8,226 (1337) | -$20,738 | +$20,346 | -4990 / -1704 / -268 / -5158 / -8226 | 0/1 |  |  |  | **DISCARD** loses over 5 years (-20,346); held-out year negative (-8,226 over 1337); negative without its best day; only 0/5 years positive |
| idea-vid-ema-9-21-first-pullback-5m | video | 1 | `x=1` | 1429 | -$8,202 | +$1,009 (297) | -$8,854 | +$10,990 | -4159 / -2016 / -2309 / -728 / 1009 | 1/1 |  |  |  | **DISCARD** loses over 5 years (-8,202); negative without its best day; only 1/5 years positive |
| idea-vid-fvg-continuation-1m | video | 1 | `stop=20, tgt=20` | 1290 | -$1,827 | -$349 (258) | -$1,868 | +$2,258 | -824 / 190 / 110 / -954 / -349 | 0/1 |  |  |  | **DISCARD** loses over 5 years (-1,827); held-out year negative (-349 over 258); negative without its best day; only 2/5 years positive |
| idea-vid-first-hour-direction-15m | video | 8 | `at=60, stop=range` | 1288 | +$28,266 | +$1,784 (257) | +$24,506 | +$5,262 | 9242 / 5408 / 4840 / 6992 / 1784 | 7/8 | 0.43 | +$16,248 | 65% / 28% | **PASS**  |
| idea-vid-trend-fvg-15m | video | 9 | `disp=1.5, tpR=3` | 584 | +$5,144 | +$3,098 (101) | +$4,156 | +$3,142 | 861 / 2998 / -839 / -974 / 3098 | 9/9 | 0.17 | +$5,281 | 46% / 41% | **PASS**  |

## Read this before trusting any PASS
1. **None of the passes clear Quint's own factory survivor gate** (`lab/factory/engine.js` RULE: worst drawdown under $2,000 on 1 MNQ, PBO 30% or lower). The best drawdown among the passes is $3,142, and most are $4,000 to $7,500. So these are **research candidates, not Approved**, and none should become a live bot without Charlie's review and a paper-forward test.
2. **The passes are mostly one idea.** OR30, OR35, OR60, open-45 momentum, first-hour direction, vol breakout and the ATR bands are all "go with the New York morning move" trades, so they're highly correlated. Treat them as one edge, not ten.
3. **OR35 2R is the weakest pass.** Years 3 and 4 were roughly flat (+$62 and −$226), only 9 of 18 neighbours were positive on the held-out year, and its walk-forward was +$3,532. OR30 1.5R had 8 of 18 neighbours positive on the held-out year.
4. **Trend FVG 15m (long only) only just passes:** 3 of 5 years positive, about 584 trades, and being long only in a market that rose overall flatters it. Its neighbour grid (9 settings) was added after the first single-setting pass.
5. **Best for prop-style use:** the volatility breakout variation `k 0.5, stopK 0.75, lastEntry 13:30, no target` made +$31,878 over 814 trades and **+$10,494 over 172 held-out trades**. All 54 of 54 grid settings were positive on the held-out year, PBO was 6%, the walk-forward made +$17,565, max drawdown was $3,731 and Lucid passed 70% / failed 28%. The open-45 variation `stopAtr 2, 3R, ATR 20` made **+$4,978 over 248 held-out trades**, with PBO 1%, walk-forward +$21,501 and Lucid 81% / 15%, but its drawdown was $7,294.
6. The NY open breakout's registered settings lost money on the held-out year (−$2,654), as did its best tuned variation (−$3,038). That's a warning for the app's Best 17.

## Discards (one line each)
- **turtle-1h**: loses over 5 years (-2,756); held-out year negative (-2,226 over 106); negative without its best day; neighbours weak (median held-out -1,315, 5-yr +418); PBO 54%; yearly walk-forward of the best-so-far setting lost -327
- **judas-swing**: gone with +$2.50/trade extra costs (-241); held-out year negative (-736 over 16); negative without its best day; neighbours weak (median held-out -702, 5-yr -513); PBO 86%; yearly walk-forward of the best-so-far setting lost -1,766
- **app-ny-open-breakout**: held-out year negative (-3,038 over 255); neighbours weak (median held-out -1,890, 5-yr +16,700)
- **tv-orb-retest**: PBO 66%
- **idea-vid-ema-9-21-cross-5m**: loses over 5 years (-7,550); held-out year negative (-2,630 over 817); negative without its best day; only 0/5 years positive
- **idea-vid-gap-day-orb-5m**: held-out year negative (-779 over 142)
- **idea-vid-rsi-reversal-5m**: loses over 5 years (-16,333); held-out year negative (-3,106 over 611); negative without its best day; only 0/5 years positive
- **idea-vid-vwap-pullback-5m**: loses over 5 years (-7,719); held-out year negative (-2,326 over 530); negative without its best day; only 0/5 years positive
- **idea-vid-rumers-9ema-retest-5m**: loses over 5 years (-3,594); negative without its best day
- **idea-vid-macd-cross-5m**: loses over 5 years (-20,346); held-out year negative (-8,226 over 1337); negative without its best day; only 0/5 years positive
- **idea-vid-ema-9-21-first-pullback-5m**: loses over 5 years (-8,202); negative without its best day; only 1/5 years positive
- **idea-vid-fvg-continuation-1m**: loses over 5 years (-1,827); held-out year negative (-349 over 258); negative without its best day; only 2/5 years positive

## Rules used for the new codings (pre-registered in `code/strategies.js`)
- **OR30/35/60:** the factory's `orb` maker with rangeMin 30/35/60, entry cut-off 11:30 (OR30 and OR35) or 12:30 (OR60), stop at the other side of the range, target 1.5R/2R/2R, both sides, 1 trade a day. Neighbours: cut-off ±60 minutes, stop at range or mid, target ±0.5R.
- **Turtle (Algovibes):** hourly candles from New York hours (09:30–15:30), a close above the 20-candle high and the 200-candle SMA (mirror for shorts), stop 2 ATR(14), exit on a close through the 20-candle opposite channel. Because the engine is intraday it's flat at 15:59, **unlike the video's overnight hold**.
- **Judas Swing (mechanical v0):** in the first `win` minutes, price trades through one end of the 09:30 5-minute candle and then closes beyond its other end (cisd), or sweeps yesterday's high or low and closes back inside (sweep). The stop is beyond the day's extreme, with a fixed R target. The HTF FVG, the daily bias and the draw on liquidity are judgement calls and weren't coded.
- **Video strand:** the stated rules as given in VIDEOS.md / the registry lines. The assumptions were: ATR/indicator state carries across RTH sessions only; the VWAP pullback stop is 5 points through the VWAP (the video says "a few points"); the gap-day filter is a gap of at least a third of the 14-day average RTH range; FishieNQ's −8R monthly stop wasn't coded.

## Not done or limits
- The video strand had 10 strategies, tested only on their stated rules (plus neighbour grids for the 2 that cleared the first checks). Captionless video transcription isn't part of this report.
- The Silver Bullet limit-at-gap-edge version (AA Global FX) still needs a limit-entry bot; it wasn't retested.
- The data ends 27 Nov 2026 (the nightly TradingView candles weren't merged).
