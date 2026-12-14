---
title: Build your first agent
description: Create a personal assistant agent, talk to it, run it on a model from another provider, and make its behavior reusable with a shared template.
weight: 8
author: kagent.dev
# Each step has a kagent UI tab and a YAML tab. Picking a tab in one step
# picks it in every step.
tabs:
  sync: true
# Values for the shared talk-to-agent snippet in the YAML tab.
tutorial:
  agent: "personal-assistant"
  task: "What can you help me with?"
  reply: "The agent answers as your personal assistant."
# This page replaces Deploy an agent, Build an agent, and Add a model. It reuses
# snippets/open-ui.md, snippets/first-agent/ui.md and ui-chat.md, and
# snippets/first-agent/yaml-prereqs.md, which other pages share.
aliases:
  - /kagent/latest/deploy-an-agent/
  - /kagent/latest/tutorials/build-and-configure/build-an-agent/
  - /kagent/latest/get-started/build-an-agent/
  - /kagent/latest/tutorials/build-and-configure/add-a-model/
  - /kagent/latest/get-started/add-a-model/
---

{{< tutorial-banner >}}

## About this tutorial

Build your first agent on the installation that you just set up: a personal assistant that you create from one form or one manifest. Then talk to it, move it to a model from another provider, and turn its behavior into a shared template that other agents can reuse.

An agent has two halves. A **template** describes what the agent does: its model, its system prompt, and its tools. A **harness** describes where and how the agent runs. `kagent install` creates a `kagent-default` harness for you, so the first agent needs only the template half. For how templates, harnesses, and agents fit together, see [About agents]({{< link path="features/agents/about" >}}).

In each step, choose how you work: **kagent UI** to use the forms in the dashboard, or **YAML** to apply Kubernetes resources and talk to the agent with the kagent CLI. The tab that you pick applies to every step on the page. To build every resource yourself, including a Harness of your own, see [Your first agent]({{< link path="tutorials/build-and-configure/your-first-agent" >}}).

**Time:** about 15 minutes.

{{% steps %}}

## Before you begin

{{< tabs >}}
{{% tab name="kagent UI" %}}
1. [Install kagent]({{< link path="setup" >}}).
2. For the step that runs the agent on another model, have an API key for a second provider. This tutorial uses Anthropic.
{{% /tab %}}

{{% tab name="YAML" %}}
{{< reuse "kagent-docs/snippets/first-agent/yaml-prereqs.md" >}}

For the step that runs the agent on another model, also have an API key for a second provider. This tutorial uses Anthropic.
{{% /tab %}}
{{< /tabs >}}

## Create a personal assistant

{{< tabs >}}
{{% tab name="kagent UI" %}}
Open the kagent UI.

{{< reuse "kagent-docs/snippets/open-ui.md" >}}

Then create the agent.

{{< reuse "kagent-docs/snippets/first-agent/ui.md" >}}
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

kagent builds a snapshot of the agent's runtime before it reports the agent ready, which usually takes less than a minute.
{{% /tab %}}
{{< /tabs >}}

## Talk to your agent

Each conversation with an agent is a Session.

{{< tabs >}}
{{% tab name="kagent UI" %}}
{{< reuse "kagent-docs/snippets/first-agent/ui-chat.md" >}}
{{% /tab %}}

{{% tab name="YAML" %}}
{{< reuse "kagent-docs/snippets/talk-to-agent.md" >}}

To send a follow-up message, run `kagent agent invoke` again with the same Session ID. The Session keeps the earlier turns in context.
{{% /tab %}}
{{< /tabs >}}

## Run the agent on another model

An agent reaches its model through a model configuration, which names a provider, a model, and where the API key is stored. The installation created one, `default-model-config`, from the API key that you set. Add a configuration for a second provider, and move the personal assistant to it. For the settings of each provider, see [Configure models]({{< link path="setup/model-providers" >}}).

{{< tabs >}}
{{% tab name="kagent UI" %}}
{{< reuse-image src="img/kagent-ui-add-model.gif" alt="The kagent UI adding an Anthropic model configuration and listing it on the Models page" caption="Figure: Adding an Anthropic model configuration, sped up" >}}

1. In the sidebar, click **Models**, and then click **New Model**.

2. From the **Provider** list, choose a provider, such as **Anthropic**.

3. From the **Model** list, choose a model, such as `claude-sonnet-5-5`. To use a model that is not listed, type its name.

4. Leave **Name** empty to name the configuration after the model, and leave **Namespace** as `kagent`.

5. Under **Authentication**, leave **API key** selected, and enter your API key. kagent stores the key in a Kubernetes Secret that the controller creates.

6. Click **Create model**. The **Models** page lists the new configuration with its provider, its model, and the Secret that holds the key.

7. In the sidebar, click **Agents**, and open the edit form of the `personal-assistant` agent. Choose the new configuration, such as `kagent/claude-sonnet-5-5`, from the **Model configuration** list, and click **Save agent**.
{{% /tab %}}

{{% tab name="YAML" %}}
In the UI, kagent creates the Secret for you. From the command line, you create it yourself.

1. Create the Secret with the API key, and the model configuration.

   <details class="doc-details" open>
   <summary>The Secret with the API key, and the model configuration</summary>

   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: v1
   kind: Secret
   metadata:
     name: claude-sonnet-5-5
     namespace: kagent
   stringData:
     ANTHROPIC_API_KEY: your-api-key-here
   ---
   apiVersion: api.kagent.dev/v1alpha3
   kind: ModelConfig
   metadata:
     name: claude-sonnet-5-5
     namespace: kagent
   spec:
     provider: Anthropic
     model: claude-sonnet-5-5
     apiKeySecret: claude-sonnet-5-5
     apiKeySecretKey: ANTHROPIC_API_KEY
     stream: true
   EOF
   ```

   </details>

2. Apply the personal assistant again, with its `modelConfig` set to the new configuration.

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
           name: claude-sonnet-5-5
         systemPrompt: |-
           You are my personal assistant. Be friendly and concise. Help me plan my day, draft messages, and answer questions.
   EOF
   ```
{{% /tab %}}
{{< /tabs >}}

The agent reports **Ready** again once kagent has prepared it for the new model. A new conversation with the agent runs on the new model. To compare two models on the same task instead, keep the personal assistant on `default-model-config`, and create a second agent that uses the new configuration.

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

Both agents run on the `kagent-default` harness. A harness sets the runtime that compiles and runs a template, the image, and the worker pool that the agent's sessions are scheduled on. `kagent install` also creates the `codex-default` and `claude-default` harnesses, which run a template on those runtimes. For the options, see [Agent harness]({{< link path="features/agents/agent-harness" >}}).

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

2. Check that the model configuration and the shared template exist.
   ```bash
   kubectl get modelconfig claude-sonnet-5-5 -n kagent
   kubectl get agenttemplate assistant-template -n kagent
   ```

3. Send each agent a message, in the kagent UI or with `kagent agent invoke`. Both answer in the same friendly, concise style, from their own models.

{{% /steps %}}

## What you built

Two agents: a personal assistant that keeps its behavior inline and runs on a model from a second provider, and a team assistant that takes its behavior from a shared template. Along the way, you used these features:

| Feature | What you did | Read more |
| --- | --- | --- |
| Agents and inline templates | Created an agent whose model and prompt live in the Agent itself | [About agents]({{< link path="features/agents/about" >}}) |
| Sessions | Talked to the agent, in the UI or with the kagent CLI | [Core concepts]({{< link path="overview/core-concepts" >}}) |
| Model configurations | Added a ModelConfig for a second provider, with its API key in a Secret, and moved the agent to it | [Configure models]({{< link path="setup/model-providers" >}}) |
| Shared AgentTemplates | Moved the behavior into a template that several agents reference | [Core concepts]({{< link path="overview/core-concepts" >}}) |
| Harnesses | Ran both agents on the `kagent-default` harness | [Agent harness]({{< link path="features/agents/agent-harness" >}}) |

## Clean up

The next tutorials, such as [Add an MCP server]({{< link path="tutorials/add-tools-and-skills/add-an-mcp-server" >}}) and [Schedule an agent]({{< link path="tutorials/build-and-configure/schedule-an-agent" >}}), reuse the `personal-assistant` agent. Keep it if you go on to them, and keep the model configuration that it runs on.

1. Delete the agent that references the template, and then the template.
   ```bash
   kubectl delete agent team-assistant -n kagent
   kubectl delete agenttemplate assistant-template -n kagent
   ```

2. Optional: Delete the personal assistant, the model configuration, and the Secret that holds its API key. If you created the configuration in the UI, note the name of its Secret on the **Models** page first. The YAML tab names the Secret `claude-sonnet-5-5`.
   ```bash
   kubectl delete agent personal-assistant -n kagent
   kubectl delete modelconfig claude-sonnet-5-5 -n kagent
   kubectl delete secret claude-sonnet-5-5 -n kagent
   ```

## Next steps

{{< cards cols="3" >}}
  {{< card title="Add an MCP server" subtitle="Give the personal assistant a weather tool." path="/tutorials/add-tools-and-skills/add-an-mcp-server/" icon="/icons/tutorial-mcp.svg" >}}
  {{< card title="Schedule an agent" subtitle="Run the personal assistant automatically." path="/tutorials/build-and-configure/schedule-an-agent/" icon="/icons/tutorial-schedule.svg" >}}
  {{< card title="Human in the loop" subtitle="Make an agent ask before it runs a tool." path="/tutorials/build-and-configure/human-in-the-loop/" icon="/icons/tutorial-approval.svg" >}}
{{< /cards >}}

For more use cases and tutorials, see [Tutorials]({{< link path="tutorials" >}}).
