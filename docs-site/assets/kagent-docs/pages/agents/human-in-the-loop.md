Some agents only answer questions, and those can run unattended. Others call tools that change a cluster, spend money, or read sensitive information. An agent that takes actions like those should get a person's approval first. The human in the loop (HITL) mechanism lets an agent stop mid-turn, return a question or a pending tool call to a person, and continue once that person answers. The steps on this page configure when an agent pauses. To answer a pause from an A2A client that you write, see [Build a human-in-the-loop client]({{< link path="features/agents/human-in-the-loop-client" >}}).

## About human in the loop

A working HITL setup needs support from both the agent and the client. To make the agent pause, set `requireApproval` on a tool binding in an {{< gloss "AgentTemplate" >}}AgentTemplate{{< /gloss >}}. The client must support the Agent2Agent (A2A) human-in-the-loop extension, so that the client can present the request to a person and return the decision to the agent. Before you configure an agent to pause, confirm that the client that you plan to use supports the extension. For the clients that support the extension, see [Client support](#client-support).

An agent pauses either to get permission before it acts or to ask a question. A tool approval and a question raise different requests, but both pause and resume in the same way. A client that handles one handles the other with a different payload.

Each pause raises one of the following requests, and the client answers it with the matching response. For the payload of each request and response, see [Read the pause]({{< link path="features/agents/human-in-the-loop-client#read-the-pause" >}}).

| Request | Raised when | The client answers with |
| ------- | ----------- | ----------------------- |
| `tool_approval_request` | The agent wants to call a tool from a binding that sets `requireApproval`. | `tool_approval_response` |
| `ask_user_request` | The agent calls the built-in `ask_user` tool because it needs information that only a person has. | `ask_user_response` |{{% version exclude-if="1.0.x" %}}
| `url_elicitation_request` | A Model Context Protocol (MCP) server asks the person to open a URL outside the conversation. | `url_elicitation_response` |{{% /version %}}

{{% version exclude-if="1.0.x" %}}
URL elicitation is available on the `kagent` harness for remote MCP servers. The `codex` and `claude` harnesses do not raise this pause. When a URL elicitation shares a pause with other tool calls, the task moves to `INPUT_REQUIRED`, and the client receives a `tool_approval_request` instead of a `url_elicitation_request`. The paused tool in that request includes a `url_elicitation` object. When the client approves that tool, kagent treats the interaction at the URL as complete.

A client that does not request the HITL extension never receives a URL elicitation. The MCP tool call fails before the agent pauses, and the agent receives the error `MCP server "<server>" needs the person to open a link, and this conversation's client cannot show one`.
{{% /version %}}

## Before you begin

1. [Create your first agent]({{< link path="tutorials/build-and-configure/your-first-agent" >}}), so that you have a Harness and the `default-model-config` ModelConfig to pair with the AgentTemplate on this page.

2. Confirm that the `kagent-tool-server` MCP server, which the example binds, is accepted. For what the server provides, see [Tools ecosystem]({{< link path="reference/tools-ecosystem#kagent-tool-server" >}}).
   ```bash
   kubectl get remotemcpserver kagent-tool-server -n kagent
   ```

## Require approval for a tool

If you set `requireApproval` on an `mcp` tool binding in the AgentTemplate, the agent stops before each call to a tool that the binding exposes.

### Harness support

The Harness that runs an agent decides which pauses the agent can raise, and how precisely a binding can express approval.

| Harness | Tool approval | `ask_user` question | Splitting one server across two bindings |
| ------- | ------------- | ------------------- | ---------------------------------------- |
| `kagent` | Supported | Supported | Supported |
| `codex` | Supported | Supported | Rejected, with `RemoteMCPServer "<name>" is bound more than once`. |
| `claude` | Supported | Unsupported, because the upstream Claude Code tool that backed it was removed. A `claude` agent pauses for tool approval only. | Rejected, with `RemoteMCPServer "<name>" is bound more than once`. A binding whose tool selection kagent cannot verify against the server's discovered tools exposes the whole server and reports a warning. |
| `byo` | Decided by your image | Decided by your image | Not applicable |

kagent passes each binding's `requireApproval` setting to a `byo` image, and the image decides whether to honor it. The agent card for a `byo` Agent never declares the HITL extension. The card omits it even when the image implements the extension, so a client cannot learn from the card that the agent pauses. For what else that card omits, see [Bring your own agent]({{< link path="features/agents/bring-your-own-agent#compare-byo-and-declarative-agents" >}}).

### Configure a binding

In the following AgentTemplate, the binding sets `requireApproval`, so the agent stops before it calls either Kubernetes tool.

```yaml
apiVersion: api.kagent.dev/v1alpha3
kind: AgentTemplate
metadata:
  name: cluster-operator
  namespace: kagent
spec:
  modelConfig:
    name: default-model-config
  tools:
    - mcp:
        server:
          kind: RemoteMCPServer
          name: kagent-tool-server
        tools:
          - k8s_delete_resource
          - k8s_patch_resource
        requireApproval: true
```

{{< reuse "kagent-docs/snippets/review-table.md" >}} For the rest of the binding's fields, see [About tools]({{< link path="features/skills-and-mcp/about-tools" >}}).

| Field | Description |
| ----- | ----------- |
| `mcp.tools` | The names of the tools to bind. To bind every tool that the server offers, omit the list or leave it empty. |{{% version include-if="1.0.x" %}}
| `mcp.requireApproval` | Pauses before each invocation of a tool that this binding exposes. The pause covers the tools in `mcp.tools`, or every tool on the server when `mcp.tools` is omitted or empty. To run the bound tools without approval, omit the field. |{{% /version %}}{{% version exclude-if="1.0.x" %}}
| `mcp.requireApproval` | Pauses before each invocation of a tool that this binding exposes. The pause covers the tools in `mcp.tools`, or every tool on the server when `mcp.tools` is omitted or empty. To run the bound tools without approval, omit the field. A tool call that resumes from an approval cannot pause again, so a URL elicitation from the server fails with `tool "<name>" already resumed after approval and cannot pause for the URL requested by <server>`. For an MCP server that asks for URL elicitations, omit this field. |{{% /version %}}

Approval belongs to the binding rather than to the tool name, so one server can supply tools that require approval alongside tools that do not. Bind the tools that require approval in a binding that sets `requireApproval`, and bind the tools that do not in a second binding that omits it. The `codex` and `claude` harnesses reject a second binding to the same server. An agent on those harnesses applies one approval setting to every tool that the server offers.

> [!NOTE]
> kagent 0.x named the tools that needed approval in a `requireApproval` list on the Agent resource, which matched tool names across every server.

A tool runs without a pause unless a binding that sets `requireApproval` exposes it. These tools include every built-in tool, such as file access, shell, and web search, and every Model Context Protocol (MCP) tool on a binding that omits the field. The Actor's sandbox confines those calls. For more information, see [Sandboxing]({{< link path="operations/runtime/sandboxing" >}}).

## Disable questions

When an agent runs unattended, nobody answers its question, so the task waits at `INPUT_REQUIRED`. For the states of a paused task, see [Task states]({{< link path="features/agents/human-in-the-loop-client#task-states" >}}). To stop agents on the `kagent` harness from asking questions, set the `config.runtimeDefaults.builtinTools.disableAskUser` Helm value to `true`. The value removes the `ask_user` tool from every agent and subagent in the installation, and an AgentTemplate cannot override it. The value defaults to `false`.

```yaml
config:
  runtimeDefaults:
    builtinTools:
      disableAskUser: true
```

The value removes only the question tool. A binding that sets `requireApproval` still pauses the agent for approval, and a remote A2A agent that the agent calls can still pause the turn with its own question. The `codex` and `claude` harnesses do not read the value, because the coding agent supplies its own tools. A `byo` image decides whether to read it.

## Client support

The AgentTemplate decides that a turn pauses, and the client that raised the turn decides whether a person can answer it. To add support to a client of your own, see [Build a human-in-the-loop client]({{< link path="features/agents/human-in-the-loop-client" >}}).

| Client | HITL |
| ------ | ---- |
| The {{< reuse "kagent-docs/snippets/name-product.md" >}} UI | Supported. The UI requests the extension on every message, shows each pause in the conversation, and sends the person's answer.{{% upstream %}} For a walkthrough, see the [Human in the loop tutorial]({{< link path="tutorials/build-and-configure/human-in-the-loop" >}}).{{% /upstream %}} |
| Your own A2A client | Supported. Request the extension URI and handle every payload type. |
| An {{< gloss "MCP" >}}MCP{{< /gloss >}} client that supports tasks | Supported. The `invoke_agent` tool returns a task, and input requests surface as MCP elicitations. |
| The kagent CLI | Not supported. `kagent agent invoke` does not request the extension, so a turn that pauses stays at `INPUT_REQUIRED` and the CLI cannot answer it. The CLI reports `Input required to continue this Session.` and stops there. |

## Clean up

If you applied the `cluster-operator` AgentTemplate, delete it, along with any Agent that you paired with it.

```bash
kubectl delete agenttemplate cluster-operator -n kagent
```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="features/agents/human-in-the-loop-client" >}}` title="Build a human-in-the-loop client" subtitle="Request the extension, read a pause, and resume the task from your own client." >}}
  {{< card link=`{{< link path="features/skills-and-mcp/about-tools" >}}` title="About tools" subtitle="Bind the tools that an approval request would cover." >}}
  {{< card link=`{{< link path="features/agents/system-prompts" >}}` title="System prompts" subtitle="Tell an agent when to ask rather than act." >}}
{{< /cards >}}
