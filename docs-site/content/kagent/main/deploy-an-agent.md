---
title: Deploy an agent
description: Deploy your first agent on the installation that you just set up, from the kagent UI or as Kubernetes resources.
weight: 8
author: kagent.dev
# Listed in the left nav under Get started (see the `sidebar` list on this
# version's landing page), so it stays out of the tree itself.
sidebarHidden: true
# The steps live in snippets that other tutorials reuse:
# snippets/open-ui.md, snippets/first-agent/ui.md (also in
# get-started/build-an-agent.md), and snippets/first-agent/yaml-*.md (also in
# pages/get-started/your-first-agent.md).
---

{{< tutorial-banner flow="AgentTemplate::what it does|Harness::where it runs|Agent::pairs one of each|Session::a conversation" >}}

With kagent installed, deploy your first agent. Both paths create a working agent and a conversation with it. Choose how you work: **kagent UI** to create it from a form in the dashboard, or **YAML** to apply it as Kubernetes resources and talk to it with the CLI.

<div class="choice-tabs">

{{< tabs >}}
{{% tab name="kagent UI" %}}
**Before you begin**

1. [Install kagent]({{< link path="install" >}}).

**Open the kagent UI**

{{< reuse "kagent-docs/snippets/open-ui.md" >}}

**Create a personal assistant**

{{< reuse "kagent-docs/snippets/first-agent/ui.md" >}}

{{% /tab %}}

{{% tab name="YAML" %}}
**Before you begin**

{{< reuse "kagent-docs/snippets/first-agent/yaml-prereqs.md" >}}

**Create a Harness, an AgentTemplate, and an Agent**

{{< reuse "kagent-docs/snippets/first-agent/yaml-resources.md" >}}

**Create a Session**

{{< reuse "kagent-docs/snippets/first-agent/yaml-session.md" >}}

**Talk to your agent**

{{< reuse "kagent-docs/snippets/first-agent/yaml-talk.md" >}}
{{% /tab %}}
{{< /tabs >}}

</div>

## Next steps

{{< cards cols="3" >}}
  {{< card title="Make the behavior reusable" subtitle="Move the agent's settings into a shared template that other agents use." path="/get-started/build-an-agent/#build-the-agent" icon="/icons/tutorial-agent.svg" >}}
  {{< card title="Add an MCP server" subtitle="Give your agent tools from a server." path="/get-started/add-an-mcp-server/" icon="/icons/tutorial-mcp.svg" >}}
  {{< card title="Your first MCP tool" subtitle="Bind a Model Context Protocol tool to an AgentTemplate in YAML." path="/get-started/your-first-mcp-tool/" icon="chip" >}}
{{< /cards >}}

For more use cases and tutorials, see [Guides and Tutorials]({{< link path="get-started" >}}).
