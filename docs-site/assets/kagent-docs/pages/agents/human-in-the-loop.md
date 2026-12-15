Some agents only answer questions, and those can run unattended. Others call tools that change a cluster, spend money, or read sensitive information. An agent that takes actions like those should get a person's approval first. The human in the loop (HITL) mechanism lets an agent stop mid-turn, return a question or a pending tool call to a person, and continue once that person answers.

A working HITL setup needs support from both the agent and the client. To make the agent pause, set `requireApproval` on a tool binding in an {{< gloss "AgentTemplate" >}}AgentTemplate{{< /gloss >}}. The client must support the Agent2Agent (A2A) human-in-the-loop extension, so that the client can present the request to a person and return the decision to the agent. Before you configure an agent to pause, confirm that the client that you plan to use supports the extension. For the clients that support the extension, see [Client support](#client-support).

## Pause lifecycle

A client opens every turn by telling the agent which optional A2A extensions the client can handle. A client that requests the HITL extension on that message can answer a pause later in the turn. A client that does not request the extension still receives a reply when the turn finishes. When the agent stops for a person, that client does not receive a payload to answer.

The following diagram traces one turn in which the agent stops.

```mermaid
flowchart TB
    caller["Client sends a message and asks<br>to activate the HITL extension"]
    working["Agent works on the turn"]
    decision{"Does the agent need<br>a person?"}
    pause["Task state becomes<br>INPUT_REQUIRED"]
    request["Status message contains a<br>HITL request payload"]
    answer["Client sends a response message<br>on the same task"]
    done["Agent finishes the turn"]

    caller --> working
    working --> decision
    decision -->|no| done
    decision -->|yes| pause
    pause --> request
    request --> answer
    answer --> working
```

{{% version include-if="1.0.x" %}}
The agent works until it either finishes the turn or needs a person. When it needs a person, the task moves to `INPUT_REQUIRED` and its status message contains either a `tool_approval_request` or an `ask_user_request`. The client answers by sending a response message on the same task, and the agent resumes the turn where it left off.
{{% /version %}}{{% version exclude-if="1.0.x" %}}
The agent works until it either finishes the turn or needs a person. When it needs a person, the task moves to `INPUT_REQUIRED` and its status message contains a HITL request payload. A pause on only a URL elicitation moves the task to `AUTH_REQUIRED`. The client answers by sending a response message on the same task, and the agent resumes the turn where it left off.
{{% /version %}}

## Pause kinds

An agent pauses either to get permission before it acts or to ask a question. A tool approval and a question raise different requests, but both pause and resume in the same way. A client that handles one handles the other with a different payload.

| Request | Raised when | The client answers with |
| ------- | ----------- | ----------------------- |
| `tool_approval_request` | The agent wants to call a tool from a binding that sets `requireApproval`. | `tool_approval_response` |
| `ask_user_request` | The agent calls the built-in `ask_user` tool because it needs information that only a person has. | `ask_user_response` |{{% version exclude-if="1.0.x" %}}
| `url_elicitation_request` | A Model Context Protocol (MCP) server asks the person to open a URL outside the conversation. | `url_elicitation_response` |{{% /version %}}

{{% version exclude-if="1.0.x" %}}
URL elicitation is available on the `kagent` harness for remote MCP servers. The `codex` and `claude` harnesses do not raise this pause. When a URL elicitation shares a pause with other tool calls, the task moves to `INPUT_REQUIRED`, and the client receives a `tool_approval_request` instead of a `url_elicitation_request`. The paused tool in that request includes a `url_elicitation` object. When the client approves that tool, kagent treats the interaction at the URL as complete.

A client that does not request the HITL extension never receives a URL elicitation. The MCP tool call fails before the agent pauses, and the agent receives the error `MCP server "<server>" needs the person to open a link, and this conversation's client cannot show one`.
{{% /version %}}

Every pause also adds a plain text part to its status message that states why the agent stopped. A client that never activated the extension receives that text and nothing else. The client can show a person why the agent stopped. The client does not have an `id` to answer with, so the task stays at `INPUT_REQUIRED`. Treat the text as a diagnostic, and send the turn again from a client that requests the extension. The `hint` field of an activated payload contains the same string.

The `kagent` harness composes this text from the pending calls. The wording depends on what the agent stopped for.

| Pause | Text |
| ----- | ---- |
| `ask_user` | The questions the agent asked, joined with `; `. |
| A tool pause whose tools supplied hints | The hints, followed by the tool names in parentheses, such as `Deleting this file requires approval (delete_file, restart_pod)`. |
| A tool pause with no hints | `Approval is required for tool(s): delete_file` |
| A pause that does not include a tool call | `Human input is required before the agent can continue.` |{{% version exclude-if="1.0.x" %}}
| A URL elicitation | `<server> asks: <message> <url>`. When the MCP server sent no message, the text is `<server> asks you to open a link to continue. <url>`. |{{% /version %}}

The `codex` and `claude` harnesses compose the text differently. Both pass through the hint that Codex or Claude Code supplied with the request, so the wording comes from the coding agent.

### Disable questions

When an agent runs unattended, nobody answers its question, so the task waits at `INPUT_REQUIRED`. To stop agents on the `kagent` harness from asking questions, set the `config.runtimeDefaults.builtinTools.disableAskUser` Helm value to `true`. The value removes the `ask_user` tool from every agent and subagent in the installation, and an AgentTemplate cannot override it. The value defaults to `false`.

```yaml
config:
  runtimeDefaults:
    builtinTools:
      disableAskUser: true
```

The value removes only the question tool. A binding that sets `requireApproval` still pauses the agent for approval, and a remote A2A agent that the agent calls can still pause the turn with its own question. The `codex` and `claude` harnesses do not read the value, because the coding agent supplies its own tools. A `byo` image decides whether to read it.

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

## Implement a client that supports human approval

HITL is an [A2A](https://a2a-protocol.org) message extension, identified by a versioned Uniform Resource Identifier (URI). The following sections follow a client through one pause, from the header that it sends to the response that it returns.

### Request the extension

A client requests the extension by setting the extension URI as the `A2A-Extensions` header on the call that sends a message.

```http
A2A-Extensions: https://kagent.dev/extensions/hitl/v1
```

kagent activates the extension only for calls that request it. kagent then echoes the activated URI back and attaches a structured pause payload only to an activated call. A declarative agent's card declares the extension, so a client can discover HITL support before it sends anything.

A gRPC call specifies the {{< gloss "Agent" >}}Agent{{< /gloss >}} in the standard A2A `tenant` field, as `<namespace>/<name>`, and requests the extension through a header. Every A2A call also sends the `A2A-Version: 1.0` header. Port-forward the controller's gRPC port first, as in [Install kagent]({{< link path="setup" >}}).

```bash
grpcurl -plaintext \
  -H 'A2A-Version: 1.0' \
  -H 'A2A-Extensions: https://kagent.dev/extensions/hitl/v1' \
  -d '{
    "tenant": "kagent/cluster-operator",
    "message": {
      "messageId": "msg-1",
      "role": "ROLE_USER",
      "parts": [{"text": "Delete the obsolete pod in the production namespace."}]
    }
  }' localhost:8083 lf.a2a.v1.A2AService/SendStreamingMessage
```

A message that omits both a `contextId` and a task ID starts a new {{< gloss "Session" >}}Session{{< /gloss >}}. To continue an existing one, set the message's `contextId` to the Session ID. Over HTTP, the URL path `/agents/{namespace}/{name}` selects the Agent instead, and no tenant is needed. For both transports, see [Call an agent over A2A]({{< link path="tutorials/connect-agents/a2a-agents" >}}).

> [!WARNING]
> A send that omits the header produces a pause that no one can answer. The turn still stops, and its status message states the question as prose, without `metadata` or a correlation `id`. The client therefore does not have anything to render or an `id` to answer with. Re-reading that task with the header does not recover the payload, because kagent never attached one. To prevent an unanswerable pause, send the header on every call. Sending it on a read is harmless, and missing it on a send cannot be undone.

### Read the pause

When the agent pauses, the task moves to `INPUT_REQUIRED`. The payload arrives in the status message's `metadata`, keyed by the extension URI. The message's `extensions` array lists the same URI. Each payload includes a `type` field that identifies its shape. kagent stores an attached payload with the task. A later read returns it whether or not that read requests the extension.{{% version exclude-if="1.0.x" %}} A pause on only a URL elicitation moves the task to `AUTH_REQUIRED`.{{% /version %}}

Each type travels in one direction. An agent raises a request, and a client answers with the matching response.

| Type | Direction |
| ---- | --------- |
| `tool_approval_request` | Agent to client |
| `ask_user_request` | Agent to client |
| `tool_approval_response` | Client to agent |
| `ask_user_response` | Client to agent |{{% version exclude-if="1.0.x" %}}
| `url_elicitation_request` | Agent to client |
| `url_elicitation_response` | Client to agent |{{% /version %}}

### Approve or reject a tool

A `tool_approval_request` lists the pending calls, each with an `id`, the tool `name`, and the `args` that the agent chose. Present the pending calls to a person, then send one `tool_approval_response` that decides every call in the request.

```json
{
  "type": "tool_approval_response",
  "approvals": [
    { "id": "<tool-id>", "approved": true },
    { "id": "<other-tool-id>", "approved": false, "rejection_reason": "Deleting that namespace is out of scope." }
  ]
}
```

A rejection reason is optional. The agent receives the reason and can adjust its next action.

### Answer a question

An `ask_user_request` contains an `id` and a list of `questions`. The response echoes the same `id` and answers the questions in order.

```json
{
  "type": "ask_user_response",
  "id": "<request-id>",
  "answers": [
    { "answer": ["us-east-1"] }
  ]
}
```

{{% version exclude-if="1.0.x" %}}
### Open a URL for an MCP server {#open-a-url-for-an-mcp-server}

A `url_elicitation_request` asks the person to open a link that an MCP server returned during a tool call, such as a sign-in link. The request includes the configured MCP server, the server message, the URL, and the server's own `elicitation_id` when the server sent one.

```json
{
  "type": "url_elicitation_request",
  "id": "<request-id>",
  "server": "github",
  "message": "Sign in to github",
  "url": "https://gateway.example/oauth/start?s=1",
  "elicitation_id": "e1"
}
```

The client receives a URL only when the URL uses HTTPS, or HTTP on a loopback host, and does not contain user information. To resume the task, send a `url_elicitation_response` with the same `id` and one of the following actions.

| Action | Meaning |
| ------ | ------- |
| `accept` | The person completed the interaction at the URL, and the MCP tool call can run again. |
| `decline` | The person rejected the link, and the MCP tool call fails. |
| `cancel` | The person canceled the link, and the MCP tool call fails. |

```json
{
  "type": "url_elicitation_response",
  "id": "<request-id>",
  "action": "accept"
}
```

If the client sends ordinary text without a `url_elicitation_response`, kagent declines the URL elicitation and passes the text to the agent as the reason.

When an MCP server asks for more than one URL during one tool call, the client receives only the first valid URL. After the client accepts that URL, the server can ask again for the others.
{{% /version %}}

## Resume a paused task

A paused task waits for the client to send a message that contains the response payload, on the same task and context. kagent rejects a resume attempt on a task that is not waiting.

The response message must list the extension URI in its `extensions` array as well as in its `metadata`. The `kagent` harness ignores a `metadata` payload that the array does not declare, and delivers the message as ordinary text. The task resumes and the agent replies, so the mistake is silent. The `codex` and `claude` harnesses reject the message with `tool approval response must declare https://kagent.dev/extensions/hitl/v1`.

{{% version exclude-if="1.0.x" %}}
A `url_elicitation_response` uses the same message shape.
{{% /version %}}

The following message answers the `ask_user_request` in [Answer a question](#answer-a-question). The `taskId` and `contextId` values come from the paused task, and the `id` in the payload comes from the request.

```bash
grpcurl -plaintext \
  -H 'A2A-Version: 1.0' \
  -H 'A2A-Extensions: https://kagent.dev/extensions/hitl/v1' \
  -d '{
    "tenant": "kagent/cluster-operator",
    "message": {
      "messageId": "msg-2",
      "role": "ROLE_USER",
      "taskId": "<task-id>",
      "contextId": "<context-id>",
      "extensions": ["https://kagent.dev/extensions/hitl/v1"],
      "metadata": {
        "https://kagent.dev/extensions/hitl/v1": {
          "type": "ask_user_response",
          "id": "<request-id>",
          "answers": [{ "answer": ["us-east-1"] }]
        }
      },
      "parts": [{"text": "us-east-1"}]
    }
  }' localhost:8083 lf.a2a.v1.A2AService/SendMessage
```

The agent continues the turn with the answer. `SendMessage` returns after the turn finishes, with the task in `TASK_STATE_COMPLETED`.

While the task waits, kagent suspends the {{< gloss "Actor" >}}Actor{{< /gloss >}} to a durable {{< gloss "Snapshot" >}}snapshot{{< /gloss >}} in the same way as at the end of a turn. The snapshot keeps the durable volume and discards the running process. Each harness records the pending request in that volume and continues the turn when the answer arrives.

The {{< gloss "Worker" >}}Worker{{< /gloss >}} is released in the meantime, so a task that waits at `INPUT_REQUIRED` does not consume pool capacity. The wait also survives the loss of the node. For more information, see [Suspend and resume]({{< link path="operations/runtime/suspend-and-resume" >}}).

The `claude` harness resumes its deferred tool call. The `codex` harness runs the approved MCP call itself and continues with the result. On these two harnesses, only one pending request survives the suspension. The `codex` harness cancels any other request along with the interrupted turn. The `claude` harness denies a protected call that arrives in a parallel batch, but a single remaining call can still pause for approval. If an approved call fails after it starts, the harness cannot resume the task. To continue the work, start a new Session.

The {{< gloss "Transcript" >}}transcript{{< /gloss >}} only grows, so the question and the answer both stay in the task history. A later reader can see what was asked and what a person decided.

## Task states

The following A2A task states mean that the task has stopped and is waiting.

| State | Meaning |
| ----- | ------- |
| `INPUT_REQUIRED` | The agent is waiting for a person. A tool approval or a question produces this state. |{{% version include-if="1.0.x" %}}
| `AUTH_REQUIRED` | The agent is waiting for credentials. kagent's own harnesses never set this state. kagent accepts a resume from `AUTH_REQUIRED`, so a `byo` image that sets this state works. |{{% /version %}}{{% version exclude-if="1.0.x" %}}
| `AUTH_REQUIRED` | The agent is waiting for the person to finish an interaction outside the conversation, such as a sign-in. The `kagent` harness sets this state for a pause on only a URL elicitation. kagent also accepts a resume from `AUTH_REQUIRED` that a `byo` image sets. |{{% /version %}}

## Agents bound as tools

An agent that a parent binds as a tool can raise a pause of its own. The request then includes a `nested` block that identifies the subagent, along with its task and context. A client can therefore tell the person which agent is asking.{{% version exclude-if="1.0.x" %}}

A subagent can pause only once in each call from its parent. If the subagent asks for more input after the person answers its first pause, the parent cannot raise a second pause. Instead, the parent cancels the subagent's task and reports the tool call as failed, with an error that names the subagent and its task. The error also tells the model not to call the subagent again for this work, because another call would start a separate run.{{% /version %}}

## Client support

The AgentTemplate decides that a turn pauses, and the client that raised the turn decides whether a person can answer it. To add support to a client of your own, see [Implement a client that supports human approval](#implement-a-client-that-supports-human-approval).

| Client | HITL |
| ------ | ---- |
| Your own A2A client | Supported. Request the extension URI and handle every payload type. |
| An {{< gloss "MCP" >}}MCP{{< /gloss >}} client that supports tasks | Supported. The `invoke_agent` tool returns a task, and input requests surface as MCP elicitations. |
| The kagent CLI | Not supported. `kagent agent invoke` does not request the extension, so a turn that pauses stays at `INPUT_REQUIRED` and the CLI cannot answer it. The CLI reports `Input required to continue this Session.` and stops there. |

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="features/skills-and-mcp/about-tools" >}}` title="About tools" subtitle="Bind the tools that an approval request would cover." >}}
  {{< card link=`{{< link path="features/agents/system-prompts" >}}` title="System prompts" subtitle="Tell an agent when to ask rather than act." >}}
{{< /cards >}}
