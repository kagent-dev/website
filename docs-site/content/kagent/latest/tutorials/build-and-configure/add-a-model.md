---
title: Add a model
description: Add a model from a second provider, and run an agent on it beside your default model.
weight: 20
author: kagent.dev
# Each step has a kagent UI tab and a YAML tab. Picking a tab in one step
# picks it in every step.
tabs:
  sync: true
aliases:
  - /kagent/latest/get-started/add-a-model/
---

{{< tutorial-banner >}}

## About this tutorial

**Use case:** your team wants to run an agent on a different provider, or to compare two models on the same task.

An agent reaches its model through a model configuration, which names a provider, a model, and where the API key is stored. The installation created one, `default-model-config`, from the API key that you set. In this tutorial, you add a second configuration for another provider in the kagent UI, and create an agent that uses it. Your other agents keep the model that they have.

This tutorial stands on its own. You do not need any of the use cases to follow it. For the settings of each provider, see [Configure models]({{< link path="setup/model-providers" >}}).

**Time:** about 10 minutes.

## Before you begin

1. [Install kagent]({{< link path="setup" >}}).
2. Have an API key for the provider that you want to add. This tutorial uses Anthropic.

{{% steps %}}

## Add the model

Follow each step in the kagent UI, or apply the same resources as YAML from the command line. The tab that you pick applies to every step on the page.

{{< tabs >}}
{{% tab name="kagent UI" %}}
Open the kagent UI.

{{< reuse "kagent-docs/snippets/open-ui.md" >}}

Then add the model.

{{< reuse-image src="img/kagent-ui-add-model.gif" alt="The kagent UI adding an Anthropic model configuration and listing it on the Models page" caption="Figure: Adding an Anthropic model configuration, sped up" >}}

1. In the sidebar, click **Models**, and then click **New Model**.

2. From the **Provider** list, choose a provider, such as **Anthropic**.

3. From the **Model** list, choose a model, such as `claude-sonnet-5-5`. To use a model that is not listed, type its name.

4. Leave **Name** empty to name the configuration after the model, and leave **Namespace** as `kagent`.

5. Under **Authentication**, leave **API key** selected, and enter your API key. kagent stores the key in a Kubernetes Secret that the controller creates.

6. Click **Create model**. The **Models** page lists the new configuration with its provider, its model, and the Secret that holds the key.
{{% /tab %}}

{{% tab name="YAML" %}}
Every step in the kagent UI creates Kubernetes resources. Apply the same resources from the command line instead, for example to keep them in a Git repository. In the UI, kagent creates the Secret for you. From the command line, you create it yourself.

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
{{% /tab %}}
{{< /tabs >}}

## Run an agent on the new model

Create an agent that uses the new configuration, so that you can try the model without changing the agents that you already have.

{{< tabs >}}
{{% tab name="kagent UI" %}}
1. In the sidebar, click **Agents**, and then click **New Agent**.

2. In the **Name** field, enter `second-opinion`.

3. In the **Template** section, select **Inline**, and fill in the template.

   | Field | Value |
   | --- | --- |
   | **Model configuration** | The configuration that you created, such as `kagent/claude-sonnet-5-5`. |
   | **Description** | `Answers on a second model` |
   | **System prompt** | `You are a concise, helpful assistant.` |

4. Click **Create agent**, and then click **Refresh** until the agent is **Ready**.

To compare the two models, send the same message to this agent and to an agent that uses `default-model-config`.

To move an existing agent to the new model instead, open the agent's edit form, choose the configuration from the **Model configuration** list, and click **Save agent**.
{{% /tab %}}

{{% tab name="YAML" %}}
From the command line, an agent picks its model in the `modelConfig` field of its AgentTemplate. Set the field to the name of the configuration that you created, such as `claude-sonnet-5-5`. For an AgentTemplate and an Agent to start from, see [Deploy an agent]({{< link path="deploy-an-agent" >}}).
{{% /tab %}}
{{< /tabs >}}

## Verify the model

1. Check that the model configuration exists, with the provider and model that you chose. If you named it differently, use your name.
   ```bash
   kubectl get modelconfig claude-sonnet-5-5 -n kagent
   ```

   Example output:
   ```console
   NAME                PROVIDER    MODEL
   claude-sonnet-5-5   Anthropic   claude-sonnet-5-5
   ```

2. If you created the `second-opinion` agent in the kagent UI, check that it is ready.
   ```bash
   kubectl get agent second-opinion -n kagent
   ```

   Example output:
   ```console
   NAME            READY   AGE
   second-opinion  True    2m
   ```

3. Click the agent name to open its chat page, and send it a message. The agent answers from the new model.

{{% /steps %}}

## What you built

A second model configuration, and an agent that runs on it while your other agents keep their model. Along the way, you used these features:

| Feature | What you did | Read more |
| --- | --- | --- |
| Model configurations | Added a ModelConfig for a second provider, with its API key in a Secret | [Configure models]({{< link path="setup/model-providers" >}}) |
| Agents and inline templates | Pointed one agent at the new configuration | [About agents]({{< link path="features/agents/about" >}}) |

## Clean up

1. Delete the agent, if you created it.
   ```bash
   kubectl delete agent second-opinion -n kagent
   ```

2. Delete the model configuration. Before you delete it, note the name of its Secret on the **Models** page. The YAML tab names the Secret `claude-sonnet-5-5`.
   ```bash
   kubectl delete modelconfig claude-sonnet-5-5 -n kagent
   ```

3. Delete the Secret that holds the API key.
   ```bash
   kubectl delete secret claude-sonnet-5-5 -n kagent
   ```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="setup/model-providers" >}}` title="Configure model providers" subtitle="Read the settings for each provider, and how to share a model across namespaces." >}}
  {{< card link=`{{< link path="tutorials" >}}` title="Tutorials" subtitle="See every use case and single-task tutorial." >}}
{{< /cards >}}
