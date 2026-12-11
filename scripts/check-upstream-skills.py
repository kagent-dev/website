#!/usr/bin/env python3
"""Report upstream changes to the skills that plugins/kagent/ was adapted from.

Each skill in plugins/kagent/catalog.json lists `adaptedFrom`: GitHub tree URLs
of the contributor skills it started from, pinned to the commit they were taken
at. This script asks GitHub which files under each of those folders changed
between that commit and the head of the repository's default branch, and prints
a Markdown report. A maintainer then compares the changes with our skill and
carries over what applies, and moves the pinned commit forward in catalog.json.

    python3 scripts/check-upstream-skills.py                  # report to stdout
    python3 scripts/check-upstream-skills.py --output out.md  # also write it to a file

Exits 0 when nothing changed, 1 when something changed, and 2 on an error. Uses
the GitHub CLI (`gh api`), so it runs with whatever GitHub credentials `gh` has:
GH_TOKEN in CI, or your own login locally. Standard library otherwise.
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / "plugins" / "kagent" / "catalog.json"
TREE_URL = re.compile(r"^https://github\.com/([^/]+)/([^/]+)/tree/([0-9a-f]{40})/(.+?)/?$")


def gh_api(path: str) -> dict:
    out = subprocess.run(["gh", "api", path], capture_output=True, text=True)
    if out.returncode != 0:
        sys.stderr.write(f"gh api {path} failed: {out.stderr.strip()}\n")
        sys.exit(2)
    return json.loads(out.stdout)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--output", help="also write the report to this file")
    args = parser.parse_args()

    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    sections, changed_total = [], 0
    for skill in catalog["skills"]:
        for url in skill.get("adaptedFrom", []):
            m = TREE_URL.match(url)
            if not m:
                sys.stderr.write(f"{skill['name']}: not a pinned GitHub tree URL: {url}\n")
                sys.exit(2)
            owner, repo, sha, path = m.groups()
            branch = gh_api(f"repos/{owner}/{repo}")["default_branch"]
            head = gh_api(f"repos/{owner}/{repo}/commits/{branch}")["sha"]
            if head == sha:
                continue
            compare = gh_api(f"repos/{owner}/{repo}/compare/{sha}...{head}")
            files = [f for f in compare.get("files", []) if f["filename"].startswith(path + "/")]
            if not files:
                continue
            changed_total += len(files)
            lines = [
                f"### `{skill['name']}`, from {owner}/{repo} `{path}`",
                "",
                f"Changed between the pinned commit `{sha[:12]}` and `{branch}` (`{head[:12]}`): "
                f"[compare]({compare['html_url']})",
                "",
            ]
            lines += [f"- `{f['filename']}` ({f['status']}, +{f['additions']} -{f['deletions']})" for f in files]
            sections.append("\n".join(lines))

    if not sections:
        print("The upstream skills have not changed since the pinned commits.")
        sys.exit(0)

    report = "\n\n".join([
        "The upstream skills that `plugins/kagent/` was adapted from have changed.",
        *sections,
        "To update: compare each change with our skill in `plugins/kagent/skills/`, carry over "
        "what applies to people who run kagent, move the commit in the `adaptedFrom` URL in "
        "`plugins/kagent/catalog.json` forward to the head shown above, and run "
        "`python3 scripts/package-agent-skills.py`. See `plugins/kagent/README.md`.",
    ]) + "\n"
    print(report)
    if args.output:
        Path(args.output).write_text(report, encoding="utf-8")
    sys.exit(1)


if __name__ == "__main__":
    main()
