#!/usr/bin/env python3
"""Print the value that a version conref renders on the latest docs line.

Usage: conref-version.py <conref file>

The conrefs hold every docs line in one file, as
  {{< version include-if="0.x" >}}A{{< /version >}}{{< version include-if="1.0.x" >}}B{{< /version >}}...
The label of the latest line is read from hugo.yaml (the entry whose `linkVersion`
is "latest") rather than hardcoded, because the label changes at each release.
A hardcoded `latest` matched nothing once the labels became 1.0.x, and the caller
then fell back to the raw shortcode text, which broke every cluster run from
2026-11-19.

A conref with no version shortcode at all is a bare value, which is legitimate:
some of these files pin one version for every docs line. A conref that has
shortcodes but no arm for the latest label is an error, not a fallback.
"""
import re
import sys
from pathlib import Path

SITE_ROOT = Path(__file__).resolve().parents[2]


def latest_label() -> str:
    text = (SITE_ROOT / "hugo.yaml").read_text()
    for entry in re.split(r"\n\s*- version:", text)[1:]:
        label = re.match(r'\s*"([^"]+)"', entry)
        if label and re.search(r'^\s*linkVersion:\s*"latest"', entry, re.M):
            return label.group(1)
    sys.exit("ERROR: no hugo.yaml version entry has linkVersion: \"latest\"")


def main() -> None:
    conref = Path(sys.argv[1])
    text = conref.read_text()
    if "include-if" not in text:
        print(text.strip())
        return
    label = latest_label()
    m = re.search(
        r'include-if="[^"]*(?<![\w.])' + re.escape(label) + r'(?![\w.])[^"]*"[^>]*>}}([^<{]+)',
        text,
    )
    if not m:
        sys.exit(f"ERROR: {conref} has no include-if arm for the latest label {label}")
    print(m.group(1).strip())


if __name__ == "__main__":
    main()
