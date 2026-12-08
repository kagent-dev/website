---
title: Build a scheduled agent
description: Build an agent that writes a cluster health report every day, without being asked.
weight: 40
author: kagent.dev
# Each step has a kagent UI tab and a YAML tab. Picking a tab in one step
# picks it in every step.
tabs:
  sync: true
# Values for the shared tutorial snippets (talk-to-agent.md, grpcurl-schedule.md).
tutorial:
  agent: "cluster-reporter"
  task: "Write the cluster health report."
  reply: "The agent writes the same report that each scheduled run leaves."
  schedule:
    name: "nightly-health-report"
    cron: "0 22 * * *"
    at: "22:00"
    prompt: "Write the health report for all namespaces."
aliases:
  - /kagent/latest/get-started/scheduled-agent/
---

{{< tutorial-banner >}}

## About this tutorial

Build an agent that works on a timer. Every day, it reads the cluster, writes a short health report, and leaves the report in a conversation for you to read. Nobody has to ask.

The agent gets only tools that read, because nobody watches it while it runs. A schedule starts a new Session with the agent each time it fires. For how schedules work, see [Scheduled runs]({{< link path="features/schedules" >}}).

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

{{< reuse-image src="img/kagent-ui-scheduled-agent.gif" alt="The kagent UI creating an agent named cluster-reporter and a daily schedule that runs it" caption="Figure: Creating the cluster-reporter agent and its daily schedule, sped up" >}}

1. In the sidebar, click **Agents**, and then click **New Agent**.

2. In the **Name** field, enter `cluster-reporter`. Leave the **Namespace** as `kagent`, and leave **Shared harness** set to `kagent-default`.

3. In the **Template** section, select **Inline**, and fill in the template.

   | Field | Value |
   | --- | --- |
   | **Model configuration** | `kagent/default-model-config` |
   | **Description** | `Writes a short cluster health report` |

4. In the **System prompt** field, enter the following prompt.
   ```text
   You write a short health report for a Kubernetes cluster.
   List pods that are not Running or Ready, and recent Warning events.
   Keep the report under ten lines. If everything is healthy, say so in one line.
   ```

5. Under **Tools from MCP servers**, click **Add an MCP server**, and choose `kagent/kagent-tool-server`. From the tool list beside it, choose `k8s_get_resources` and `k8s_get_events`. An agent that runs unattended gets only tools that read.

6. Click **Create agent**, and then click **Refresh** until the agent is **Ready**.
{{% /tab %}}

{{% tab name="YAML" %}}
Every step in the kagent UI creates Kubernetes resources. Apply the same resources from the command line instead, for example to keep them in a Git repository.

<details class="doc-details" open>
<summary>The cluster-reporter agent</summary>

```yaml
kubectl apply -f - <<EOF
apiVersion: api.kagent.dev/v1alpha3
kind: Agent
metadata:
  name: cluster-reporter
  namespace: kagent
spec:
  harnessRef:
    name: kagent-default
  template:
    inline:
      description: Writes a short cluster health report
      modelConfig:
        name: default-model-config
      systemPrompt: |-
        You write a short health report for a Kubernetes cluster.
        List pods that are not Running or Ready, and recent Warning events.
        Keep the report under ten lines. If everything is healthy, say so in one line.
      tools:
        - mcp:
            server:
              kind: RemoteMCPServer
              name: kagent-tool-server
            tools:
              - k8s_get_resources
              - k8s_get_events
EOF
```

</details>

Then talk to the agent with the kagent CLI.

{{< reuse "kagent-docs/snippets/talk-to-agent.md" >}}
{{% /tab %}}
{{< /tabs >}}

## Schedule it

{{< tabs >}}
{{% tab name="kagent UI" %}}
1. In the sidebar, click **Schedules**, and then click **New Schedule**.

2. From the **Agent** list, choose `kagent/cluster-reporter`.

3. In the **Name** field, enter `nightly-health-report`.

4. Leave **Repeat** set to **Daily**, and set **At time** and **Time zone** to when you want the report.

5. In the **Prompt** field, enter `Write the health report for all namespaces.`

6. Leave **Enable Schedule** on, and click **Create schedule**.
{{% /tab %}}

{{% tab name="YAML" %}}
{{< reuse "kagent-docs/snippets/grpcurl-schedule.md" >}}
{{% /tab %}}
{{< /tabs >}}

## Read the reports

{{< tabs >}}
{{% tab name="kagent UI" %}}
The page of the schedule shows the next execution and an **Execution history** table. To get the first report without waiting, click **Run**. Each row of the table links to the conversation of that run, which holds the report.
{{% /tab %}}

{{% tab name="YAML" %}}
Each run starts a new Session with the agent, which holds the report. To read the reports, open the schedule on the **Schedules** page of the kagent UI. Each row of its **Execution history** table links to the conversation of that run.
{{% /tab %}}
{{< /tabs >}}

## Verify the agent

1. Check that the agent is ready.
   ```bash
   kubectl get agent cluster-reporter -n kagent
   ```

   Example output:
   ```console
   NAME               READY   AGE
   cluster-reporter   True    5m
   ```

2. In the kagent UI, click **Schedules**, and open `nightly-health-report`. The page shows the next execution time. After you click **Run**, or after the first scheduled time, the **Execution history** lists the run.

3. Click the run's conversation link, and check that it holds a report of ten lines or fewer.

{{% /steps %}}

## What you built

An agent that writes a cluster health report every day without being asked. Along the way, you used these features:

| Feature | What you did | Read more |
| --- | --- | --- |
| Scheduled runs | Ran the agent every day with a fixed prompt | [Scheduled runs]({{< link path="features/schedules" >}}) |
| MCP tools | Bound only the read-only tools of the built-in `kagent-tool-server` | [About tools]({{< link path="features/skills-and-mcp/about-tools" >}}), [Tools ecosystem]({{< link path="reference/tools-ecosystem" >}}) |
| Agents and inline templates | Gave the agent its report format in its system prompt | [System prompts]({{< link path="features/agents/system-prompts" >}}) |

## Clean up

1. In the kagent UI, click **Schedules**, and delete `nightly-health-report`. If you created it with grpcurl, see [Scheduled runs]({{< link path="features/schedules" >}}) for the `DeleteScheduledRun` call.

2. Delete the agent.
   ```bash
   kubectl delete agent cluster-reporter -n kagent
   ```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="features/schedules" >}}` title="Scheduled runs" subtitle="Read how schedules work and how to manage one with the API." >}}
  {{< card link=`{{< link path="tutorials/use-cases/k8s-sre" >}}` title="Build a K8s SRE" subtitle="Build an agent that investigates the cluster with you." >}}
{{< /cards >}}
