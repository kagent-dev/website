---
title: Plugin for AI assistants
description: Install the kagent plugin in Claude Code, GitHub Copilot, Codex, Grok Build, or Pi, so that your AI coding assistant can install, use, and troubleshoot kagent and Agent Substrate for you.
weight: 9
author: kagent.dev
# The install, load, and update steps have a tab per assistant. Picking a tab
# in one step picks it in every step. The plugin lives in plugins/kagent/ in
# the website repository; see plugins/kagent/README.md.
tabs:
  sync: true
---

{{< tutorial-banner >}}

The kagent plugin adds two skills to your AI coding assistant. A skill is a folder of instructions that the assistant loads when a task needs it. With the plugin, your assistant can install kagent, build and run agents, use sandboxes, and find out what is wrong when something fails. The assistant looks up each procedure in these docs as it works, so it follows the current release.

> [!NOTE]
> The plugin is a preview. Review the changes that your assistant proposes before you approve them, and verify the result in your environment.

| Skill | What your assistant can do with it |
| --- | --- |
| `kagent` | Install kagent, connect a model provider, build and invoke agents, give them tools, skills, schedules, and egress policies, use sandboxes as scratch workspaces, and find out why an agent is not ready. |
| `agent-substrate-troubleshoot` | Find out why a Session or an Actor fails in Agent Substrate, from read-only checks of the cluster, and report the root cause with evidence. |

Installing the plugin only adds instructions to your assistant. Nothing changes in your cluster until you ask for it, and the skills tell the assistant to show you each change and wait for your approval before it applies one.

## Before you begin

1. Use one of these assistants: Claude Code, GitHub Copilot (in Copilot CLI or in VS Code), the OpenAI Codex CLI, the Grok Build CLI, or the Pi coding agent.
2. For tasks against a cluster, give the assistant a shell with `kubectl` and a kubeconfig for that cluster. The troubleshooting skill also uses the [`kubectl-ate`]({{< link path="setup" >}}) plugin, and the [GitHub CLI](https://cli.github.com/) to search for known issues when it is available.

## Install the plugin

The plugin comes from the kagent marketplace in the [kagent website repository](https://github.com/kagent-dev/website). For Claude Code, GitHub Copilot, and Codex, add the marketplace once, and then install the plugin from it. Grok Build installs the plugin folder straight from the repository, and Pi installs it from a local copy.

{{< tabs >}}
{{% tab name="Claude Code" %}}
In a Claude Code session, add the marketplace and install the plugin:

```text
/plugin marketplace add kagent-dev/website
/plugin install kagent@kagent-dev
```

From a shell, run `claude plugin marketplace add kagent-dev/website` and `claude plugin install kagent@kagent-dev`.
{{% /tab %}}

{{% tab name="GitHub Copilot" %}}
In GitHub Copilot CLI, run:

```bash
copilot plugin marketplace add kagent-dev/website
copilot plugin install kagent@kagent-dev
```

In VS Code, run **Chat: Manage Plugin Marketplaces** from the Command Palette, select **Add Marketplace...**, enter `kagent-dev/website`, and then install `kagent` from the **Customize** view of the Chat panel.
{{% /tab %}}

{{% tab name="Codex" %}}
From a shell, add the marketplace and install the plugin:

```bash
codex plugin marketplace add kagent-dev/website
codex plugin add kagent@kagent-dev
```

You can also install it in a Codex session: run `/plugins`, open the **kagent-dev** tab, and install `kagent`.
{{% /tab %}}

{{% tab name="Grok Build" %}}
From a shell, install the plugin folder from the repository:

```bash
grok plugin install 'kagent-dev/website#plugins/kagent' --trust
```

The `#plugins/kagent` suffix tells Grok Build where the plugin lives in the repository. Grok Build installs a plugin only with `--trust`: without it, the command shows the source and a warning, and then stops. Trusting the plugin lets Grok Build load everything in it, so review the [plugin folder](https://github.com/kagent-dev/website/tree/main/plugins/kagent) before you install. It contains two skills, and no hooks or MCP servers.

Grok Build also reads plugins that you installed in Claude Code. If the plugin is already installed there, you can skip this step. Installing it anyway does not list the skills twice.
{{% /tab %}}

{{% tab name="Pi" %}}
Pi installs packages from npm, a Git repository root, or a local folder. The plugin is a folder inside the website repository, so check out only that folder and install it from your copy:

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/kagent-dev/website ~/.pi/kagent-website
git -C ~/.pi/kagent-website sparse-checkout set plugins/kagent
pi install ~/.pi/kagent-website/plugins/kagent
```

Pi loads the skills from the `skills/` folder of the package. To install the plugin for one project only, add `-l` to `pi install`.
{{% /tab %}}
{{< /tabs >}}

## Check that the plugin loads

Start a new session, and ask the assistant to describe your installation without changing it.

{{< tabs >}}
{{% tab name="Claude Code" %}}
```text
/kagent:kagent Check which kagent and Agent Substrate versions run in my current cluster, and list my agents. Do not change anything.
```

Plugin skills carry the plugin's name, so you invoke them as `/kagent:kagent` and `/kagent:agent-substrate-troubleshoot`.
{{% /tab %}}

{{% tab name="GitHub Copilot" %}}
```text
Use the kagent skill. Check which kagent and Agent Substrate versions run in my current cluster, and list my agents. Do not change anything.
```

In Copilot CLI, `/skills list` shows the two skills once the plugin is installed.
{{% /tab %}}

{{% tab name="Codex" %}}
```text
Use the kagent skill. Check which kagent and Agent Substrate versions run in my current cluster, and list my agents. Do not change anything.
```

Run `/skills` to see the two skills, or type `$` to pick one and mention it in your prompt. From a shell, `codex plugin list` shows the plugin as `installed, enabled`.
{{% /tab %}}

{{% tab name="Grok Build" %}}
```text
Use the kagent skill. Check which kagent and Agent Substrate versions run in my current cluster, and list my agents. Do not change anything.
```

Run `/skills` in a session, or `grok inspect` from a shell, to see the two skills with `plugin: kagent` next to them.
{{% /tab %}}

{{% tab name="Pi" %}}
```text
/skill:kagent Check which kagent and Agent Substrate versions run in my current cluster, and list my agents. Do not change anything.
```

Pi registers each skill as a command, so you invoke them as `/skill:kagent` and `/skill:agent-substrate-troubleshoot`.
{{% /tab %}}
{{< /tabs >}}

A skill with the same name that is installed directly in your project hides the plugin's skill. If the assistant does not find a skill, check for one, and start a new session.

## Try it

Paste a prompt into your assistant. You do not need to name the skill: the assistant loads it when the task matches.

### Install kagent on a local cluster

```text
Create a local kind cluster and install kagent on it with Anthropic as the model provider.
My API key is in the ANTHROPIC_API_KEY environment variable. Verify the installation,
and tell me how to open the kagent UI.
```

### Build an agent

```text
Build a kagent agent named release-notes that turns a list of commit subjects into release
notes. Show me the manifests before you apply them, then create a Session and test it
with three sample commits.
```

### Run code in a sandbox

```text
Use a kagent sandbox to run the tests in ./scripts/test_parse.py against ./data/sample.json.
Bring the results back here, and delete the sandbox when you are done.
```

### Find out why an agent is not ready

```text
My kagent agent cve-watch has been Preparing for ten minutes. Find out why, and tell me
what to change. Do not change anything yet.
```

### Troubleshoot a Session that fails

```text
My agent is Ready, but every Session I create on it fails. Find out whether the problem is
in kagent or in Agent Substrate, and give me a report with the root cause and evidence.
```

## Let your assistant use kagent directly

The skills teach your assistant to drive kagent through `kubectl` and the kagent CLI. To let it also call your agents and create sandboxes as tools, connect it to the [kagent MCP server]({{< link path="features/mcp-server" >}}). The `kagent` skill knows the MCP server's sandbox tools, so it uses them when the connection is there.

## Update or remove the plugin

| Assistant | Update | Remove |
| --- | --- | --- |
| Claude Code | `claude plugin update kagent@kagent-dev` | `claude plugin uninstall kagent@kagent-dev` |
| GitHub Copilot CLI | `copilot plugin update kagent` | `copilot plugin uninstall kagent` |
| Codex | `codex plugin marketplace upgrade kagent-dev`, then `codex plugin add kagent@kagent-dev` | `codex plugin remove kagent@kagent-dev` |
| Grok Build | `grok plugin update kagent` | `grok plugin uninstall kagent` |
| Pi | `git -C ~/.pi/kagent-website pull`, then start a new session | `pi remove ~/.pi/kagent-website/plugins/kagent`, then `rm -rf ~/.pi/kagent-website` |

Removing the plugin does not change your cluster: agents, Sessions, and sandboxes that the assistant created stay until you delete them.

The plugin is maintained in the [kagent website repository](https://github.com/kagent-dev/website/tree/main/plugins/kagent). To report a problem or suggest a change, [open an issue](https://github.com/kagent-dev/website/issues/new).

## Next steps

{{< cards cols="3" >}}
  {{< card title="Quickstart" subtitle="Install kagent yourself, step by step." path="/quickstart/" icon="terminal" >}}
  {{< card title="kagent MCP server" subtitle="Call your agents and sandboxes from your assistant." path="/features/mcp-server/" icon="chat-alt-2" >}}
  {{< card title="Tutorials" subtitle="Use cases and short tutorials to try with your assistant." path="/tutorials/" icon="/icons/tutorial-plugin.svg" >}}
{{< /cards >}}
