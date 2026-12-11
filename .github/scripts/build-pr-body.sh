#!/usr/bin/env bash
# build-pr-body.sh: build the "what changed and why" summary for an auto-opened research PR (or fallback issue).
#
# Usage:
#   build-pr-body.sh body    --out FILE   # full PR/issue body (summary + changed files vs base + note)
#   build-pr-body.sh comment --out FILE   # short comment about the newest commit on the branch
#
# Reads everything from the checked-out git repo (run from the repo root) and from environment variables:
#   BRANCH        research branch name, e.g. research/quint-2026-12-11        (required)
#   BASE          base branch, default "main"
#   REPO          owner/name, default $GITHUB_REPOSITORY
#   BEFORE        commit before the push ($GITHUB before); all-zero or empty = new branch
#   AFTER         pushed commit, default HEAD
#   MODE          pr (default) or issue: issue adds a compare link and says it is an issue, not a PR
#   RUNS_GLOB     where session READMEs live, default "research/quint/runs/*/README.md"
#   CHANGES_PATHS space-separated CHANGES.md candidates, default "research/quint/CHANGES.md research/CHANGES.md CHANGES.md"
#   PUSHED_BY     who pushed (github.actor), optional
#
# The summary is the "What changed and why it should help" section of CHANGES.md if one exists on the branch,
# otherwise of the newest <RUNS_GLOB> README touched by this push (fallback: newest on the branch vs base).
# If that heading is missing, the file's opening text is used instead and the body says so.
# This script only reads git and writes FILE. It never pushes, merges or calls the network.

set -euo pipefail

KIND="${1:-body}"; shift || true
OUT=""
while [ $# -gt 0 ]; do
  case "$1" in
    --out) OUT="$2"; shift 2 ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done
[ -n "$OUT" ] || { echo "usage: $0 body|comment --out FILE" >&2; exit 2; }

BRANCH="${BRANCH:?BRANCH is required}"
BASE="${BASE:-main}"
REPO="${REPO:-${GITHUB_REPOSITORY:-}}"
AFTER="${AFTER:-HEAD}"
BEFORE="${BEFORE:-}"
MODE="${MODE:-pr}"
RUNS_GLOB="${RUNS_GLOB:-research/quint/runs/*/README.md}"
CHANGES_PATHS="${CHANGES_PATHS:-research/quint/CHANGES.md research/CHANGES.md CHANGES.md}"
PUSHED_BY="${PUSHED_BY:-}"
HEADING_RE='what changed and why'
NOTE='auto-opened, not merged; review before merging'
ZERO='0000000000000000000000000000000000000000'

AFTER="$(git rev-parse --verify "${AFTER}^{commit}")"
SHORT="$(git rev-parse --short "$AFTER")"

# Base ref: prefer the remote-tracking branch.
if git rev-parse --verify -q "refs/remotes/origin/${BASE}" >/dev/null; then
  BASEREF="refs/remotes/origin/${BASE}"
elif git rev-parse --verify -q "refs/heads/${BASE}" >/dev/null; then
  BASEREF="refs/heads/${BASE}"
else
  echo "build-pr-body: base branch '${BASE}' not found locally" >&2; exit 1
fi
MERGE_BASE="$(git merge-base "$BASEREF" "$AFTER" || true)"

# Files changed by this push.
if [ -n "$BEFORE" ] && [ "$BEFORE" != "$ZERO" ] && git rev-parse --verify -q "${BEFORE}^{commit}" >/dev/null; then
  PUSH_FROM="$BEFORE"
else
  PUSH_FROM="${MERGE_BASE:-$AFTER}"   # new branch: everything it adds on top of the base
fi
push_files()   { git diff --name-status --no-renames "$PUSH_FROM" "$AFTER"; }
branch_files() { if [ -n "$MERGE_BASE" ]; then git diff --name-status --no-renames "$MERGE_BASE" "$AFTER"; else git diff --name-status --no-renames --root "$AFTER"; fi; }

# Print the section under the first heading matching HEADING_RE (case-insensitive), up to the next heading
# of the same or higher level. Exit 1 if there is no such heading.
extract_section() {
  awk -v re="$HEADING_RE" '
    function level(line,   n) { n = 0; while (substr(line, n + 1, 1) == "#") n++; return n }
    {
      is_head = ($0 ~ /^#{1,6}[[:space:]]/)
      if (!inside) {
        if (is_head && tolower($0) ~ re) { inside = 1; lvl = level($0); next }
        next
      }
      if (is_head && level($0) <= lvl) exit
      print
    }
    END { if (!inside) exit 1 }
  ' "$1" | sed -e '/./,$!d' | awk 'BEGIN{n=0} {lines[NR]=$0} END{last=NR; while (last>0 && lines[last] ~ /^[[:space:]]*$/) last--; for (i=1;i<=last;i++) print lines[i]}'
}

# Opening text of a file: from the top to the second heading (skipping the title), capped at 40 lines.
opening_text() {
  awk 'NR>1 && /^#{1,6}[[:space:]]/ {h++} h>=2 {exit} {print}' "$1" | head -n 40 | sed -e '/./,$!d'
}

newest_by_commit() {  # stdin: paths -> path whose last commit is newest
  local p best="" best_t=-1 t
  while IFS= read -r p; do
    [ -n "$p" ] || continue
    git cat-file -e "${AFTER}:${p}" 2>/dev/null || continue
    t="$(git log -1 --format=%ct "$AFTER" -- "$p")"
    [ -n "$t" ] || t=0
    if [ "$t" -gt "$best_t" ] || { [ "$t" -eq "$best_t" ] && [[ "$p" > "$best" ]]; }; then best="$p"; best_t="$t"; fi
  done
  printf '%s' "$best"
}

pick_source() {
  local c readmes
  for c in $CHANGES_PATHS; do
    if git cat-file -e "${AFTER}:${c}" 2>/dev/null; then printf '%s' "$c"; return; fi
  done
  readmes="$(push_files | awk '$1 != "D" {print $2}' | grep -E "^${RUNS_GLOB//\*/[^/]*}$" || true)"
  if [ -z "$readmes" ]; then
    readmes="$(branch_files | awk '$1 != "D" {print $2}' | grep -E "^${RUNS_GLOB//\*/[^/]*}$" || true)"
  fi
  printf '%s\n' "$readmes" | newest_by_commit
}

summary_markdown() {
  local src tmp
  src="$(pick_source)"
  if [ -z "$src" ]; then
    echo "_No CHANGES.md and no \`${RUNS_GLOB}\` found on this branch, so there is no summary yet._"
    return
  fi
  tmp="$(mktemp)"; git show "${AFTER}:${src}" > "$tmp"
  if extract_section "$tmp" > "${tmp}.sec" && [ -s "${tmp}.sec" ]; then
    echo "_From the \"What changed and why\" section of \`${src}\`._"
    echo
    cat "${tmp}.sec"
  else
    echo "_Note: \`${src}\` has no \"What changed and why it should help\" section (and no CHANGES.md was found), so its opening text is shown instead._"
    echo
    opening_text "$tmp"
  fi
  rm -f "$tmp" "${tmp}.sec"
}

file_list() {  # stdin: name-status lines
  local n=0 st p
  while IFS=$'\t' read -r st p || [ -n "$st" ]; do
    [ -n "$p" ] || continue
    n=$((n+1))
    if [ "$n" -le 200 ]; then
      case "$st" in
        A) echo "- \`${p}\` (added)" ;;
        D) echo "- \`${p}\` (deleted)" ;;
        M) echo "- \`${p}\` (modified)" ;;
        *) echo "- \`${p}\` (${st})" ;;
      esac
    fi
  done
  [ "$n" -gt 200 ] && echo "- ... and $((n-200)) more"
  [ "$n" -eq 0 ] && echo "- (none)"
  return 0
}

status_word() { case "$1" in A) echo added;; D) echo deleted;; M) echo modified;; *) echo "$1";; esac; }

if [ "$KIND" = "body" ]; then
  {
    if [ "$MODE" = "issue" ]; then
      echo "> **Research branch ready for review.** Pull requests are disabled on this repo, so this issue stands in for a PR."
      echo "> Branch \`${BRANCH}\`, compared with \`${BASE}\`: [compare ${BASE}...${BRANCH}](https://github.com/${REPO}/compare/${BASE}...${BRANCH})"
      echo
    fi
    echo "Branch \`${BRANCH}\` -> \`${BASE}\`. Latest commit: \`${SHORT}\`."
    echo
    echo "## What changed and why it should help"
    echo
    summary_markdown
    echo
    echo "## Changed files (branch vs \`${BASE}\`)"
    echo
    branch_files | file_list
    echo
    echo "---"
    echo "_${NOTE}. Research and paper trading only; nothing here is deployed or traded._"
  } > "$OUT"
elif [ "$KIND" = "comment" ]; then
  {
    echo "**New commit on \`${BRANCH}\`:** \`${SHORT}\` $(git log -1 --format=%s "$AFTER")${PUSHED_BY:+ (pushed by @${PUSHED_BY})}"
    echo
    echo "Files in this push:"
    echo
    push_files | file_list
    echo
    echo "Summary from this push:"
    echo
    summary_markdown
    echo
    echo "_The description above has been refreshed. ${NOTE}._"
  } > "$OUT"
else
  echo "unknown kind: $KIND (use body or comment)" >&2; exit 2
fi
