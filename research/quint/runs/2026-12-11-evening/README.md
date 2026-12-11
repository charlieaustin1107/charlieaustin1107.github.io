# Quint research session, 11 Dec 2026 evening (Grok Bot, paper only)

Started 21:06 UK. Research and paper testing only: nothing was traded, deployed, merged or pushed. The 5-year candles stay on the box and are never committed.

## Headline
- **Nothing passes the new promotion rule tonight, and none of this morning's 10 passes still passes.** The closest is the volatility breakout (k 0.5, stop 0.75, last entry 13:30): every check is green except the deflated Sharpe (0.90 against a 0.95 bar after 54 settings tried). Its worst drawdown is $3,731, so it also misses the $2,000 gate.
- **Best lead: the vol breakout traded only after an expansion day** (yesterday's range above its 20-day average). 2-year net +$14,864 over 112 trades, held-out 6 months +$6,326, **worst drawdown $1,678 on both the 2 years and the full 5 years (under the $2,000 gate)**, older 3 years +$5,292, Lucid 50K 76% pass / 0% fail. The 16,000-variant screen found the same cluster on its own. It is one of 47 bot-change trials and hasn't had its own neighbour grid, PBO or deflated Sharpe yet, so it is **a lead, not a pass**.
- Volume: 948 full-engine settings analysed (513 from this morning re-scored, 435 new), 47 bot-improvement runs, and **16,000 screened variants (14,607 distinct) in about 5 seconds on 8 cores**.

## Test rule (changed by Charlie at 21:12; used for every decision below)
- **Primary window:** 28 Nov 2024 to 27 Nov 2026. Settings are chosen on 28 Nov 2024 to 27 May 2026 (18 months). The held-out period is 28 May to 27 Nov 2026 (6 months). The walk-forward chooses on 6 months and tests on the next 3, six times, rolling.
- **Pass needs all of these:** 2-year net above 0 and still above 0 with 2-tick slippage; held-out 6 months above 0; at least 80 trades over 2 years and 20 in the held-out 6 months; still positive without the best day and without the best 1% of trades; median of neighbouring settings positive on the held-out 6 months and the 2 years; PBO under 50%; walk-forward above 0; **deflated Sharpe at least 0.95** given the number of settings tried in the family; older 3 years not negative (5-year sanity check).
- **Engine and costs:** Quint's own `botlab.runBot`, `lab/bots/intraday.js`, `lab/factory/*` and `volbreak.js`, copied unchanged from lab/nightly. Fills on the next candle, stop first, $0.50 a side plus 1 tick, flat by 15:59 New York. The data is the 1,771,660-bar build matching `lab/history/manifest.json`, 29 Nov 2021 to 27 Nov 2026.

## Results by strategy (primary window)
| Strategy | Run | Settings tried | Chosen setting (on the first 18 months) | 2y trades | 2y net | Held-out 6m (trades) | 2y worst DD | PBO | Walk-forward | Deflated Sharpe | Older 3y | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| or30-1.5r | morning | 18 | `rangeMin=30;cutoffMin=60;stop=range;targetR=1;side=both` | 328 | +4,696 | -2,006 (81) | $5,293 | 0.27 | -1538 | 0.419 | +10,336 | **DISCARD** held-out 6 months negative (-2,006 over 81); neighbours weak (median held-out -1,408, 2y +3,405); walk-forward (6m choose / 3m test) lost -1,538; deflated Sharpe 0.42 < 0.95 after 18 trials |
| or35-2r | morning | 18 | `rangeMin=35;cutoffMin=180;stop=range;targetR=1.5;side=both` | 459 | +591 | -398 (115) | $7,264 | 0.74 | -3987 | 0.301 | +5,076 | **DISCARD** held-out 6 months negative (-398 over 115); 2y negative without best day; 2y negative without best 1% of trades; neighbours weak (median held-out -160, 2y -136); PBO 74%; walk-forward (6m choose / 3m test) lost -3,987; deflated Sharpe 0.30 < 0.95 after 18 trials |
| or60-2r | morning | 18 | `rangeMin=60;cutoffMin=240;stop=range;targetR=2.5;side=both` | 443 | +7,679 | +2,415 (107) | $5,742 | 0.39 | 3150 | 0.741 | +9,281 | **DISCARD** deflated Sharpe 0.74 < 0.95 after 18 trials |
| turtle-1h | morning | 36 | `n=30;exitN=20;stopAtr=1.5;ma=200;atrN=14;side=long` | 115 | +3,192 | +671 (16) | $1,541 | 0.1 | 234 | 0.289 | +2,578 | **DISCARD** only 16 held-out trades; deflated Sharpe 0.29 < 0.95 after 36 trials |
| judas-swing | morning | 32 | `mode=sweep;win=30;targetR=3` | 150 | +1,520 | -1,630 (33) | $3,148 | 0.39 | -3454 | 0.187 | -749 | **DISCARD** held-out 6 months negative (-1,630 over 33); neighbours weak (median held-out -2,653, 2y -1,126); walk-forward (6m choose / 3m test) lost -3,454; deflated Sharpe 0.19 < 0.95 after 32 trials; older 3 years broken (-749) |
| app-ny-open-breakout | morning | 54 | `rangeMin=15;cutoffMin=90;stop=range;targetR=1.5;side=both` | 490 | +8,225 | -5,107 (122) | $8,512 | 0.77 | -320 | 0.545 | +9,209 | **DISCARD** held-out 6 months negative (-5,107 over 122); neighbours weak (median held-out -5,522, 2y +4,948); PBO 77%; walk-forward (6m choose / 3m test) lost -320; deflated Sharpe 0.55 < 0.95 after 54 trials |
| idea-vol-breakout-open | morning | 54 | `k=0.5;stopK=0.75;lastEntry=810;side=both;targetR=2` | 334 | +21,008 | +6,240 (84) | $3,564 | 0.04 | 9120 | 0.939 | +11,820 | **DISCARD** deflated Sharpe 0.94 < 0.95 after 54 trials |
| botlab-12 | morning | 24 | `lookbackDays=21;volatilityMultiplier=1.2;checkEvery=30` | 364 | +9,951 | +3,922 (93) | $2,122 | 0.31 | 1998 | 0.836 | +8,868 | **DISCARD** deflated Sharpe 0.84 < 0.95 after 24 trials |
| app-20-candle-breakout | morning | 54 | `n=15;stopAtr=1.5;targetR=3;side=both;maxTrades=2` | 537 | +7,338 | +5,274 (128) | $6,054 | 0.36 | 5726 | 0.352 | +12,642 | **DISCARD** 2y negative without best 1% of trades; deflated Sharpe 0.35 < 0.95 after 54 trials |
| idea-atr-band-trend-overlay-5m | morning | 60 | `k=0.3;atrN=20;overlay=false;closeMin=955` | 397 | +11,179 | +1,426 (99) | $4,623 | 0.44 | 4052 | 0.634 | +8,556 | **DISCARD** deflated Sharpe 0.63 < 0.95 after 60 trials |
| idea-open-45min-momentum-15m | morning | 60 | `stopAtr=2.5;targetR=1.5;atrN=20` | 492 | +12,132 | -1,237 (127) | $8,011 | 0.26 | 2552 | 0.544 | +12,253 | **DISCARD** held-out 6 months negative (-1,237 over 127); neighbours weak (median held-out -1,355, 2y +10,440); deflated Sharpe 0.54 < 0.95 after 60 trials |
| tv-orb-retest | morning | 60 | `stopShare=0.5;targetR=1.5;side=both` | 116 | +2,100 | -1,042 (26) | $1,542 | 0.91 | -782 | 0.606 | +1,668 | **DISCARD** held-out 6 months negative (-1,042 over 26); neighbours weak (median held-out -888, 2y +860); PBO 91%; walk-forward (6m choose / 3m test) lost -782; deflated Sharpe 0.61 < 0.95 after 60 trials |
| idea-vid-ema-9-21-cross-5m | morning | 1 | `stop=20;tgt=40` | 1582 | -2,945 | -1,059 (429) | $3,720 |  |  | 0.091 | -4,604 | **DISCARD** 2-year net negative (-2,945); held-out 6 months negative (-1,059 over 429); 2y negative without best day; 2y negative without best 1% of trades; no neighbour grid; deflated Sharpe 0.09 < 0.95 after 1 trials; older 3 years broken (-4,604) |
| idea-vid-gap-day-orb-5m | morning | 1 | `gapShare=0.3333333333333333;tpR=10` | 265 | +734 | -858 (83) | $3,825 |  |  | 0.56 | +7,239 | **DISCARD** held-out 6 months negative (-858 over 83); 2y negative without best day; 2y negative without best 1% of trades; no neighbour grid; deflated Sharpe 0.56 < 0.95 after 1 trials |
| idea-vid-rsi-reversal-5m | morning | 1 | `stop=20;tgt=40` | 1211 | -6,196 | -1,954 (311) | $6,319 |  |  | 0.001 | -10,137 | **DISCARD** 2-year net negative (-6,196); held-out 6 months negative (-1,954 over 311); 2y negative without best day; 2y negative without best 1% of trades; no neighbour grid; deflated Sharpe 0.00 < 0.95 after 1 trials; older 3 years broken (-10,137) |
| idea-vid-vwap-pullback-5m | morning | 1 | `dist=20;stop=5;maxTrades=3` | 1008 | -4,671 | -390 (266) | $6,058 |  |  | 0.051 | -3,048 | **DISCARD** 2-year net negative (-4,671); held-out 6 months negative (-390 over 266); 2y negative without best day; 2y negative without best 1% of trades; no neighbour grid; deflated Sharpe 0.05 < 0.95 after 1 trials; older 3 years broken (-3,048) |
| idea-vid-rumers-9ema-retest-5m | morning | 1 | `look=10` | 1988 | -633 | +236 (508) | $4,970 |  |  | 0.458 | -2,960 | **DISCARD** 2-year net negative (-633); 2y negative without best day; 2y negative without best 1% of trades; no neighbour grid; deflated Sharpe 0.46 < 0.95 after 1 trials; older 3 years broken (-2,960) |
| idea-vid-macd-cross-5m | morning | 1 | `stop=20;tgt=40` | 2590 | -13,384 | -6,934 (738) | $13,782 |  |  | 0.0 | -6,962 | **DISCARD** 2-year net negative (-13,384); held-out 6 months negative (-6,934 over 738); 2y negative without best day; 2y negative without best 1% of trades; no neighbour grid; deflated Sharpe 0.00 < 0.95 after 1 trials; older 3 years broken (-6,962) |
| idea-vid-ema-9-21-first-pullback-5m | morning | 1 | `x=1` | 585 | +281 | -1,176 (148) | $3,140 |  |  | 0.527 | -8,484 | **DISCARD** gone at 2 ticks slippage (-304); held-out 6 months negative (-1,176 over 148); 2y negative without best day; 2y negative without best 1% of trades; no neighbour grid; deflated Sharpe 0.53 < 0.95 after 1 trials; older 3 years broken (-8,484) |
| idea-vid-fvg-continuation-1m | morning | 1 | `stop=20;tgt=20` | 515 | -1,303 | -224 (132) | $1,731 |  |  | 0.077 | -524 | **DISCARD** 2-year net negative (-1,303); held-out 6 months negative (-224 over 132); 2y negative without best day; 2y negative without best 1% of trades; no neighbour grid; deflated Sharpe 0.08 < 0.95 after 1 trials; older 3 years broken (-524) |
| idea-vid-first-hour-direction-15m | morning | 8 | `at=45;stop=range` | 513 | +9,362 | -2,432 (132) | $9,734 | 0.73 | -4852 | 0.712 | +15,529 | **DISCARD** held-out 6 months negative (-2,432 over 132); 2y negative without best 1% of trades; PBO 73%; walk-forward (6m choose / 3m test) lost -4,852; deflated Sharpe 0.71 < 0.95 after 8 trials |
| idea-vid-trend-fvg-15m | morning | 9 | `disp=1.5;tpR=2` | 240 | +2,362 | +310 (42) | $2,476 | 0.24 | 1132 | 0.605 | +4,328 | **DISCARD** deflated Sharpe 0.60 < 0.95 after 9 trials |
| ddfix-vol-breakout | tonight | 96 | `k=0.5;stopK=0.75;lastEntry=810;trend=none;stopCap=none` | 334 | +20,094 | +5,736 (84) | $3,731 | 0.01 | 8675 | 0.004 | +11,784 | **DISCARD** deflated Sharpe 0.00 < 0.95 after 96 trials |
| ddfix-open45 | tonight | 54 | `stopAtr=2;targetR=2;atrN=20;trend=none;riskCap=none` | 492 | +12,872 | +799 (127) | $6,959 | 0.4 | -1851 | 0.742 | +14,476 | **DISCARD** walk-forward (6m choose / 3m test) lost -1,851; deflated Sharpe 0.74 < 0.95 after 54 trials |
| ddfix-20-candle | tonight | 48 | `n=20;stopAtr=1;targetR=4;side=both;maxTrades=2;trend=sma20;dayLoss=200` | 251 | +7,007 | +3,192 (54) | $2,372 | 0.7 | 2307 | 0.856 | +10,148 | **DISCARD** PBO 70%; deflated Sharpe 0.86 < 0.95 after 48 trials |
| ddfix-or60 | tonight | 36 | `rangeMin=45;cutoffMin=180;stop=mid;targetR=2;side=both;trend=sma20;riskCap=250` | 179 | +3,392 | +356 (27) | $1,900 | 0.49 | 512 | 0.462 | +5,724 | **DISCARD** deflated Sharpe 0.46 < 0.95 after 36 trials |
| tv-ocb | tonight | 24 | `minBody=0.5;tpR=5;side=both` | 425 | +7,006 | +375 (104) | $3,301 | 0.41 | -3530 | 0.708 | +1,982 | **DISCARD** walk-forward (6m choose / 3m test) lost -3,530; deflated Sharpe 0.71 < 0.95 after 24 trials |
| lab-ib | tonight | 8 | `ibMin=60;mode=fail;target=0.5;side=both` | 98 | +641 | +186 (25) | $695 | 0.96 | -4348 | 0.481 | +1,118 | **DISCARD** neighbours weak (median held-out -718, 2y -1,150); PBO 96%; walk-forward (6m choose / 3m test) lost -4,348; deflated Sharpe 0.48 < 0.95 after 8 trials |
| lab-overnight | tonight | 12 | `mode=sweep;targetR=2;cutoff=90;side=both` | 349 | +2,735 | -1,116 (91) | $3,196 | 0.33 | 602 | 0.226 | +857 | **DISCARD** held-out 6 months negative (-1,116 over 91); neighbours weak (median held-out -1,488, 2y +1,334); deflated Sharpe 0.23 < 0.95 after 12 trials |
| tv-tri-model | tonight | 9 | `model=A;side=both` | 97 | +1,080 | +424 (26) | $532 | 0.3 | 604 | 0.242 | +484 | **DISCARD** neighbours weak (median held-out -45, 2y +120); deflated Sharpe 0.24 < 0.95 after 9 trials |
| idea-bull-regime-orb-long | tonight | 18 | `n=200;rr=3;lastMin=745` | 289 | +2,270 | -4,658 (78) | $5,352 | 0.89 | -1319 | 0.589 | +3,625 | **DISCARD** held-out 6 months negative (-4,658 over 78); neighbours weak (median held-out -4,418, 2y +2,470); PBO 89%; walk-forward (6m choose / 3m test) lost -1,319; deflated Sharpe 0.59 < 0.95 after 18 trials |
| idea-bear-regime-orb-short | tonight | 18 | `n=100;rr=3;lastMin=745` | 75 | +9,478 | +3,327 (16) | $2,801 | 0.1 | 4260 | 0.933 | +1,249 | **DISCARD** only 75 trades in 2y; only 16 held-out trades; deflated Sharpe 0.93 < 0.95 after 18 trials |
| vid-jfx-sweep-ifvg-1m | tonight | 72 | `lv=pd;tf=1;tgt=3;win=120;bias=both` | 436 | +868 | -6,155 (113) | $7,772 | 0.91 | 1833 | 0.091 | +7,376 | **DISCARD** held-out 6 months negative (-6,155 over 113); 2y negative without best day; 2y negative without best 1% of trades; neighbours weak (median held-out -2,639, 2y +82); PBO 91%; deflated Sharpe 0.09 < 0.95 after 72 trials |
| vid-ce-0830-range-3m | tonight | 8 | `rng=pm;tf=3;trail=false` | 515 | +16,378 | +4,472 (132) | $2,596 | 0.71 | 606 | 0.963 | +11,734 | **DISCARD** PBO 71% |
| vid-on-level-or-retest-1m | tonight | 16 | `mode=retest;stop=mid;minR=1;cut=120` | 83 | -472 | -1,314 (21) | $1,596 | 0.71 | -2580 | 0.131 | -418 | **DISCARD** 2-year net negative (-472); held-out 6 months negative (-1,314 over 21); 2y negative without best day; 2y negative without best 1% of trades; neighbours weak (median held-out -1,069, 2y -730); PBO 71%; walk-forward (6m choose / 3m test) lost -2,580; deflated Sharpe 0.13 < 0.95 after 16 trials; older 3 years broken (-418) |
| vid-pd-sweep-5m | tonight | 8 | `trend=true;win=60;maxTrades=1` | 88 | -486 | -3,384 (25) | $4,100 | 0.66 | -4400 | 0.138 | -792 | **DISCARD** 2-year net negative (-486); held-out 6 months negative (-3,384 over 25); 2y negative without best day; 2y negative without best 1% of trades; neighbours weak (median held-out -2,982, 2y -586); PBO 66%; walk-forward (6m choose / 3m test) lost -4,400; deflated Sharpe 0.14 < 0.95 after 8 trials; older 3 years broken (-792) |
| vid-bb-ema-long-1m | tonight | 8 | `sd=2.5;stop=20;tgt=10` | 754 | -552 | -329 (169) | $944 | 0.14 | -1406 | 0.003 | -752 | **DISCARD** 2-year net negative (-552); held-out 6 months negative (-329 over 169); 2y negative without best day; 2y negative without best 1% of trades; neighbours weak (median held-out -454, 2y -1,072); walk-forward (6m choose / 3m test) lost -1,406; deflated Sharpe 0.00 < 0.95 after 8 trials; older 3 years broken (-752) |

### This morning's 10 passes under the new rule
| Strategy | This morning's setting | Now |
|---|---|---|
| or30-1.5r | `rangeMin=30;cutoffMin=120;stop=range;targetR=1.5;side=both` | DISCARD: held-out 6 months negative (-876 over 110); 2y negative without best 1% of trades; neighbours weak (median held-out -495, 2y +3,772); walk-forward (6m choose / 3m test) lost -1,538; deflated Sharpe 0.28 < 0.95 after 18 trials |
| or35-2r | `rangeMin=35;cutoffMin=120;stop=range;targetR=2;side=both` | DISCARD: 2y negative without best day; 2y negative without best 1% of trades; neighbours weak (median held-out +469, 2y -136); PBO 74%; walk-forward (6m choose / 3m test) lost -3,987; deflated Sharpe 0.31 < 0.95 after 18 trials |
| or60-2r | `rangeMin=60;cutoffMin=180;stop=range;targetR=2;side=both` | DISCARD: 2y negative without best 1% of trades; deflated Sharpe 0.64 < 0.95 after 18 trials |
| idea-vol-breakout-open | `k=0.5;stopK=0.75;lastEntry=810;side=both;targetR=none` | DISCARD: deflated Sharpe 0.90 < 0.95 after 54 trials |
| botlab-12 | `lookbackDays=14;volatilityMultiplier=0.8;checkEvery=30` | DISCARD: 2y negative without best 1% of trades; deflated Sharpe 0.50 < 0.95 after 24 trials |
| app-20-candle-breakout | `n=15;stopAtr=1.5;targetR=4;side=both;maxTrades=2` | DISCARD: 2y negative without best 1% of trades; deflated Sharpe 0.36 < 0.95 after 54 trials |
| idea-atr-band-trend-overlay-5m | `k=0.4;atrN=14;overlay=false;closeMin=955` | DISCARD: deflated Sharpe 0.55 < 0.95 after 60 trials |
| idea-open-45min-momentum-15m | `stopAtr=2;targetR=3;atrN=20` | DISCARD: deflated Sharpe 0.56 < 0.95 after 60 trials |
| idea-vid-first-hour-direction-15m | `at=60;stop=range` | DISCARD: 2y negative without best 1% of trades; PBO 73%; walk-forward (6m choose / 3m test) lost -4,852; deflated Sharpe 0.71 < 0.95 after 8 trials |
| idea-vid-trend-fvg-15m | `disp=1.5;tpR=3` | DISCARD: deflated Sharpe 0.58 < 0.95 after 9 trials |

## Equity-curve quality, decay and Lucid (candidates)
Ranked by net/drawdown x R² on the 2-year window. "Lucid" = `lab/lib/prop.js` chronological replay over the 2 years (pass/fail). "3/6/12m" = net over the last 3, 6 and 12 months. Rolling 6-month windows are in `candidates_quality.csv`.

| Strategy | Setting | 2y net | 2y worst DD | Under $2k | Net/DD | R² | Sharpe | Longest days without a new high | Share of months up | Lucid 2y pass/fail | 5y worst DD | 3/6/12m | Decay |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| idea-vol-breakout-open | `k=0.5;stopK=0.75;lastEntry=810;side=both;targetR=none` | +20,094 | $3,731 | no | 5.39 | 0.904 | 1.86 | 159 | 0.68 | 0.71/0.23 | $3,731 | 4756/5736/10494 | degrading |
| ddfix-vol-breakout | `k=0.5;stopK=0.75;lastEntry=810;trend=none;stopCap=none` | +20,094 | $3,731 | no | 5.39 | 0.904 | 1.86 | 159 | 0.68 | 0.71/0.23 | $3,731 | 4756/5736/10494 | degrading |
| ddfix-20-candle | `n=20;stopAtr=1.5;targetR=4;side=both;maxTrades=2;trend=sma50;dayLoss=500` | +7,661 | $2,009 | no | 3.81 | 0.57 | 1.2 | 248 | 0.64 | 0.81/0.04 | $2,034 | 5216/4292/7338 | ok |
| ddfix-or60 | `rangeMin=45;cutoffMin=180;stop=mid;targetR=2;side=both;trend=sma50;riskCap=250` | +3,128 | $1,694 | yes | 1.85 | 0.768 | 0.85 | 181 | 0.6 | 0.36/0 | $2,392 | 594/410/1699 | ok |
| idea-open-45min-momentum-15m | `stopAtr=2;targetR=3;atrN=20` | +12,950 | $7,294 | no | 1.78 | 0.794 | 1.03 | 136 | 0.6 | 0.61/0.3 | $7,294 | 1640/1880/4978 | degrading |
| ddfix-open45 | `stopAtr=2;targetR=2;atrN=20;trend=sma20;riskCap=none` | +10,626 | $4,846 | no | 2.19 | 0.425 | 1.32 | 247 | 0.56 | 0.43/0.55 | $4,846 | 4650/2054/5080 | degrading |
| idea-vid-first-hour-direction-15m | `at=60;stop=range` | +8,776 | $5,262 | no | 1.67 | 0.344 | 0.76 | 154 | 0.56 | 0.22/0.61 | $5,262 | 1546/2343/1784 | degrading |
| idea-atr-band-trend-overlay-5m | `k=0.4;atrN=14;overlay=false;closeMin=955` | +8,542 | $4,762 | no | 1.79 | 0.312 | 0.79 | 299 | 0.52 | 0.05/0.78 | $4,762 | 4587/3262/3251 | degrading |
| idea-vid-trend-fvg-15m | `disp=1.5;tpR=3` | +2,124 | $2,611 | no | 0.81 | 0.493 | 0.4 | 233 | 0.6 | 0.43/0.24 | $3,142 | -250/327/3098 | ok |
| or60-2r | `rangeMin=60;cutoffMin=180;stop=range;targetR=2;side=both` | +5,300 | $5,390 | no | 0.98 | 0.273 | 0.59 | 248 | 0.6 | 0.48/0.48 | $5,390 | 3969/2869/4324 | degrading |
| app-20-candle-breakout | `n=15;stopAtr=1.5;targetR=4;side=both;maxTrades=2` | +7,900 | $6,120 | no | 1.29 | 0.175 | 0.75 | 406 | 0.56 | 0.41/0.5 | $6,120 | 4790/6614/6462 | ok |
| or30-1.5r | `rangeMin=30;cutoffMin=120;stop=range;targetR=1.5;side=both` | +3,054 | $6,854 | no | 0.45 | 0.075 | 0.31 | 152 | 0.52 | 0.3/0.64 | $6,854 | 2626/-876/1848 | degrading |
| or35-2r | `rangeMin=35;cutoffMin=120;stop=range;targetR=2;side=both` | +742 | $7,189 | no | 0.1 | -0.093 | 0.07 | 312 | 0.56 | 0.18/0.74 | $7,510 | 3910/808/968 | degrading |
| botlab-12 | `lookbackDays=14;volatilityMultiplier=0.8;checkEvery=30` | +5,218 | $5,658 | no | 0.92 | -0.109 | 0.53 | 405 | 0.56 | 0.07/0.78 | $5,658 | 3950/4918/2455 | degrading |
| **Lead: vol breakout after expansion days** | `k=0.5;stopK=0.75;last=13:30;prior range > 20d avg` | +14,864 | $1,678 | **yes** | 8.86 | 0.86 | 1.79 | — | 0.64 | 0.76/0.00 | $1,678 | see csv | ok |

- **Decay flags** (`/workspace/quint-research/sessions/watchlist.csv`): degrading means the last 6 or 12 months were negative, the profit factor fell below 80% of its 5-year level, or the last 12 months' drawdown was bigger than in any earlier year. Retire-candidate means the last 6 and 12 months were both negative. Tonight, 10 of 14 candidates are degrading and none are retire-candidates. Most flags come from the drawdown test. The vol breakout's last-12-month drawdown of $3,731 is bigger than any earlier year's (max $3,075), even though its recent profit is strong (held-out +$5,736).
- **Replacements** (`replacements.csv`): for each degrading strategy I took the best setting in the same family on 28 May 2025 to 27 May 2026, the 12 months just before the held-out period. That way the held-out 6 months stay unseen. I then read each one on the held-out period and the 5 years. Five replacements held up: OR60 with a 2.5R target (held-out +$2,578), vol breakout with a 2R target (+$6,240), botlab-12 with lookback 21 / multiplier 1.2 / check every 60 (+$2,770, 2-year DD $2,458), ATR bands k0.3 closing 15:25 (+$2,973), and the vol breakout as it stands. Five were rejected because their held-out 6 months were negative: OR30, OR35, open-45, first-hour direction and the open-45 drawdown fix. None of them is a pass yet. They are candidates for the next session's full checks.

## Strand B: drawdown fixes and families not varied this morning
- **Getting under $2,000:** stop caps, trend filters and risk caps on the vol breakout, open-45, 20-candle and OR60 (234 settings) did not produce a pass. Two settings with the best net-per-drawdown came close. **20-candle breakout n20 / 1.5 ATR / 4R / SMA50 trend filter:** 2-year DD $2,009, Lucid 81% / 4%, but delaying entry by one candle keeps only 38% of the profit, so it fails integrity. **OR45 with a stop at mid-range, SMA50 trend filter and a $250 risk cap:** 2-year DD $1,694 under the gate and Lucid 36% / 0%, but only +$3,128 over 2 years.
- **Families not varied this morning:** tv-ocb (24 settings), lab-ib (8), lab-overnight (12), tv-tri-model (9), bull-regime ORB (18) and bear-regime ORB (18) were all discarded (reasons in the table). Bear-regime ORB has too few trades, with only 75 in 2 years. botlab-2 and botlab-7 are fixed bots with no settings to vary, so they were left for a coded variant.

## Strand A: videos
Twenty videos were processed tonight. 11 were newly transcribed: 5 YouTube with captions (all ok), 5 X with local speech-to-text (all downloaded; one was music with no speech) and 1 Instagram reel (the integrity reel). 8 earlier X and Instagram transcripts had their rules extracted for the first time, and Quint's existing transcript of DMPMl0VXqtg was used too. There were no blocks. No cookies or logins were used, and Instagram was public and logged out only. Five strategies were coded and backtested; every one was discarded:
- **JFX sweep + IFVG (1-minute, 72 settings):** held-out 6 months −$6,155. *Interpretation:* "HTF lows" = prior-day low and/or overnight low (all of them swept). The HTF FVG confluence and the daily bias weren't codeable from the video (chart only), so the bias was tested as both sides or the 20-day trend. The target is 2R, 3R or the day's opposite extreme.
- **cemarketsolutions 08:30-09:30 range model (8 settings):** 2-year +$16,378 and held-out +$4,472, but **PBO 71%**. Its claimed "59% a year compounded" was not reproduced on 1 MNQ. Worth a bigger neighbour grid.
- **rithvikrishna overnight-level + 5-minute OR retest (16 settings):** 2-year −$472.
- **Nullius previous-day sweep, New York part only (8 settings):** 2-year −$486. The London window wasn't coded because it falls outside the RTH engine.
- **TraderBrain BB/EMA long, 1-minute (8 settings):** 2-year −$552, which matches the video's warning about costs.
- **Not coded:** TTrades fractal (Algovibes concluded there's no edge), the Silver Bullet flip, the AA Global FX Silver Bullet and the 6-rule FVG all need a limit-order simulator. The FXTraderAnthony and Peak_Futures videos use proprietary indicators that only appear on the chart. The timNQ and PropFirmTrader videos are discretionary interviews. The emre_millions and omri_traysar videos show discretionary range and zone trades. bkquantdesk's 9/51 SMA rules are only in the post text, and the audio is music. quantpad is about method (pick filters walk-forward), which we already do.

## Backtest integrity check (from the jantje.algo reel)
| Check | Result | Evidence and effect |
|---|---|---|
| 1. A signal on a candle's close never fills at that candle's open | **PASS** | `runBot` queues orders as `pending` and fills them at the next candle's open. open-45 decides at 10:15 and fills at the 10:15-10:30 candle's open. regimeOrb fills at `db[s+1].o`. volBreak uses intrabar stop-entries at a level known before the open. One-candle-delay test: vol breakout keeps 95% of its 2-year profit, open-45 keeps 94%, OR45 fix keeps 94%, and the 20-candle fix keeps only **38% (fail)** |
| 2. Gap past a stop fills at the open | **PASS** | `runBot` exits at `min(open, stop) - slip`. volBreak entries fill at `max(open, level) + tick` and exits at `min(open, stop) - tick`. Targets fill at the better of the open and the target, which is correct for a resting limit |
| 3. Filters use only data known at entry | **PASS** | Trend filters use prior RTH closes. The expansion filter uses the prior day's range against the prior 20 days. Overnight and 08:30 levels are complete by 09:30. The hourly 200-SMA uses completed hours. regimeOrb uses daily rows dated before the session. Selection, ranking and replacements use only periods before the held-out 6 months |
| 4. Stop first when one candle hits both | **PASS** | `runBot` checks the stop before the target. volBreak and improve.js check the stop in the entry candle and then before the target |
| 5. Bad prints | **PASS with a caveat** | 152 one-minute bars on 102 days have a range more than 8x the 20-bar median. The biggest are FOMC 14:00 and 13:30 bars (for example 21 Sep 2022 and 18 Sep 2024): real news moves, not bad prints. No isolated one-bar spikes were found. Dropping every flagged day changes 2-year net by −20% for the vol breakout (3 of its 10 best days are FOMC days), +0.5% for open-45, and +17-20% for the two fixes. So the vol breakout leans partly on news days. That is a real effect, not a data error, but it fails the "within 10%" box on the checklist |
| 2-tick slippage | PASS | Vol breakout 2-year +$19,788 (from +$20,094). open-45 +$12,358. 20-candle fix +$7,415. OR45 fix +$2,940 |

### Promotion checklist (BACKTEST-INTEGRITY.md), best candidates
| Box | Vol breakout (base) | Vol breakout + expansion (lead) | open-45 | 20-candle SMA50 fix | OR45 fix |
|---|---|---|---|---|---|
| Next-bar fill and 1-bar delay keeps most of the edge | ✅ 95% | ✅ same fill code (delay not rerun) | ✅ 94% | ❌ 38% | ✅ 94% |
| Gap-through fills | ✅ | ✅ | ✅ | ✅ | ✅ |
| Filters use closed data only | ✅ | ✅ | ✅ | ✅ | ✅ |
| Stop first | ✅ | ✅ | ✅ | ✅ | ✅ |
| Within 10% after removing flagged bars | ❌ −20% (FOMC days) | not run | ✅ | ❌ +20% | ❌ +17% |
| Positive at 1 and 2 ticks | ✅ | ✅ (+$14,752) | ✅ | ✅ | ✅ |
| 2-year, held-out 6m and walk-forward positive | ✅ | ✅ / ✅ / not run | ❌ held-out (chosen setting) | ✅ / ✅ / ✅ | ✅ / ✅ / ✅ |
| Older 3 years not broken | ✅ | ✅ +$5,292 | ✅ | ✅ | ✅ |
| Neighbours, PBO < 50%, settings tried reported | ✅ (DSR 0.90 ❌) | ❌ not run | ❌ | ❌ PBO 70% | ❌ DSR 0.46 |
| Positive without the best day and the best 1% | ✅ | ✅ | ✅ | ✅ | ✅ |
| Not degrading (3/6/12m) | ❌ drawdown flag | ✅ ok | ❌ | ✅ | ✅ |
| Worst DD under $2,000; Lucid reported | ❌ $3,731; 71%/23% | ✅ $1,678; 76%/0% | ❌ $7,294; 61%/30% | ❌ $2,009; 81%/4% | ✅ $1,694; 36%/0% |

## Overfitting control
- Settings tried are reported for every family. The deflated Sharpe uses each family's trial count. Session-wide, 948 + 47 full-engine runs plus 14,607 distinct screened variants were tried, so any single winner here is heavily penalised.
- The screen is a warning in itself. Of its top 200 (chosen on the first 18 months), only 83 were positive on the held-out 6 months. That's 41.5%, the same as the 41% base rate across all 12,540 eligible variants. **On its own, ranking on the selection window didn't predict the held-out period.** The one cluster that held up across the screen, the bot-improvement test and the older 3 years is the vol breakout plus expansion filter.

## Two-stage tester (`/workspace/quint-research/pipeline/screen/`)
- **Stage one:** `features.js` precomputes per-day 5-minute RTH bars and day context once, in 3 seconds. `screen.js N seed` screens random combinations of 3 entry types (opening-range breakout, vol breakout, opening direction) x 8 filters x 3 stop types x 5 exits x 4 last-entry times x 3 time stops. It uses one trade a day under Quint's fill rules and is scored on the 2-year window. 8 processes ran 16,000 variants in about 5.3 seconds, roughly **180,000 variants a minute**.
- **Stage two:** `stage2.py` removes duplicate settings, takes the top 200 on the first 18 months, then requires held-out above 0, enough trades and older 3 years above 0. 76 survived, 39 of them with a 2-year DD under $2k (`screen_stage2.json`). The next step is to put survivors through the full engine, the neighbour grid, PBO, DSR and the checklist, which wasn't done tonight beyond the lead above.

## Throughput
- Full engine: 435 new settings in about 1 minute on 8 workers, roughly 400 a minute. Screen: about 180,000 a minute.
- Videos: 11 new transcriptions in about 40 minutes of wall time, competing for CPU with the backtests. The 5 X speech-to-text runs took 2.5 minutes. Extraction and coding took longer than transcription, so the rate was about 15-20 videos an hour, including 5 coded strategies.

## What changed and why it should help
- **Judged on the last 2 years, with the last 6 months kept unseen.** The market a bot will trade next looks more like 2025-26 than 2022. Strategies that only worked years ago (OR30, OR35, open-45's chosen setting, first-hour direction) now show up as failing.
- **A penalty for trying many settings (deflated Sharpe, PBO).** Trying 50 settings and keeping the best makes a winner look better than it is. This is why even the vol breakout doesn't pass yet.
- **Decay watch and same-family replacements.** Strategies whose recent months look worse than their history are flagged in watchlist.csv. Replacements are refit on the year just before the held-out months, so they adapt without peeking.
- **Ranking by curve quality, not profit.** Net/drawdown, R², Sharpe, flat stretches, share of months up and Lucid pass rate matter more for a prop account than total profit. This is what surfaced the expansion-day filter, which halves the drawdown with little profit given up.
- **Integrity checks on every candidate.** The one-candle-delay test caught the 20-candle fix, whose edge depends on exact timing.

## Not done or limits
- The lead (vol breakout + expansion) still needs its own neighbour grid, PBO, DSR, walk-forward and delay test. That's the first task for the next session.
- There is no limit-order simulator yet, so 4 video strategies wait for one. The London-session part of the previous-day sweep wasn't coded.
- The FOMC and payroll dates in improve.js are from memory and unverified. The data ends 27 Nov 2026.
