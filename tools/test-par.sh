#!/bin/sh
# Parallel test runner for this app.
#
# `nsh test` runs test files strictly one after another (serial loop in
# nsh-cli/src/test.rs), which leaves most of this machine's cores idle.
# This script instead runs one `nsh test <file>` process per test file,
# N processes at a time. Files are independent (each test opens its own
# engine; bundling happens in memory; generated entries under .nsh/test
# are named after the test file), so this is safe.
#
# Usage:
#   tools/test-par.sh [JOBS]
#   tools/test-par.sh --filter NAME [JOBS]
#   NSH_TEST_JOBS=8 tools/test-par.sh
#
# Measured on this machine (10 cores): 518 tests, 42 files:
#   `nsh test`            9m 4s
#   tools/test-par.sh 6   95s
#   tools/test-par.sh 8   76s   (default; floor = largest single file)
#
# Logs per file land in .nsh/test-par/; failing files are summarized.
set -eu
cd "$(dirname "$0")/.."

J="${NSH_TEST_JOBS:-8}"
FILTER=
while [ "$#" -gt 0 ]; do
  case "$1" in
    --filter) FILTER="$2"; shift 2 ;;          # pass through to `nsh test --filter`
    ''|*[!0-9]*) echo "unknown option: $1" >&2; exit 2 ;;
    *) J="$1"; shift ;;                        # jobs
  esac
done

# Static layout guard first: 30ms, and it catches the drift a green test run
# would otherwise hide (see tools/check-structure.mjs).
node tools/check-structure.mjs

LOGS=".nsh/test-par"
rm -rf "$LOGS"
mkdir -p "$LOGS"

# Same discovery rules as `nsh test`: skip hidden dirs, node_modules,
# target; *.test.ts / *.test.tsx only. Order biggest-first so the long
# files start early and no lane finishes with two heavy stragglers.
FILES=$(find . -mindepth 1 \
    \( -name '.*' -o -name node_modules -o -name target \) -prune -o \
    \( -name '*.test.ts' -o -name '*.test.tsx' \) -type f -print \
  | sed 's|^\./||' \
  | xargs ls -S 2>/dev/null)

[ -n "$FILES" ] || { echo "no test files found"; exit 1; }

COUNT=$(echo "$FILES" | wc -l | tr -d ' ')
echo "Running $COUNT test files, $J at a time (logs in $LOGS/)..."
START=$(date +%s)

export NSH_TEST_LOGS="$LOGS"
export NSH_TEST_FILTER="$FILTER"
# shellcheck disable=SC2086
STATUS=$(echo "$FILES" | xargs -P "$J" -n 1 sh -c '
  f="$1"
  log="$NSH_TEST_LOGS/$(printf %s "$f" | tr "/" "_").log"
  set --
  [ -z "$NSH_TEST_FILTER" ] || set -- --filter "$NSH_TEST_FILTER"
  if nsh test "$@" "$f" >"$log" 2>&1; then
    tail -1 "$log" | sed "s|^|  ok   $f  |"
  else
    echo "  FAIL $f"
  fi
' _ || true)

echo "$STATUS" | sort
FAILED=$(printf %s "$STATUS" | grep -c "FAIL " || true)
PASSED=$(printf %s "$STATUS" | grep -c "ok   " || true)

echo "----------------------------------------"
echo "$PASSED files passed, $FAILED files failed, $(( $(date +%s) - START ))s total (nsh test serially: ~9m)"

if [ "$FAILED" -gt 0 ]; then
  echo
  echo "Failures:"
  for f in $(printf %s "$STATUS" | grep "FAIL " | sed 's|.*FAIL ||'); do
    log="$LOGS/$(printf %s "$f" | tr "/" "_").log"
    echo "--- $f"
    grep -E "^✗|expected|error|panicked" "$log" | head -15
  done
  exit 1
fi
