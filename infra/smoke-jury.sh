#!/usr/bin/env bash
# Smoke test for the jury account: signs in with POST /api/jury and checks that every
# screen the jury opens returns real, non-empty data.
# Usage: infra/smoke-jury.sh https://bck.atlas-scales.ro   (MIN_MEDIA=10 by default)
set -euo pipefail

BASE="${1:-http://localhost:4000}"
BASE="${BASE%/}"
MIN_MEDIA="${MIN_MEDIA:-10}"
ORIGIN="${ORIGIN:-$BASE}"
[[ "$BASE" == http://localhost:4000 ]] && ORIGIN="http://localhost:3000"

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
JAR="$TMP/cookies"
FAIL=0

fail() { echo "FAIL  $*"; FAIL=1; }
ok() { echo "ok    $*"; }

# get <path> <outfile>: fails the run unless the response is 200.
get() {
  local code
  code=$(curl -s -o "$2" -w '%{http_code}' -b "$JAR" "$BASE/api/$1")
  if [[ "$code" != 200 ]]; then fail "GET /api/$1 -> $code"; return 1; fi
  ok "GET /api/$1"
}

# check <file> <python expression over d> <message>
check() {
  if python3 -c "import json,sys; d=json.load(open(sys.argv[1])); sys.exit(0 if ($2) else 1)" "$1" 2>/dev/null; then
    ok "  $3"
  else
    fail "  $3"
  fi
}

code=$(curl -s -o "$TMP/jury" -w '%{http_code}' -c "$JAR" -X POST -H "origin: $ORIGIN" "$BASE/api/jury")
[[ "$code" == 200 ]] || { echo "FAIL  POST /api/jury -> $code"; cat "$TMP/jury"; exit 1; }
ok "POST /api/jury"

get me "$TMP/me" && check "$TMP/me" "d.get('role')=='artist' and d.get('artist')" "me: signed in as an artist"

if get home "$TMP/home"; then
  check "$TMP/home" "d.get('reviewTimelineId') or d.get('today') or d.get('next')" "home: a plan to review or a post today/next"
  check "$TMP/home" "d.get('mascotMessage',{}).get('text')" "home: mascot message"
fi

if get artist/profile "$TMP/profile"; then
  check "$TMP/profile" "d.get('persona') and d['persona'].get('who')" "profile: persona"
  check "$TMP/profile" "len(d['persona'].get('contentPillars') or [])>=3" "profile: at least 3 formats"
fi

TL=$(python3 -c "import json; print(json.load(open('$TMP/home')).get('reviewTimelineId') or '')" 2>/dev/null || true)
if [[ -n "$TL" ]]; then
  get "timelines/$TL" "$TMP/timeline" && check "$TMP/timeline" "len(d.get('posts') or [])>=8" "plan: at least 8 ideas"
else
  echo "skip  plan check: no reviewTimelineId on Home"
fi

get analytics "$TMP/analytics" && check "$TMP/analytics" "len(d.get('growth') or [])>0" "analytics: growth"
get media "$TMP/media" && check "$TMP/media" "len([m for m in d if str(m.get('mime','')).startswith('video')])>=$MIN_MEDIA" "gallery: at least $MIN_MEDIA clips"
get archive "$TMP/archive" && check "$TMP/archive" "isinstance(d.get('items'),list)" "archive: items"

if [[ "$FAIL" == 0 ]]; then echo "SMOKE OK ($BASE)"; else echo "SMOKE FAILED ($BASE)"; exit 1; fi
