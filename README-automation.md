# Research auto-PR automation (charlieaustin1107.github.io)

Prepared 11 Dec 2026 by Grok Bot. Nothing here has been pushed or merged.

## What it does
`.github/workflows/research-auto-pr.yml` runs on every push to a `research/**` branch. It:

1. **Checks the paths.** If the push, or the branch compared with `main`, changes any file outside `research/`, the job fails
   with a clear error and opens or updates nothing.
2. **Opens a pull request** from the branch into `main` if there isn't an open one yet, titled `Quint research: <date>`
   (the date comes from the branch name).
3. **Writes the description** with `.github/scripts/build-pr-body.sh`. It contains:
   - the "What changed and why it should help" section from `CHANGES.md` if one exists (`research/quint/CHANGES.md`,
     `research/CHANGES.md` or `CHANGES.md`), otherwise from the newest `research/quint/runs/*/README.md` touched by the push;
   - the list of files the branch changes compared with `main`;
   - the note "auto-opened, not merged; review before merging".
4. **Updates an existing PR** instead: it refreshes the description and adds a comment about the new commit
   (commit, files in the push, and that push's summary).
5. **Labels** the PR `research` and `auto`, creating the labels if they don't exist.

It never merges, never pushes, and has read-only access to the contents.

## Branch naming scheme
- One research branch per day: `research/quint-YYYY-MM-DD`, e.g. `research/quint-2026-12-11` (PR #2).
- Research sessions run 4 times each weekday (08:00, 12:00, 16:00, 20:00 UK) and write to
  `research/quint/runs/<YYYY-MM-DD>-<slot>/`. Later sessions on the same day add commits to that day's branch.
- The first push of the day opens the PR. Each later push updates it and adds a comment.
- Tip: end each session's `README.md` with a `## What changed and why it should help` section, so the PR description
  writes itself. If a day's summary should cover every session, keep a `research/quint/CHANGES.md`; it takes priority.

## One-time setup (Charlie)
1. Merge `.github/workflows/research-auto-pr.yml` and `.github/scripts/build-pr-body.sh` into `main`
   (for example through a small setup PR that you merge yourself).
2. In the repo: **Settings > Actions > General > Workflow permissions**. Choose **Read and write permissions**, then tick
   **Allow GitHub Actions to create and approve pull requests**, and save.
   (The workflow itself only asks for `contents: read` and `pull-requests: write`. The tick is needed because GitHub blocks
   Actions from opening PRs unless it is set.)
3. Nothing else. The next push to a `research/*` branch opens or updates its PR.

Note: a branch that was created before step 1 doesn't contain the workflow file. GitHub runs push-triggered workflows from
the pushed commit, so that branch only starts triggering once it has the workflow file, for example after `main` is merged
into it. Branches created from `main` after step 1 work straight away.

## Caveats
- A PR opened with the built-in `GITHUB_TOKEN` does not start other workflows (for example `pull_request` checks).
  If checks must run on these PRs, close and reopen the PR, or push again after changing something.
- The workflow runs from the pushed branch, so someone who can push a `research/*` branch could change the workflow on it.
  A branch ruleset on `research/**` that blocks changes to `.github/**` closes that gap. The description script itself is
  always taken from `main`.
- Only pushes to this repository count. Pushes to a fork don't trigger it.
- Merging always stays with Charlie.
