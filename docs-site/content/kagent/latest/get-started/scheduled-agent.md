---
title: Build a scheduled agent
description: Build an agent in the kagent UI that writes a cluster health report every day, without being asked.
weight: 5
author: kagent.dev
---

{{< tutorial-banner >}}

Build an agent that works on a timer. Every day, it reads the cluster, writes a short health report, and leaves the report in a conversation for you to read. Nobody has to ask.

## Set up kagent

{{< reuse "kagent-docs/snippets/usecase-setup.md" >}}

## Build it

Build the agent step by step in the kagent UI, or apply the same resources as YAML and talk to the agent with the kagent CLI.

<div class="choice-tabs">

{{< tabs >}}
{{% tab name="kagent UI" %}}
**Open the kagent UI**

```bash
kagent dashboard
```

The command forwards the UI to `http://localhost:8082`, and on macOS also opens it in your browser. Leave it running while you work.

**Create the agent**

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

**Schedule it**

1. In the sidebar, click **Schedules**, and then click **New Schedule**.

2. From the **Agent** list, choose `kagent/cluster-reporter`.

3. In the **Name** field, enter `nightly-health-report`.

4. Leave **Repeat** set to **Daily**, and set **At time** and **Time zone** to when you want the report.

5. In the **Prompt** field, enter `Write the health report for all namespaces.`

6. Leave **Enable Schedule** on, and click **Create schedule**.

**Read the reports**

The page of the schedule shows the next execution and an **Execution history** table. To get the first report without waiting, click **Run**. Each row of the table links to the conversation of that run, which holds the report.
{{% /tab %}}

{{% tab name="YAML" %}}
Every step in the kagent UI tab creates Kubernetes resources. Apply the same resources from the command line instead, for example to keep them in a Git repository.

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

**Talk to the agent**

1. Wait for the agent to report `Ready`.
   ```bash
   kubectl wait agent/cluster-reporter -n kagent --for=condition=Ready --timeout=5m
   ```

2. Create a Session against the agent, and save its ID. The command uses [`jq`](https://jqlang.org/download/) to read the ID out of the JSON output.
   ```bash
   export SESSION_ID=$(kagent agent session create --agent cluster-reporter -o json | jq -r '.session.id')
   ```

3. Send a message to the Session.
   ```bash
   kagent agent invoke --session $SESSION_ID --task "Write the cluster health report."
   ```

   The agent writes the same report that each scheduled run leaves. The wording of the reply depends on the model.

**Schedule it**

A schedule is not a Kubernetes resource, so it has no YAML. Create it through the kagent API with [grpcurl](https://github.com/fullstorydev/grpcurl). `kagent install` turns on the gRPC reflection that grpcurl relies on.

1. Port-forward the controller's gRPC port, and leave the command running in a second terminal.
   ```bash
   kubectl port-forward -n kagent svc/kagent-controller 8083:8083
   ```

2. Create the schedule, and save its ID. The `schedule` field takes cron syntax, so `0 22 * * *` runs every day at 22:00 in the `time_zone` that you set.
   ```bash
   export SCHEDULE_ID=$(grpcurl -plaintext -d @ localhost:8083 kagent.api.v1.ScheduledRunService/CreateScheduledRun <<EOF | jq -r '.scheduledRun.id'
   {
     "agent": {"namespace": "kagent", "name": "cluster-reporter"},
     "request_id": "nightly-health-report-1",
     "config": {
       "name": "nightly-health-report",
       "schedule": "0 22 * * *",
       "time_zone": "America/Toronto",
       "prompt": "Write the health report for all namespaces.",
       "execution_timeout": "900s"
     }
   }
   EOF
   )
   echo $SCHEDULE_ID
   ```

3. Run the schedule once now instead of waiting for the first run.
   ```bash
   grpcurl -plaintext -d @ localhost:8083 kagent.api.v1.ScheduledRunService/TriggerScheduledRun <<EOF
   {
     "scheduled_run_id": "$SCHEDULE_ID",
     "request_id": "nightly-health-report-first-run"
   }
   EOF
   ```

   Each run starts a new Session with the agent, which holds the agent's reply. The **Schedules** page of the kagent UI lists the schedule, with each run in its **Execution history**.
{{% /tab %}}
{{< /tabs >}}

</div>

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="agents/scheduled-runs" >}}` title="Scheduled runs" subtitle="Read how schedules work and how to manage one with the API." >}}
  {{< card link=`{{< link path="get-started/k8s-sre" >}}` title="Build a K8s SRE" subtitle="Build an agent that investigates the cluster with you." >}}
{{< /cards >}}
