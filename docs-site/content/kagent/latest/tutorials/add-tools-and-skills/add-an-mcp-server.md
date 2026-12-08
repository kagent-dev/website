---
title: Add an MCP server
description: Register a Model Context Protocol server and give its tools to your agent.
weight: 10
author: kagent.dev
# Each step has a kagent UI tab and a YAML tab. Picking a tab in one step
# picks it in every step.
tabs:
  sync: true
aliases:
  - /kagent/latest/get-started/add-an-mcp-server/
---

{{< tutorial-banner >}}

## About this tutorial

A system prompt tells an agent how to behave. Tools tell it what it can do. In this tutorial, you register a weather {{< gloss "Model Context Protocol" >}}Model Context Protocol{{< /gloss >}} (MCP) server in the kagent UI, and give its tool to the personal assistant from [Build an agent]({{< link path="tutorials/build-and-configure/build-an-agent" >}}).

A registered server is a RemoteMCPServer resource. kagent connects to it, reads its tool list, and lets any agent in the namespace bind those tools, without an egress policy. For how agents use tools, see [About tools]({{< link path="features/skills-and-mcp/about-tools" >}}) and [Core concepts]({{< link path="about/core-concepts" >}}).

To bind a tool from YAML instead, see [Your first MCP tool]({{< link path="tutorials/add-tools-and-skills/your-first-mcp-tool" >}}).

**Time:** about 10 minutes.

## Before you begin

1. Complete [Build an agent]({{< link path="tutorials/build-and-configure/build-an-agent" >}}), so that the `personal-assistant` agent exists.
2. Make sure that your cluster can reach the internet. The weather server in this tutorial is a public demonstration server that the kagent project does not run, so it can change or go away. Any MCP server that speaks streamable HTTP or SSE works the same way.

{{% steps %}}

## Register the MCP server

Follow each step in the kagent UI, or apply the same resources as YAML from the command line. The tab that you pick applies to every step on the page.

{{< tabs >}}
{{% tab name="kagent UI" %}}
Open the kagent UI.

{{< reuse "kagent-docs/snippets/open-ui.md" >}}

Then register the MCP server.

{{< reuse-image src="img/kagent-ui-add-mcp-server.gif" alt="The kagent UI registering an MCP server named weather, expanding it to show the get_weather tool, then adding the server to the personal-assistant agent" caption="Figure: Registering the weather server and adding it to the agent, sped up" >}}

1. In the sidebar, click **MCP Servers**, and then click **New Server**.

2. Fill in the form.

   | Field | Value |
   | --- | --- |
   | **Name** | `weather` |
   | **Namespace** | `kagent` |
   | **Server URL** | `mcp-weather-1cyg.onrender.com/mcp` |
   | **TLS** | **HTTPS**. The scheme in front of the URL changes to `https://`. |
   | **Use streamable HTTP instead of SSE** | Selected, which is the default. |
   | **Connection timeout** | `60s`. When the server has been idle, its first answer can take close to a minute. |

3. Click **Create server**. kagent connects to the server and reads its list of tools.

4. On the **MCP servers** page, click **Refresh** until the `weather` server shows `1` in the **Tools** column. Expand the row to see the tool, `get_weather`, which returns the current weather for a pair of GPS coordinates.
{{% /tab %}}

{{% tab name="YAML" %}}
Every step in the kagent UI creates Kubernetes resources. Apply the same resources from the command line instead, for example to keep them in a Git repository.

<details class="doc-details" open>
<summary>The weather MCP server</summary>

```yaml
kubectl apply -f - <<EOF
apiVersion: api.kagent.dev/v1alpha3
kind: RemoteMCPServer
metadata:
  name: weather
  namespace: kagent
spec:
  description: Current weather for a pair of GPS coordinates
  protocol: STREAMABLE_HTTP
  url: https://mcp-weather-1cyg.onrender.com/mcp
  # The server can take close to a minute to answer after it has been idle.
  timeout: 60s
  terminateOnClose: true
EOF
```

</details>
{{% /tab %}}
{{< /tabs >}}

## Give the tool to your agent

An agent does not need an egress policy to reach a model or a registered MCP server.

{{< tabs >}}
{{% tab name="kagent UI" %}}
1. In the sidebar, click **Agents**. In the row of the `personal-assistant` agent, click the edit icon.

2. Under **Tools from MCP servers**, click **Add an MCP server**, and choose `kagent/weather` from the **MCP server** list.

   Leave the tool list on **All tools** to expose every tool from the server. To expose only some tools, choose them from that list. To make the agent pause for your approval before it runs a tool, select **Require approval**.

3. Click **Save agent**. The agent shows the **Updating** status while kagent prepares a new revision, and then returns to **Ready**.

4. Click the agent name to open its chat page, and ask about the weather, such as `What is the weather in Toronto right now?`.
{{% /tab %}}

{{% tab name="YAML" %}}
<details class="doc-details" open>
<summary>The personal-assistant agent, with the weather tools</summary>

```yaml
kubectl apply -f - <<EOF
apiVersion: api.kagent.dev/v1alpha3
kind: Agent
metadata:
  name: personal-assistant
  namespace: kagent
spec:
  harnessRef:
    name: kagent-default
  template:
    inline:
      description: My personal assistant
      modelConfig:
        name: default-model-config
      systemPrompt: |-
        You are my personal assistant. Be friendly and concise. Help me plan my day, draft messages, and answer questions.
      tools:
        - mcp:
            server:
              kind: RemoteMCPServer
              name: weather
EOF
```

</details>
{{% /tab %}}
{{< /tabs >}}

## Verify the tool

1. Check that kagent accepted the weather server.
   ```bash
   kubectl get remotemcpserver weather -n kagent
   ```

   The `ACCEPTED` column shows `True`.

2. Check that the agent is ready again after the change.
   ```bash
   kubectl get agent personal-assistant -n kagent
   ```

   Example output:
   ```console
   NAME                 READY   AGE
   personal-assistant   True    10m
   ```

3. In the kagent UI, open a **New chat** with `personal-assistant`, and ask `What is the weather in Toronto right now?` The conversation shows a `get_weather` tool call before the answer.

{{% /steps %}}

## What you built

An agent that calls a tool from a remote MCP server. Along the way, you used these features:

| Feature | What you did | Read more |
| --- | --- | --- |
| Remote MCP servers | Registered a server that speaks streamable HTTP, with a connection timeout | [About tools]({{< link path="features/skills-and-mcp/about-tools" >}}) |
| Tool bindings | Gave the agent the server's tools, all of them or a chosen few | [About tools]({{< link path="features/skills-and-mcp/about-tools#mcp-tools" >}}) |

## Clean up

If you go on to [Human in the loop]({{< link path="tutorials/build-and-configure/human-in-the-loop" >}}), keep these resources, because that tutorial reuses them.

1. Delete the agent and the weather server.
   ```bash
   kubectl delete agent personal-assistant -n kagent
   kubectl delete remotemcpserver weather -n kagent
   ```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="tutorials/add-tools-and-skills/your-first-mcp-tool" >}}` title="Your first MCP tool" subtitle="Bind a tool to an AgentTemplate from YAML." >}}
  {{< card link=`{{< link path="tutorials/build-and-configure/prompt-library" >}}` title="Create a prompt library" subtitle="Keep reusable prompt text in one place." >}}
  {{< card link=`{{< link path="features/skills-and-mcp" >}}` title="Skills and MCP" subtitle="Read about the ways to give an agent tools and know-how." >}}
{{< /cards >}}
