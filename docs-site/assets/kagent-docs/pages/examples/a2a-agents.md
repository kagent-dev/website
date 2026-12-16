## About this tutorial

Every {{< gloss "Agent" >}}Agent{{< /gloss >}} is reachable over the {{< gloss "A2A" >}}A2A{{< /gloss >}} (Agent2Agent) protocol through the kagent controller. This example calls that service directly to read an Agent's card, send it a message, stream a reply, and answer the agent when it pauses for a person.

In {{< reuse "kagent-docs/snippets/name-product.md" >}}, agent traffic runs over A2A. The CLI and the [Model Context Protocol (MCP) server]({{< link path="features/mcp-server/agents" >}}) reach an Agent through the same service. For how an Agent, its Sessions, and their tasks relate, see [Core concepts]({{< link path="overview/core-concepts" >}}).

This example uses [grpcurl](https://github.com/fullstorydev/grpcurl) to show the requests and replies directly. Real callers use an A2A client library rather than assembling requests by hand.

> [!NOTE]
> **Command line only.** This guide runs entirely from a terminal and has no steps in the kagent UI.

The controller serves `lf.a2a.v1.A2AService` on port `8083`, alongside its REST API and its MCP endpoint. The kagent CLI reaches the same port and the same service.

{{% version include-if="1.0.x,0.x" %}}
Every A2A call must send the `A2A-Version: 1.0` header, as gRPC metadata or as an HTTP header. Without it, the controller rejects the call with `this version is not supported: requested "0.3", served "1.0"`. The A2A client libraries set the header automatically, but a hand-assembled request such as a `grpcurl` call must set it.
{{% /version %}}
{{% version exclude-if="1.0.x,0.x" %}}
Every A2A call must send the `A2A-Version: 1.0` header, as gRPC metadata or as an HTTP header. If the header is omitted, empty, or set to a value other than `1.0`, the controller rejects the call. JSON-RPC returns error code `-32009`, and gRPC returns `FAILED_PRECONDITION` with reason `VERSION_NOT_SUPPORTED`. The A2A client libraries set the header automatically, but a hand-assembled request such as a `grpcurl` call must set it.
{{% /version %}}

A gRPC caller identifies the Agent in the standard A2A `tenant` field, as `<namespace>/<name>`, and the controller routes the call to that Agent. The same controller serves A2A over HTTP JSON-RPC, where the URL path selects the Agent instead:

| Transport | How a caller selects the Agent |
| --------- | ----------------------------- |
| gRPC | The `tenant` field on each request, as `<namespace>/<name>` |
| HTTP JSON-RPC | `POST /agents/{namespace}/{name}`, with the card at `GET /agents/{namespace}/{name}/.well-known/agent-card.json` |

An HTTP request that also sets the `tenant` field must set a value that matches its URL. The controller does not serve a deployment-wide agent card, because it serves many Agents.

Both forms replace the `/api/a2a/<namespace>/<agent-name>/` URL paths that kagent 0.x served over HTTP.

A caller addresses the Agent rather than one Session. The message's `contextId` selects the Session. Omitting both a `contextId` and a task ID starts a new {{< gloss "Session" >}}Session{{< /gloss >}}, and repeating a `contextId` continues that Session.

If the Agent, the Session, or the task does not exist, an A2A call fails with `TaskNotFound` (JSON-RPC code `-32001`, or gRPC `NOT_FOUND`). Over HTTP, a request for the card of an Agent that does not exist returns `404`. To learn when kagent deletes a Session, see [Expire idle Sessions]({{< link path="operations/run-and-maintain/operational-considerations#expire-idle-sessions" >}}).

{{< reuse "kagent-docs/snippets/examples/a2a-port-warning.md" >}}

<details class="doc-details">
<summary>The A2A methods that this example uses</summary>

The following table covers the methods that this example uses. The `TaskPushNotificationConfig` calls manage a task's callbacks, and this example reaches them through the kagent CLI. For the further methods that `lf.a2a.v1.A2AService` defines, see the [A2A protocol specification](https://a2a-protocol.org/latest/specification/#31-core-operations).

| Method | What it does |
| ------ | ------------ |
| `GetExtendedAgentCard` | Returns the agent card describing the Agent. |
| `SendMessage` | Sends a message and returns the task after the agent either finishes the turn or pauses for a person. |
| `SendStreamingMessage` | Sends a message and streams events as the agent works. |
| `GetTask` | Reads a task that a previous call created. |
| `ListTasks` | Lists the tasks of one Session, or of every Session that the Agent has and the caller can see. |
| `CancelTask` | Stops a task that is still running. |
| `CreateTaskPushNotificationConfig` | Adds or replaces a callback for a task that is still active. |
| `ListTaskPushNotificationConfigs` | Lists the active callbacks for one task. |
| `DeleteTaskPushNotificationConfig` | Removes a task callback. |

</details>

**Time:** about 30 minutes.

## Before you begin

{{< reuse "kagent-docs/snippets/grpcurl-prerequisites.md" >}}

The examples in the rest of this page use `grpcurl` to call the gRPC transport. To call the same service over HTTP/JSON-RPC with `curl`, see [Call an agent over HTTP/JSON-RPC](#call-an-agent-over-httpjson-rpc).

{{% steps %}}

## Read the agent card

An A2A client typically starts by reading the agent card, which tells it what the agent is and which protocol features the agent supports.

1. Fetch the card for your Agent.
   ```bash
   grpcurl -plaintext \
     -H 'A2A-Version: 1.0' \
     -d '{"tenant":"'"$AGENT"'"}' \
     localhost:8083 lf.a2a.v1.A2AService/GetExtendedAgentCard
   ```

   Example output:
   ```json
   {
     "name": "my_first_agent",
     "description": "My first kagent agent",
     "supportedInterfaces": [
       {
         "url": "http://kagent-controller.kagent.svc:8083/agents/kagent/my-first-agent",
         "protocolBinding": "JSONRPC",
         "protocolVersion": "1.0"
       },
       {
         "url": "http://kagent-controller.kagent.svc:8083",
         "protocolBinding": "GRPC",
         "protocolVersion": "1.0",
         "tenant": "kagent/my-first-agent"
       }
     ],
     "version": "v1",
     "capabilities": {
       "streaming": true,
       "pushNotifications": true,
       "extensions": [
         {
           "uri": "https://kagent.dev/extensions/hitl/v1",
           "description": "Human in the loop for tool approval, ask user, and nested subagents"
         },
         {
           "uri": "https://kagent.dev/extensions/usage/v1",
           "description": "Task-lifetime token usage"
         }
       ],
       "extendedAgentCard": true
     },
     "defaultInputModes": ["text"],
     "defaultOutputModes": ["text"]
   }
   ```

2. Read the card for what a caller acts on.
   * Both `name` and `description` come from the {{< gloss "AgentTemplate" >}}AgentTemplate{{< /gloss >}}. In `name`, kagent replaces hyphens with underscores. The `description` value is `spec.description` verbatim, so a caller sees the description that you wrote.
   * Each `supportedInterfaces` URL is the controller's in-cluster address rather than the Actor's, because a caller reaches the agent through the controller. The card advertises JSON-RPC first, then gRPC. The JSON-RPC URL identifies the Agent in its path. The gRPC entry sets the `tenant` value instead.
   * The `capabilities.pushNotifications` value advertises task callbacks. Each callback belongs to one task, not to the whole Session.
   * The `capabilities.extensions` list identifies the optional extensions that the agent supports. A client opts into the human-in-the-loop extension per call to answer pauses. Through the usage extension, the agent reports the tokens that a task uses. For the payload, see [Read token usage](#read-token-usage).

> [!NOTE]
> The card does not include `skills`. kagent 0.x let you declare agent card skills in an `a2aConfig` block. However, v1alpha3 does not have that field, so kagent generates the card only from the AgentTemplate's name and description. An AgentTemplate's `spec.skills` field is a different feature: those are [Agent Skills]({{< link path="features/skills-and-mcp/skills" >}}) that the agent can use, not advertisements to a caller.

## Send a message

`SendMessage` blocks until the agent finishes the turn, or pauses to ask a person, and then returns the whole task. A message needs its own ID, a role, and at least one part.

{{% version exclude-if="1.0.x,0.x" %}}
To retry a message kagent has already accepted, keep the same `messageId`. See [Retry an accepted message](#retry-an-accepted-message).
{{% /version %}}

A message part can also contain a file. Put the file's bytes in the part's `raw` field, which JSON encodes as base64, and set `filename` and `mediaType` on the same part. To send a link to a file, set the part's `url` field in place of `raw`. When the ModelConfig sets `apiFormat: responses`, or the provider is Gemini, the model fetches the file from the link. Every other model receives the link as text.

> [!NOTE]
> Unlike the UI, which checks each file as you stage it, this path accepts any media type. When the ModelConfig sets `apiFormat: responses`, a PDF, `.docx`, `.xlsx`, or `.pptx` file reaches the model as a file. Any other file whose media type is not text-like reaches the model as the note `[Uploaded file "report.pdf" (application/pdf) could not be read as text.]` instead of contents. The controller's gRPC server rejects any message over 16 MiB, framing included. For how files reach the model, and the file types and sizes that the UI accepts, see [Attach files to a message]({{< link path="features/ui/launch-ui#attach-files-to-a-message" >}}).

1. Send a message to the Agent. Omitting a `contextId` starts a new Session.
   ```bash
   grpcurl -plaintext \
     -H 'A2A-Version: 1.0' \
     -d '{"tenant":"'"$AGENT"'","message":{"messageId":"'"$(uuidgen)"'","role":"ROLE_USER","parts":[{"text":"What is 7 times 6? Answer with just the number."}]}}' \
     localhost:8083 lf.a2a.v1.A2AService/SendMessage
   ```

   The reply text arrives in `artifacts`, not in `status`. Example output, with the message history omitted:
   ```json
   {
     "task": {
       "id": "01a06cfb-a9ae-7ddb-be98-baaf17414998",
       "contextId": "01a068e3-aeb6-7abc-8d6f-5ba9becd3143",
       "status": {
         "state": "TASK_STATE_COMPLETED",
         "timestamp": "2026-09-04T15:13:52.990137169Z"
       },
       "artifacts": [
         {
           "artifactId": "01a06cfb-bf2c-70ea-8e65-e3ef15133a96",
           "parts": [{ "text": "42" }]
         }
       ],
       "history": [ ]
     }
   }
   ```
   The task returns two identifiers, `id` and `contextId`, and a caller uses them differently.
   * The `id` identifies one turn, and every message returns a new one.
   * The `contextId` is the Session ID. A second message that repeats this `contextId` continues the same Session.

   Task metadata uses the `kagent.dev/a2a/` namespace. An artifact includes `kagent.dev/a2a/timeline-position`, an RFC 3339 timestamp that orders task history. The task itself includes `kagent.dev/a2a/task-created-at`. A runtime that reports per-event model usage publishes it as `kagent.dev/a2a/usage` on a task event rather than on the artifact. For task-lifetime usage, see [Read token usage](#read-token-usage).

2. Save the task's `id` and the Session's `contextId`, so that later steps can read the task and continue the same Session.
   ```bash
   export TASK_ID=<your-task-id>
   export SESSION_ID=<your-context-id>
   ```

{{% version exclude-if="1.0.x,0.x" %}}
## Retry an accepted message

Repeat `SendMessage` with the same `messageId` when the first call started a Session, or when it opened a task in a Session you already have. Leave `taskId` unset. kagent returns the task it already accepted, and the agent runs once. A new `messageId` starts another turn. If the retry fails while kagent is still creating the Session or finishing lifecycle work, send that same `messageId` again.

A message that sets `taskId` continues that task. When the response is ambiguous, call `GetTask` or `SubscribeToTask`.

1. Send the opening and keep its message ID.
   ```bash
   export MESSAGE_ID="$(uuidgen)"
   grpcurl -plaintext \
     -H 'A2A-Version: 1.0' \
     -d '{"tenant":"'"$AGENT"'","message":{"messageId":"'"$MESSAGE_ID"'","role":"ROLE_USER","parts":[{"text":"What is 7 times 6? Answer with just the number."}]}}' \
     localhost:8083 lf.a2a.v1.A2AService/SendMessage
   ```
   Save `task.id` from the reply as `$TASK_ID`, as in [Send a message](#send-a-message).

2. Send the same request again. To retry an opening in a Session you already have, set `contextId` to that Session and leave `taskId` unset.
   ```bash
   grpcurl -plaintext \
     -H 'A2A-Version: 1.0' \
     -d '{"tenant":"'"$AGENT"'","message":{"messageId":"'"$MESSAGE_ID"'","role":"ROLE_USER","parts":[{"text":"What is 7 times 6? Answer with just the number."}]}}' \
     localhost:8083 lf.a2a.v1.A2AService/SendMessage
   ```
   Success is the same `task.id` as the first reply.

A blocking repeat waits up to 30 seconds for a published terminal state, `TASK_STATE_INPUT_REQUIRED`, or `TASK_STATE_AUTH_REQUIRED`. A first send waits until the task finishes or pauses. A deadline on the call still ends the wait early. `SendStreamingMessage` follows the caller's deadline.

When the task is still `TASK_STATE_WORKING`, or its events are not published, the repeat returns an internal error and the text `message was accepted but the blocking replay wait expired; check the task for its result`. JSON-RPC reports code `-32603`. gRPC reports `INTERNAL`. Error info metadata sets `reason` to `KAGENT_REPLAY_WAIT_EXPIRED` and `taskId` to the accepted task. The turn keeps running. Read it with `GetTask` and that `taskId`.

Set `configuration.returnImmediately` to `true` to take the saved task at once. The default is `false`, which waits. An immediate repeat returns that snapshot and skips the recovery check.

With [automatic recovery]({{< link path="operations/run-and-maintain/operational-considerations#recover-crashed-sessions-automatically" >}}) enabled, a blocking or streaming repeat of a `TASK_STATE_SUBMITTED` or `TASK_STATE_WORKING` task runs that check once before the wait. A healthy Actor keeps running. After a confirmed crash, kagent reads the stored outcome. The check waits up to 10 seconds, and an error can add a status read of up to 5 seconds. A recovery that has already been admitted can still be running after the call returns. When the caller cannot revert the Session, the 30 second wait still applies.
{{% /version %}}

## Stream a reply

`SendStreamingMessage` takes the same request and returns a sequence of events instead of one result. A caller can then show a reply as the agent produces it.

1. Send a message on the streaming method.
   ```bash
   grpcurl -plaintext \
     -H 'A2A-Version: 1.0' \
     -d '{"tenant":"'"$AGENT"'","message":{"messageId":"'"$(uuidgen)"'","contextId":"'"$SESSION_ID"'","role":"ROLE_USER","parts":[{"text":"Count from 1 to 3."}]}}' \
     localhost:8083 lf.a2a.v1.A2AService/SendStreamingMessage
   ```

2. Read the event sequence. The stream opens with the task at `TASK_STATE_SUBMITTED`, moves to `TASK_STATE_WORKING`, and then emits an artifact update for each chunk of the reply. Every chunk shares one `artifactId`, so a client appends the chunks into a single artifact. Example output, abbreviated to the text of each event:
   ```console
   "state": "TASK_STATE_SUBMITTED"
   "state": "TASK_STATE_WORKING"
   "artifactId": "01a06cfd-1c3c-7e65-8650-2e86f5d7f5eb", "text": "1"
   "artifactId": "01a06cfd-1c3c-7e65-8650-2e86f5d7f5eb", "text": ","
   "artifactId": "01a06cfd-1c3c-7e65-8650-2e86f5d7f5eb", "text": " "
   "artifactId": "01a06cfd-1c3c-7e65-8650-2e86f5d7f5eb", "text": "2"
   ```

## Read a task later

A task outlives the call that created it, so a caller that lost its connection can still read the result.

1. Read the task by ID.
   ```bash
   grpcurl -plaintext \
     -H 'A2A-Version: 1.0' \
     -d '{"tenant":"'"$AGENT"'","id":"'"$TASK_ID"'"}' \
     localhost:8083 lf.a2a.v1.A2AService/GetTask
   ```

2. Read the task's fields. `GetTask` returns the task itself, rather than wrapping it in a `task` field the way `SendMessage` does. The `status`, `artifacts`, and `history` values are the ones that the original call returned.
   ```json
   {
     "id": "01a06cfb-a9ae-7ddb-be98-baaf17414998",
     "contextId": "01a068e3-aeb6-7abc-8d6f-5ba9becd3143",
     "status": {
       "state": "TASK_STATE_COMPLETED",
       "timestamp": "2026-09-04T15:13:52.990137169Z"
     },
     "artifacts": [
       {
         "artifactId": "01a06cfb-bf2c-70ea-8e65-e3ef15133a96",
         "parts": [{ "text": "42" }]
       }
     ],
     "history": [ ]
   }
   ```
   
A task that is still running reports `TASK_STATE_WORKING` and does not have artifacts yet. To stop a task that is still running, call `CancelTask` with the same `id`.

## List tasks {#list-tasks}

`ListTasks` finds tasks without a task ID. Use it to recover a task ID that a caller lost, or to see what an Agent has run.

Setting `contextId` lists the tasks of that one Session. Leaving it out lists the tasks of every Session that the Agent has and the caller can see.

1. List the completed tasks of a Session, with a page size of 5.
   ```bash
   grpcurl -plaintext \
     -H 'A2A-Version: 1.0' \
     -d '{"tenant":"'"$AGENT"'","contextId":"'"$SESSION_ID"'","status":"TASK_STATE_COMPLETED","pageSize":5}' \
     localhost:8083 lf.a2a.v1.A2AService/ListTasks
   ```

2. Narrow or shape the list with the following request fields. Every field is optional.

   | Field | Meaning |
   | ----- | ------- |
   | `contextId` | Limits the list to one Session. |
   | `status` | Returns only the tasks in this state, such as `TASK_STATE_COMPLETED`. |
   | `statusTimestampAfter` | Returns only the tasks whose status changed after this timestamp. |
   | `pageSize` | Sets the number of tasks in a page. The default is `50`. A value above `100` fails with an invalid request error instead of being capped. |
   | `pageToken` | Continues a list from the `nextPageToken` of the previous response. |
   | `historyLength` | Keeps only the most recent messages of each task. Setting `0` returns none, and omitting the field returns every message. |
   | `includeArtifacts` | Returns each task's artifacts. The default is `false`, so a list omits artifacts unless you ask for them. |

3. Read the response. It holds the page of `tasks`, the `pageSize` that applied, and `totalSize`, which counts every task that matches the filters across all pages. The `nextPageToken` value is empty on the last page, so a caller keeps requesting pages until `nextPageToken` comes back empty. To read the artifacts of a task that a list returned, set `includeArtifacts` or call `GetTask` with the task's `id`.

   {{% version exclude-if="1.0.x" %}}
   When the tasks are large, a response can contain fewer tasks than `pageSize`. Each `ListTasks` page stays below 12 MiB before gRPC framing. When the next task would make the page too large, the page ends, and the response includes `nextPageToken`. If one task is larger than the limit, the page contains only that task.

   {{% /version %}}
## Read token usage {#read-token-usage}

The `kagent` harness reports the model tokens that a task uses through the optional usage extension, `https://kagent.dev/extensions/usage/v1`. The agent card of an Agent on this harness advertises the extension. A `byo` image that is built with the Go or Python helper also reports usage, but the agent card does not advertise the extension. The `codex` and `claude` harnesses do not report usage.

1. Read a task that completed, paused for input, failed, or was canceled. Use the `GetTask` call from [Read a task later](#read-a-task-later).

2. In the task's `metadata` field, find the entry that is keyed by the usage extension URI.
   ```json
   "metadata": {
     "https://kagent.dev/extensions/usage/v1": {
       "inputTokens": 1000,
       "outputTokens": 150,
       "reasoningTokens": 40,
       "cachedInputTokens": 800,
       "totalTokens": 1190,
       "models": [
         {
           "model": "gpt-4o-2024-11-20",
           "inputTokens": 1000,
           "outputTokens": 150,
           "reasoningTokens": 40,
           "cachedInputTokens": 800,
           "totalTokens": 1190
         }
       ]
     }
   }
   ```

   Each count covers every model call in the task, not only the calls of the latest execution.

   | Field | Meaning |
   | ----- | ------- |
   | `inputTokens` | Prompt tokens sent to the model. |
   | `outputTokens` | Generated tokens, excluding reasoning tokens. |
   | `reasoningTokens` | Reasoning tokens, when the provider reports them. |
   | `cachedInputTokens` | Input tokens served from the provider's cache. This value is a subset of `inputTokens`. |
   | `totalTokens` | The provider-reported total, or `inputTokens + outputTokens + reasoningTokens` when a call does not return a total. |
   | `models` | The same counts per model, ordered by model name. The top-level totals also count calls that do not name a model, but `models` does not list those calls. When no call names a model, the payload leaves out `models`. |

   When a task pauses and resumes, use the latest payload instead of adding it to an earlier one. For a canceled task, the payload includes the model calls that completed before the cancellation. The runtime does not count a call that the cancellation cuts off before the provider sends its final response.

   If no model call returns token counts, the task metadata does not include the usage entry.

## Register task callbacks {#task-callbacks}

A task callback lets a webhook learn when a task needs input or reaches a final state. The callback receives a status update for future `INPUT_REQUIRED`, `AUTH_REQUIRED`, `COMPLETED`, `FAILED`, `CANCELED`, and `REJECTED` states. After the callback arrives, the receiver calls authenticated `GetTask` to read the current state and artifacts.

kagent keeps one pending delivery for each callback, and a newer state replaces a delivery that has not yet succeeded. When a task resumes, kagent discards the pending delivery for the state that the task left, so a receiver does not see every state.

The kagent CLI wraps the push notification configuration methods, so this section uses the CLI. The CLI defaults to port 8083, which the prerequisites already forward.

1. To register a callback before a new task is dispatched, add `--push-url` to the kagent CLI invocation. The command returns immediately with the task ID and callback ID.
   ```bash
   kagent agent invoke \
     --session $SESSION_ID \
     --task "Run the long task." \
     --push-url https://receiver.example/callback \
     -o json
   ```

2. Save the task ID from the command output so that later steps can address the task.
   ```bash
   export PUSH_TASK_ID=<your-task-id>
   ```

3. To add a second callback to a task that is still active, create one explicitly. The server rejects new callbacks after the task reaches a terminal state.
   ```bash
   kagent agent session push create \
     $SESSION_ID $PUSH_TASK_ID \
     --id audit-webhook \
     --url https://receiver.example/callback
   ```

4. List the callbacks for the task.
   ```bash
   kagent agent session push list $SESSION_ID $PUSH_TASK_ID
   ```

5. Delete a callback that should no longer receive task updates.
   ```bash
   kagent agent session push delete $SESSION_ID $PUSH_TASK_ID audit-webhook
   ```

### Handle deliveries {.no-step-marker}

Build the receiver that the callback URL points to.

1. Accept a `POST` whose body is an A2A `StreamResponse`. It holds a `statusUpdate` with the task ID, the context ID, and the latest published status, including any status message. Ordinary progress updates do not trigger a callback. For example, the receiver gets this body when a task completes:
   ```json
   {
     "statusUpdate": {
       "taskId": "task-123",
       "contextId": "context-456",
       "status": { "state": "TASK_STATE_COMPLETED" }
     }
   }
   ```

2. Acknowledge the delivery with any `2xx` response. Every other response counts as a failed attempt, and a redirect is one of them, so register the final callback URL.

3. Call `GetTask` to read the task's current state and artifacts. A delivery can arrive more than once, or out of order, so treat `GetTask` as the source of truth.

When a delivery fails:

* Nothing tells you about it, because kagent does not expose delivery status.{{% version include-if="1.0.x" %}}
* kagent makes up to ten attempts for each state that a task publishes, and the count carries across controller restarts. After the last attempt, kagent drops that delivery but keeps the callback registered, so the next state still reaches the receiver.{{% /version %}}{{% version exclude-if="1.0.x" %}}
* The controller makes up to 20 attempts for each state that a task publishes, and the count carries across controller restarts. Retry waits start at 5 seconds and double to a maximum of 60 seconds. After the last attempt, the controller drops that delivery but keeps the callback registered, so the next state still reaches the receiver.{{% /version %}}

To tune delivery, set the following Helm values under `config.push`.

| Value | Default | Effect |
| ----- | ------- | ------ |
| `maxConcurrency` | `10` | The number of deliveries that each controller replica sends at once. Setting `1` sends them one at a time. |
| `sendTimeout` | `5s` | How long one HTTP attempt can take before it counts as failed. |
| `recoveryInterval` | `60s` | How often an idle controller scans for deliveries that a missed wake-up left pending. |{{% version exclude-if="1.0.x" %}}
| `signingKeyActivationDelay` | `300s` | How long the controller publishes a replacement signing key before it signs callbacks with the replacement key. Use a value that covers the interval at which the receiver refreshes its cached JSON Web Key Set (JWKS). The maximum is `86400s`. |{{% /version %}}

### Secure callback deliveries {.no-step-marker}

A callback URL is a public endpoint that receives task state from kagent. Before you register a callback in production, decide how the receiver establishes that a delivery came from kagent.

> [!IMPORTANT]
> kagent signs deliveries only when the installation sets a signing key, and `controller.push.signing.secretName` is empty by default. Until you set it, kagent posts each callback without an `Authorization` header, and the controller returns `404` at `/.well-known/jwks.json`. A receiver cannot distinguish an unsigned kagent delivery from any other caller, so use the default configuration only on a trusted network.

kagent does not generate its own signing key, so you are responsible for creating the key, keeping it, and rotating it. The following steps turn signing on.

1. Generate an Ed25519 private key in unencrypted PKCS#8 PEM form.
   ```bash
   openssl genpkey -algorithm ed25519 -out private-key.pem
   ```

   > [!NOTE]
   > The `openssl` binary that ships with macOS is LibreSSL, which rejects this command with `Algorithm ed25519 not found`. Install OpenSSL 3, or generate the key on another machine.

2. Store the key in a Secret. kagent reads only the `private-key.pem` entry, so the entry must have that name.
   ```bash
   kubectl create secret generic kagent-push-signing -n kagent \
     --from-file=private-key.pem=private-key.pem
   ```

3. Set `controller.push.signing.secretName` to the Secret name, and set `config.push.issuer` to a URL that reaches the controller. Use the Helm release name and version that you installed kagent with.
   ```bash
   helm upgrade kagent oci://ghcr.io/kagent-dev/kagent/helm/kagent \
     --version {{< reuse "kagent-docs/versions/kagent.md" >}} \
     --namespace kagent --reuse-values \
     --set controller.push.signing.secretName=kagent-push-signing \
     --set config.push.issuer=https://kagent.example
   ```

   {{% version include-if="1.0.x" %}}
   The issuer that a receiver trusts must match the host that it fetches the JSON Web Key Set (JWKS) from. When you omit `config.push.issuer`, Helm derives it from `ui.externalUrl` and then from the in-cluster A2A gateway URL. Either fallback can point to a host that does not serve the JWKS.
   {{% /version %}}
   {{% version exclude-if="1.0.x" %}}
   The issuer that a receiver trusts must match the host that it fetches the JWKS from. If you omit `config.push.issuer`, Helm derives the issuer from `ui.externalUrl` when the UI is enabled and `ui.externalUrl` is set. Otherwise, Helm uses `config.gateway.publicUrl`, which defaults to the in-cluster A2A gateway URL. Either fallback can point to a host that does not serve the JWKS.

   To rotate a key without interrupting signed deliveries, update the Secret, and set `config.push.signingKeyActivationDelay` to a value that covers the JWKS cache refresh of your receivers. The controller reloads the mounted key file every 15 seconds, publishes the replacement public key before it signs callbacks with the key, and adds a fixed 30-second buffer to the configured delay.
   {{% /version %}}

4. Confirm that the controller publishes a verification key. Before you set the Secret, this path returns `404`.
   ```bash
   curl -s http://localhost:8083/.well-known/jwks.json
   ```

   Example output, which includes only the public key:
   ```json
   {"keys":[{"kty":"OKP","crv":"Ed25519","alg":"EdDSA","use":"sig","kid":"B1BP8zPNOTEGYyBUVgUAeTyA5hPlnrNc0OB416NY-CM","x":"xIc8dv_I-NrYSvWKg4aKm_X1CjHmiUBSMf9cDXEKesM"}]}
   ```

Receivers verify a signed delivery against the JWKS. The controller serves the path on the same port as its gRPC, A2A, and MCP endpoints, so a receiver outside of the cluster needs a stable HTTPS URL that routes to the controller. The UI does not proxy the path, so publishing only the UI leaves a receiver without a key to verify against.

Receivers must not send a token or credential when they register a callback. kagent signs each delivery attempt with a fresh five-minute JSON Web Token (JWT) whose audience is the exact callback URL, including the query string. Before you acknowledge the request with a 2xx response, verify the JWT signature, issuer, audience, expiry, and `taskId` claim. The `taskId` claim repeats the `statusUpdate.taskId` value in the body, so a receiver that compares them rejects a token replayed against a different task.

By default, callback URLs must use HTTPS. Callback URLs must not resolve to private, loopback, link-local, unspecified, or multicast addresses. To reach a test receiver inside the cluster, set `config.push.allowHttp=true` or `config.push.allowPrivateNetworks=true`. kagent does not follow redirects, and failed attempts are retried from the database-backed queue.

## When an agent needs a person

An agent can stop mid-task to ask a question or to request approval for a tool call. The task then reports `TASK_STATE_INPUT_REQUIRED` and waits until a caller answers it. By default, every agent on the `kagent` harness can raise the question kind, because the runtime gives each one a built-in `ask_user` tool. A system prompt that tells an agent to ask before it answers is therefore enough to see a pause.

Answering a pause needs the human-in-the-loop extension, which a caller requests per call. The extension is a versioned URI. A request activates the extension through the `A2A-Extensions` header. A response that answers a pause must also list the URI in the message's own `extensions` list.

1. Send a message that requests the extension.
   ```bash
   grpcurl -plaintext \
     -H 'A2A-Version: 1.0' \
     -H "A2A-Extensions: https://kagent.dev/extensions/hitl/v1" \
     -d '{"tenant":"'"$AGENT"'","message":{"messageId":"'"$(uuidgen)"'","role":"ROLE_USER","extensions":["https://kagent.dev/extensions/hitl/v1"],"parts":[{"text":"Should I increase the replica count?"}]}}' \
     localhost:8083 lf.a2a.v1.A2AService/SendMessage
   ```

2. Read the pause. The task stops at `TASK_STATE_INPUT_REQUIRED`, and the status message's `metadata` contains the request, keyed by the extension URI. Example output:
   ```json
   {
     "task": {
       "id": "01a0828d-6bc4-700a-b27e-9115b3174827",
       "status": {
         "state": "TASK_STATE_INPUT_REQUIRED",
         "message": {
           "parts": [{ "text": "Which environment do you mean for increasing the replica count?" }],
           "metadata": {
             "https://kagent.dev/extensions/hitl/v1": {
               "type": "ask_user_request",
               "id": "adk-823f48ab-4a0b-4652-a23f-e9db9724d35f",
               "questions": [
                 {
                   "question": "Which environment do you mean for increasing the replica count?",
                   "choices": ["development", "staging", "production"],
                   "multiple": false
                 }
               ]
             }
           },
           "extensions": ["https://kagent.dev/extensions/hitl/v1"]
         }
       }
     }
   }
   ```

3. Save the task ID, the Session's `contextId`, and the request `id` to environment variables. The request `id` is within the extension metadata and starts with `adk-`.
   ```bash
   export PAUSED_TASK_ID=<your-task-id>
   export PAUSED_SESSION_ID=<your-context-id>
   export REQUEST_ID=<your-request-id>
   ```

4. Answer on the same task. The response goes in the same metadata key, references the request `id` that it answers, and sets `taskId` so that it answers the paused task rather than starting a new turn.
   ```bash
   grpcurl -plaintext \
     -H 'A2A-Version: 1.0' \
     -H "A2A-Extensions: https://kagent.dev/extensions/hitl/v1" \
     -d '{"tenant":"'"$AGENT"'","message":{"messageId":"'"$(uuidgen)"'","taskId":"'"$PAUSED_TASK_ID"'","contextId":"'"$PAUSED_SESSION_ID"'","role":"ROLE_USER","extensions":["https://kagent.dev/extensions/hitl/v1"],"parts":[{"text":"staging"}],"metadata":{"https://kagent.dev/extensions/hitl/v1":{"type":"ask_user_response","id":"'"$REQUEST_ID"'","answers":[{"answer":["staging"]}]}}}}' \
     localhost:8083 lf.a2a.v1.A2AService/SendMessage
   ```

   The agent resumes where it paused and finishes the turn. Example output:
   ```console
   "state": "TASK_STATE_COMPLETED"
   "text": "For the staging environment, I recommend increasing the replica count to ensure better load distribution and fault tolerance during testing."
   ```

> [!IMPORTANT]
> A caller that does not request the extension is still interrupted. The task stops at `TASK_STATE_INPUT_REQUIRED`, and the question arrives as ordinary text on the status message. However, the metadata does not include a request `id`. Without that `id`, the caller cannot answer the pause, so the task waits until the task is canceled. Request the extension on any call to an agent that can pause.

A tool approval works in the same way, but the agent sends `tool_approval_request`, and the caller answers with `tool_approval_response`. For the pause kinds, the approval model, and what a nested agent's pause looks like, see [Human in the loop]({{< link path="features/agents/human-in-the-loop" >}}).

## Verify the tasks

1. Read the task that you answered. Its `status.state` is now `TASK_STATE_COMPLETED`, and its `artifacts` hold the agent's reply.
   ```bash
   grpcurl -plaintext \
     -H 'A2A-Version: 1.0' \
     -d '{"tenant":"'"$AGENT"'","id":"'"$PAUSED_TASK_ID"'"}' \
     localhost:8083 lf.a2a.v1.A2AService/GetTask
   ```

2. List the completed tasks of the first Session. The response includes the task that you saved in `TASK_ID`, and `totalSize` counts every completed task on that Session.
   ```bash
   grpcurl -plaintext \
     -H 'A2A-Version: 1.0' \
     -d '{"tenant":"'"$AGENT"'","contextId":"'"$SESSION_ID"'","status":"TASK_STATE_COMPLETED"}' \
     localhost:8083 lf.a2a.v1.A2AService/ListTasks
   ```

{{% /steps %}}

## Call an agent over HTTP/JSON-RPC

The `grpcurl` examples in this page call the gRPC transport. The controller serves the same service over HTTP/JSON-RPC on the same port `8083`, where the URL path selects the Agent instead of a `tenant` field. Both transports take the same `A2A-Version: 1.0` header.

1. Read the Agent's card with the JSON-RPC interface URL.
   ```bash
   curl -s localhost:8083/agents/kagent/my-first-agent/.well-known/agent-card.json
   ```

   The card advertises the JSON-RPC URL first, then the gRPC interface. Point every JSON-RPC call at the `supportedInterfaces` entry whose `protocolBinding` is `JSONRPC`. That entry's `url` is `http://<controller>/agents/<namespace>/<name>`. A hand-assembled HTTP call sets the Agent in the URL and needs no `tenant`. A `tenant` that an HTTP request does supply must match its URL.

2. Send a message with a JSON-RPC `2.0` request. The body mirrors the `SendMessage` call from [Send a message](#send-a-message): `messageId`, `role`, and at least one `parts` entry. Omitting both a `contextId` and a task ID starts a new Session.
   ```bash
   curl -s -X POST localhost:8083/agents/kagent/my-first-agent \
     -H 'Content-Type: application/json' \
     -H 'A2A-Version: 1.0' \
     -d '{
           "jsonrpc": "2.0",
           "id": "request-1",
           "method": "SendMessage",
           "params": {
             "message": {
               "messageId": "'$(uuidgen)'",
               "role": "ROLE_USER",
               "parts": [{"text": "What is 7 times 6? Answer with just the number."}]
             }
           }
         }'
   ```

   The reply is the same task the `SendMessage` gRPC call returns: the answer arrives in `artifacts`, and `contextId` is the Session ID to repeat on a follow-up message.

The JSON-RPC surface uses the A2A v1 method names: `SendMessage`, `SendStreamingMessage` (streams events over the same `POST` endpoint), `GetTask`, `ListTasks`, `CancelTask`, `SubscribeToTask`, and `GetExtendedAgentCard`. Older A2A clients called six of them `message/send`, `message/stream`, `tasks/get`, `tasks/list`, `tasks/cancel`, and `tasks/resubscribe`.

## What you built

A caller that talks to an Agent over A2A without the kagent CLI: it reads the card, sends and streams messages, reads tasks back, registers callbacks, and answers a pause. Along the way, you used these features:

| Feature | What you did | Read more |
| --- | --- | --- |
| A2A service | Called `lf.a2a.v1.A2AService` on the controller, over gRPC and HTTP/JSON-RPC | [Bring your own agent]({{< link path="features/agents/bring-your-own-agent" >}}) |
| Sessions and tasks | Started Sessions with `contextId`, and read and listed their tasks | [Core concepts]({{< link path="overview/core-concepts" >}}) |
| Human in the loop | Answered an agent that paused with `TASK_STATE_INPUT_REQUIRED` | [Human in the loop]({{< link path="features/agents/human-in-the-loop" >}}) |

## Clean up

This example does not create Kubernetes resources. The tasks that your messages created stay on their Sessions.

1. Optional: Delete the Sessions, which removes their tasks.
   ```bash
   kagent agent session delete $SESSION_ID
   kagent agent session delete $PAUSED_SESSION_ID
   ```

2. Stop the port-forward to the kagent-controller service with `Ctrl+C`.

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="features/mcp-server/agents" >}}` title="Use agents from an MCP client" subtitle="Reach the same agents through MCP instead, from Claude Code or Cursor." >}}
  {{< card link=`{{< link path="features/agents/human-in-the-loop" >}}` title="Human in the loop" subtitle="Handle an agent that pauses to ask a question or request approval." >}}
  {{< card link=`{{< link path="operations/observability/tracing" >}}` title="Tracing" subtitle="Follow one A2A call from the controller through to the Actor that served it." >}}
{{< /cards >}}
