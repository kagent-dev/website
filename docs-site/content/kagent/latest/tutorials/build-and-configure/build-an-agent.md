---
title: Build an agent
description: Create a personal assistant agent in the kagent UI, then make its behavior reusable with a shared template.
weight: 10
author: kagent.dev
# Each step has a kagent UI tab and a YAML tab. Picking a tab in one step
# picks it in every step.
tabs:
  sync: true
aliases:
  - /kagent/latest/get-started/build-an-agent/
---

{{< tutorial-banner >}}

## About this tutorial

Build your first agent in the kagent UI: a personal assistant that you create from one form. Then turn its behavior into a shared template that other agents can reuse.

An agent has two halves. A **template** describes what the agent does: its model, its system prompt, and its tools. A **harness** describes where and how the agent runs. `kagent install` creates a `kagent-default` harness for you, so the first agent needs only the template half.

For how templates, harnesses, and agents fit together, see [About agents]({{< link path="features/agents/about" >}}). To build the same kind of agent from YAML and the CLI instead, see [Your first agent]({{< link path="tutorials/build-and-configure/your-first-agent" >}}).

**Time:** about 10 minutes.

## Before you begin

1. [Install kagent]({{< link path="setup" >}}).

{{% steps %}}

## Create a personal assistant

Follow each step in the kagent UI, or apply the same resources as YAML from the command line. The tab that you pick applies to every step on the page.

{{< tabs >}}
{{% tab name="kagent UI" %}}
Open the kagent UI.

{{< reuse "kagent-docs/snippets/open-ui.md" >}}

Then create the agent.

{{< reuse "kagent-docs/snippets/first-agent/ui.md" >}}

When the agent is ready, talk to it.

{{< reuse "kagent-docs/snippets/first-agent/ui-chat.md" >}}
{{% /tab %}}

{{% tab name="YAML" %}}
Every step in the kagent UI creates Kubernetes resources. Apply the same resources from the command line instead, for example to keep them in a Git repository.

<details class="doc-details" open>
<summary>The personal-assistant agent, with its behavior inline</summary>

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
EOF
```

</details>

To talk to the agent from the command line, see [Your first agent]({{< link path="tutorials/build-and-configure/your-first-agent" >}}).
{{% /tab %}}
{{< /tabs >}}

## Make the behavior reusable

The personal assistant keeps its behavior inline, so no other agent can use it. A shared **template** holds the same settings as an object of its own. Every agent that references the template gets its model, prompt, and tools, and a change to the template reaches all of them.

{{< tabs >}}
{{% tab name="kagent UI" %}}
{{< reuse-image src="img/kagent-ui-agent-template.gif" alt="The kagent UI creating an agent template named assistant-template, then an agent named team-assistant that references it" caption="Figure: Creating a shared template and an agent that references it, sped up" >}}

1. On the **Agents** page, click **New Template**.

2. Fill in the template, and then click **Create template**.

   | Field | Value |
   | --- | --- |
   | **Name** | `assistant-template` |
   | **Model configuration** | `kagent/default-model-config` |
   | **Description** | `A friendly, concise assistant` |
   | **System prompt** | `You are a personal assistant. Be friendly and concise. Help plan the day, draft messages, and answer questions.` |

   The template is listed on the **Templates** tab of the **Agents** page.

3. Click **New Agent**, and enter `team-assistant` in the **Name** field.

4. In the **Template** section, leave **Reference** selected, and choose `assistant-template` from the **Shared template** list.

5. Click **Create agent**, and then click **Refresh** until the agent is **Ready**.

The **Agents** list now shows both agents. The **Template** column reads `Inline` for `personal-assistant` and `assistant-template` for `team-assistant`.
{{% /tab %}}

{{% tab name="YAML" %}}
<details class="doc-details" open>
<summary>The shared template, and the team-assistant agent that references it</summary>

```yaml
kubectl apply -f - <<EOF
apiVersion: api.kagent.dev/v1alpha3
kind: AgentTemplate
metadata:
  name: assistant-template
  namespace: kagent
spec:
  description: A friendly, concise assistant
  modelConfig:
    name: default-model-config
  systemPrompt: You are a personal assistant. Be friendly and concise. Help plan the day, draft messages, and answer questions.
---
apiVersion: api.kagent.dev/v1alpha3
kind: Agent
metadata:
  name: team-assistant
  namespace: kagent
spec:
  harnessRef:
    name: kagent-default
  template:
    ref:
      name: assistant-template
EOF
```

</details>
{{% /tab %}}
{{< /tabs >}}

Both agents run on the `kagent-default` harness. A harness sets the runtime that compiles and runs a template, the image, and the worker pool that the agent's sessions are scheduled on. `kagent install` also creates the `codex-default` and `claude-default` harnesses, which run a template on those runtimes.

To create a harness of your own, click **New Harness** on the **Agents** page. For the options, see [Agent harness]({{< link path="features/agents/agent-harness" >}}).

## Verify the agents

1. Check that both agents are ready.
   ```bash
   kubectl get agent personal-assistant team-assistant -n kagent
   ```

   Example output:
   ```console
   NAME                READY   AGE
   personal-assistant  True    2m
   team-assistant      True    2m
   ```

2. Check that the shared template exists.
   ```bash
   kubectl get agenttemplate assistant-template -n kagent
   ```

3. In the kagent UI, click the name of each agent, and send it a message. Both answer in the same friendly, concise style.

{{% /steps %}}

## What you built

Two agents: one that keeps its behavior inline, and one that takes it from a shared template. Along the way, you used these features:

| Feature | What you did | Read more |
| --- | --- | --- |
| Agents and inline templates | Created an agent whose model and prompt live in the Agent itself | [About agents]({{< link path="features/agents/about" >}}) |
| Shared AgentTemplates | Moved the behavior into a template that several agents reference | [Core concepts]({{< link path="about/core-concepts" >}}) |
| Harnesses | Ran both agents on the `kagent-default` harness | [Agent harness]({{< link path="features/agents/agent-harness" >}}) |

## Clean up

The next tutorials, such as [Add an MCP server]({{< link path="tutorials/add-tools-and-skills/add-an-mcp-server" >}}) and [Schedule an agent]({{< link path="tutorials/build-and-configure/schedule-an-agent" >}}), reuse the `personal-assistant` agent. Keep it if you go on to them.

1. Delete the agent that references the template, and then the template.
   ```bash
   kubectl delete agent team-assistant -n kagent
   kubectl delete agenttemplate assistant-template -n kagent
   ```

2. Optional: Delete the personal assistant.
   ```bash
   kubectl delete agent personal-assistant -n kagent
   ```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="tutorials/add-tools-and-skills/add-an-mcp-server" >}}` title="Add an MCP server" subtitle="Give the personal assistant a weather tool from the UI." >}}
  {{< card link=`{{< link path="tutorials/build-and-configure/your-first-agent" >}}` title="Your first agent" subtitle="Build an agent from YAML and talk to it with the CLI." >}}
  {{< card link=`{{< link path="about/core-concepts" >}}` title="Core concepts" subtitle="Read how templates, harnesses, agents, and sessions fit together." >}}
{{< /cards >}}
