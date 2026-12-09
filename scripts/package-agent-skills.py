#!/usr/bin/env python3
"""Package the agent skills in plugins/kagent/skills/ for `npx skills add https://kagent.dev`.

The skills installer (https://github.com/vercel-labs/skills) discovers a site's
skills at /.well-known/agent-skills/index.json, in the agentskills.io discovery
format, and downloads the archive that each entry names. This script builds that
index and one ZIP per skill from the folders that plugins/kagent/catalog.json lists, and
writes them to public/.well-known/agent-skills/, which the Next.js site serves at
the root of kagent.dev. The same folder is the kagent plugin that
.claude-plugin/marketplace.json lists for Claude Code and GitHub Copilot.

The archives are reproducible: the same source gives the same bytes, so the
digests in the index only change when a skill's content changes. Each archive
holds the skill folder's files at its root, plus the repository LICENSE.

    python3 scripts/package-agent-skills.py           # write the archives and index
    python3 scripts/package-agent-skills.py --check   # fail if they are out of date

Standard library only, so it runs on any CI runner without installing packages.
"""
import argparse
import hashlib
import io
import json
import re
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLUGIN = ROOT / "plugins" / "kagent"
SKILLS = PLUGIN / "skills"
OUT = ROOT / "public" / ".well-known" / "agent-skills"
LICENSE = ROOT / "LICENSE"
SCHEMA = "https://schemas.agentskills.io/discovery/0.2.0/schema.json"
# A fixed timestamp (the earliest that ZIP supports) keeps the archives
# reproducible across checkouts.
ZIP_DATE = (1980, 1, 1, 0, 0, 0)
NAME_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
MAX_DESCRIPTION = 1024


def front_matter(skill_md: Path) -> dict:
    """Read the `name` and `description` keys of a SKILL.md front matter block.

    Handles plain `key: value` lines and folded (`>`) or literal (`|`) block
    scalars, which is all that SKILL.md front matter uses."""
    text = skill_md.read_text(encoding="utf-8")
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    if not m:
        sys.exit(f"{skill_md}: no front matter block")
    data, key, block, lines = {}, None, None, m.group(1).split("\n")
    for line in lines:
        if block is not None and (line.startswith("  ") or not line.strip()):
            data[key].append(line.strip())
            continue
        block = None
        km = re.match(r"^([A-Za-z_][\w-]*):\s*(.*)$", line)
        if not km:
            continue
        key, value = km.group(1), km.group(2).strip()
        if value in (">", "|", ">-", "|-"):
            data[key], block = [], value
        else:
            data[key] = value.strip("\"'")
    for k, v in data.items():
        if isinstance(v, list):
            data[k] = " ".join(p for p in v if p)
    return data


def build_archive(skill_dir: Path) -> bytes:
    files = sorted(p for p in skill_dir.rglob("*") if p.is_file() and p.name != ".DS_Store")
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        entries = [(LICENSE, "LICENSE")] + [(p, p.relative_to(skill_dir).as_posix()) for p in files]
        for src, arcname in sorted(entries, key=lambda e: e[1]):
            info = zipfile.ZipInfo(arcname, date_time=ZIP_DATE)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            info.create_system = 3
            zf.writestr(info, src.read_bytes())
    return buf.getvalue()


def generate() -> dict:
    catalog = json.loads((PLUGIN / "catalog.json").read_text(encoding="utf-8"))
    outputs, entries = {}, []
    for item in catalog["skills"]:
        name = item["name"]
        skill_dir = SKILLS / name
        skill_md = skill_dir / "SKILL.md"
        if not skill_md.is_file():
            sys.exit(f"{skill_md.relative_to(ROOT)}: missing")
        fm = front_matter(skill_md)
        if fm.get("name") != name:
            sys.exit(f"{skill_md.relative_to(ROOT)}: name is {fm.get('name')!r}, expected {name!r}")
        if not NAME_RE.match(name) or len(name) > 64:
            sys.exit(f"{skill_dir.relative_to(ROOT)}: name must be lowercase letters, digits, and hyphens")
        description = fm.get("description", "")
        if not description or len(description) > MAX_DESCRIPTION:
            sys.exit(f"{skill_md.relative_to(ROOT)}: description must be 1-{MAX_DESCRIPTION} characters")
        archive = build_archive(skill_dir)
        outputs[f"{name}.zip"] = archive
        entries.append({
            "name": name,
            "type": "archive",
            "description": description,
            "url": f"/.well-known/agent-skills/{name}.zip",
            "digest": "sha256:" + hashlib.sha256(archive).hexdigest(),
        })
    index = {"$schema": SCHEMA, "skills": entries}
    outputs["index.json"] = (json.dumps(index, indent=2) + "\n").encode("utf-8")
    return outputs


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--check", action="store_true", help="fail if the published files are out of date")
    args = parser.parse_args()
    outputs = generate()
    existing = {p.name for p in OUT.glob("*")} if OUT.is_dir() else set()
    if args.check:
        stale = [n for n, data in outputs.items() if not (OUT / n).is_file() or (OUT / n).read_bytes() != data]
        extra = sorted(existing - outputs.keys())
        if stale or extra:
            for n in stale:
                print(f"out of date: public/.well-known/agent-skills/{n}")
            for n in extra:
                print(f"not in plugins/kagent/catalog.json: public/.well-known/agent-skills/{n}")
            sys.exit("Run `python3 scripts/package-agent-skills.py` and commit the result.")
        print(f"agent skills are up to date ({len(outputs) - 1} skills)")
        return
    OUT.mkdir(parents=True, exist_ok=True)
    for n in existing - outputs.keys():
        (OUT / n).unlink()
    for n, data in outputs.items():
        (OUT / n).write_bytes(data)
    print(f"wrote {len(outputs) - 1} skills and index.json to {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
