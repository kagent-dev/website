# kagent plugin

This folder is the `kagent` plugin for AI coding assistants. The repository's
marketplace, `.claude-plugin/marketplace.json`, lists it for Claude Code,
GitHub Copilot, and Codex. Grok Build and Pi install the folder directly. The
plugin bundles two skills:

| Skill | What it does |
| --- | --- |
| `kagent` | Install, configure, use, and troubleshoot kagent: agents, Sessions, tools, and sandboxes. |
| `agent-substrate-troubleshoot` | Read-only troubleshooting of the Agent Substrate runtime under kagent, with a root-cause report. |

The docs page "Plugin for AI assistants" (`docs-site/content/kagent/*/ai-assistants.md`)
walks readers through installing it.

## How readers install it

| Assistant | Command |
| --- | --- |
| Claude Code | `/plugin marketplace add kagent-dev/website`, then `/plugin install kagent@kagent-dev` |
| GitHub Copilot CLI | `copilot plugin marketplace add kagent-dev/website`, then `copilot plugin install kagent@kagent-dev` |
| Codex | `codex plugin marketplace add kagent-dev/website`, then `codex plugin add kagent@kagent-dev` |
| Grok Build | `grok plugin install 'kagent-dev/website#plugins/kagent' --trust` (required; without it Grok Build only shows a warning) |
| Pi | Sparse-clone `plugins/kagent`, then `pi install <clone>/plugins/kagent` |

Copilot CLI and Codex read the `.claude-plugin/` marketplace and plugin
manifest, so one marketplace serves all three. Grok Build reads
`.claude-plugin/plugin.json` too, but cloning this whole repository as a
marketplace can exceed its 15-second clone limit, so the docs install the plugin
folder with a `#plugins/kagent` suffix instead. Pi has no marketplace and cannot
install a subfolder of a Git repository, so the docs sparse-clone this folder and
install it as a local package; Pi then loads `skills/` by convention.

The plugin manifest,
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
3. Check the plugin and the marketplace:

   ```sh
   claude plugin validate ./.claude-plugin/marketplace.json
   claude plugin validate ./plugins/kagent
   ```

CI runs the same validation, and installs the plugin with Copilot CLI. To try a
change before you publish it, add the marketplace from your checkout:

```sh
claude plugin marketplace add ./       # then: claude plugin install kagent@kagent-dev
```
