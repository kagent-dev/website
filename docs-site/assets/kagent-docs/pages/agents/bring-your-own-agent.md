The `byo` harness runs a container image that you build, and treats what is inside it as opaque. {{< reuse "kagent-docs/snippets/name-product.md" >}} still builds a {{< gloss "Revision" >}}revision{{< /gloss >}} from the {{< gloss "Harness" >}}Harness{{< /gloss >}} and the {{< gloss "AgentTemplate" >}}AgentTemplate{{< /gloss >}}, schedules that revision onto {{< gloss "Agent Substrate" >}}Agent Substrate{{< /gloss >}}, and routes conversations to it. What the image does with a message is yours to decide. Choose this harness when you already have an agent that is built with an agent framework, and you want to run that agent in kagent.

## About BYO agents

A BYO agent splits the work between your image and kagent at an A2A boundary.

### Responsibilities on each side of the A2A boundary

{{< gloss "A2A" >}}A2A{{< /gloss >}} (Agent2Agent) is the contract between kagent and a BYO agent.

Your image owns one side of the A2A contract by:

- Exposing an A2A service that accepts a message and returns a reply.
- Exposing a readiness endpoint that reports when the service can take traffic.
- Deciding what the agent actually does, including model calls, tool calls, and conversation state.

kagent runs a BYO agent exactly as it runs one on a managed harness, and owns the other side of the A2A contract by:

- Building an immutable revision from the {{< gloss "Harness" >}}Harness{{< /gloss >}} and the AgentTemplate, and creating a {{< gloss "Session" >}}Session{{< /gloss >}} from it.
- Running the {{< gloss "Actor" >}}Actor{{< /gloss >}} that hosts your image inside a sandbox. The {{< gloss "WorkerPool" >}}WorkerPool{{< /gloss >}} that the Harness references sets the class: `gvisor`, which every installation provides, or `microvm`, which needs its own Agent Substrate provisioning. For more information, see [Sandbox classes]({{< link path="operations/runtime/sandboxing#sandbox-classes" >}}).
- [Suspending and resuming]({{< link path="operations/runtime/suspend-and-resume#suspension-between-turns" >}}) the Actor between turns. A suspend keeps only the durable volume mounted at `/data`, so an image must write any state that it needs across turns to that directory.
- Routing every conversation through the A2A gateway, so callers address the {{< gloss "Agent" >}}Agent{{< /gloss >}} rather than the Actor behind it.
- Publishing the agent configuration and agent card in a bootstrap bundle for the revision. At startup, the kagent helpers fetch the bundle and write its contents to `/config/config.json` and `/config/agent-card.json`.

Because Agent Substrate snapshots the whole Actor, an image that keeps conversation state in memory keeps it across a suspend. Your image does not need to persist anything to survive the gap between turns.

### The A2A contract

Both the Harness and the image must meet the following requirements, and kagent enforces them at different moments. Nothing checks the A2A service until a caller invokes the agent, so a misconfigured image reaches a healthy-looking state first. For examples of how to satisfy each requirement, see the steps in [Configure a BYO Harness](#configure-a-byo-harness) and [Build the image](#build-the-image).

| Requirement | Checked | Detail |
| ----------- | ------- | ------ |
| `spec.workload.command` is set on the Harness | When you apply the Harness | You must set the entrypoint override on a `byo` Harness. A manifest that omits it is rejected with `BYO harnesses must specify workload.command`. |
| `spec.workload.image` is pinned by digest | When you apply the Harness | A `byo` Harness must name an image, and every Harness must pin it by `sha256` digest. A manifest that omits the image is rejected with `BYO harnesses must specify workload.image`, and a tag alone fails the field's pattern. |
| The container serves gRPC on port 80 | When a caller invokes the agent | kagent builds the agent card with a single interface, `http://127.0.0.1:80` bound to gRPC, and that address is not configurable. The service is `lf.a2a.v1.A2AService`. |
| The container answers `GET /readyz` on port 8081 | When Agent Substrate starts the Actor | Agent Substrate probes this path to decide when the Actor is ready, with a 30-second timeout. The probe is on a different port from the A2A service on purpose, so serve it independently. |
| The A2A service speaks gRPC, not JSON-RPC | When a caller invokes the agent | The agent card fixes the protocol binding to gRPC. An image that serves A2A over only JSON-RPC is never reached, regardless of the port it listens on. |

> [!WARNING]
> **An image that serves A2A on another port still reports `READY`.** Agent Substrate probes readiness on port 8081. That probe succeeds whether or not the A2A service on port 80 works, so the mismatch stays hidden until the first invoke. The invoke then fails in the gateway with `Connect: tunnel failed`. That message reports only that the gateway could not open a connection to the agent. It does not name a port. To bind the right port, read the `runtime.port` field of the configuration that kagent delivers. An image that ignores the configuration must bind port 80 itself.

### Compare BYO and declarative agents

kagent resolves the AgentTemplate in the same way for a BYO agent as for a [declarative agent]({{< link path="features/agents/declarative-agents" >}}), then publishes the result as a JSON document in the revision's bootstrap bundle. Both harnesses resolve a ModelConfig through the same code, so the same model providers work and the same ones are rejected. For the provider matrix, see [Model provider support]({{< link path="features/agents/agent-harness#model-provider-support" >}}).

The kagent harness reads that document and assembles the agent from it. A BYO image decides whether to read it:

- **An opaque agent ignores the document.** The AgentTemplate exists to give the agent an identity and a description, and the image decides everything else, including which model to call and which tools to offer. Every field on an opaque AgentTemplate is optional, `modelConfig` included.
- **A configured agent reads the document.** The image applies the AgentTemplate's system prompt, ModelConfig, tool bindings, skills, and plugins itself. Editing the AgentTemplate changes what the agent does without a rebuild.

Two AgentTemplate features continue to apply regardless of this choice. First, a `byo` Harness rejects structured output, with `Harness runtime "byo" does not support structured output`. Second, the agent card that kagent advertises for a `byo` Agent leaves out the AgentTemplate's skills and declares no extension, so a client cannot discover human-in-the-loop support the way it can for a declarative agent.

Both kinds of BYO agent receive the same configuration. kagent stores the agent configuration and the agent card in a bootstrap bundle for each revision, and limits the two documents together to 256 KiB. The Actor's environment contains only a small descriptor of that bundle. At startup, the kagent helpers fetch the bundle from the kagent API, verify it against the descriptor, save it to `/data/kagent/bootstrap/bundle.pb`, and write the two documents to files. A restarted process or a resumed Session reads the saved bundle, and does not fetch it again.

Build the image with the helpers from the same kagent release as the controller, because the helpers of each release read the configuration in the way that the release delivers it.

The two files exist only after the helpers run. An image without the helpers reads the descriptor and fetches the bundle itself.

| Item | Contents |
| ---- | -------- |
| `/config/config.json`, which the helpers write | The agent configuration, including the resolved system prompt, the model and its settings, every tool, skill, and plugin that the AgentTemplate binds, and a `runtime` object that sets the process settings. |
| `/config/agent-card.json`, which the helpers write | The agent card that kagent advertises for this agent, rendered as JSON. |
| `KAGENT_BOOTSTRAP_JSON` | The bootstrap descriptor, with the control-plane URL, the revision, the format version, and the SHA-256 digest of the bundle. |
| Anything in `spec.env` | The literal values that the Harness sets. |
| Certificate-authority variables and `SSL_CERT_DIR` | The egress gateway's trust bundle, which every Actor receives. For the list and the limit on how many variables an Actor takes, see [Environment variables on an Actor]({{< link path="features/agents/agent-harness#environment-variables-on-an-actor" >}}). |

The `runtime` object is the root of the configuration document, and subagents inherit it. The object includes the settings that a process needs before it serves a request.

```json
{
  "runtime": {
    "control_plane_url": "http://kagent-controller.kagent.svc:8083",
    "gateway_url": "http://kagent-controller.kagent.svc:8083",
    "name": "my-byo-agent",
    "namespace": "kagent",
    "log_level": "info",
    "port": "80",
    "max_content_length": 0
  }
}
```

| Field | Contents |
| ----- | -------- |
| `control_plane_url` | The kagent API that the agent reports task state to. Required by the Go and Python helpers. |
| `gateway_url` | The A2A gateway that the agent reaches other agents and MCP servers through. |
| `name` and `namespace` | The Agent's name and the AgentTemplate's namespace, which kagent's helpers use to scope sessions. |
| `port` | The port to serve A2A on. The controller sets `80` for every harness, and the agent card advertises that same port. |
| `log_level` | `debug`, `info`, `warn`, or `error`, from the `config.runtimeDefaults.logging.level` Helm value. |
| `max_content_length` | The largest A2A request body to accept, in bytes. Zero means unlimited, and an absent field keeps the helper's own default. |

## Before you begin

Get push access to a container registry that your cluster can pull images from. The Harness in [Configure a BYO Harness](#configure-a-byo-harness) pins the image that you push by its `sha256` digest.

## Build the image

The A2A contract is a gRPC service and a readiness endpoint, so any language with a gRPC server can satisfy it. kagent ships helpers for Go and Python. To build and run a minimal image end to end before writing your own, see [Run your own agent image]({{< link path="tutorials/connect-agents/a2a-byo" >}}).

> [!TIP]
> The Go helper produces smaller images, faster startup, and lower memory use than the Python one. Where both suit the agent that you are building, prefer Go.

{{< tabs >}}
{{% tab name="Go" %}}
`github.com/kagent-dev/kagent/go/adk/pkg/app` serves the A2A gRPC service, the readiness endpoint on 8081, and the agent card, given any type that implements `a2asrv.AgentExecutor`. The helper is framework-agnostic, so the executor is the only part that you write. `config.MaterializeFromBootstrap` fetches the bootstrap bundle and writes its documents to `/config`, and `config.LoadAgentConfig` reads the configuration back.

```go
import (
    "cmp"
    "context"
    "fmt"
    "iter"
    "os"

    a2atype "github.com/a2aproject/a2a-go/v2/a2a"
    "github.com/a2aproject/a2a-go/v2/a2asrv"
    "github.com/kagent-dev/kagent/go/adk/pkg/app"
    "github.com/kagent-dev/kagent/go/adk/pkg/config"
    "github.com/kagent-dev/kagent/go/pkg/logging"
)

if err := config.MaterializeFromBootstrap(context.Background(), "/config"); err != nil {
    return err
}
compiled, err := config.LoadAgentConfig("/config/config.json")
if err != nil {
    return err
}
runtime := compiled.ProcessConfig()

application, err := app.New(app.AppConfig{
    AgentCard: a2atype.AgentCard{
        Name:         "my-agent",
        Version:      "v1",
        Capabilities: a2atype.AgentCapabilities{Streaming: true},
    },
    ControlPlaneURL:  runtime.ControlPlaneURL,
    MaxContentLength: runtime.MaxContentLength,
    Port:             cmp.Or(runtime.Port, "80"),
    AppName:          cmp.Or(runtime.Name, "my-agent"),
    Logger:           logger,
}, myExecutor{})
if err != nil {
    return err
}
return application.Run()
```

`app.New` takes an application configuration and an executor, and returns an application that serves the A2A gRPC service and the agent card on the port that the configuration names. These settings in `app.AppConfig` decide whether kagent can reach the result:

- `Port` is the port the A2A listener binds. `app.AppConfig` defaults it to `8080`, which kagent never dials. Pass `cmp.Or(runtime.Port, "80")` instead to take the port from the configuration and fall back to `80` when the configuration omits it.
- `ControlPlaneURL`, or a `ControllerClient` of your own, is required because the helper reports task state to the kagent API.
- `AppName` scopes sessions. The `runtime.Name` value is the Agent's name.

For a complete executor, see [`go/core/test/byoa2a/main.go`](https://github.com/kagent-dev/kagent/blob/main/go/core/test/byoa2a/main.go) in the kagent repository.
{{% /tab %}}
{{% tab name="Python" %}}
{{% version include-if="1.0.x" %}}
The `kagent-adk` package provides helpers for agents that are built with the Google Agent Development Kit (ADK). `KAgentApp` wraps an ADK agent rather than an arbitrary framework, serves A2A over gRPC, and answers the readiness endpoint on 8081. `materialize_from_bootstrap` fetches the bootstrap bundle and writes its documents to `/config`, and `KAgentConfig.from_file` reads the `runtime` object back. The listener defaults to `[::]:80`, which matches what kagent dials.
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
The `kagent-adk` package provides helpers for agents that are built with the Google Agent Development Kit (ADK). `KAgentApp` wraps an ADK agent, serves A2A over gRPC, and answers the readiness endpoint on 8081. `materialize_from_bootstrap` fetches the bootstrap bundle and writes its documents to `/config`, and `KAgentConfig.from_file` reads the `runtime` object back. The listener defaults to `[::]:80`, which matches what kagent dials.
{{% /version %}}

{{% version include-if="1.0.x" %}}
```python
from kagent.adk import KAgentApp
from kagent.core import KAgentConfig, materialize_from_bootstrap

materialize_from_bootstrap("/config")
config = KAgentConfig.from_file()

app = KAgentApp(
    root_agent_factory=build_agent,
    agent_card=card,
    kagent_api_url=config.api_url,
    app_name=config.app_name,
).build()
```

In kagent 1.0.2 and later, the `kagent-langgraph`, `kagent-crewai`, and `kagent-openai` packages each provide a `KAgentApp` helper that serves A2A over gRPC, so agents that are built with these frameworks can run under a `byo` Harness. Each helper takes the framework object, the agent card, and the `KAgentConfig`. Unlike the ADK helper, start these helpers with `app.build().run()`. In kagent 1.0.0 and 1.0.1, these helpers served only A2A JSON-RPC, and an entry point that passes their `app.build()` to Uvicorn still does not serve gRPC. A LangGraph graph needs a checkpointer, because an approval pauses the graph and a later request resumes it.

```python
import json
from pathlib import Path

from kagent.core import KAgentConfig, materialize_from_bootstrap
from kagent.langgraph import KAgentApp

materialize_from_bootstrap("/config")

# graph = builder.compile(checkpointer=SqliteSaver(...))
app = KAgentApp(
    graph=graph,
    agent_card=json.loads(Path("/config/agent-card.json").read_text()),
    config=KAgentConfig.from_file(),
)
app.build().run()
```
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
The `kagent-langgraph`, `kagent-crewai`, and `kagent-openai` packages each provide a `KAgentApp` helper that serves A2A in the same way. With every helper, start the server with `app.build().run()`. An entry point that passes `app.build()` to Uvicorn, as earlier releases required, does not serve gRPC.

```python
from kagent.adk import KAgentApp
from kagent.core import KAgentConfig, materialize_from_bootstrap

materialize_from_bootstrap("/config")
config = KAgentConfig.from_file()

app = KAgentApp(
    root_agent_factory=build_agent,
    agent_card=card,
    kagent_api_url=config.api_url,
    app_name=config.app_name,
)
app.build().run()
```
{{% /version %}}

`from_file` raises `ValueError` when the document omits `control_plane_url`, `gateway_url`, `name`, or `namespace`. Because `from_file` only reads the file, a standalone process that runs outside Agent Substrate skips `materialize_from_bootstrap` and supplies its own `/config/config.json`.

The page uses two configuration objects. `KAgentConfig` holds only the `runtime` object, which supplies the API URL and the app name. `kagent.adk.types.parse_config` parses the whole document into a `Config`, and `KAgentApp` reads the listener address from that `Config`. To bind the address that the configuration names, pass a parsed `Config` as the `config` argument. `parse_config` takes JSON text or a dict rather than a path, so read the file first. Call `materialize_from_bootstrap` before either reader, because only `materialize_from_bootstrap` writes the file.

{{% version include-if="1.0.x" %}}
```python
from pathlib import Path

from kagent.adk.types import parse_config

app = KAgentApp(
    root_agent_factory=build_agent,
    agent_card=card,
    kagent_api_url=config.api_url,
    app_name=config.app_name,
    config=parse_config(Path("/config/config.json").read_text()),
).build()
```
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
```python
from pathlib import Path

from kagent.adk.types import parse_config

app = KAgentApp(
    root_agent_factory=build_agent,
    agent_card=card,
    kagent_api_url=config.api_url,
    app_name=config.app_name,
    config=parse_config(Path("/config/config.json").read_text()),
)
app.build().run()
```
{{% /version %}}

The `a2a_grpc_address` argument overrides both the default and the configured address.
{{% version exclude-if="1.0.x" %}}

The `kagent-langgraph` helper runs a graph from the LangChain v1 `create_agent` function without changes. The graph needs a checkpointer, because an approval pauses the graph and a later request resumes it. Add `langchain` 1.x and the checkpointer's package, such as `langgraph-checkpoint-sqlite`, to the image, because `kagent-langgraph` installs neither.

```python
import json
import sqlite3
from pathlib import Path

from kagent.core import KAgentConfig, materialize_from_bootstrap
from kagent.langgraph import KAgentApp
from langchain.agents import create_agent
from langchain.agents.middleware import HumanInTheLoopMiddleware
from langchain.tools import tool
from langgraph.checkpoint.sqlite import SqliteSaver

materialize_from_bootstrap("/config")
config = KAgentConfig.from_file()


@tool
def delete_pod(name: str, namespace: str) -> str:
    """Delete a pod. Replace this stub with your own implementation."""
    return f"Deleted pod {namespace}/{name}."


graph = create_agent(
    model="openai:gpt-6.1-terra",
    tools=[delete_pod],
    middleware=[
        HumanInTheLoopMiddleware(
            interrupt_on={"delete_pod": {"allowed_decisions": ["approve", "reject"]}},
        ),
    ],
    checkpointer=SqliteSaver(sqlite3.connect("/tmp/checkpoints.sqlite", check_same_thread=False)),
)

app = KAgentApp(
    graph=graph,
    agent_card=json.loads(Path("/config/agent-card.json").read_text()),
    config=config,
)
app.build().run()
```

| Setting | Description |
| ------- | ----------- |
| `HumanInTheLoopMiddleware` | Each pause reaches the caller as a kagent tool approval request, and the middleware's `description` becomes the approval hint. A rejection passes its reason back to the middleware. |
| `allowed_decisions` | Set to `["approve", "reject"]`. kagent has no equivalent of the `edit` and `respond` decisions. |
| `context_factory` | Optional `KAgentApp` argument. A function that builds the graph's `context_schema` value from each A2A request, for example from the message metadata. |

The helper also forwards the text of a reply that has a list of blocks, such as a reply from a reasoning model.
{{% /version %}}
{{% /tab %}}
{{% tab name="Any other language" %}}
Implement the contract directly:

1. Serve `lf.a2a.v1.A2AService` over gRPC on port 80. Generate the stubs from the [A2A protocol](https://a2a-protocol.org) definitions.
2. Serve `GET /readyz` over HTTP on port 8081, returning `200`.
3. To honor the AgentTemplate, fetch the bootstrap bundle at startup. An agent that skips this step runs as an opaque agent.
   1. Read the descriptor from the `KAGENT_BOOTSTRAP_JSON` environment variable.
   2. Call `kagent.runtime.v1.BootstrapService/GetBootstrapConfig` over gRPC at the descriptor's `control_plane_url`. Send an `authorization` header with any bearer value, because Agent Substrate replaces that header with the Actor's own token.
   3. Check that the bundle's `revision` and `sha256` match the descriptor. For the digest algorithm, see [`go/api/bootstrap/bundle.go`](https://github.com/kagent-dev/kagent/blob/main/go/api/bootstrap/bundle.go) in the kagent repository.
   4. Read the agent configuration from the bundle's `config_json` field and the agent card from `agent_card_json`.

The kagent helpers also save the bundle to `/data/kagent/bootstrap/bundle.pb`, and read that file on a restart without calling the service again.
{{% /tab %}}
{{< /tabs >}}

## Configure a BYO Harness

A `byo` Harness takes the same fields as any other Harness. Its own block, `spec.byo`, is an empty object, because the image defines the behavior that the other harnesses take settings for.

1. Save your image, pinned by its `sha256` digest, in an environment variable.
   ```bash
   export AGENT_IMAGE=<your-registry>/my-agent@sha256:<digest>
   ```

2. Create a Harness that runs the image.
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: Harness
   metadata:
     name: my-byo-harness
     namespace: kagent
   spec:
     byo: {}
     workload:
       image: $AGENT_IMAGE
       command: ["/my-agent"]
     substrate:
       workerPoolRef:
         name: kagent-default
       snapshotPolicy:
         location: s3://ate-snapshots/kagent/
   EOF
   ```

   {{< reuse "kagent-docs/snippets/review-table.md" >}} For the fields that every Harness shares, see [Configure a Harness]({{< link path="features/agents/agent-harness#configure-a-harness" >}}).

   | Field | Required | Description |
   | ----- | -------- | ----------- |
   | `byo` | Yes | Selects this harness. The object is always empty, and naming a second harness alongside it is rejected. |
   | `workload.image` | Yes | Your image, pinned by `sha256` digest. A tag alone is rejected, because a revision must be reproducible. |{{% version include-if="1.0.x" %}}
   | `workload.command` | Yes | The entrypoint to run, up to 32 entries. Required for `byo` and optional for every other harness. |{{% /version %}}{{% version exclude-if="1.0.x" %}}
   | `workload.command` | Yes | The entrypoint to run, up to 32 entries. Required for `byo` and optional for the `kagent` harness. The `claude` and `codex` harnesses reject this field. |{{% /version %}}
   | `env` | No | Any setting that your image reads. Each entry takes a literal `value` only. Put credentials in a ModelConfig or a RemoteMCPServer instead. |

3. Create an AgentTemplate that sets only a description for the agent card, and an Agent that pairs it with the Harness.
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: AgentTemplate
   metadata:
     name: my-byo-template
     namespace: kagent
   spec:
     description: An agent that my own image implements.
   ---
   apiVersion: api.kagent.dev/v1alpha3
   kind: Agent
   metadata:
     name: my-byo-agent
     namespace: kagent
   spec:
     template:
       ref:
         name: my-byo-template
     harnessRef:
       name: my-byo-harness
   EOF
   ```

To configure the agent from Kubernetes instead, add the fields that any AgentTemplate takes, and read `/config/config.json` in the image. For what those fields mean, see [Your first agent]({{< link path="tutorials/build-and-configure/your-first-agent#create-a-harness-an-agenttemplate-and-an-agent" >}}).

## Create a BYO Harness in the UI

{{% version include-if="1.0.x" %}}
The [kagent UI]({{< link path="features/ui/launch-ui" >}}) is another route to the same contract. On the **Agents** page, select **New Harness**, and then select `byo` under **Runtime adapter**.
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
The [kagent UI]({{< link path="features/ui/launch-ui" >}}) is another route to the same contract. On the **Agents** page, select **New** > **Harness**, and then select `byo` under **Runtime adapter**.
{{% /version %}}

{{% version include-if="1.0.x" %}}
The form asks for the two fields that a `byo` Harness must set, as described in [The A2A contract](#the-a2a-contract): **Workload image**, pinned by `sha256` digest, and **Command**, which overrides the image entrypoint. Enter each part of the command and press Enter. **Arguments** is optional. **Create harness** stays disabled while the form reports a problem, so a `byo` Harness with no command cannot be submitted from the UI either. The rule is the same as the API's `BYO harnesses must specify workload.command` rejection. The UI enforces the rule when you author the Harness, and the API enforces it when you apply it.
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
The form asks for the two fields that a `byo` Harness must set, as described in [The A2A contract](#the-a2a-contract): **Workload image**, pinned by `sha256` digest, and **Command**, which overrides the image entrypoint. Enter each part of the command and press Enter. **Arguments** is optional. **Create** stays disabled while the form reports a problem, so a `byo` Harness with no command cannot be submitted from the UI either. The rule is the same as the API's `BYO harnesses must specify workload.command` rejection. The UI enforces the rule when you author the Harness, and the API enforces it when you apply it.
{{% /version %}}

The **Harnesses** tab reports the runtime of each Harness, and shows `byo` for a bring-your-own one.

A BYO image decides its own model calls, so the model is optional on a `byo` agent. The Agent form asks for a model configuration only when the selected Harness is not `byo`, and it warns when the Harness you pair a template with still needs one.

## Clean up

Delete the Agent, the AgentTemplate, and the Harness that you created in [Configure a BYO Harness](#configure-a-byo-harness).

```bash
kubectl delete agent my-byo-agent -n kagent
kubectl delete agenttemplate my-byo-template -n kagent
kubectl delete harness my-byo-harness -n kagent
```

## Known limitations

- **The A2A interface is fixed.** kagent advertises `http://127.0.0.1:80` over gRPC, and `spec.byo` does not take a field that changes the address, the port, or the protocol. An image that serves A2A over only HTTP JSON-RPC cannot run on this harness.{{% version include-if="1.0.x" %}}
- **In kagent 1.0.0 and 1.0.1, the LangGraph, CrewAI, and OpenAI adapters do not satisfy the contract.** The `kagent-langgraph`, `kagent-crewai`, and `kagent-openai` packages in those releases each build a FastAPI application with A2A JSON-RPC routes, without a gRPC server. Upgrade to kagent 1.0.2 or later, or serve A2A over gRPC yourself, as the **Any other language** tab in [Build the image](#build-the-image) describes.{{% /version %}}
- **Skills load only when the image reads them.** kagent mounts each skill and plugin that an AgentTemplate attaches, and describes them in the agent configuration. The Go helper reads that description. The Python helper does not yet read it, so a Python image runs without its skills.
- **Long-term memory is unavailable.** Memory is configured under `spec.kagent.memory`, and only the `kagent` harness wires it up. A `byo` Harness does not take an equivalent setting. For what a BYO image would need to replace, see [Agent memory]({{< link path="features/agents/agent-memory" >}}).
- **A broken port mapping looks like a healthy agent.** For the failure and what avoids it, see [The A2A contract](#the-a2a-contract).

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="tutorials/connect-agents/a2a-byo" >}}` title="Run your own agent image" subtitle="Build the minimal BYO agent, run it on a byo Harness, and invoke it." >}}
  {{< card link=`{{< link path="features/agents/agent-harness" >}}` title="Agent harness" subtitle="Compare the byo harness against the ones that kagent executes itself." >}}
  {{< card link=`{{< link path="tutorials/connect-agents/a2a-agents" >}}` title="Call an agent over A2A" subtitle="Send messages to an Agent with the same protocol that a BYO image serves." >}}
  {{< card link=`{{< link path="operations/runtime/suspend-and-resume" >}}` title="Suspend and resume" subtitle="Understand what Agent Substrate snapshots while your image is idle." >}}
{{< /cards >}}
