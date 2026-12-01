#!/usr/bin/env python3
"""Print the value that a version conref renders on the latest docs line.

Usage: conref-version.py <conref file>

The conrefs hold every docs line in one file, as
  {{< version include-if="0.x" >}}A{{< /version >}}{{< version include-if="1.0.x" >}}B{{< /version >}}...
The label of the latest line is read from hugo.yaml (the `params.versions` entry
whose `linkVersion` is "latest") rather than hardcoded, because the label changes
at each release. A hardcoded `latest` matched nothing once the labels became
1.0.x, and the caller then fell back to the raw shortcode text, which broke every
cluster run from 2026-11-19.

Every outcome other than exactly one nonempty value exits nonzero, so a caller
never installs a garbage version:
  * A conref with no shortcode is a bare value, which is legitimate: some of
    these files pin one version for every docs line. It must be one nonempty
    token.
  * Otherwise exactly one `include-if` arm may name the latest label, matched as
    a whole comma-separated token the way Hugo's gate compares it, so a
    `1.0.x-preview` arm never matches `1.0.x`.
  * Any other shortcode form, `exclude-if` included, is refused rather than
    guessed at.
"""
import re
import sys
from pathlib import Path

SITE_ROOT = Path(__file__).resolve().parents[2]

ARM = re.compile(
    r'\{\{<\s*version\s+include-if="([^"]*)"\s*>\}\}(.*?)\{\{<\s*/version\s*>\}\}',
    re.S,
)


def fail(message: str) -> None:
    sys.exit(f"ERROR: {message}")


def latest_label() -> str:
    try:
        import yaml
    except ImportError:
        fail("conref-version.py needs PyYAML to read hugo.yaml. Run `pip3 install pyyaml`.")
    config = yaml.safe_load((SITE_ROOT / "hugo.yaml").read_text(encoding="utf-8")) or {}
    labels = [
        str(entry["version"])
        for entry in (config.get("params") or {}).get("versions") or []
        if isinstance(entry, dict) and entry.get("linkVersion") == "latest" and entry.get("version")
    ]
    if len(labels) != 1:
        fail(f'hugo.yaml must have exactly one params.versions entry with linkVersion "latest", found {len(labels)}')
    return labels[0]


def single_value(text: str, where: str) -> str:
    value = text.strip()
    if not value or len(value.split()) != 1:
        fail(f"{where} is {value!r}, not one version")
    return value


def main() -> None:
    conref = Path(sys.argv[1])
    text = conref.read_text(encoding="utf-8")
    if "{{" not in text:
        print(single_value(text, conref))
        return

    leftover = ARM.sub("", text)
    if leftover.strip():
        fail(f"{conref} has a form this helper does not read (only include-if arms are supported): {leftover.strip()[:80]!r}")

    label = latest_label()
    values = [
        body
        for tokens, body in ARM.findall(text)
        if label in {t.strip() for t in tokens.split(",")}
    ]
    if len(values) != 1:
        fail(f"{conref} has {len(values)} include-if arms for the latest label {label}, not one")
    print(single_value(values[0], f"the {label} arm of {conref}"))


if __name__ == "__main__":
    main()
