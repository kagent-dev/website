# Agent skills

These folders are the source of the skills that kagent.dev publishes for AI
coding assistants, such as Claude Code, Codex, GitHub Copilot, and Grok Build. Readers install them with the
[skills installer](https://github.com/vercel-labs/skills):

```sh
npx skills add https://kagent.dev --skill kagent --agent claude-code
```

The docs page "Skills for AI assistants" (`docs-site/content/kagent/*/ai-assistants.md`)
walks readers through it.

| Skill | What it does |
| --- | --- |
| `kagent` | Install, configure, use, and troubleshoot kagent: agents, Sessions, tools, and sandboxes. |
| `agent-substrate-troubleshoot` | Read-only troubleshooting of the Agent Substrate runtime under kagent, with a root-cause report. |

## Where the content comes from

This repository owns these skills, the same way that it owns the docs. Each one
started from a contributor skill in a product repository, rewritten for people
who run kagent rather than people who develop it. `catalog.json` records those
starting points (`adaptedFrom`) at the commit they were taken from. When an
upstream skill changes, compare it with that commit, and carry over what applies.

The skills look up procedures in the published docs through
<https://kagent.dev/docs/kagent/latest/llms.txt> and refer to pages by title, so a
docs URL change does not break them. When you rename a page that a skill names in
bold, update the skill.

## Publish a change

The installer reads `/.well-known/agent-skills/index.json`, in the agentskills.io
discovery format, and downloads one ZIP per skill. Both are generated from this
folder into `public/.well-known/agent-skills/`, which the site serves at the root
of kagent.dev.

1. Edit the skill. Keep `name` in `SKILL.md` equal to the folder name.
2. To add a skill, add its folder and an entry in `catalog.json`.
3. Regenerate, and commit the result with the source change:

   ```sh
   python3 scripts/package-agent-skills.py
   ```

CI runs `python3 scripts/package-agent-skills.py --check` and fails when the
published files do not match this folder. To try a skill before you publish it,
install it from your checkout:

```sh
npx skills add ./skills --skill kagent --agent claude-code
```
