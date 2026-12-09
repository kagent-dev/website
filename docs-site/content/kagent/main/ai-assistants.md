---
title: Skills for AI assistants
description: Install skills that teach Claude Code, Codex, GitHub Copilot, Grok Build, or another AI coding assistant to install, use, and troubleshoot kagent and Agent Substrate for you.
weight: 9
author: kagent.dev
# The install, load, and update steps each have a tab per assistant. Picking a
# tab in one step picks it in every step. The skills themselves live in
# plugins/kagent/ in the website repository; see plugins/kagent/README.md.
tabs:
  sync: true
---

{{< tutorial-banner >}}

A skill is a folder of instructions that an AI coding assistant loads when a task needs it. The kagent skills teach your assistant, such as Claude Code, Codex, GitHub Copilot, or Grok Build, how to install kagent, build and run agents, use sandboxes, and find out what is wrong when something fails. The assistant looks up each procedure in these docs as it works, so it follows the current release rather than what it remembers.

> [!NOTE]
> The skills are a preview. Review the changes that your assistant proposes before you approve them, and verify the result in your environment.

| Skill | What your assistant can do with it |
| --- | --- |
| `kagent` | Install kagent, connect a model provider, build and invoke agents, give them tools, skills, schedules, and egress policies, use sandboxes as scratch workspaces, and find out why an agent is not ready. |
| `agent-substrate-troubleshoot` | Find out why a Session or an Actor fails in Agent Substrate, from read-only checks of the cluster, and report the root cause with evidence. |

Installing a skill only adds instructions to your assistant. Nothing changes in your cluster until you ask for it, and the skills tell the assistant to show you each change and wait for your approval before it applies one.

## Before you begin

1. Use Claude Code, Codex, GitHub Copilot, Grok Build, or another assistant that loads skill folders, meaning a `SKILL.md` file with its `references/` folder.
2. Install [Node.js](https://nodejs.org/) 22.20 or later for the skills installer. To install without Node.js, see [Install without Node.js](#install-without-nodejs).
3. For tasks against a cluster, give the assistant a shell with `kubectl` and a kubeconfig for that cluster. The troubleshooting skill also uses the [`kubectl-ate`]({{< link path="setup" >}}) plugin, and the [GitHub CLI](https://cli.github.com/) to search for known issues when it is available.

## Install the skills

Run the command from the root of your project. The installer adds the skills to that project. To install them for every project instead, add `-g`.

{{< tabs >}}
{{% tab name="Claude Code" %}}
```bash
npx skills add https://kagent.dev --skill kagent --skill agent-substrate-troubleshoot --agent claude-code
```

The skills land in `.claude/skills/`.
{{% /tab %}}

{{% tab name="Codex" %}}
```bash
npx skills add https://kagent.dev --skill kagent --skill agent-substrate-troubleshoot --agent codex
```

The skills land in `.agents/skills/`.
{{% /tab %}}

{{% tab name="GitHub Copilot" %}}
```bash
npx skills add https://kagent.dev --skill kagent --skill agent-substrate-troubleshoot --agent github-copilot
```

The skills land in `.agents/skills/`.
{{% /tab %}}

{{% tab name="Grok Build" %}}
```bash
npx skills add https://kagent.dev --skill kagent --skill agent-substrate-troubleshoot --agent grok
```

The skills land in `.grok/skills/`.
{{% /tab %}}

{{% tab name="Other assistants" %}}
Pass your assistant's identifier to `--agent`. The [skills installer](https://github.com/vercel-labs/skills/blob/main/docs/agents.md) lists the identifiers that it supports, such as `cursor`, `gemini-cli`, and `goose`.

```bash
npx skills add https://kagent.dev --skill kagent --skill agent-substrate-troubleshoot --agent <assistant>
```
{{% /tab %}}
{{< /tabs >}}

To install one skill only, pass its `--skill` alone.

### Install as a plugin

Claude Code and GitHub Copilot can also install both skills as one plugin, `kagent`, from the kagent marketplace in the [kagent website repository](https://github.com/kagent-dev/website). You then update and remove the skills with the assistant's own plugin commands. Install the skills one way or the other, not both: a skill that you installed into the project hides the plugin's skill of the same name.

**Claude Code**

In a Claude Code session, add the marketplace and install the plugin:

```text
/plugin marketplace add kagent-dev/website
/plugin install kagent@kagent-dev
```

From a shell, run `claude plugin marketplace add kagent-dev/website` and `claude plugin install kagent@kagent-dev`. Plugin skills carry the plugin's name, so you invoke them as `/kagent:kagent` and `/kagent:agent-substrate-troubleshoot`.

**GitHub Copilot CLI**

```bash
copilot plugin marketplace add kagent-dev/website
copilot plugin install kagent@kagent-dev
```

In VS Code, run **Chat: Manage Plugin Marketplaces** from the Command Palette, select **Add Marketplace...**, enter `kagent-dev/website`, and then install `kagent` from the **Customize** view of the Chat panel.

### Install without Node.js

Each skill is also a ZIP file. Download it, and extract it into a folder named after the skill, in your assistant's skill directory.

{{< tabs >}}
{{% tab name="Claude Code" %}}
```bash
for skill in kagent agent-substrate-troubleshoot; do
  curl -fsSLo "$skill.zip" "https://kagent.dev/.well-known/agent-skills/$skill.zip"
  mkdir -p ".claude/skills/$skill" && unzip -n "$skill.zip" -d ".claude/skills/$skill"
done
```
{{% /tab %}}

{{% tab name="Codex" %}}
```bash
for skill in kagent agent-substrate-troubleshoot; do
  curl -fsSLo "$skill.zip" "https://kagent.dev/.well-known/agent-skills/$skill.zip"
  mkdir -p ".agents/skills/$skill" && unzip -n "$skill.zip" -d ".agents/skills/$skill"
done
```
{{% /tab %}}

{{% tab name="GitHub Copilot" %}}
```bash
for skill in kagent agent-substrate-troubleshoot; do
  curl -fsSLo "$skill.zip" "https://kagent.dev/.well-known/agent-skills/$skill.zip"
  mkdir -p ".agents/skills/$skill" && unzip -n "$skill.zip" -d ".agents/skills/$skill"
done
```
{{% /tab %}}

{{% tab name="Grok Build" %}}
```bash
for skill in kagent agent-substrate-troubleshoot; do
  curl -fsSLo "$skill.zip" "https://kagent.dev/.well-known/agent-skills/$skill.zip"
  mkdir -p ".grok/skills/$skill" && unzip -n "$skill.zip" -d ".grok/skills/$skill"
done
```
{{% /tab %}}

{{% tab name="Other assistants" %}}
Download `https://kagent.dev/.well-known/agent-skills/<skill>.zip`, and extract it into a folder named after the skill, in the skill directory that your assistant documents. Keep the whole folder, including `references/`.
{{% /tab %}}
{{< /tabs >}}

The [skill index](https://kagent.dev/.well-known/agent-skills/index.json) lists each ZIP with its SHA-256 digest.

## Check that the skill loads

Start a new session in your project, and ask the assistant to describe your installation without changing it.

{{< tabs >}}
{{% tab name="Claude Code" %}}
```text
/kagent Check which kagent and Agent Substrate versions run in my current cluster, and list my agents. Do not change anything.
```
{{% /tab %}}

{{% tab name="Codex" %}}
```text
$kagent Check which kagent and Agent Substrate versions run in my current cluster, and list my agents. Do not change anything.
```
{{% /tab %}}

{{% tab name="GitHub Copilot" %}}
```text
Use the kagent skill. Check which kagent and Agent Substrate versions run in my current cluster, and list my agents. Do not change anything.
```
{{% /tab %}}

{{% tab name="Grok Build" %}}
```text
Use the kagent skill. Check which kagent and Agent Substrate versions run in my current cluster, and list my agents. Do not change anything.
```
{{% /tab %}}

{{% tab name="Other assistants" %}}
Select the `kagent` skill through your assistant's skill mechanism, and ask it to check which kagent and Agent Substrate versions run in your current cluster, without changing anything.
{{% /tab %}}
{{< /tabs >}}

If you installed the plugin in Claude Code, invoke the skill as `/kagent:kagent`. If the assistant does not find the skill, check that the skill folder holds `SKILL.md` directly, and start a new session.

## Try it

Paste a prompt into your assistant. You do not need to name the skill: the assistant loads it when the task matches.

**Install kagent on a local cluster**

```text
Create a local kind cluster and install kagent on it with Anthropic as the model provider.
My API key is in the ANTHROPIC_API_KEY environment variable. Verify the installation,
and tell me how to open the kagent UI.
```

**Build an agent**

```text
Build a kagent agent named release-notes that turns a list of commit subjects into release
notes. Show me the manifests before you apply them, then create a Session and test it
with three sample commits.
```

**Run code in a sandbox**

```text
Use a kagent sandbox to run the tests in ./scripts/test_parse.py against ./data/sample.json.
Bring the results back here, and delete the sandbox when you are done.
```

**Find out why an agent is not ready**

```text
My kagent agent cve-watch has been Preparing for ten minutes. Find out why, and tell me
what to change. Do not change anything yet.
```

**Troubleshoot a Session that fails**

```text
My agent is Ready, but every Session I create on it fails. Find out whether the problem is
in kagent or in Agent Substrate, and give me a report with the root cause and evidence.
```

## Let your assistant use kagent directly

The skills teach your assistant to drive kagent through `kubectl` and the kagent CLI. To let it also call your agents and create sandboxes as tools, connect it to the [kagent MCP server]({{< link path="features/mcp-server" >}}). The `kagent` skill knows the MCP server's sandbox tools, so it uses them when the connection is there.

## Update or remove the skills

The same commands work for every assistant that you installed the skills for.

```bash
npx skills list
npx skills update kagent agent-substrate-troubleshoot --project
npx skills remove kagent agent-substrate-troubleshoot
```

For a skill that you installed with `-g`, pass `--global` to `update` instead of `--project`. If you extracted a ZIP, delete the skill folders instead.

If you installed the plugin, use the assistant's plugin commands instead:

| Assistant | Update | Remove |
| --- | --- | --- |
| Claude Code | `claude plugin update kagent@kagent-dev` | `claude plugin uninstall kagent@kagent-dev` |
| GitHub Copilot CLI | `copilot plugin update kagent` | `copilot plugin uninstall kagent` |

Removing a skill does not change your cluster: agents, Sessions, and sandboxes that the assistant created stay until you delete them.

The skills are maintained in the [kagent website repository](https://github.com/kagent-dev/website/tree/main/plugins/kagent). To report a problem or suggest a change, [open an issue](https://github.com/kagent-dev/website/issues/new).

## Next steps

{{< cards cols="3" >}}
  {{< card title="Quickstart" subtitle="Install kagent yourself, step by step." path="/quickstart/" icon="terminal" >}}
  {{< card title="kagent MCP server" subtitle="Call your agents and sandboxes from your assistant." path="/features/mcp-server/" icon="chat-alt-2" >}}
  {{< card title="Tutorials" subtitle="Use cases and short tutorials to try with your assistant." path="/tutorials/" icon="/icons/tutorial-plugin.svg" >}}
{{< /cards >}}
