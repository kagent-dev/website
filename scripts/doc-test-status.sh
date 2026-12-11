#!/usr/bin/env bash
# Write doc-test results into docs page front matter, for the "Verified" badge.
#
# Run it from the repo root just before the Hugo build:
#
#   bash scripts/doc-test-status.sh && make build
#
# It downloads the latest `doc-test-results` artifact from this repo's Doc tests
# workflow (.github/workflows/doc-tests.yaml) on main, then sets
# `test_status: passed`, `failed`, or `partial` on each tested page under
# docs-site/content. The theme (docs-theme-extras) shows the badge only for
# `passed`. Pages are changed in the build checkout only; never commit them.
#
# Needs GITHUB_TOKEN in the build environment: GitHub requires a token to
# download artifacts, even from a public repo. Read access to this repo's
# Actions is enough.
#
# The badge is decoration, so nothing here may fail the build. Without a token,
# results, or network, the site builds as before, with no badges.

set -u

DOCS_TESTS_DIR="${DOCS_TESTS_DIR:-out/docs-tests}"
DOCS_TESTS_URL="${DOCS_TESTS_URL:-https://github.com/solo-io/docs-tests.git}"
# doc_test_fetch_artifacts.sh writes here, relative to the repo root.
RESULTS_FILE="out/tests/generated/test-results.yaml"

warn() { echo "Warning: $*; building without the Verified badge." >&2; exit 0; }

if [ -z "${GITHUB_TOKEN:-}" ]; then
  warn "GITHUB_TOKEN is not set"
fi

if [ ! -d "$DOCS_TESTS_DIR" ]; then
  git clone --quiet --depth 1 "$DOCS_TESTS_URL" "$DOCS_TESTS_DIR" || warn "could not clone docs-tests"
fi

python3 -c "import yaml" 2>/dev/null || pip install --quiet --user pyyaml || warn "could not install PyYAML"

DOC_TESTS_SITE_REPO=kagent-dev/website \
  bash "$DOCS_TESTS_DIR/scripts/doc_test_fetch_artifacts.sh" || warn "could not fetch doc-test results"

if [ ! -f "$RESULTS_FILE" ]; then
  warn "no doc-test results were found"
fi

# Result paths are relative to docs-site (content/kagent/...), and the inject
# script reads --results-file relative to --repo-root.
python3 "$DOCS_TESTS_DIR/scripts/doc_test_inject_status.py" \
  --repo-root docs-site --results-file "../$RESULTS_FILE" --quiet || warn "could not write test status"
