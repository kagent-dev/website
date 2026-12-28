A client that supports the Agent2Agent (A2A) human-in-the-loop (HITL) extension can show a person why an agent paused, and return that person's decision so the agent can resume the turn. This guide is for developers who write their own A2A client. To check whether an existing client already supports the extension, see [Client support]({{< link path="features/agents/human-in-the-loop#client-support" >}}). To make an agent pause in the first place, see [Human in the loop]({{< link path="features/agents/human-in-the-loop" >}}).

## About the HITL extension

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

For the requests that an agent can raise and the response that answers each one, see [About human in the loop]({{< link path="features/agents/human-in-the-loop#about-human-in-the-loop" >}}).

### Pause text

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

## Before you begin

1. Apply the `cluster-operator` AgentTemplate from [Require approval for a tool]({{< link path="features/agents/human-in-the-loop#require-approval-for-a-tool" >}}).

2. Create an Agent named `cluster-operator` that pairs the AgentTemplate with a Harness. The examples on this page send messages to that Agent. The following Agent uses the `kagent-default` Harness that `kagent install` creates. If you created a Harness yourself, use its name instead.
   ```bash
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: Agent
   metadata:
     name: cluster-operator
     namespace: kagent
   spec:
     template:
       ref:
         name: cluster-operator
     harnessRef:
       name: kagent-default
   EOF
   ```

3. Install [grpcurl](https://github.com/fullstorydev/grpcurl). {{< reuse "kagent-docs/snippets/grpcurl-reflection.md" >}}

4. {{< reuse "kagent-docs/snippets/sandbox-api-port-forward.md" >}}

5. {{< reuse "kagent-docs/snippets/sandbox-api-auth.md" >}}

   {{% upstream %}}If you set `TOKEN`, add `-H "Authorization: Bearer $TOKEN"` to every `grpcurl` command in this guide.{{% /upstream %}}{{% downstream %}}Add `-H "Authorization: Bearer $TOKEN"` to every `grpcurl` command in this guide.{{% /downstream %}}

## Implement a client that supports human approval

HITL is an [A2A](https://a2a-protocol.org) message extension, identified by a versioned Uniform Resource Identifier (URI). The following sections follow a client through one pause, from the header that it sends to the response that it returns.

### Request the extension

A client requests the extension by setting the extension URI as the `A2A-Extensions` header on the call that sends a message.

```http
A2A-Extensions: https://kagent.dev/extensions/hitl/v1
```

kagent activates the extension only for calls that request it. kagent then echoes the activated URI back and attaches a structured pause payload only to an activated call. A declarative agent's card declares the extension, so a client can discover HITL support before it sends anything.

A gRPC call specifies the {{< gloss "Agent" >}}Agent{{< /gloss >}} in the standard A2A `tenant` field, as `<namespace>/<name>`, and requests the extension through a header. Every A2A call also sends the `A2A-Version: 1.0` header.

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

The following message approves the `tool_approval_request` that the request in [Request the extension](#request-the-extension) raised. The `taskId` and `contextId` values come from the paused task, and each `id` in `approvals` comes from a pending call in the request.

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
          "type": "tool_approval_response",
          "approvals": [{ "id": "<tool-id>", "approved": true }]
        }
      },
      "parts": [{"text": "Approved."}]
    }
  }' localhost:8083 lf.a2a.v1.A2AService/SendMessage
```

The agent runs the approved call and continues the turn. To answer an `ask_user_request` instead, put the `ask_user_response` from [Answer a question](#answer-a-question) in `metadata`. `SendMessage` returns after the turn finishes, with the task in `TASK_STATE_COMPLETED`.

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

A subagent can pause only once in each call from its parent. If the subagent asks for more input after its first pause is answered, the parent cancels the subagent's task and reports the tool call as failed, with an error that identifies the subagent and its task. The error also tells the model not to call the subagent again for this work, because another call would start a separate run.{{% /version %}}

## Clean up

1. Delete the Sessions that the examples created against the Agent. Deleting the Agent does not delete its Sessions. The following commands use [`jq`](https://jqlang.org/download/) to read each Session ID from the list.
   ```bash
   grpcurl -plaintext \
     -d '{"agent": {"namespace": "kagent", "name": "cluster-operator"}}' \
     localhost:8083 kagent.api.v1.SessionService/ListSessions \
     | jq -r '.sessions[]?.id' \
     | xargs -I{} grpcurl -plaintext -d '{"session_id": "{}"}' \
         localhost:8083 kagent.api.v1.SessionService/DeleteSession
   ```

2. Delete the Agent and the AgentTemplate.
   ```bash
   kubectl delete agent cluster-operator -n kagent
   kubectl delete agenttemplate cluster-operator -n kagent
   ```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="features/agents/human-in-the-loop" >}}` title="Human in the loop" subtitle="Require approval for a tool, and see which clients support the extension." >}}
  {{< card link=`{{< link path="reference/a2a-metadata" >}}` title="A2A metadata and extension reference" subtitle="Look up the other metadata keys and extensions that kagent supports." >}}
{{< /cards >}}
