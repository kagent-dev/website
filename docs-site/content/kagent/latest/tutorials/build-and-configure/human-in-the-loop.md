---
title: Human in the loop
description: Make an agent stop and ask for your approval before it runs a tool, in the kagent UI.
weight: 50
author: kagent.dev
# Each step has a kagent UI tab and a YAML tab. Picking a tab in one step
# picks it in every step.
tabs:
  sync: true
aliases:
  - /kagent/latest/get-started/human-in-the-loop/
---

{{< tutorial-banner >}}

## About this tutorial

Some agents only answer questions. Others call tools that change something, cost money, or read sensitive data. For those, you can put a person in the loop: the agent stops before it runs the tool, shows you what it wants to do, and continues only after you approve.

In this tutorial, you turn on approval for the weather tool of the personal assistant, and then approve a call in the chat. The weather tool is harmless, which makes it a safe one to practice on. For how a pause works, see [Human in the loop]({{< link path="features/agents/human-in-the-loop" >}}).

**Time:** about 5 minutes.

## Before you begin

1. Complete [Build an agent]({{< link path="tutorials/build-and-configure/build-an-agent" >}}) and [Add an MCP server]({{< link path="tutorials/add-tools-and-skills/add-an-mcp-server" >}}), so that the `personal-assistant` agent has the weather tool.

{{% steps %}}

## Require approval for a tool

Follow each step in the kagent UI, or apply the same resources as YAML from the command line. The tab that you pick applies to every step on the page.

{{< tabs >}}
{{% tab name="kagent UI" %}}
Open the kagent UI.

{{< reuse "kagent-docs/snippets/open-ui.md" >}}

Then turn on approval for the weather tools.

{{< reuse-image src="img/kagent-ui-require-approval.gif" alt="The kagent UI editing the personal-assistant agent and selecting Require approval on its weather tools" caption="Figure: Turning on approval for the agent's weather tools, sped up" >}}

1. In the sidebar, click **Agents**. In the row of the `personal-assistant` agent, click the edit icon.

2. Under **Tools from MCP servers**, find the row of the `kagent/weather` server, and select **Require approval**.

   Approval belongs to the row, not to one tool. It covers every tool that the row lists, or every tool on the server when the list is left on **All tools**.

3. Click **Save agent**, and wait until the agent returns to **Ready**.
{{% /tab %}}

{{% tab name="YAML" %}}
Every step in the kagent UI creates Kubernetes resources. Apply the same resources from the command line instead, for example to keep them in a Git repository. Approval is the `requireApproval` field of a tool binding.

<details class="doc-details" open>
<summary>The personal-assistant agent, with approval on its weather tools</summary>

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
            requireApproval: true
            server:
              kind: RemoteMCPServer
              name: weather
EOF
```

</details>
{{% /tab %}}
{{< /tabs >}}

## Approve a tool call

{{< tabs >}}
{{% tab name="kagent UI" %}}
1. Click the agent name to open its chat page, and start a **New chat**.

2. Ask something that needs the tool, such as `What is the weather in Toronto right now?`

3. The agent stops, and the chat shows that the agent is asking permission to run a tool, with the name of the tool. Click **Approve** to let the call run. The agent then finishes its answer.

   To refuse instead, click **Reject**. You can type a reason, and then click **Send rejection**. The agent receives the reason and carries on without the tool.
{{% /tab %}}

{{% tab name="YAML" %}}
You approve or reject a call in the chat of the kagent UI. Follow the steps in the kagent UI tab. To answer a pause from a client of your own instead, see [Implement a client that supports human approval]({{< link path="features/agents/human-in-the-loop#implement-a-client-that-supports-human-approval" >}}).
{{% /tab %}}
{{< /tabs >}}

## Mix free tools and approved tools

One server can supply both kinds.

{{< tabs >}}
{{% tab name="kagent UI" %}}
Add the server twice: once with the tools that the agent can use freely, and once with the tools that need approval, with **Require approval** selected on the second row. [Build a K8s SRE]({{< link path="tutorials/use-cases/k8s-sre" >}}) does this with the Kubernetes tools.
{{% /tab %}}

{{% tab name="YAML" %}}
List the server twice in `tools`: once with the tools that the agent can use freely, and once with the tools that need approval, with `requireApproval: true` on the second binding. [Build a K8s SRE]({{< link path="tutorials/use-cases/k8s-sre" >}}) does this with the Kubernetes tools.
{{% /tab %}}
{{< /tabs >}}

Agents on the `codex` and `claude` harnesses accept each server only once, so approval there covers the whole server.

## Verify that the agent asks first

1. Check that the agent is ready after the change.
   ```bash
   kubectl get agent personal-assistant -n kagent
   ```

   Example output:
   ```console
   NAME                READY   AGE
   personal-assistant  True    2m
   ```

2. Check that the weather tool binding requires approval.
   ```bash
   kubectl get agent personal-assistant -n kagent -o jsonpath='{.spec.template.inline.tools[0].mcp.requireApproval}'
   ```

   Example output:
   ```console
   true
   ```

3. In a **New chat**, ask `What is the weather in Toronto right now?` The agent stops before it calls the tool and waits for you to click **Approve** or **Reject**.

{{% /steps %}}

## What you built

An agent that stops for your approval before it runs a tool. Along the way, you used these features:

| Feature | What you did | Read more |
| --- | --- | --- |
| Tool approval | Set `requireApproval` on an MCP tool binding, then approved and rejected calls | [Human in the loop]({{< link path="features/agents/human-in-the-loop" >}}) |
| MCP tools | Bound the weather server's tools to the agent | [About tools]({{< link path="features/skills-and-mcp/about-tools" >}}) |

## Clean up

1. To let the agent call the weather tool freely again, open its edit form, clear **Require approval** on the `kagent/weather` row, and click **Save agent**. From the command line, apply the YAML again without the `requireApproval` line.

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="features/agents/human-in-the-loop" >}}` title="Human in the loop" subtitle="Read how pauses work, which harnesses support them, and how to build a client that answers them." >}}
  {{< card link=`{{< link path="tutorials/use-cases/k8s-sre" >}}` title="Build a K8s SRE" subtitle="Build an agent that asks before it changes the cluster." >}}
{{< /cards >}}
