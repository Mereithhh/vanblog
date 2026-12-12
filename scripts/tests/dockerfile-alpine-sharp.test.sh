#!/usr/bin/env bash
# Assert official all-in-one Dockerfile builds cleanly with Node 22 Alpine + sharp 0.33.x (#413).
set -u

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DOCKERFILE="${ROOT}/Dockerfile"
WEBSITE_PKG="${ROOT}/packages/website/package.json"
LOCKFILE="${ROOT}/pnpm-lock.yaml"

PASS=0
FAIL=0

fail() { echo "FAIL: $*"; FAIL=$((FAIL + 1)); }
pass() { echo "PASS: $*"; PASS=$((PASS + 1)); }

assert_contains_in() {
  local haystack="$1"
  local needle="$2"
  local label="$3"
  if [[ "${haystack}" == *"${needle}"* ]]; then pass "${label}"; else fail "${label} (missing: ${needle})"; fi
}

WEBSITE_STAGES="$(awk 'BEGIN{keep=0} $0~/^FROM /{keep=0} $0~/^FROM .* AS WEBSITE_BUILDER/{keep=1} keep{print}' "${DOCKERFILE}")"
RUNNER_STAGE="$(awk 'BEGIN{keep=0} $0~/^FROM /{keep=0} $0~/^FROM .* AS RUNNER/{keep=1} keep{print}' "${DOCKERFILE}")"

assert_contains_in "${WEBSITE_STAGES}" "node:22-alpine" "website builder uses node:22-alpine"
assert_contains_in "${WEBSITE_STAGES}" "SHARP_IGNORE_GLOBAL_LIBVIPS=1" "website builder ignores Alpine system libvips"
assert_contains_in "${WEBSITE_STAGES}" "vips-dev" "website builder installs vips-dev"
assert_contains_in "${WEBSITE_STAGES}" "libc6-compat" "website builder installs libc6-compat"
assert_contains_in "${WEBSITE_STAGES}" "pnpm@10.22.0" "website builder pins pnpm 10.22.0"
assert_contains_in "${WEBSITE_STAGES}" "--frozen-lockfile" "website builder keeps frozen lockfile"
assert_contains_in "${RUNNER_STAGE}" "libc6-compat" "runner installs libc6-compat"
assert_contains_in "${RUNNER_STAGE}" "libavif-apps" "runner installs libavif-apps"
assert_contains_in "${RUNNER_STAGE}" "libwebp-tools" "runner installs libwebp-tools"
assert_contains_in "${RUNNER_STAGE}" "COPY --from=WEBSITE_BUILDER" "runner copies website from WEBSITE_BUILDER"
assert_contains_in "${RUNNER_STAGE}" "VOLUME /app/data" "runner declares /app/data volume for SQLite"

grep -q '"sharp": "0.33.5"' "${WEBSITE_PKG}" && pass "website pins sharp 0.33.5" || fail "website pins sharp 0.33.5"
grep -q 'sharp@0.33.5' "${LOCKFILE}" && pass "lockfile resolves sharp 0.33.5" || fail "lockfile resolves sharp 0.33.5"

echo "passed=${PASS} failed=${FAIL}"
[[ "${FAIL}" -eq 0 ]]
