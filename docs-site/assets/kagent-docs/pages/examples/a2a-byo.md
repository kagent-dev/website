## About this tutorial

The `byo` runtime runs a container image that you build, so long as the image implements kagent's {{< gloss "A2A" >}}A2A{{< /gloss >}} (Agent2Agent) contract. This example takes the shortest path through that contract: build the minimal BYO agent that kagent tests itself against, run it on a {{< gloss "Harness" >}}Harness{{< /gloss >}}, and invoke it.

The agent that you build here does not call a model or bind tools. It answers every message with a fixed string, which makes it a poor agent and a clear demonstration: everything that happens between `kagent agent invoke` and that reply is kagent's half of the contract. To review the contract and the configured agents that read their AgentTemplate instead of ignoring it, see [Bring your own agent]({{< link path="features/agents/bring-your-own-agent" >}}). For how a Harness, an AgentTemplate, and an Agent fit together, see [Core concepts]({{< link path="overview/core-concepts" >}}).

> [!NOTE]
> **Command line only.** This guide runs entirely from a terminal and has no steps in the kagent UI.

**Time:** about 30 minutes.

## Before you begin

1. [Install kagent]({{< link path="setup/installation#verify-the-installation" >}}), including the port-forward to the controller's gRPC API.

2. [Create your first agent]({{< link path="tutorials/build-and-configure/your-first-agent" >}}) so that you have a Harness, an AgentTemplate, and an Agent to model these on, and a snapshot location to reuse.

3. Install the following tools.
   * [Docker](https://docs.docker.com/get-docker/)
   * [git](https://git-scm.com/downloads)

4. Export the container registry that your cluster can pull from. For example, a local kind cluster created with `make create-kind-cluster` runs one on `localhost:5001`.
   ```bash
   export DOCKER_REGISTRY=localhost:5001
   ```

   > [!TIP]
   > On a local kind cluster, `atelet` pulls each agent image itself, so it must reach the registry at the address that the kind network uses. In the `substrate-atelet` release, point `localhost:5001` image references at the `kind-registry` container.
   > ```bash
   > helm upgrade substrate-atelet \
   >   {{< reuse "kagent-docs/snippets/helm-substrate-path.md" >}}/substrate-atelet \
   >   --version {{< reuse "kagent-docs/versions/agent-substrate-chart.md" >}} \
   >   --namespace ate-system --reuse-values \
   >   --set 'atelet.extraArgs[0]=--localhost-registry-replacement=kind-registry:5000' \
   >   --wait
   > ```

5. Know which {{< gloss "WorkerPool" >}}WorkerPool{{< /gloss >}} and snapshot location your installation uses. The Harness that you created carries both.
   ```bash
   kubectl get harness my-first-harness -n kagent \
     -o custom-columns=WORKERPOOL:.spec.substrate.workerPoolRef.name,SNAPSHOT:.spec.substrate.snapshotPolicy.location
   ```

   Example output:
   ```console
   WORKERPOOL       SNAPSHOT
   kagent-default   s3://ate-snapshots/kagent/
   ```

{{% steps %}}

## Build the agent image

kagent's own end-to-end suite runs an opaque BYO agent from `go/core/test/byoa2a/main.go`, and the repository has a make target that builds it. Building that image rather than writing one from scratch means starting from a version that is proven against the current contract.

1. Clone the kagent repository and navigate to it.
   ```bash
   git clone https://github.com/kagent-dev/kagent.git
   cd kagent
   ```

2. Build the image and push it to your registry. The target builds `go/core/test/byoa2a/main.go` with the repository's Go Dockerfile, which produces a single binary at `/app`.
   ```bash
   make build-byo-a2a DOCKER_REGISTRY=$DOCKER_REGISTRY VERSION=byo-example
   ```

3. Resolve the digest, and save the pinned reference. A Harness rejects an image that names only a tag, because a {{< gloss "Revision" >}}revision{{< /gloss >}} must be reproducible.
   ```bash
   export BYO_IMAGE=$DOCKER_REGISTRY/kagent-dev/kagent/byo-a2a@$(docker buildx imagetools inspect \
     $DOCKER_REGISTRY/kagent-dev/kagent/byo-a2a:byo-example \
     | awk '$1 == "Digest:" { print $2; exit }')
   echo $BYO_IMAGE
   ```

   Example output:
   ```console
   localhost:5001/kagent-dev/kagent/byo-a2a@sha256:ea596db3dac8da570980143210efeb2b47bcfb0a3afc5aa0f325a6063c5cf009
   ```

## Create the Harness and the AgentTemplate

A `byo` Harness carries two fields that the other runtimes do not need: an empty `byo` block to select the runtime, and `workload.command` to override the image entrypoint. The AgentTemplate stays almost empty, because this agent ignores everything that an AgentTemplate would configure.

1. Create the Harness. The repository's Go Dockerfile puts the binary at `/app`, so `command` names that path.
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: Harness
   metadata:
     name: byo-example
     namespace: kagent
   spec:
     byo: {}
     workload:
       image: $BYO_IMAGE
       command: ["/app"]
     substrate:
       workerPoolRef:
         name: kagent-default
       snapshotPolicy:
         location: s3://ate-snapshots/kagent/
   EOF
   ```

   > [!NOTE]
   > This Harness does not set a port, because `byoa2a/main.go` reads `runtime.port` from the compiled configuration and falls back to `80`. An image that binds another port still reports `READY`. The mismatch surfaces only on the first invoke. For the requirements that a BYO image must meet, and the error that the invoke returns, see [Bring your own agent]({{< link path="features/agents/bring-your-own-agent#the-a2a-contract" >}}).

2. Create the AgentTemplate and an Agent that pairs it with the Harness. `description` is the only field that this template needs.
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: AgentTemplate
   metadata:
     name: byo-example-template
     namespace: kagent
   spec:
     description: A BYO agent that replies with a fixed string.
   ---
   apiVersion: api.kagent.dev/v1alpha3
   kind: Agent
   metadata:
     name: byo-example-agent
     namespace: kagent
   spec:
     template:
       ref:
         name: byo-example-template
     harnessRef:
       name: byo-example
   EOF
   ```

   `modelConfig` is absent on purpose. kagent requires one for the `kagent` runtime and treats it as optional for `byo`, because a BYO image chooses its own model, or no model at all.

3. Confirm that the Agent compiled. An AgentTemplate does not report status, so the Agent reports the state of the pair.
   ```bash
   kubectl get agent byo-example-agent -n kagent \
     -o jsonpath='{.status.conditions[*].type}{"\n"}{.status.conditions[*].status}{"\n"}'
   ```

   Example output:
   ```console
   Accepted ResolvedRefs Compatible Ready
   True True True True
   ```

## Verify that the agent answers {#invoke-the-agent}

At this point, the BYO agent behaves in the same way as any other. The {{< gloss "Session" >}}Session{{< /gloss >}} is the conversation, and the CLI reaches it through the controller's A2A service. Nothing in these commands names the runtime.

1. Create a Session against the Agent.
   ```bash
   kagent agent session create --agent byo-example-agent
   ```

   The command returns only after the Session reaches `READY`. Example output:
   ```console
   +--------------------------------------+-------------------+-------+----------------------+
   | ID                                   | AGENT             | STATE | CREATED              |
   +--------------------------------------+-------------------+-------+----------------------+
   | 01a08301-8cd0-72c8-818f-26c7490ce37d | byo-example-agent | READY | 2026-09-14T14:22:07Z |
   +--------------------------------------+-------------------+-------+----------------------+
   ```

2. Save the Session ID.
   ```bash
   export SESSION_ID=$(kagent agent session create --agent byo-example-agent -o json | jq -r '.session.id')
   ```

3. Send it a message.
   ```bash
   kagent agent invoke --session $SESSION_ID --task "hello"
   ```

   Example output:
   ```console
   BYO agent response
   ```

   That string is hardcoded, so the reply itself proves nothing. Its path proves the contract: kagent compiled a revision, Agent Substrate started a sandboxed {{< gloss "Actor" >}}Actor{{< /gloss >}} from your image, the controller routed the message to it, and your executor answered.

4. Send another message to the same Session. The reply does not change, but the message reaches the same Actor. Agent Substrate suspended that Actor after the first turn and resumed it for this message. For more information about the Actor lifecycle, see [Suspend and resume]({{< link path="operations/runtime/suspend-and-resume#suspension-between-turns" >}}).
   ```bash
   kagent agent invoke --session $SESSION_ID --task "hello again"
   ```

{{% /steps %}}

## Read the agent's code

Before you write an agent of your own, read the parts of `go/core/test/byoa2a/main.go` that you change and the parts that you keep.

1. Open `go/core/test/byoa2a/main.go` in your clone, and find the `executor` type. The whole agent is one type with two methods. `Execute` receives a request and yields A2A events until the turn ends, and `Cancel` handles a caller stopping a task that is still running.
   ```go
   type executor struct{}

   func (executor) Execute(_ context.Context, request *a2asrv.ExecutorContext) iter.Seq2[a2atype.Event, error] {
   	return func(yield func(a2atype.Event, error) bool) {
   		if !yield(a2atype.NewSubmittedTask(request, request.Message), nil) {
   			return
   		}
   		message := a2atype.NewMessage(a2atype.MessageRoleAgent, a2atype.NewTextPart("BYO agent response"))
   		message.ContextID, message.TaskID = request.ContextID, request.TaskID
   		yield(a2atype.NewStatusUpdateEvent(request, a2atype.TaskStateCompleted, message), nil)
   	}
   }

   func (executor) Cancel(context.Context, *a2asrv.ExecutorContext) iter.Seq2[a2atype.Event, error] {
   	return func(func(a2atype.Event, error) bool) {}
   }
   ```

   Two events make a complete turn. `NewSubmittedTask` acknowledges the message and opens the task, and a `TaskStateCompleted` status update carrying an agent message ends it. Between them, a real agent yields whatever its work produces.

2. Find `main`, which sets the rest up. First, `config.MaterializeFromBootstrap` fetches the revision's bootstrap bundle from the kagent API and writes its documents to `/config`. Then `config.LoadAgentConfig` reads the configuration back, and `config.ProcessConfig` returns its `runtime` object. `app.New` serves the A2A gRPC service and the readiness endpoint.
   ```go
   compiled, err := config.LoadAgentConfig("/config/config.json")
   runtime := config.ProcessConfig(compiled)

   application, err := app.New(app.AppConfig{
   	ControlPlaneURL: runtime.ControlPlaneUrl,
   	AgentCard:       a2atype.AgentCard{Name: "opaque-byo", Version: "v1", Capabilities: a2atype.AgentCapabilities{Streaming: true}},
   	Port:            fmt.Sprint(cmp.Or(runtime.GetPort(), 80)),
   	AppName:         cmp.Or(runtime.Name, "opaque-byo"),
   	Logger:          logger,
   }, executor{})
   ```

   `ControlPlaneURL` is required because the helper reports task state to the kagent API. The `cmp.Or` fallbacks cover a configuration document that omits the port or the name. All of this stays as it is in an agent of your own.

This agent ignores the rest of the configuration. To honor the AgentTemplate instead, read the other fields of the document that `LoadAgentConfig` returns. To review what the document contains, see [Compare BYO and declarative agents]({{< link path="features/agents/bring-your-own-agent#compare-byo-and-declarative-agents" >}}).

{{% version exclude-if="1.0.x" %}}
For tests or other callers that own the HTTP listener, use `A2AServer.Handler()` to reuse the A2A handler stack. The returned handler is the same one that `Start` serves on the A2A port.

The handler includes JSON-RPC request size limits, gRPC over h2c, health and agent card routes, tracing, and flushing. To serve gRPC, configure the caller's server to allow unencrypted HTTP/2.

`Handler()` does not start the readiness listener on `:8081`. Serve readiness separately when the caller needs that endpoint.
{{% /version %}}

## Build and run your own agent

An agent of your own takes the same path as the example image, with two differences: the build names your package, and the Harness moves to the image that it produces.

1. Replace the body of `Execute` with the work that your agent does, and leave the rest of the file as-is.

2. Build and push the image. The `build-byo-a2a` target names its package inline, so a package of your own means calling Docker directly. The Dockerfile takes the package as a build argument, relative to the `go` directory.
   ```bash
   docker build --build-arg BUILD_PACKAGE=core/test/myagent/main.go \
     -t $DOCKER_REGISTRY/kagent-dev/kagent/my-agent:v1 -f go/Dockerfile ./go
   docker push $DOCKER_REGISTRY/kagent-dev/kagent/my-agent:v1
   ```

   That Dockerfile copies `api`, `core`, `adk`, `harness`, and `pkg` from the kagent module, so it suits an agent written inside a checkout. An agent in a module of your own needs a Dockerfile of your own. kagent constrains what the image serves rather than how you build it.

3. Resolve the digest of the new image, as in [Build the agent image](#build-the-agent-image). A Harness rejects an image that names only a tag.
   ```bash
   export BYO_IMAGE=$DOCKER_REGISTRY/kagent-dev/kagent/my-agent@$(docker buildx imagetools inspect \
     $DOCKER_REGISTRY/kagent-dev/kagent/my-agent:v1 \
     | awk '$1 == "Digest:" { print $2; exit }')
   ```

4. Point the Harness at the new image. kagent compiles a revision for the updated pair.
   ```bash
   kubectl patch harness byo-example -n kagent --type=merge \
     -p "{\"spec\":{\"workload\":{\"image\":\"$BYO_IMAGE\"}}}"
   ```

5. Create a Session on the updated Harness, and invoke it as in [Invoke the agent](#invoke-the-agent). A Session pins the revision that it was created from, so the one from earlier keeps running the example image.
   ```bash
   kagent agent session create --agent byo-example-agent
   ```

## What you built

A BYO agent image that kagent runs on a Harness of its own, and that answers through the same A2A service as every other agent. Along the way, you used these features:

| Feature | What you did | Read more |
| --- | --- | --- |
| Bring your own agent | Ran your own image on a `byo` Harness | [Bring your own agent]({{< link path="features/agents/bring-your-own-agent" >}}) |
| Harness | Set the image, the entrypoint, and the WorkerPool that the agent runs on | [Agent harness]({{< link path="features/agents/agent-harness" >}}) |
| Sessions over A2A | Invoked the agent from the kagent CLI, and watched its Actor resume between turns | [Suspend and resume]({{< link path="operations/runtime/suspend-and-resume#suspension-between-turns" >}}) |

## Clean up

1. Delete the Session. Repeat for any Session that you created from an image of your own.
   ```bash
   kagent agent session delete $SESSION_ID
   ```

2. Delete the Agent, the AgentTemplate, and the Harness.
   ```bash
   kubectl delete agent byo-example-agent -n kagent
   kubectl delete agenttemplate byo-example-template -n kagent
   kubectl delete harness byo-example -n kagent
   ```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="features/agents/bring-your-own-agent" >}}` title="Bring your own agent" subtitle="Read the full A2A contract and the limits of the byo runtime." >}}
  {{< card link=`{{< link path="tutorials/connect-agents/a2a-agents" >}}` title="Call an agent over A2A" subtitle="Talk to this Agent with grpcurl instead of the CLI." >}}
  {{< card link=`{{< link path="tutorials/run-agents-safely/agent-substrate" >}}` title="Agent Substrate" subtitle="Watch the Actor behind your image suspend and checkpoint." >}}
{{< /cards >}}
