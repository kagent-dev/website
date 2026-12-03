---
title: Deploy an agent
description: Deploy your first agent on the installation that you just set up, from the kagent UI or as Kubernetes resources.
weight: 8
author: kagent.dev
# Listed in the left nav under Get started (see the `sidebar` list on this
# version's landing page), so it stays out of the tree itself.
sidebarHidden: true
# The UI and YAML tabs carry the core steps of two tutorials,
# get-started/build-an-agent.md ("Before you begin" and "Create a personal
# assistant") and get-started/your-first-agent.md ("Before you begin" through
# "Talk to your agent"). Change those steps in both places.
---

{{< tutorial-banner flow="AgentTemplate::what it does|Harness::where it runs|Agent::pairs one of each|Session::a conversation" >}}

With kagent installed, deploy your first agent. Both paths create a working agent and a conversation with it. Choose how you work: **kagent UI** to create it from a form in the dashboard, or **YAML** to apply it as Kubernetes resources and talk to it with the CLI.

Not installed yet? Start with the [Quickstart]({{< link path="setup" >}}), or pick another path in [Install kagent]({{< link path="install" >}}).

<div class="choice-tabs">

{{< tabs >}}
{{% tab name="kagent UI" %}}
**Before you begin**

1. [Install kagent]({{< link path="install" >}}).
2. Open the kagent UI.
   ```bash
   kagent dashboard
   ```

**Create a personal assistant**

{{< reuse-image src="img/kagent-ui-build-agent.gif" alt="The kagent UI creating an agent named personal-assistant with an inline template, then opening its chat page" caption="Figure: Creating the personal-assistant agent in the UI, sped up" >}}

1. In the sidebar, click **Agents**, and then click **New Agent**.

2. In the **Name** field, enter `personal-assistant`. Leave the **Namespace** as `kagent`.

3. In the **Harness** section, leave **Shared harness** set to `kagent-default`.

4. In the **Template** section, select **Inline**. An inline template belongs to this agent only, which is the shortest path to a working agent.

5. Fill in the template.

   | Field | Value |
   | --- | --- |
   | **Model configuration** | `kagent/default-model-config`, the model that the installation set up from your API key. |
   | **Description** | `My personal assistant` |
   | **System prompt** | `You are my personal assistant. Be friendly and concise. Help me plan my day, draft messages, and answer questions.` |

   Leave the other fields as they are. You add tools in [Add an MCP server]({{< link path="get-started/add-an-mcp-server" >}}).

6. Click **Create agent**. The UI returns to the **Agents** list, where the agent shows the **Preparing** status while kagent builds a snapshot of its runtime.

7. Click **Refresh** until the status changes to **Ready**. This step usually takes less than a minute.

8. Click the agent name, `personal-assistant`, to open its chat page. Enter a message, such as `What can you help me with?`, and click **Send**. Each chat that you start is a Session with the agent.

{{% /tab %}}

{{% tab name="YAML" %}}
**Before you begin**

1. [Install kagent with a WorkerPool provisioned]({{< link path="setup" >}}).
2. {{< reuse "kagent-docs/snippets/install-cli.md" >}}

3. Install [`jq`](https://jqlang.org/download/), to read the Session ID out of the CLI's JSON output.

> [!NOTE]
> The CLI reaches the kagent controller at `localhost:8083`. When nothing serves that port, the CLI runs `kubectl port-forward` against the `kagent-controller` service, and closes the forward when the command exits. Keep `kubectl` on your path, and keep your kubeconfig pointed at the cluster that runs kagent. To reach a controller at another address, pass the `--api-url` flag. The CLI then needs a kubeconfig only for `kagent install`, `kagent uninstall`, `kagent dashboard`, and `kagent bug-report`.

**Create a Harness, an AgentTemplate, and an Agent**

Three resources define a runnable agent: a Harness holds the runtime, an AgentTemplate holds the behavior, and an Agent pairs one of each.

1. Apply a `Harness` that uses kagent's native runtime. Its `substrate` section names the [WorkerPool]({{< link path="about/architecture/agent-substrate#workers-and-workerpools" >}}) that this Harness's Actors run on, and the object storage location for their [snapshots]({{< link path="about/architecture/agent-substrate#suspend-snapshot-and-resume" >}}).
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: Harness
   metadata:
     name: my-first-harness
     namespace: kagent
   spec:
     kagent: {}
     workload:
       # kagent's native runtime image, pinned by digest
       image: {{< reuse "kagent-docs/versions/runtime-image.md" >}}
     substrate:
       workerPoolRef:
         name: kagent-default
       snapshotPolicy:
         # The bucket that the Agent Substrate chart creates in its bundled object store.
         # If your Substrate installation uses your own object storage, use that location instead.
         location: s3://ate-snapshots/kagent/
   EOF
   ```

   > [!TIP]
   > Your installation also comes with the `kagent-default`, `codex-default`, and `claude-default` Harnesses in the kagent namespace, for the kagent, Codex, and Claude runtimes. An Agent in the kagent namespace can name one of them in `spec.harnessRef` instead of a Harness of your own. `spec.harnessRef` is namespace-local, so an Agent in another namespace needs its own Harness. This guide creates its own Harness so that you can see each field, and because later guides build on it.

2. Apply an `AgentTemplate`. The `modelConfig` field references the `default-model-config` {{< gloss "ModelConfig" >}}ModelConfig{{< /gloss >}} that was automatically created for the model provider API key that you provided during kagent installation.
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: AgentTemplate
   metadata:
     name: my-first-template
     namespace: kagent
   spec:
     description: My first kagent agent
     modelConfig:
       # Default config created by the kagent install guide
       name: default-model-config
     systemPrompt: You are a concise, helpful assistant.
   EOF
   ```

3. Apply an `Agent` that pairs a Harness and an AgentTemplate.
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: Agent
   metadata:
     name: my-first-agent
     namespace: kagent
   spec:
     template:
       ref:
         name: my-first-template
     harnessRef:
       name: my-first-harness
   EOF
   ```
   > [!NOTE]
   > `spec.template` takes either a reference, as shown here, or a complete AgentTemplate spec under `inline`. An inline template is a complete value rather than an override, and kagent does not create a Kubernetes object to back it. `spec.harnessRef` takes a reference only, so a Harness must exist before an Agent can name it.

4. Confirm that the Agent is ready. `READY` reports whether kagent compiled and prepared a runtime {{< gloss "Revision" >}}revision{{< /gloss >}} for the pair.
   ```bash
   kagent agent get my-first-agent
   ```

   Example output:
   ```console
   +----------------+-------+----------------------+
   | NAME           | READY | CREATED              |
   +----------------+-------+----------------------+
   | my-first-agent | True  | 2026-08-31T15:01:44Z |
   +----------------+-------+----------------------+
   ```

   A `READY` value of `UNKNOWN` means that the kagent controller has not yet reconciled the Agent. Wait a few seconds, then check again. A `READY` value of `False` right after you apply the Agent is also expected, because kagent builds a snapshot of the agent's runtime before it reports the Agent ready. This step can take a minute. If `READY` stays `False`, inspect the individual conditions to find which stage failed.
   ```bash
   kubectl get agent my-first-agent -n kagent -o jsonpath='{.status.conditions}' | jq
   ```

   An Agent reports four conditions, ending in `Ready`. The `Accepted` condition covers the shape of the spec, and `ResolvedRefs` covers the AgentTemplate, Harness, ModelConfig, and tool references. `Compatible` covers whether the resolved configuration suits the Harness runtime, and `Ready` covers the compiled revision itself. `status.warnings` lists non-blocking compatibility decisions that the compiler made.

**Create a Session**

A Session is one running conversation with an Agent. Creating it starts an Actor on the WorkerPool from the Agent's latest successful revision.

1. Create a Session against the Agent, and save its ID to an environment variable.
   ```bash
   export SESSION_ID=$(kagent agent session create --agent my-first-agent -o json | jq -r '.session.id')
   echo $SESSION_ID
   ```

   The command returns only after the Session reaches the `READY` state. Run it without `-o json` to see the table instead:
   ```console
   +--------------------------------------+----------------+-------+----------------------+
   | ID                                   | AGENT          | STATE | CREATED              |
   +--------------------------------------+----------------+-------+----------------------+
   | 0198c3d7-4f2a-7b61-9c3e-5d8f7a2b4e10 | my-first-agent | READY | 2026-08-31T15:02:10Z |
   +--------------------------------------+----------------+-------+----------------------+
   ```

   An error reporting that the Agent has no ready prepared revision means that the Agent is not `Ready` yet. Return to step 4 of the previous section to check the conditions.

**Talk to your agent**

1. Send a message to the Session. The CLI holds the conversation over the {{< gloss "A2A" >}}A2A{{< /gloss >}} (Agent2Agent) protocol.
   ```bash
   kagent agent invoke --session $SESSION_ID --task "What is 2+2?"
   ```

   The agent's reply prints as text. The wording of the reply depends on the model.
   ```console
   2+2 equals 4.
   ```

2. Send a follow-up message to the same Session. A Session holds the {{< gloss "Transcript" >}}transcript{{< /gloss >}} of its conversation, so the agent answers with the earlier turns in context.
   ```bash
   kagent agent invoke --session $SESSION_ID --task "What did I just ask you?"
   ```

   ```console
   You asked what 2+2 is.
   ```

> [!NOTE]
> A Session gives its Worker back at the end of every turn. The Session itself stays `READY`, because suspension applies to the Actor running underneath it rather than to the conversation, and the next `kagent agent invoke` resumes that Actor automatically. To understand what happens to the Actor in between, see [Suspend and resume]({{< link path="about/substrate-runtime/suspend-and-resume" >}}).

The `invoke` command takes a few more options that are useful beyond a first conversation.

| Option | Description |
| ------ | ----------- |
| `--file` | Read the task from a file, or from standard input with `-`, instead of passing it inline with `--task`. |
| `--stream` | Print the reply as the agent produces it, rather than waiting for the complete answer. |

> [!TIP]
> Run `kagent` with no arguments to open an interactive workspace in your terminal, where you can browse your Sessions and chat with them without passing an ID to each command.

{{% /tab %}}
{{< /tabs >}}

</div>

## Next steps

{{< cards cols="3" >}}
  {{< card title="Make the behavior reusable" subtitle="Move the agent's settings into a shared template that other agents use." path="/get-started/build-an-agent/#make-the-behavior-reusable" icon="/icons/tutorial-agent.svg" >}}
  {{< card title="Add an MCP server" subtitle="Give your agent tools from a server." path="/get-started/add-an-mcp-server/" icon="/icons/tutorial-mcp.svg" >}}
  {{< card title="Your first MCP tool" subtitle="Bind a Model Context Protocol tool to an AgentTemplate in YAML." path="/get-started/your-first-mcp-tool/" icon="chip" >}}
{{< /cards >}}

For more projects, see [Tutorials]({{< link path="get-started" >}}).
