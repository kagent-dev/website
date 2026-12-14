---
title: Build a personal AI assistant
description: Build an assistant that knows how you like to work, can check the weather, and sends you a plan for the day every morning.
weight: 10
author: kagent.dev
# Each step has a kagent UI tab and a YAML tab. Picking a tab in one step
# picks it in every step.
tabs:
  sync: true
# Values for the shared tutorial snippets (talk-to-agent.md, grpcurl-schedule.md).
tutorial:
  agent: "personal-assistant"
  task: "What is the weather in Toronto today?"
  reply: "The agent calls the weather tool and answers in its own voice."
  schedule:
    name: "morning-brief"
    cron: "0 8 * * *"
    at: "8:00"
    prompt: "Give me a short plan for today: three priorities and one reminder to take a break. Include the weather in Toronto."
aliases:
  - /kagent/latest/get-started/personal-assistant/
---

{{< tutorial-banner >}}

## About this tutorial

Build an assistant of your own from start to finish in the kagent UI. You give it a personality, a weather tool so that it can do more than talk, and a morning routine that runs without you asking.

By the end, you have one agent, `personal-assistant`, that answers in your style, looks up the weather, and leaves a plan for your day in a conversation every morning. Under the hood, that agent is an inline AgentTemplate (its model, prompt, and tools) paired with the `kagent-default` Harness (where it runs). For how these pieces fit, see [About agents]({{< link path="features/agents/about" >}}) and [Core concepts]({{< link path="overview/core-concepts" >}}).

**Time:** about 15 minutes.

## Before you begin

{{< reuse "kagent-docs/snippets/usecase-setup.md" >}}

The weather tool is a public server, so your cluster must be able to reach the internet.

{{% steps %}}

## Create the assistant

Build the agent step by step in the kagent UI, or apply the same resources as YAML and talk to the agent with the kagent CLI. The tab that you pick applies to every step on the page.

Start with who the assistant is. Its system prompt is where you describe how it should behave.

{{< tabs >}}
{{% tab name="kagent UI" %}}
Open the kagent UI.

{{< reuse "kagent-docs/snippets/open-ui.md" >}}

Then create the assistant.

{{< reuse-image src="img/kagent-ui-build-agent.gif" alt="The kagent UI creating an agent named personal-assistant with an inline template, then opening its chat page" caption="Figure: Creating the personal assistant, sped up" >}}

1. In the sidebar, click **Agents**, and then click **New Agent**.

2. In the **Name** field, enter `personal-assistant`. Leave the **Namespace** as `kagent`, and leave **Shared harness** set to `kagent-default`.

3. In the **Template** section, select **Inline**, and fill in the template.

   | Field | Value |
   | --- | --- |
   | **Model configuration** | `kagent/default-model-config` |
   | **Description** | `My personal assistant` |
   | **System prompt** | `You are my personal assistant. Be friendly and concise. Help me plan my day, draft messages, and answer questions.` |

   Make the prompt your own. Tell the assistant what you do, how long its answers should be, and anything that it should always or never do.

4. Click **Create agent**, and then click **Refresh** until the status changes from **Preparing** to **Ready**.

5. Click the agent name to open its chat page, and say hello. Ask it to draft a message or to plan a task.
{{% /tab %}}

{{% tab name="YAML" %}}
Every step in the kagent UI creates Kubernetes resources, apart from the schedule. Apply the same resources from the command line instead, for example to keep them in a Git repository.

From the command line, you create the assistant and give it the weather tool in one go: apply the weather MCP server, and then the agent that uses it.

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

<details class="doc-details" open>
<summary>The personal-assistant agent, with the weather tool</summary>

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

## Give it the weather

An assistant that can only talk cannot tell you whether to take an umbrella. Tools come from Model Context Protocol (MCP) servers, so register a weather server, and then hand its tool to the assistant.

> [!NOTE]
> The weather server is a public demonstration server that the kagent project does not run. It can change or go away. When it has been idle, its first answer can take close to a minute, so these steps give it a 60-second connection timeout.

{{< tabs >}}
{{% tab name="kagent UI" %}}
{{< reuse-image src="img/kagent-ui-add-mcp-server.gif" alt="The kagent UI registering an MCP server named weather, expanding it to show the get_weather tool, then adding the server to the personal-assistant agent" caption="Figure: Registering the weather server and adding it to the assistant, sped up" >}}

1. In the sidebar, click **MCP Servers**, and then click **New Server**.

2. Fill in the form, and then click **Create server**.

   | Field | Value |
   | --- | --- |
   | **Name** | `weather` |
   | **Server URL** | `mcp-weather-1cyg.onrender.com/mcp` |
   | **TLS** | **HTTPS** |
   | **Connection timeout** | `60s` |

3. Click **Refresh** until the `weather` server shows `1` in the **Tools** column. Expand the row to see the tool, `get_weather`.

4. In the sidebar, click **Agents**. In the row of the `personal-assistant` agent, click the edit icon.

5. Under **Tools from MCP servers**, click **Add an MCP server**, and choose `kagent/weather`.

6. Click **Save agent**, and wait until the agent returns to **Ready**.

7. Open a **New chat** with the assistant, and ask `What is the weather in Toronto right now?`
{{% /tab %}}

{{% tab name="YAML" %}}
The YAML in the previous step already registered the weather server and gave its tool to the agent.

Talk to the agent from the command line, and ask about the weather.

{{< reuse "kagent-docs/snippets/talk-to-agent.md" >}}
{{% /tab %}}
{{< /tabs >}}

## Give it a morning routine

The assistant now answers when you ask. A schedule makes it start the conversation: every morning, it writes a plan for your day.

{{< tabs >}}
{{% tab name="kagent UI" %}}
{{< reuse-image src="img/kagent-ui-schedule.gif" alt="The kagent UI creating a daily schedule named morning-brief for the personal-assistant agent" caption="Figure: Creating the morning schedule, sped up" >}}

1. In the sidebar, click **Schedules**, and then click **New Schedule**.

2. From the **Agent** list, choose `kagent/personal-assistant`, and enter `morning-brief` in the **Name** field.

3. Set **Time zone** to your own, leave **Repeat** set to **Daily**, and set **At time** to when you start your day.

4. In the **Prompt** field, enter what you want every morning, such as the following.
   ```text
   Give me a short plan for today: three priorities and one reminder to take a break. Include the weather in Toronto.
   ```

5. Leave **Enable Schedule** on, and click **Create schedule**.

6. To see a brief now, click **Run** on the page of the schedule. Each run appears in the **Execution history** table, with a link to its conversation.
{{% /tab %}}

{{% tab name="YAML" %}}
{{< reuse "kagent-docs/snippets/grpcurl-schedule.md" >}}
{{% /tab %}}
{{< /tabs >}}

## Verify the assistant

1. Check that the agent is ready.
   ```bash
   kubectl get agent personal-assistant -n kagent
   ```

   Example output:
   ```console
   NAME                 READY   AGE
   personal-assistant   True    5m
   ```

2. Check that kagent accepted the weather server.
   ```bash
   kubectl get remotemcpserver weather -n kagent
   ```

   The `ACCEPTED` column shows `True`.

3. In the kagent UI, click **Schedules**, open `morning-brief`, and check that the **Execution history** lists the run that you started, with a link to its conversation.

{{% /steps %}}

## What you built

One agent with a prompt, a tool, and a schedule. Along the way, you used these features:

| Feature | What you did | Read more |
| --- | --- | --- |
| Agents and inline templates | Gave the agent its model and personality in one form | [About agents]({{< link path="features/agents/about" >}}), [System prompts]({{< link path="features/agents/system-prompts" >}}) |
| MCP tools | Registered a remote MCP server and handed its tool to the agent | [About tools]({{< link path="features/skills-and-mcp/about-tools" >}}) |
| Scheduled runs | Had the agent start a conversation every morning | [Scheduled runs]({{< link path="features/schedules" >}}) |

To take the assistant further:

| Idea | How |
| --- | --- |
| Give it more tools | Register another MCP server, as in [Add an MCP server]({{< link path="tutorials/add-tools-and-skills/add-an-mcp-server" >}}), and add it to the assistant. |
| Make it ask before it acts | Turn on approval for a tool, as in [Human in the loop]({{< link path="tutorials/build-and-configure/human-in-the-loop" >}}). |
| Share its voice with other agents | Keep its tone and rules in a [prompt library]({{< link path="tutorials/build-and-configure/prompt-library" >}}). |
| Run it on another model | Add a model configuration, and choose it in the assistant's edit form, as in [Run the agent on another model]({{< link path="build-your-first-agent#run-the-agent-on-another-model" >}}). |

## Clean up

Delete what this tutorial created.

1. In the kagent UI, click **Schedules**, and delete `morning-brief`. If you created it with grpcurl, see [Scheduled runs]({{< link path="features/schedules" >}}) for the `DeleteScheduledRun` call.

2. Delete the agent and the weather server.
   ```bash
   kubectl delete agent personal-assistant -n kagent
   kubectl delete remotemcpserver weather -n kagent
   ```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="tutorials/use-cases/k8s-sre" >}}` title="Build a K8s SRE" subtitle="Build an agent that investigates your cluster and asks before it acts." >}}
  {{< card link=`{{< link path="tutorials/use-cases/cve-agent" >}}` title="Build a CVE agent" subtitle="Build an agent that reports the newest exploited vulnerabilities." >}}
  {{< card link=`{{< link path="tutorials" >}}` title="Tutorials" subtitle="See every use case and single-task tutorial." >}}
{{< /cards >}}
