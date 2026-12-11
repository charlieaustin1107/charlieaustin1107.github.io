# charlieaustin1107.github.io

Public showcase for Quint, plus a paper-research index. This is not the Quint application source.

AI contributions on this repo are authored as Grok Bot.

## Start here

Read in this order:

1. [CONFLICTS.md](CONFLICTS.md) if the task is to move code, change the nightly job, or edit a product. Several of those moves are off limits.
2. This page, for where things live.
3. [`data/mnq.json`](data/mnq.json) before any MNQ arithmetic.
4. [`decisions/README.md`](decisions/README.md), newest entry first.
5. The one strategy folder under [`strategies/`](strategies/README.md) that the task names.
6. [`research/README.md`](research/README.md) for the topic (breakouts, gaps, regime, risk, mindset, sources).

Do not preload every folder.

## Source of truth

| Thing | Source of truth | Not here |
|---|---|---|
| Showcase page | [`index.html`](index.html) and [`images/`](images/) | |
| Quint Control, Lab, Chart Wizard, Quint Brain, nightly, artifacts | `Quint-AI/Quint` on `main`, router in that repo's `CLAUDE.md` | Do not copy it into this repo |
| Quint Mobile and the nightly publish | `Quint-AI/Quint` branch `lab/nightly` | Never push that branch from this work |
| Paper tests scored 10-11 Dec 2026 | This branch's `strategies/`, `decisions/`, `research/` | Full CSVs stay on `research/quint-2026-12-11` |
| Candles | Not in git. Spec only in `data/` | `Quint-AI/Quint` `lab/data` (gitignored patterns apply) |

## This tree

| Path | What it is |
|---|---|
| `strategies/` | One folder per scored bot: rules, `params.json`, `results.json`, status, origin |
| `research/` | Findings by topic, and an index |
| `data/` | MNQ contract spec and cost settings. No market data |
| `decisions/` | Dated pass/fail log |
| `archive/` | Note that nothing on `main` was archived |
| `scripts/check-links.py` | Checks relative links and that the showcase images exist |

## Nightly and artifact paths (unchanged)

These were not retargeted. See [CONFLICTS.md](CONFLICTS.md).

- Nightly instructions: `Quint-AI/Quint` `lab/NIGHTLY.md`
- Nightly runner: `Quint-AI/Quint` `lab/run.js`
- Artifact index: `Quint-AI/Quint` `docs/artifacts/README.md`
- Quint Mobile build, on `lab/nightly` only: `quint-mobile/build.js`, record in `quint-mobile/published.js`

## Site

GitHub Pages serves [`index.html`](index.html). Research folders are listed in `_config.yml` `exclude`, so they are not published.
