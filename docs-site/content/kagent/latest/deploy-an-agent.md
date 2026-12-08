---
title: Deploy an agent
description: Deploy your first agent on the installation that you just set up, from the kagent UI or as Kubernetes resources.
weight: 8
author: kagent.dev
# Each step has a kagent UI tab and a YAML tab. Picking a tab in one step
# picks it in every step.
tabs:
  sync: true
# The steps live in snippets that other tutorials reuse:
# snippets/open-ui.md, snippets/first-agent/ui.md and ui-chat.md (also in
# tutorials/build-and-configure/build-an-agent.md), and
# snippets/first-agent/yaml-*.md (also in pages/get-started/your-first-agent.md).
---

{{< tutorial-banner >}}

With kagent installed, deploy your first agent. Both paths create a working agent and a conversation with it. In each step, choose how you work: **kagent UI** to create the agent from a form in the dashboard, or **YAML** to apply it as Kubernetes resources and talk to it with the CLI. The tab that you pick applies to every step on the page.

{{% steps %}}

## Before you begin

{{< tabs >}}
{{% tab name="kagent UI" %}}
1. [Install kagent]({{< link path="setup" >}}).
{{% /tab %}}

{{% tab name="YAML" %}}
{{< reuse "kagent-docs/snippets/first-agent/yaml-prereqs.md" >}}
{{% /tab %}}
{{< /tabs >}}

## Create an agent

{{< tabs >}}
{{% tab name="kagent UI" %}}
Open the kagent UI.

{{< reuse "kagent-docs/snippets/open-ui.md" >}}

Then create a personal assistant.

{{< reuse "kagent-docs/snippets/first-agent/ui.md" >}}
{{% /tab %}}

{{% tab name="YAML" %}}
{{< reuse "kagent-docs/snippets/first-agent/yaml-resources.md" >}}
{{% /tab %}}
{{< /tabs >}}

## Talk to your agent

{{< tabs >}}
{{% tab name="kagent UI" %}}
{{< reuse "kagent-docs/snippets/first-agent/ui-chat.md" >}}
{{% /tab %}}

{{% tab name="YAML" %}}
Create a Session.

{{< reuse "kagent-docs/snippets/first-agent/yaml-session.md" >}}

Then send messages to the Session.

{{< reuse "kagent-docs/snippets/first-agent/yaml-talk.md" >}}
{{% /tab %}}
{{< /tabs >}}

{{% /steps %}}

## Next steps

{{< cards cols="3" >}}
  {{< card title="Make the behavior reusable" subtitle="Move the agent's settings into a shared template that other agents use." path="/tutorials/build-and-configure/build-an-agent/#make-the-behavior-reusable" icon="/icons/tutorial-agent.svg" >}}
  {{< card title="Add an MCP server" subtitle="Give your agent tools from a server." path="/tutorials/add-tools-and-skills/add-an-mcp-server/" icon="/icons/tutorial-mcp.svg" >}}
  {{< card title="Your first MCP tool" subtitle="Bind a Model Context Protocol tool to an AgentTemplate in YAML." path="/tutorials/add-tools-and-skills/your-first-mcp-tool/" icon="chip" >}}
{{< /cards >}}

For more use cases and tutorials, see [Tutorials]({{< link path="tutorials" >}}).
