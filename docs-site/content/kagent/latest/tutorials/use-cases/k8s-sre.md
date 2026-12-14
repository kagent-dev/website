---
title: Build a K8s SRE
description: Build a Kubernetes SRE agent that investigates the cluster on its own and asks for approval before it changes anything.
weight: 20
author: kagent.dev
# Each step has a kagent UI tab and a YAML tab. Picking a tab in one step
# picks it in every step.
tabs:
  sync: true
# Values for the shared tutorial snippets (talk-to-agent.md, grpcurl-schedule.md).
tutorial:
  agent: "k8s-sre"
  task: "Are any pods in the kagent namespace unhealthy?"
  reply: "The agent calls its read-only tools, such as `k8s_get_resources`, and explains what it found."
aliases:
  - /kagent/latest/get-started/k8s-sre/
---

{{< tutorial-banner >}}

## About this tutorial

Build an agent that works like a careful site reliability engineer. It reads the cluster on its own to find out what is wrong, and it stops to ask you before it changes anything.

kagent installs an MCP server, `kagent-tool-server`, with tools for Kubernetes. You give the agent two sets of those tools: read-only tools that it can call freely, and tools that change the cluster, which need your approval on every call. For how a tool call pauses for a person, see [Human in the loop]({{< link path="features/agents/human-in-the-loop" >}}). For how an agent is put together, see [About agents]({{< link path="features/agents/about" >}}).

**Time:** about 15 minutes.

## Before you begin

{{< reuse "kagent-docs/snippets/usecase-setup.md" >}}

{{% steps %}}

## Create the agent

Build the agent step by step in the kagent UI, or apply the same resources as YAML and talk to the agent with the kagent CLI. The tab that you pick applies to every step on the page.

{{< tabs >}}
{{% tab name="kagent UI" %}}
Open the kagent UI.

{{< reuse "kagent-docs/snippets/open-ui.md" >}}

Then create the agent.

{{< reuse-image src="img/kagent-ui-k8s-sre.gif" alt="The kagent UI creating an agent named k8s-sre with read-only Kubernetes tools and a second set of tools that require approval" caption="Figure: Creating the k8s-sre agent with two sets of tools, sped up" >}}

1. In the sidebar, click **Agents**, and then click **New Agent**.

2. In the **Name** field, enter `k8s-sre`. Leave the **Namespace** as `kagent`, and leave **Shared harness** set to `kagent-default`.

3. In the **Template** section, select **Inline**, and fill in the template.

   | Field | Value |
   | --- | --- |
   | **Model configuration** | `kagent/default-model-config` |
   | **Description** | `Kubernetes SRE that investigates before it acts` |

4. In the **System prompt** field, enter the following prompt.
   ```text
   You are a Kubernetes site reliability engineer.
   Investigate with your read-only tools before you suggest a change.
   Explain what you found, then propose the smallest fix.
   Never guess. When the tools cannot answer, say so.
   ```
{{% /tab %}}

{{% tab name="YAML" %}}
Every step in the kagent UI creates Kubernetes resources. Apply the same resources from the command line instead, for example to keep them in a Git repository.

<details class="doc-details" open>
<summary>The k8s-sre agent, with both sets of tools</summary>

```yaml
kubectl apply -f - <<EOF
apiVersion: api.kagent.dev/v1alpha3
kind: Agent
metadata:
  name: k8s-sre
  namespace: kagent
spec:
  harnessRef:
    name: kagent-default
  template:
    inline:
      description: Kubernetes SRE that investigates before it acts
      modelConfig:
        name: default-model-config
      systemPrompt: |-
        You are a Kubernetes site reliability engineer.
        Investigate with your read-only tools before you suggest a change.
        Explain what you found, then propose the smallest fix.
        Never guess. When the tools cannot answer, say so.
      tools:
        - mcp:
            server:
              kind: RemoteMCPServer
              name: kagent-tool-server
            tools:
              - k8s_get_resources
              - k8s_describe_resource
              - k8s_get_events
              - k8s_get_pod_logs
        - mcp:
            requireApproval: true
            server:
              kind: RemoteMCPServer
              name: kagent-tool-server
            tools:
              - k8s_scale
              - k8s_rollout
EOF
```

</details>
{{% /tab %}}
{{< /tabs >}}

## Give it read-only tools

{{< tabs >}}
{{% tab name="kagent UI" %}}
1. Under **Tools from MCP servers**, click **Add an MCP server**, and choose `kagent/kagent-tool-server` from the **MCP server** list.

2. From the tool list beside it, choose the tools that only read. Type part of a name to find a tool.

   | Tool | What it does |
   | --- | --- |
   | `k8s_get_resources` | Lists resources, such as pods and deployments. |
   | `k8s_describe_resource` | Describes one resource. |
   | `k8s_get_events` | Reads events. |
   | `k8s_get_pod_logs` | Reads the logs of a pod. |

   Leave **Require approval** cleared for this set.
{{% /tab %}}

{{% tab name="YAML" %}}
The manifest from [Create the agent](#create-the-agent) already includes this set. It is the first `mcp` entry under `tools`, which lists the four read-only tools and has no `requireApproval` field.
{{% /tab %}}
{{< /tabs >}}

## Give it tools that need approval

{{< tabs >}}
{{% tab name="kagent UI" %}}
1. Click **Add an MCP server** again, and choose `kagent/kagent-tool-server` a second time.

2. From the tool list, choose `k8s_scale` and `k8s_rollout`.

3. Select **Require approval**. The agent now pauses before each of these tools runs, and waits for you to approve or reject the call.

4. Click **Create agent**, and then click **Refresh** until the agent is **Ready**.
{{% /tab %}}

{{% tab name="YAML" %}}
The manifest from [Create the agent](#create-the-agent) already includes this set. It is the second `mcp` entry under `tools`, with `requireApproval: true` and the tools `k8s_scale` and `k8s_rollout`.
{{% /tab %}}
{{< /tabs >}}

## Ask it about the cluster

{{< tabs >}}
{{% tab name="kagent UI" %}}
1. Click the agent name, `k8s-sre`, to open its chat page.

2. Ask a question that the read-only tools can answer, such as `Are any pods in the kagent namespace unhealthy?`

3. Ask for a change, such as `Scale the kagent-ui deployment to 2 replicas.` The agent asks for your approval before it calls `k8s_scale`.
{{% /tab %}}

{{% tab name="YAML" %}}
{{< reuse "kagent-docs/snippets/talk-to-agent.md" >}}

The CLI cannot approve a tool call. When you ask the agent for a change, such as `Scale the kagent-ui deployment to 2 replicas.`, the turn pauses before `k8s_scale` runs. `kagent agent invoke` prints the agent's text and `Input required to continue this Session.`, and then exits. To see the agent ask first, and to approve or reject the call, ask for the change on the agent's chat page in the kagent UI, as in the kagent UI tab of this step.
{{% /tab %}}
{{< /tabs >}}

## Verify the agent

1. Check that the agent is ready.
   ```bash
   kubectl get agent k8s-sre -n kagent
   ```

   Example output:
   ```console
   NAME      READY   AGE
   k8s-sre   True    5m
   ```

2. Check that the agent binds both sets of tools, and that only the second set requires approval.
   ```bash
   kubectl get agent k8s-sre -n kagent \
     -o jsonpath='{range .spec.template.inline.tools[*]}{.mcp.requireApproval}{" "}{.mcp.tools}{"\n"}{end}'
   ```

   The first line lists the four read-only tools with no approval flag. The second line starts with `true` and lists `k8s_scale` and `k8s_rollout`.

3. On the agent's chat page in the kagent UI, ask for a change, such as `Scale the kagent-ui deployment to 2 replicas.` The agent stops and asks you to approve or reject the `k8s_scale` call. Reject it to leave the deployment as it is.

{{% /steps %}}

## What you built

An agent that investigates the cluster freely and asks before it changes anything. Along the way, you used these features:

| Feature | What you did | Read more |
| --- | --- | --- |
| Agents and inline templates | Gave the agent its model and SRE prompt in one form | [About agents]({{< link path="features/agents/about" >}}), [System prompts]({{< link path="features/agents/system-prompts" >}}) |
| MCP tools | Bound selected tools from the built-in `kagent-tool-server` | [About tools]({{< link path="features/skills-and-mcp/about-tools" >}}), [Tools ecosystem]({{< link path="reference/tools-ecosystem" >}}) |
| Human in the loop | Required approval on every call to the tools that change the cluster | [Human in the loop]({{< link path="features/agents/human-in-the-loop" >}}) |

## Clean up

1. Delete the agent. The `kagent-tool-server` is part of your installation, so leave it in place.
   ```bash
   kubectl delete agent k8s-sre -n kagent
   ```

2. If you approved a scale during the tutorial, scale the `kagent-ui` deployment back to the replica count that it had before.

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="features/agents/human-in-the-loop" >}}` title="Human in the loop" subtitle="Read how tool approval works." >}}
  {{< card link=`{{< link path="reference/tools-ecosystem" >}}` title="Tools ecosystem" subtitle="See every tool that the built-in server offers." >}}
  {{< card link=`{{< link path="tutorials/use-cases/scheduled-agent" >}}` title="Build a scheduled agent" subtitle="Have an agent report on the cluster every night." >}}
{{< /cards >}}
