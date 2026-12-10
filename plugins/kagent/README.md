# kagent plugin and agent skills

This folder is the source of the skills that kagent.dev publishes for AI coding
assistants, such as Claude Code, Codex, GitHub Copilot, and Grok Build. It is
also the `kagent` plugin that the repository's marketplace,
`.claude-plugin/marketplace.json`, lists for Claude Code and GitHub Copilot.

| Skill | What it does |
| --- | --- |
| `kagent` | Install, configure, use, and troubleshoot kagent: agents, Sessions, tools, and sandboxes. |
| `agent-substrate-troubleshoot` | Read-only troubleshooting of the Agent Substrate runtime under kagent, with a root-cause report. |

The docs page "Skills for AI assistants" (`docs-site/content/kagent/*/ai-assistants.md`)
walks readers through installing them.

## How readers install them

| Channel | Command | Built from |
| --- | --- | --- |
| Skills installer, any assistant | `npx skills add https://kagent.dev --skill kagent --agent claude-code` | `public/.well-known/agent-skills/`, generated from `skills/` here |
| Claude Code plugin | `/plugin marketplace add kagent-dev/website`, then `/plugin install kagent@kagent-dev` | this folder, through `.claude-plugin/marketplace.json` |
| GitHub Copilot CLI plugin | `copilot plugin marketplace add kagent-dev/website`, then `copilot plugin install kagent@kagent-dev` | the same marketplace and folder |

Copilot CLI reads the `.claude-plugin/` marketplace and plugin manifest, so one
marketplace serves both assistants. The plugin manifest,
`.claude-plugin/plugin.json`, sets no `version` on purpose: an installed plugin
then tracks the commit that last changed this folder, so readers get each change
without a manual version bump. `claude plugin validate` warns about the missing
version, and that warning is expected.

## Where the content comes from

This repository owns these skills, the same way that it owns the docs. Each one
started from a contributor skill in a product repository, rewritten for people
who run kagent rather than people who develop it. `catalog.json` records those
starting points (`adaptedFrom`) at the commit they were taken from. Every Monday,
the `Upstream agent skills` workflow runs `scripts/check-upstream-skills.py`, and
opens or updates the issue "Upstream agent skills changed" when an upstream skill
has changed since its pinned commit. Compare the change with our skill, carry over
what applies, and move the commit in `adaptedFrom` forward.

The skills look up procedures in the published docs through
<https://kagent.dev/docs/kagent/latest/llms.txt> and refer to pages by title, so a
docs URL change does not break them. When you rename a page that a skill names in
bold, update the skill.

## Change a skill

1. Edit the skill under `skills/`. Keep `name` in `SKILL.md` equal to the folder
   name.
2. To add a skill, add its folder under `skills/` and an entry in `catalog.json`.
3. Regenerate the published archives, and commit them with the source change:

   ```sh
   python3 scripts/package-agent-skills.py
   ```

4. Check the plugin and the marketplace:

   ```sh
   claude plugin validate ./.claude-plugin/marketplace.json
   claude plugin validate ./plugins/kagent
   ```

CI runs `python3 scripts/package-agent-skills.py --check`, which fails when the
published archives do not match `skills/`. It also installs every skill with the
skills installer, validates the plugin with Claude Code, and installs the plugin
with Copilot CLI. To try a change before you publish it, install from your
checkout:

```sh
npx skills add ./plugins/kagent/skills --skill kagent --agent claude-code
claude plugin marketplace add ./       # then: claude plugin install kagent@kagent-dev
```
