#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = [
#   "pyyaml==6.0.4",
#   "markdown-it-py==4.3.0",
#   "linkify-it-py==2.2.0",
#   "nh3==0.3.8",
# ]
# ///
"""
Snapshot the kagent GitHub releases into docs-site/data/kagent_releases.yaml.

The docs render the Changelog page (release-notes/changelog) and the
"Latest release" callout from that file with the `release-changelog` and
`latest-release` shortcodes, so the Hugo build never calls the GitHub API.
Rerun this script after a kagent release and commit the updated data file:

  uv run scripts/sync-kagent-releases.py

Set GITHUB_TOKEN to raise the API rate limit; it is optional for this public
repository. The dependencies are pinned in the script metadata above, so that
the sanitizer (nh3) and the renderer cannot change between two runs. Run it
with uv, which reads that metadata:

  uv run scripts/sync-kagent-releases.py

Bump a pin on purpose, and review the diff of the data file that it produces.

Release notes carry pull request titles that any contributor writes, and the
site renders Markdown with raw HTML allowed. So this script does not hand the
notes to Hugo as Markdown: it renders them with a CommonMark parser (raw HTML
off), sanitizes the result against an allowlist of tags and of http(s) URLs,
and stores HTML that the shortcode inserts as is.

The file also carries `sanitized: true` at the top level. The docs theme's
release-changelog shortcode fails the build unless the data file sets it,
because the shortcode cannot check the HTML itself. The key states that this
script cleaned every `html` value, so write it only from here.
"""
from __future__ import annotations

import json
import os
import re
import sys
import urllib.request
from pathlib import Path

import nh3
import yaml
from markdown_it import MarkdownIt

REPO = "kagent-dev/kagent"
OUT = Path(__file__).resolve().parent.parent / "docs-site" / "data" / "kagent_releases.yaml"
PAGES = 3  # 3 x 100 releases is far more than the docs show


def fetch() -> list[dict]:
    releases: list[dict] = []
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "kagent-docs-release-sync"}
    if token := os.environ.get("GITHUB_TOKEN"):
        headers["Authorization"] = f"Bearer {token}"
    for page in range(1, PAGES + 1):
        req = urllib.request.Request(
            f"https://api.github.com/repos/{REPO}/releases?per_page=100&page={page}", headers=headers
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            batch = json.load(resp)
        releases += batch
        if len(batch) < 100:
            break
    return releases


_MD = MarkdownIt("commonmark", {"html": False, "linkify": True}).enable(["linkify", "table", "strikethrough"])
# Link only text that carries a scheme or starts with www. Fuzzy matching turns
# file names and identifiers into dead links, because .md and .id are TLDs:
# "STYLE.md" became http://STYLE.md and "user.id" became http://user.id.
_MD.linkify.set({"fuzzy_link": False})

_TAGS = {
    "p", "br", "ul", "ol", "li", "strong", "em", "del", "code", "pre", "blockquote",
    "a", "h3", "h4", "h5", "h6", "table", "thead", "tbody", "tr", "th", "td", "hr",
}


def _shorten_links(text: str) -> str:
    """Short links, as GitHub renders them: "#3611" for a bare pull request or
    issue URL in this repo, and a profile link for each "@handle". Fenced code
    and inline code are left alone. This only adds Markdown links to known
    https URLs; sanitizing happens after rendering, in clean_body."""
    out = []
    for i, piece in enumerate(re.split(r"(^(?:```|~~~)[^\n]*\n.*?^(?:```|~~~)[ \t]*$)", text, flags=re.M | re.S)):
        if i % 2:
            out.append(piece)
            continue
        parts = re.split(r"(`+[^`]*`+)", piece)
        for j in range(0, len(parts), 2):
            parts[j] = re.sub(
                rf"(?<![(\[<])https://github\.com/{REPO}/(pull|issues)/(\d+)\b",
                lambda m: f"[#{m.group(2)}]({m.group(0)})",
                parts[j],
            )
            parts[j] = re.sub(
                r"(?<![\w/\[])@([A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)\b(?!\.\w)",
                r"[@\1](https://github.com/\1)",
                parts[j],
            )
        out.append("".join(parts))
    return "".join(out)


def _demote_headings(tokens: list) -> list:
    """Drop the "What's Changed" heading, and turn level-1 and level-2 headings
    into level 3. This works on the parsed tokens, so a line in a code block
    that starts with "#", such as a shell comment, is left as it is."""
    out = []
    i = 0
    while i < len(tokens):
        t = tokens[i]
        if t.type == "heading_open" and t.tag in ("h1", "h2"):
            if tokens[i + 1].content.strip() == "What's Changed":
                i += 3  # heading_open, inline, heading_close
                continue
            t.tag = tokens[i + 2].tag = "h3"
        out.append(t)
        i += 1
    return out


_SEMVER = re.compile(r"^v(\d+)\.(\d+)\.(\d+)(?:-(.+))?$")


def _release_order(r: dict) -> tuple:
    """Sort key, newest first with reverse=True: by version, a final release
    above its prereleases, and prereleases of one version by publish time.
    Publish time alone is not enough, because a backport to an older line can
    be published after a newer release."""
    published = r.get("published_at") or r.get("created_at") or ""
    m = _SEMVER.match(r["tag_name"])
    if not m:
        return (-1, 0, 0, 0, published)
    major, minor, patch, pre = m.groups()
    return (int(major), int(minor), int(patch), 0 if pre else 1, published)


def clean_body(body: str) -> str:
    """Return the release notes as sanitized HTML on a single line.

    The generator comment and the redundant "What's Changed" heading are
    dropped, and level-1 and level-2 headings become level 3 so that they nest
    under the release's own heading on the page. The single line matters: the
    shortcode places the HTML inside Markdown, and goldmark passes an HTML
    block through untouched only until the first blank line."""
    body = (body or "").replace("\r\n", "\n")
    body = re.sub(r"<!--.*?-->", "", body, flags=re.S).strip()
    html = _MD.renderer.render(_demote_headings(_MD.parse(_shorten_links(body))), _MD.options, {})
    html = nh3.clean(
        html,
        tags=_TAGS,
        attributes={"a": {"href"}, "code": {"class"}},
        url_schemes={"http", "https"},
        link_rel="noopener noreferrer",
    )
    # One line: keep the newlines of code blocks as character references.
    html = re.sub(r"<pre>.*?</pre>", lambda m: m.group(0).replace("\n", "&#10;"), html, flags=re.S)
    return html.replace("\n", " ").strip()


class _Dumper(yaml.SafeDumper):
    pass


def _str(dumper, data):
    style = "|" if "\n" in data else None
    return dumper.represent_scalar("tag:yaml.org,2002:str", data, style=style)


_Dumper.add_representer(str, _str)


def main() -> int:
    out = []
    # Newest version first (see _release_order).
    rels = sorted(fetch(), key=_release_order, reverse=True)
    for r in rels:
        # 0.x releases have their own notes in the 0.x docs.
        if r.get("draft") or r["tag_name"].startswith("v0."):
            continue
        out.append(
            {
                "tag": r["tag_name"],
                "name": r.get("name") or r["tag_name"],
                "date": (r.get("published_at") or r.get("created_at") or "")[:10],
                "url": r["html_url"],
                # The kagent repo does not always flag rc and alpha tags as
                # GitHub pre-releases, so go by the semver suffix as well.
                "prerelease": bool(r.get("prerelease")) or "-" in r["tag_name"],
                "html": clean_body(r.get("body") or ""),
            }
        )
    header = (
        "# Generated by scripts/sync-kagent-releases.py from the kagent GitHub releases.\n"
        "# Do not edit by hand: rerun the script after a release.\n"
    )
    OUT.write_text(header + yaml.dump({"sanitized": True, "releases": out}, Dumper=_Dumper, sort_keys=False, allow_unicode=True, width=1000))
    print(f"wrote {len(out)} releases to {OUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
