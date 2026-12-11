Most {{< reuse "kagent-docs/snippets/name-product.md" >}} failures surface in the readiness conditions on the {{< gloss "Agent" >}}Agent{{< /gloss >}}. This page explains where to read those conditions, how to tell the real failure from the ones that follow it, and how to work back from the symptoms that report nothing useful on their own.

## Where kagent reports status

A {{< gloss "Harness" >}}Harness{{< /gloss >}} and an {{< gloss "AgentTemplate" >}}AgentTemplate{{< /gloss >}} have **no status at all**, and their list views have no status column, so a healthy resource and a broken one look identical.

```bash
kubectl get agenttemplate -n kagent
```
Example output:
```console
NAME        AGE
assistant   30h
```

The diagnostic surface is the Agent. An Agent pairs one AgentTemplate with one Harness, and its conditions cover that pairing.

```bash
kubectl get agent -n kagent
```
Example output:
```console
NAME        READY   AGE
assistant   True    30h
```

The `READY` column reports the status of the `Ready` condition and nothing else. To find the condition's reason and message, read the Agent's conditions directly.

```bash
kubectl get agent <name> -n kagent \
  -o jsonpath='{range .status.conditions[*]}{.type}{"="}{.status}{"  "}{.reason}{": "}{.message}{"\n"}{end}'
```

Example output for a healthy Agent:
```console
Accepted=True  Accepted: Agent explicitly selects its template and harness
EgressPoliciesApplied=True  Applied: All requested egress grants are admitted
ResolvedRefs=True  Resolved: All runtime references resolved
Compatible=True  Compatible: Resolved configuration is compatible with the Harness
Ready=True  Ready: ActorTemplate golden snapshot is ready
```

## Read the readiness conditions

Four of the conditions, `Accepted`, `ResolvedRefs`, `Compatible`, and `Ready`, form a pipeline rather than an unordered set, so their order tells you how far preparation reached before it stopped. The fifth, `EgressPoliciesApplied`, sits outside the pipeline and does not block it. It is `True` when every egress policy attached to the Agent is admitted, including when none are attached. When it is `False`, its reason is `EgressPolicyNotFound`, `InvalidEgressPolicy`, or `EgressGrantConflict`, and its message names the policy.

Each condition covers one stage, and a stage runs only when the stage before it succeeded.

| Condition | Stage it covers | A failure here means |
| --------- | --------------- | -------------------- |
| `Accepted` | The Agent selects a template and a Harness. | Nothing. kagent writes this condition only as `True`, because an Agent references both resources explicitly. |
| `ResolvedRefs` | Every resource that the Agent references was found, including its AgentTemplate, its Harness, its ModelConfig, and any tool servers. | A reference points at something that does not exist, or the controller cannot read it. |
| `Compatible` | The resolved configuration is valid for the Harness. | The configuration asks for something that its Harness does not support. |
| `Ready` | The ActorTemplate's golden {{< gloss "Snapshot" >}}snapshot{{< /gloss >}} exists, so Sessions can start from it. | Agent Substrate has not finished capturing the golden snapshot, or capture failed. |

When a stage fails, kagent marks that stage `False` with the real reason and message, then marks **every later stage `False` with the reason `Blocked`**. Only the first failure describes an actual problem.

**Read the first condition that is `False` and whose reason is not `Blocked`.** Everything after it is a consequence.

In the following example, one missing ModelConfig is the whole problem, and the two conditions after it do not add independent information.

```console
Accepted=True  Accepted: Agent explicitly selects its template and harness
ResolvedRefs=False  ReferenceResolutionFailed: resolve ModelConfig "does-not-exist": not found
Compatible=False  Blocked: blocked by ResolvedRefs
Ready=False  Blocked: blocked by ResolvedRefs
```

A failed golden snapshot is not final. When Agent Substrate fails to build the golden snapshot, kagent deletes the failed ActorTemplate and rebuilds it after about 15 seconds, 1 minute, and 4 minutes, and then about every 10 minutes indefinitely. While a rebuild waits, `Ready` is `False` with the reason `ActorTemplateRetrying` and a message such as `golden build failed (GoldenActorCrashed), retry 1 at <time>`. When the build failed because a node could not pull an image, the message names the image, such as `golden build failed (GoldenActorCrashed): could not pull image ghcr.io/example/agent:v1, retry 1 at <time>`. Check that the image reference is correct and that the cluster can pull it. Otherwise, the message omits Agent Substrate's full error, because that error can quote your configuration. Read the full error in the controller log. When a configuration fault causes the failure, kagent retries until you edit the Agent or the SandboxTemplate.

```bash
kubectl logs -n kagent deploy/kagent-controller | grep "golden build failed"
```

The Agent's status also reports two revision fields. `desiredRevision` is the {{< gloss "Revision" >}}revision{{< /gloss >}} that the current spec should produce, and `latestSuccessfulRevision` is the newest revision that finished preparing. A missing `latestSuccessfulRevision` means that the Agent was never ready, and two differing values mean that the newest edit is not yet prepared.

The status also reports a `warnings` list. The list shows the compatibility decisions that kagent made without blocking the revision. A warning does not stop an Agent from becoming ready, and the conditions do not report it.

```bash
kubectl get agent <name> -n kagent -o jsonpath='{.status.warnings}'
```

## A new AgentTemplate never runs

When you create an AgentTemplate directly, nothing prepares it until an Agent references it. The template also has no status for a failure to appear on, so the problem surfaces only when you try to start a conversation.

```console
ERROR:
  Code: FailedPrecondition
  Message: Agent does not have a ready prepared revision
```

Check which Agents exist and what each one references.

```bash
kubectl get agents -n kagent \
  -o jsonpath='{range .items[*]}{.metadata.name}{" template="}{.spec.template.ref.name}{" harness="}{.spec.harnessRef.name}{"\n"}{end}'
```

Example output:
```console
assistant template=assistant harness=kagent
```

An Agent that defines its behavior inline prints an empty `template=`, because it has no `spec.template.ref` to read. If no Agent references your template, create one.

```yaml
kubectl apply -f - <<EOF
apiVersion: api.kagent.dev/v1alpha3
kind: Agent
metadata:
  name: assistant
  namespace: kagent
spec:
  template:
    ref:
      name: assistant
  harnessRef:
    name: kagent
EOF
```

> [!NOTE]
> An Agent with no conditions at all means that the controller has not reconciled it yet. An Agent with a failing condition means that reconciliation reached that stage and stopped.

## An agent turn times out

A turn that fails with a timeout reports the same error regardless of the underlying cause. To find the cause, rule out each of the following possibilities in order.

```console
ERROR:
  Code: Internal
  Message: actor "ai-01a087c0-1d72-775a-9a32-566acac7b685" request timed out
```

1. **Check that the {{< gloss "WorkerPool" >}}WorkerPool{{< /gloss >}} has ready Workers.** A pool with too few Workers produces exactly this error and does not log a capacity message anywhere. To learn how to recognize this problem and size the pool, see [Tune Agent Substrate]({{< link path="operations/run-and-maintain/tune-agent-substrate" >}}).
   ```bash
   kubectl get workerpools -n kagent
   ```

2. **Check the model provider.** A turn that reaches the model and waits on a slow or unreachable provider also times out. The agent's own logs name the provider error.

3. **Check the {{< gloss "Actor" >}}Actor{{< /gloss >}} state.** An Actor that is stuck in `RESUMING`, or that is in `CRASHED`, never answers.
   * To review the list of states, see [Suspend and resume]({{< link path="operations/runtime/suspend-and-resume#actor-lifecycle-operations" >}}).
   * To get the current state for every actor, [call `ListSubstrateActors`]({{< link path="operations/run-and-maintain/tune-agent-substrate#inspect-the-runtime" >}}).

## An agent is missing tools from an MCP server {#missing-mcp-tools}

The agent answers, but it cannot use the tools of one MCP server. The model might say that it has no such tool, or the tool never appears in its list. The Agent shows `Ready` and no error reaches you, so nothing on the Agent points to the cause.

The agent connects to each MCP server at the start of every execution. When a server does not answer, kagent leaves that server out of the execution, keeps the tools of the servers that did answer, and writes a `failed to discover MCP tools; omitting toolset for this invocation` warning to the log. The next execution tries the missing server again. To find out why the server was left out, read that warning.

1. Search the WorkerPool logs where the agent runs to see if a warning was logged. Replace `kagent-default` with the name of the WorkerPool that your Harness uses.
   ```bash
   kubectl logs -n kagent -l ate.dev/worker-pool=kagent-default --tail=-1 | grep "omitting toolset"
   ```
   Example output:
   ```console
   {"level":"WARN","msg":"failed to discover MCP tools; omitting toolset for this invocation","error":"failed to list MCP tools: ... Post \"http://my-server.kagent.svc.cluster.local:8080/mcp\": dial tcp: lookup my-server.kagent.svc.cluster.local ...: no such host"}
   ```
   The warning appears once for each execution that skipped the server. If you find no warning, the server answered. Continue with step 3.

2. Match the end of the `error` field to a cause, and apply the fix.

   | The error says | What it means | What to do |
   | -------------- | ------------- | ---------- |
   | `no such host`, `connection refused`, or a timeout | The agent cannot reach the URL in the RemoteMCPServer. | Check `spec.url` on the RemoteMCPServer. Then confirm that the server runs and that its Service name and port match. |
   | `MCP token passthrough requires a caller bearer token` | The RemoteMCPServer sets `tokenPassthrough: true`, and the request that started this execution had no bearer token. | Send the request with the caller's bearer token. To keep the server without a token, remove `tokenPassthrough` from the RemoteMCPServer. For more information, see [Caller token passthrough]({{< link path="features/skills-and-mcp/about-tools#caller-token-passthrough" >}}). |
   | An HTTP status such as `401` or `403` | The server rejected the credentials that the agent sent. | Check the credentials that the RemoteMCPServer sends, such as `headersFrom`. |

3. If the server answered but one tool is still missing, check how the tool is bound. The binding's `mcp.tools` list exposes only the tools that it names, so a tool that is not in the list never reaches the model. A tool that exists only to serve an MCP App's interface is also hidden by design. For more information, see [About tools]({{< link path="features/skills-and-mcp/about-tools" >}}).

4. Run the agent again to confirm the fix.
   * If you fixed the server itself, such as by restarting it, send another message in the same Session. The next execution connects to the server again.
   * If you changed a RemoteMCPServer or an AgentTemplate,{{% version exclude-if="1.0.x" %}} upgrade the Session or{{% /version %}} create a new Session. An existing Session keeps the revision that it started from, as described in [An edit to an AgentTemplate has no effect](#an-edit-to-an-agenttemplate-has-no-effect).

## An edit to an AgentTemplate has no effect

An edit that appears to do nothing has two possible causes, and the Agent's conditions distinguish them.

One cause is a revision that never prepared. Compare the two revision fields on the Agent that references the template. When `desiredRevision` and `latestSuccessfulRevision` differ, the edit produces a new revision that is not ready, and the conditions say why.

```bash
kubectl get agent <name> -n kagent \
  -o jsonpath='{"desired="}{.status.desiredRevision}{" latestSuccessful="}{.status.latestSuccessfulRevision}{"\n"}'
```

{{% version include-if="1.0.x" %}}
The other cause is deliberate. A {{< gloss "Session" >}}Session{{< /gloss >}} runs the revision that it was created from for its whole life, so editing an AgentTemplate never changes a conversation that already exists. Create a new Session to pick up the edit.
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
The other cause is deliberate. A {{< gloss "Session" >}}Session{{< /gloss >}} runs the revision that it was created from until you upgrade it, so editing an AgentTemplate never changes an existing Session on its own. To pick up the edit, [upgrade the Session]({{< link path="operations/run-and-maintain/operational-considerations#upgrade-a-session" >}}) or create a new Session.
{{% /version %}}

## The controller restarts after an upgrade {#controller-restarts-after-upgrade}

The controller applies the database migrations of the new version when it starts. When a migration fails, the controller stops and Kubernetes restarts it, so the log of the running container does not show the error.

1. Read the log of the previous container. A failed migration logs an error that starts with `run database migrations`.
   ```bash
   kubectl logs -n kagent deployment/kagent-controller --previous | grep -i migration
   ```

2. To return to the previous version, return the database to the schema of the previous version before you roll back the kagent release. Use one of the following methods.
   * Roll the schema back with the kagent CLI of the version that you upgraded to. Set `<version>` to the schema version that you recorded in [Prepare to upgrade]({{< link path="operations/run-and-maintain/upgrade#prepare-to-upgrade" >}}). A down migration can delete data.
     ```bash
     kagent db migrate goto <version> \
       --source core \
       --db-url "postgresql://<user>:<password>@<host>:5432/kagent" \
       --db-role <owner-role>
     ```
   * Restore the database backup that you took in [Prepare to upgrade]({{< link path="operations/run-and-maintain/upgrade#prepare-to-upgrade" >}}).

## Collect logs

When the conditions do not explain a failure, collect evidence from the logs. Read the controller log to locate a single failing call, or collect a bug report to give someone else the full diagnostic data at once.

### Read the controller log

The controller records every API call with its gRPC status code.

```bash
kubectl logs -n kagent deployment/kagent-controller
```

A failing call appears as an `rpc completed` line whose `grpc_code` is not `OK`. Search for that line to locate the failure without reading the whole log.

```console
{"time":"2026-09-09T19:23:47.112233381Z","level":"INFO","msg":"rpc completed","component":"grpc","grpc_method":"/lf.a2a.v1.A2AService/SendMessage","rpc_type":"unary","peer":"127.0.0.1:49588","grpc_code":"Internal","duration_ms":5033}
```

If the default log level does not have enough information, raise the controller's log level in your Helm values. The level defaults to `info`.

```yaml
config:
  logging:
    level: debug
```

### Collect a bug report

`kagent bug-report` collects diagnostic data in one command. It writes the kagent resources in a namespace, the names of its secrets, and the logs of every pod into a timestamped directory.

```bash
kagent bug-report -n kagent
```

> [!WARNING]
> A bug report contains your resource definitions and pod logs. These can contain prompts, tool output, and other sensitive material. Review the directory before you attach it to an issue.

The report covers kagent's own resources rather than the Agent Substrate installation underneath it, so add the WorkerPool and SandboxConfig resources when a problem looks like a capacity or sandbox issue.

```bash
kubectl get workerpools,sandboxconfigs -n kagent -o yaml
```
