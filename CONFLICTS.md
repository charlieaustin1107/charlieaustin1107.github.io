# Conflicts with CLAUDE.md (Quint-AI/Quint)

This branch is on `charlieaustin1107.github.io`. The Quint Claude build is not in this repository. It is `Quint-AI/Quint`, whose `CLAUDE.md` (restructured 9 Dec 2026) is the rulebook. This file records what that rulebook forbids, and what this branch therefore did not do.

## Not moved

| Asked for | Why it was not done |
|---|---|
| `git mv` the bot code, NinjaScript, nightly job and artifact build into `strategies/`, `research/`, `data/`, `decisions/` | Those files are not in this repo, so there is no history here to keep. Copying `Quint-AI/Quint` in would make a second master copy. `CLAUDE.md` says that repo is the master copy. |
| Point the nightly job and the artifact build at new paths | Nightly instructions are `Quint-AI/Quint` `lab/NIGHTLY.md`, run from branch `lab/nightly`. This task says never push `lab/nightly`. Quint Mobile is published from that branch. Changing its paths from here is not possible, and changing them there would retarget a live publish job. Paths are unchanged: `lab/NIGHTLY.md`, `lab/run.js`, `docs/artifacts/README.md`, and on `lab/nightly` only `quint-mobile/build.js` plus `quint-mobile/published.js`. |
| Edit `CLAUDE.md` so it routes to this layout | `CLAUDE.md` already is the router (one file per product, loaded only when that folder is touched). Replacing it would fight the 9 Dec restructure. It was not edited. |
| Move Quint Control, Chart Wizard or Quint Brain source | Build hold, owner 20 Nov 2026: no changes to Quint Control runtime or trading code, NinjaTrader, Guardian, OrderRouter, or to Chart Wizard or Quint Brain source, generated HTML or artifacts. Product boundaries also say those apps are not merged. |
| Commit candles, equity-curve PNGs, or the 5-year MNQ build | `CLAUDE.md` rule 6 and this task: no market data. No equity-curve PNG exists in this repo. `.gitignore` rejects candle and Databento files. |
| Publish research on GitHub Pages | This site is public. `CLAUDE.md` says not to commit anything about anyone's money into a public tree. `_config.yml` excludes `strategies/`, `research/`, `decisions/`, `data/`, `archive/` and this file from Pages. `index.html` is still the site. |

## What an AI should read instead

1. This file, then [README.md](README.md).
2. For a Quint product task, `Quint-AI/Quint` `CLAUDE.md`, then only the row it names.
3. For paper results scored in this GitHub user repo, the strategy folders and `decisions/` here, then the session files on `research/quint-2026-12-11` if the full tables are required.
