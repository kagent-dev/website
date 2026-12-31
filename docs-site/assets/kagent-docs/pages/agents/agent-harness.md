A Harness defines how an agent is allowed to run. It names what executes the agent, the container image to start from, and the Agent Substrate capacity and snapshot storage that the agent runs on. A Harness runs nothing by itself. To run an agent, create an Agent that references a Harness and an AgentTemplate, which supplies the system prompt, the model, and the tools.

## About harnesses

Because the AgentTemplate supplies the behavior, one AgentTemplate can run on several Harnesses. For the concept and how it relates to the other resources, see the [core concepts]({{< link path="overview/core-concepts#harness" >}}).

## Before you begin

Install kagent, as described in [Install kagent]({{< link path="setup" >}}). The installation creates the `kagent-default` WorkerPool that the examples on this page schedule onto.

## Configure a Harness

The following configuration shows a complete Harness resource. Only `substrate` and one harness block are required. The `byo` harness also requires `workload.image` and `workload.command`.

```yaml
kubectl apply -f - <<EOF
apiVersion: api.kagent.dev/v1alpha3
kind: Harness
metadata:
  name: my-harness
  namespace: kagent
spec:
  # Exactly one harness block: kagent, codex, claude, or byo.
  kagent: {}
  workload:
    image: {{< reuse "kagent-docs/versions/runtime-image.md" >}}
  env:
    - name: OTEL_BSP_SCHEDULE_DELAY
      value: "2000"
  substrate:
    workerPoolRef:
      name: kagent-default
    snapshotPolicy:
      location: s3://ate-snapshots/kagent/
EOF
```

{{< reuse "kagent-docs/snippets/review-table.md" >}} For more information, see the [API reference]({{< link path="reference/api-ref#harness" >}}).

| Field | Required | Description |
| ----- | -------- | ----------- |
| One of `kagent`, `codex`, `claude`, `byo` | Yes | The harness that executes the agent. Naming none, or more than one, is rejected. To compare the four harnesses, see [Choose a harness](#choose-a-harness). |
| `workload.image` | For `byo` | The container image to run, pinned by `sha256` digest. A tag with no digest is rejected, because a revision must be reproducible. Omit it on a `kagent`, `codex`, or `claude` Harness to run the built-in image of the installed release. For more information, see [Built-in runtime images](#built-in-runtime-images). |{{% version include-if="1.0.x" %}}
| `workload.command` | For `byo` | Overrides the image entrypoint, up to 32 entries. Required for the `byo` harness, optional otherwise. Every harness honors an explicit value, the `kagent` harness included, regardless of the language its image is written in. |
| `workload.args` | No | Overrides the image arguments, up to 64 entries. An override that you omit stays unset rather than taking a default. |{{% /version %}}{{% version exclude-if="1.0.x" %}}
| `workload.command` | For `byo` | Overrides the image entrypoint, up to 32 entries. Required for the `byo` harness and optional for the `kagent` harness. The `claude` and `codex` harnesses reject this field. The API server rejects an empty list. |
| `workload.args` | No | Overrides the image arguments, up to 64 entries. The `kagent` and `byo` harnesses accept this field, and the `claude` and `codex` harnesses reject it. An override that you omit stays unset. The API server rejects an empty list. |{{% /version %}}
| `env` | No | Environment variables for the agent process. Each entry sets a literal `value`, which is required and can be an empty string. The schema does not define a secret-backed source, so the API server rejects a `credentialRef` entry as an unknown field. Put credentials in a ModelConfig or a RemoteMCPServer instead. For more information, see [About model providers]({{< link path="setup/model-providers/about-model-providers#credentials-that-kagent-rejects" >}}). Limits and reserved names both apply. For more information, see [Environment variables on an Actor](#environment-variables-on-an-actor). |{{% version exclude-if="1.0.x" %}}
| `resources.cpu` | No | The CPU limit for each Actor that runs an agent on this Harness, as a Kubernetes quantity such as `2`. Overrides the `config.runtimeDefaults.cpu` Helm value, which defaults to `1`. The API server rejects zero and negative values. A value above `999999m` fails the Agent's `Compatible` condition with the reason `ActorTemplateInvalid`. |
| `resources.memory` | No | The memory limit for each Actor that runs an agent on this Harness, as a Kubernetes quantity such as `4Gi`. Overrides the `config.runtimeDefaults.memory` Helm value, which defaults to `1Gi`. The API server rejects zero and negative values. |
| `securityContext.capabilities.drop` | No | Linux capabilities to remove from the Actor's default set, up to 64 entries. The API server rejects a repeated entry. `ALL` removes the whole set. The drop list applies before the add list, so `drop: [ALL]` with an add list grants exactly the added capabilities. Name each capability in upper case without the `CAP_` prefix. |
| `securityContext.capabilities.add` | No | Linux capabilities to grant in addition to the Actor's default set, up to 64 entries. The API server rejects a repeated entry, and accepts only the set that Agent Substrate lets a container add, which is `AUDIT_WRITE`, `CHOWN`, `DAC_OVERRIDE`, `FOWNER`, `FSETID`, `KILL`, `NET_BIND_SERVICE`, `SETFCAP`, `SETGID`, `SETPCAP`, `SETUID`, and `SYS_CHROOT`. The built-in runtimes do not run as root, so their process does not receive the added capabilities. The list limits the capabilities that a setuid-root program started by the runtime can gain. For example, the `newuidmap` program of a rootless Docker daemon needs `SETUID` and `SETGID`. A `byo` image or a `workload.image` override that runs as root receives the capabilities itself. |{{% /version %}}
| `substrate.workerPoolRef.name` | Yes | The {{< gloss "WorkerPool" >}}WorkerPool{{< /gloss >}} that this Harness's Actors are scheduled onto. An operator must provision one before any agent can run. |{{% version exclude-if="1.0.x" %}}
| `substrate.workerPoolRef.namespace` | No | The namespace of the WorkerPool. When this field is omitted, the pool must be in the Harness's namespace. For the rules that apply to a pool in another namespace, see [Place Actors on a WorkerPool in another namespace]({{< link path="operations/run-and-maintain/multiple-namespaces#place-actors-on-a-workerpool-in-another-namespace" >}}). |{{% /version %}}
| `substrate.snapshotPolicy.location` | Yes | The object storage location for Actor {{< gloss "Snapshot" >}}snapshots{{< /gloss >}}. |

A Harness and an AgentTemplate do not reference each other. An {{< gloss "Agent" >}}Agent{{< /gloss >}} references both, through `spec.harnessRef` and `spec.template.ref`, so whoever writes the Agent decides which template runs on which Harness. Both fields take a reference only. The Harness must therefore exist before an Agent can name it. For more information about the pairing, see [Core concepts]({{< link path="overview/core-concepts#agent" >}}).

The image, command, arguments, environment, {{% version exclude-if="1.0.x" %}}resource limits, capabilities, {{% /version %}}and resolved AgentTemplate together form a {{< gloss "Revision" >}}revision{{< /gloss >}}, which kagent identifies by a digest of that content. Editing any of them produces a new revision at the next reconcile. A {{< gloss "Session" >}}Session{{< /gloss >}} runs the revision that it was created from until that Session ends, so only Sessions that start after the edit use the new revision.

{{% version exclude-if="1.0.x" %}}
### Change the Linux capabilities of an Actor {#linux-capabilities}

To limit an Actor to the capabilities that its programs need, drop the default set and add back only those capabilities. For example, a rootless Docker daemon runs `newuidmap` and `newgidmap`. These programs need `SETUID` and `SETGID`, so the following `byo` Harness grants only those two capabilities.

```yaml
kubectl apply -f - <<EOF
apiVersion: api.kagent.dev/v1alpha3
kind: Harness
metadata:
  name: rootless-docker
  namespace: kagent
spec:
  byo: {}
  workload:
    image: <your-registry>/rootless-agent@sha256:<digest>
    command: ["/my-agent"]
  securityContext:
    capabilities:
      drop: [ALL]
      add: [SETUID, SETGID]
  substrate:
    workerPoolRef:
      name: kagent-default
    snapshotPolicy:
      location: s3://ate-snapshots/kagent/
EOF
```

{{< reuse "kagent-docs/snippets/review-table.md" >}} For the rules that each field enforces, see the field table in [Configure a Harness](#configure-a-harness).

| Field | Description |
| ----- | ----------- |
| `securityContext.capabilities.drop` | `ALL` removes every capability in the default set. |
| `securityContext.capabilities.add` | Grants `SETUID` and `SETGID`, the capabilities that `newuidmap` and `newgidmap` need. |
{{% /version %}}

### Built-in runtime images

Each kagent release ships a runtime image for the `kagent`, `codex`, and `claude` harnesses, pinned by digest. If a Harness of one of these types omits `workload.image`, it runs the image of the installed release. If the Harness explicitly sets `workload.image`, this image overrides the release image. After the Agent compiles, `status.workloadImage` reports the image that the Agent's desired revision runs. Existing Sessions keep both the revision and the image that they were created from.

To read the image that an Agent runs, check its status.

```bash
kubectl get agent my-agent -n kagent -o jsonpath='{.status.workloadImage}'
```

To replace the release defaults for the whole installation, set `config.harnessImages` in your Helm values, such as in the following example. Your values merge over the image catalog that the chart packages. `global.imageRegistry` rewrites both the packaged defaults and your overrides, so a mirrored registry needs no further configuration.

```yaml
config:
  harnessImages:
    kagent: registry.example.com/kagent/golang-adk@sha256:<digest>
    codex: registry.example.com/kagent/codex-harness@sha256:<digest>
    claude: registry.example.com/kagent/claude-harness@sha256:<digest>
```

The `kagent`, `codex`, and `claude` fields set the digest-pinned default image for each harness. Omit a key to keep the release default for that harness. An empty string disables the default, and a Harness of that type must then set `workload.image`.

The chart also sets `config.harnessImages.release` to the release that the packaged images belong to. When that value does not match the controller's release, the controller fails at startup.

## Choose a harness

A Harness resource names exactly one of the following four harnesses, and that choice decides what executes an agent and how much of kagent's feature set the agent can use.

| Harness | What it runs | When to use it |
| ------- | ------------ | ----------- |
| `kagent` | kagent's built-in Go engine | You want to define the agentic loop through configuration, with a system prompt, skills, plugins, and MCP servers. This harness also supports the widest set of features. For more information, see [Declarative agents]({{< link path="features/agents/declarative-agents" >}}). |
| `codex` | Codex | You want Codex to do the work, and your model is OpenAI or an OpenAI-compatible Bedrock deployment. |
| `claude` | Claude | You want Claude to do the work, with Anthropic or Bedrock as the model. |
| `byo` | A container image of your own that implements kagent's A2A contract | You already have an agent that is built with an agent framework, and you want to run that agent in kagent. For more information, see [Bring your own agent]({{< link path="features/agents/bring-your-own-agent" >}}). |

The harnesses accept different model providers, which [Model provider support](#model-provider-support) lists, and they accept different AgentTemplate features, which [Tool and skill support](#tool-and-skill-support) lists.

{{% version include-if="1.0.x" %}}
The agent chat in the kagent UI offers file attachments only on the `kagent` harness. An agent on a `byo`, `codex`, or `claude` Harness cannot attach files in the chat. For the file types and size limits that the UI enforces, see [Attach files to a message]({{< link path="features/ui/launch-ui#attach-files-to-a-message" >}}).
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
In the kagent UI, the conversation view offers file attachments only for agents on the `kagent` harness. For an agent on a `byo`, `codex`, or `claude` Harness, you cannot attach files to a message. For the file types and size limits that the UI enforces, see [Attach files to a message]({{< link path="features/ui/launch-ui#attach-files-to-a-message" >}}).
{{% /version %}}

### Model provider support

The harness that an agent runs on decides which ModelConfig it can use. The following table covers every value that the ModelConfig `provider` field accepts, including the three that no harness accepts with a credential Secret.

| Provider | `kagent` | `byo` | `codex` | `claude` |
| -------- | :------: | :---: | :-----: | :------: |
| `OpenAI` | ✅ | ✅ | ✅ | ❌ |
| `Anthropic` | ✅ | ✅ | ❌ | ✅ |
| `Bedrock` | ✅ | ✅ | ✅ | ✅ |
| `AzureOpenAI` | ✅ | ✅ | ❌ | ❌ |
| `Gemini` | ✅ | ✅ | ❌ | ❌ |
| `Mistral` | ✅ | ✅ | ❌ | ❌ |
| `Ollama` | ✅ | ✅ | ❌ | ❌ |
| `Foundry` | ✅ | ✅ | ❌ | ❌ |
| `AnthropicVertexAI` | ❌ | ❌ | ❌ | ❌ |
| `GeminiVertexAI` | ❌ | ❌ | ❌ | ❌ |
| `SAPAICore` | ❌ | ❌ | ❌ | ❌ |

kagent reaches a model provider through the egress gateway, which reads the credential and adds it to each request as an HTTP header. However, the following providers authenticate in a way that this design cannot serve:

* `AnthropicVertexAI` and `GeminiVertexAI` authenticate with a Google service account key, which kagent would have to mount as a file. An Actor does not take volumes, so a ModelConfig that names a credential Secret is rejected with `ModelConfig requires volume mounts unsupported by Substrate ActorTemplate`.
* `SAPAICore` authenticates with an OAuth client ID and secret, which the runtime exchanges for a token itself. A ModelConfig that names a credential Secret is rejected with `environment credential "<name>" cannot use gateway header injection`.

Some supported combinations still carry restrictions.

| Combination | Restriction |
| ----------- | ----------- |{{% version include-if="1.1.x,1.0.x" %}}
| `codex` with `OpenAI` | Requires `openAI.apiFormat: responses`, and does not accept any other `openAI` setting beyond `baseUrl`. |{{% /version %}}{{% version exclude-if="1.1.x,1.0.x" %}}
| `codex` with `OpenAI` | Requires `openAI.apiFormat: responses`, and accepts `openAI.reasoningEffort` to set the model reasoning effort. When `openAI.reasoningEffort` is omitted, the selected model's default effort applies. The combination does not accept any other `openAI` setting beyond `baseUrl`. |{{% /version %}}
| `codex` with `Bedrock` | Accepts only OpenAI `gpt-*` model IDs, and does not accept any `bedrock` setting beyond `region`. |
| `claude` with `Anthropic` | Does not accept any `anthropic` setting beyond `baseUrl`. |
| `claude` with `Bedrock` | Does not accept any `bedrock` setting beyond `region`. |
| `Bedrock` on any harness | The Secret must contain an `AWS_BEARER_TOKEN_BEDROCK` key. A Secret of IAM access keys is rejected with `cannot use gateway header injection`, because IAM signs each request locally. |
| `codex` and `claude` with any provider | Neither harness accepts a ModelConfig that sets `defaultHeaders`, `tls`, or `tokenPassthrough`. |

### Tool and skill support

The `kagent` harness accepts every AgentTemplate feature. Codex and Claude run agentic loops of their own, so each constrains what an AgentTemplate can ask for. The `byo` harness takes the same set as the `kagent` harness, apart from structured output.

| Constraint | Applies to |
| ---------- | ---------- |
| A subagent binding cannot itself carry tools, skills, plugins, or nested agents, and must use the same provider and credentials as the agent that binds it. | `codex`, `claude` |
| The agent sees every tool that an {{< gloss "MCP" >}}MCP{{< /gloss >}} server offers, because Claude does not support partial tool selection. A binding that names a subset of tools binds the whole server instead. The Agent still reconciles, and reports the decision in `status.warnings` as `Claude RemoteMCPServer "<name>" does not support partial tool selection`. | `claude` |
| A RemoteMCPServer must use the `STREAMABLE_HTTP` protocol. `SSE` is rejected. | `codex` |
| A RemoteMCPServer that sets `tokenPassthrough` is rejected. | `codex`, `claude` |
| Structured output is rejected, with `Harness runtime "<name>" does not support structured output`. | `codex`, `claude`, `byo` |

For more information about what an AgentTemplate can bind, see [About tools]({{< link path="features/skills-and-mcp/about-tools" >}}).

### kagent harness

The `kagent` harness runs kagent's built-in Go engine, which reads the agent configuration and runs the agentic loop from it. Choose the `kagent` harness to build an agent from a system prompt, tools, skills, and plugins. Its own settings live in `spec.kagent`, which takes a long-term memory block and a context compaction block. For those settings, a complete example, and how this route compares with a BYO image, see [Declarative agents]({{< link path="features/agents/declarative-agents" >}}).

### Codex harness

The `codex` harness runs Codex against an OpenAI or Bedrock model. The harness block is empty. Codex accepts a narrower set of AgentTemplate features than the built-in engine. To understand the restrictions, see [Tool and skill support](#tool-and-skill-support).

The ModelConfig must set `openAI.apiFormat: responses`, and the API key must be entitled to the model that you name. A key without access to that model fails the turn with `Codex execution failed`. The ModelConfig in the following example reads its API key from the `kagent-openai` Secret that the [OpenAI]({{< link path="setup/model-providers/openai#create-the-modelconfig" >}}) guide creates.

```yaml
kubectl apply -f - <<EOF
apiVersion: api.kagent.dev/v1alpha3
kind: ModelConfig
metadata:
  name: codex-model-config
  namespace: kagent
spec:
  apiKeySecret: kagent-openai
  apiKeySecretKey: OPENAI_API_KEY
  model: gpt-5.2-codex
  provider: OpenAI
  openAI:
    apiFormat: responses
---
apiVersion: api.kagent.dev/v1alpha3
kind: Harness
metadata:
  name: codex-harness
  namespace: kagent
spec:
  codex: {}
  workload:
    image: {{< reuse "kagent-docs/versions/runtime-image-codex.md" >}}
  substrate:
    workerPoolRef:
      name: kagent-default
    snapshotPolicy:
      location: s3://ate-snapshots/kagent/
---
apiVersion: api.kagent.dev/v1alpha3
kind: AgentTemplate
metadata:
  name: codex-template
  namespace: kagent
spec:
  modelConfig:
    name: codex-model-config
  systemPrompt: You are a concise, helpful coding assistant.
---
apiVersion: api.kagent.dev/v1alpha3
kind: Agent
metadata:
  name: codex-agent
  namespace: kagent
spec:
  template:
    ref:
      name: codex-template
  harnessRef:
    name: codex-harness
EOF
```

### Claude harness

The `claude` harness runs Claude against an Anthropic or Bedrock model. The harness block is empty. Claude accepts a narrower set of AgentTemplate features than the built-in engine. To understand the restrictions, see [Tool and skill support](#tool-and-skill-support).

The ModelConfig in the following example reads its API key from the `kagent-anthropic` Secret that the [Anthropic]({{< link path="setup/model-providers/anthropic#create-the-modelconfig" >}}) guide creates.

```yaml
kubectl apply -f - <<EOF
apiVersion: api.kagent.dev/v1alpha3
kind: ModelConfig
metadata:
  name: claude-model-config
  namespace: kagent
spec:
  apiKeySecret: kagent-anthropic
  apiKeySecretKey: ANTHROPIC_API_KEY
  model: claude-sonnet-5
  provider: Anthropic
  anthropic: {}
---
apiVersion: api.kagent.dev/v1alpha3
kind: Harness
metadata:
  name: claude-harness
  namespace: kagent
spec:
  claude: {}
  workload:
    image: {{< reuse "kagent-docs/versions/runtime-image-claude.md" >}}
  substrate:
    workerPoolRef:
      name: kagent-default
    snapshotPolicy:
      location: s3://ate-snapshots/kagent/
---
apiVersion: api.kagent.dev/v1alpha3
kind: AgentTemplate
metadata:
  name: claude-template
  namespace: kagent
spec:
  modelConfig:
    name: claude-model-config
  systemPrompt: You are a concise, helpful coding assistant.
---
apiVersion: api.kagent.dev/v1alpha3
kind: Agent
metadata:
  name: claude-agent
  namespace: kagent
spec:
  template:
    ref:
      name: claude-template
  harnessRef:
    name: claude-harness
EOF
```

### BYO harness

The `byo` harness runs an agent that you built with an agent framework of your own, packaged as a container image. The harness block is empty, and `workload.command` is required, because kagent cannot infer the entrypoint of an image that it does not build.

An image that reads the agent configuration accepts the same model providers as the `kagent` harness, and kagent rejects structured output on a `byo` Harness. An image that ignores the configuration decides everything itself, and its AgentTemplate needs only a name. For the contract that the image must implement, how to read the configuration, and the known limitations, see [Bring your own agent]({{< link path="features/agents/bring-your-own-agent" >}}).

Save your image, pinned by its `sha256` digest, in an environment variable.

```bash
export AGENT_IMAGE=<your-registry>/my-agent@sha256:<digest>
```

```yaml
kubectl apply -f - <<EOF
apiVersion: api.kagent.dev/v1alpha3
kind: Harness
metadata:
  name: byo-harness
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
---
apiVersion: api.kagent.dev/v1alpha3
kind: AgentTemplate
metadata:
  name: byo-template
  namespace: kagent
spec:
  description: An agent that runs from my own image.
---
apiVersion: api.kagent.dev/v1alpha3
kind: Agent
metadata:
  name: byo-agent
  namespace: kagent
spec:
  template:
    ref:
      name: byo-template
  harnessRef:
    name: byo-harness
EOF
```

{{% version exclude-if="1.0.x" %}}
## Prepare a repository workspace {#prepare-a-repository-workspace}

An Agent whose Harness is `kagent`, `codex`, or `claude` can start each new Session from a checkout of a Git repository. A `byo` Harness rejects workspace sources. Set `spec.workspace.repositories` on the Agent, not the AgentTemplate, so that Agents that share an AgentTemplate can use different repositories. Before the Agent reports `Ready`, kagent checks out the repository into `/data/workspace`, and Agent Substrate saves the checkout in the Agent's snapshot. Before you start, create the resources in [Claude harness](#claude-harness). The example reuses them.

1. Create a Secret for the repository credential, and an Agent that selects the repository. For a public repository, omit the Secret and `credentialRef`.

   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: v1
   kind: Secret
   metadata:
     name: github-git
     namespace: kagent
   stringData:
     authorization: "Basic <base64 of user:token>"
   ---
   apiVersion: api.kagent.dev/v1alpha3
   kind: Agent
   metadata:
     name: workspace-agent
     namespace: kagent
   spec:
     template:
       ref:
         name: claude-template
     harnessRef:
       name: claude-harness
     workspace:
       repositories:
         - url: https://github.com/<org>/<repo>.git
           ref: 0123456789abcdef0123456789abcdef01234567
           credentialRef:
             name: github-git
             key: authorization
   EOF
   ```

   {{< reuse "kagent-docs/snippets/review-table.md" >}} For the complete schema, see the [API reference]({{< link path="reference/api-ref#agent" >}}).

   | Field | Required | Description |
   | ----- | -------- | ----------- |
   | `spec.workspace` | No | The initial workspace for the Agent. To start with an empty `/data/workspace` directory, omit this field or leave `repositories` empty. |
   | `spec.workspace.repositories` | No | The Git repository list to prepare before the first turn. The list accepts at most one entry. |
   | `spec.workspace.repositories[].url` | Yes | The HTTPS repository URL. The API server rejects URLs that use `http`, include embedded credentials, include a query string, or include a fragment. |
   | `spec.workspace.repositories[].ref` | Yes | A branch, tag, or full commit SHA. |
   | `spec.workspace.repositories[].credentialRef` | No | A key in a Secret in the namespace of the Agent. The key stores the Git `Authorization` header value. Set both the Secret `name` and the `key`. The API server rejects `optional: true`. |{{% version exclude-if="1.0.x" %}}
   | `spec.workspace.repositories[].credentialProvider` | No | An external credential provider that returns the Git `Authorization` header value. Set `name` to the registered provider and `path` to the credential within that provider. Both fields take the same values as in an [EgressPolicy]({{< link path="features/policies#use-an-external-credential-provider" >}}). The credential is always requested under the namespace of the Agent. The field has no prefix, so the provider must return the complete header value. The provider authorizes the identity of the Actor that prepares the workspace. Set either `credentialRef` or `credentialProvider`, not both. |{{% /version %}}{{% version exclude-if="1.1.x,1.0.x" %}}
   | `spec.workspace.repositories[].depth` | No | The number of commits to fetch from `ref`. To fetch only the selected commit, omit the field. To fetch the full history of `ref`, set `0`. A depth of `2` includes every immediate parent of the selected commit, so a merge commit can yield more commits than the depth. The API server rejects a negative value. |{{% /version %}}

   {{< reuse "kagent-docs/snippets/workspace-repositories.md" >}}

2. Before you create a Session that needs the repository, wait for the Agent to report `Ready`. If the preparation fails, the `Ready` reason is `ActorTemplateRetrying` while kagent retries, and new Sessions keep using the previous ready revision. Common causes are a wrong credential and an unreachable repository. A corrected credential takes effect at the next retry, with no change to the Agent.

   ```bash
   kubectl get agent workspace-agent -n kagent \
     -o jsonpath='{range .status.conditions[?(@.type=="Ready")]}{.status} {.reason} {.message}{end}'
   ```

   The output starts with `True` when the preparation is complete.

Each new Session gets an independent writable copy of the prepared checkout. When a Session is suspended, resumed, or forked from a checkpoint, kagent restores the saved files without fetching the repository again. A change to `spec.workspace` creates a new [revision](#configure-a-harness).

{{% /version %}}

## Telemetry content settings

By default, kagent's telemetry records that a model call happened, without the prompt or the reply. Two settings in the kagent Helm chart add that content, and both default to `false`. `captureContent` adds the prompts and assistant replies. `captureRawApiBodies` adds the complete provider request and response bodies. Neither takes effect until you enable tracing or log export, and anyone who can read your telemetry backend can read whatever you capture.

```yaml
config:
  runtimeDefaults:
    telemetry:
      captureContent: false
      captureRawApiBodies: false
      maxCaptureBytes: 16384
```

Each setting reaches a different set of harnesses, and `maxCaptureBytes` bounds the size of what either capture setting records.

| Setting | What it includes | Applies to |
| ------- | ---------------- | ---------- |{{% version include-if="1.0.x" %}}
| `config.runtimeDefaults.telemetry.captureContent` | Prompts and assistant replies. On the `kagent` runtime, the content appears in the span for each model call. That runtime records a tool call's arguments and reply on the span for the tool call instead, regardless of this setting. On the `codex` and `claude` runtimes, prompts and replies appear on the `invoke_agent` span, and tool arguments and successful results appear on the `execute_tool` span. Claude Code and Codex also record content in their own telemetry. For each location, see [Content capture by harness]({{< link path="operations/observability/audit-prompts#content-capture-by-harness" >}}). | `kagent`, `codex`, `claude` |{{% /version %}}{{% version exclude-if="1.0.x" %}}
| `config.runtimeDefaults.telemetry.captureContent` | Prompts and assistant replies. On the `kagent` runtime, the content appears in the span for each model call, and a tool call's arguments and result appear on the span for the tool call. On the `codex` and `claude` runtimes, prompts and replies appear on the `invoke_agent` span, and tool arguments and successful results appear on the `execute_tool` span. Claude Code and Codex also record content in their own telemetry. For each location, see [Content capture by harness]({{< link path="operations/observability/audit-prompts#content-capture-by-harness" >}}). | `kagent`, `codex`, `claude` |{{% /version %}}
| `config.runtimeDefaults.telemetry.captureRawApiBodies` | The complete provider API request and response bodies. This setting returns more than `captureContent` does, and it takes effect only when you set the logs endpoint. | `claude` |
| `config.runtimeDefaults.telemetry.maxCaptureBytes` | The budget for each captured prompt, reply, tool argument, or tool result, in bytes. Defaults to `16384`, with a maximum of `65536`. | `codex`, `claude` |

These settings are the installation's default. To change the capture decision for one Harness, set `OTEL_INSTRUMENTATION_GENAI_CAPTURE_MESSAGE_CONTENT` in that Harness's `spec.env` field. The `kagent`, `codex`, and `claude` harnesses all read the variable and apply it in place of the installation default. Set `SPAN_ONLY` to put prompts and replies on spans, or `NO_CONTENT` to turn capture off.

A `byo` image receives the same variable whenever any signal is enabled, but whether the image acts on it depends on its own instrumentation. An image that exports to its own backend continues to do so. For more information, see [Tracing]({{< link path="operations/observability/tracing#about-trace-coverage" >}}).

{{% version exclude-if="1.0.x" %}}
When a Harness omits `ADK_TELEMETRY_SCHEMA_VERSION_OPT_IN` from its `spec.env` field, the `kagent` runtime sets the variable to `otel_semconv_1_44`. With this schema, the runtime records model messages and tool calls as structured span attributes. To restore the legacy schema for one Harness, set the variable to `otel_semconv_1_36` in that Harness's `spec.env` field.
{{% /version %}}

## Environment variables on an Actor

kagent adds variables of its own to every revision, alongside the Harness `spec.env` entries. These include the `KAGENT_BOOTSTRAP_JSON` descriptor of the revision's bootstrap bundle, a certificate-authority setting for each TLS client that must trust the egress gateway, and `OTEL_RESOURCE_ATTRIBUTES`, which records the revision's service version. Enabling a telemetry signal adds more. All added variables count toward the limits that Agent Substrate enforces, so a Harness cannot spend the whole allowance on `spec.env`.

Two limits bound the result, and kagent checks both when it builds the Actor template. A Harness that breaks one is admitted, and then reports the failure on its Agents.

* Agent Substrate accepts at most 32 environment variables on an Actor. A revision that exceeds that count reports `runtime revision has <n> environment variables; Substrate supports at most 32`.
* A single value is capped at 32768 characters. A revision that exceeds that length reports `environment variable "<name>" is <n> characters; Substrate supports at most 32768`.

The agent configuration and the agent card are not environment variables. kagent publishes them in the revision's bootstrap bundle, and limits the two documents together to 256 KiB. A long system prompt or a large tool list counts against that limit.

A Harness tunes telemetry for its own agents by setting `OTEL_*` variables in its `spec.env` field. Each harness reads its environment first and falls back to the installation's telemetry settings, so a value in `spec.env` wins for that Harness only and leaves every other Harness unchanged. Some variable names are reserved, and a Harness that sets one is rejected.

Every harness reserves the following certificate trust variables. The egress gateway intercepts HTTPS, so an agent that does not trust the gateway's certificate authority cannot reach a model.

* `SSL_CERT_FILE` and `SSL_CERT_DIR`
* `REQUESTS_CA_BUNDLE`, `AWS_CA_BUNDLE`, and `CURL_CA_BUNDLE`
* `NODE_EXTRA_CA_CERTS`
* `GIT_SSL_CAINFO`

A Harness that sets one of these variables reports `runtime environment "<name>" conflicts with gateway trust`.

The `codex` and `claude` harnesses each reserve a second set of variables, which describe the credentials and runtime state that their adapters write.

| Harness | Additional reserved variables | Effect if set by a Harness |
| ------- | ----------------------------- | -------------------------- |
| `claude` | The Anthropic, AWS, and Vertex AI credential variables, `CLAUDE_CONFIG_DIR`, `DISABLE_UPDATES`, `IS_SANDBOX`, `CLAUDE_CODE_ENABLE_TELEMETRY`, `CLAUDE_CODE_ENHANCED_TELEMETRY_BETA`, `OTEL_TRACES_EXPORTER`, `OTEL_METRICS_EXPORTER`, `OTEL_LOGS_EXPORTER`, Claude's `OTEL_LOG_*` capture flags, `TRACEPARENT`, `TRACESTATE`, and the Prometheus exporter host and port | Every Agent on the Harness reports `Compatible` as `False`, and the controller reports `Harness env "<name>" conflicts with Claude-owned runtime configuration`. |
| `codex` | `CODEX_HOME`, `OPENAI_API_KEY`, `AWS_REGION`, `AWS_BEARER_TOKEN_BEDROCK`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `AWS_SESSION_TOKEN` | Every Agent on the Harness reports `Compatible` as `False`, and the controller reports `Harness env "<name>" conflicts with Codex's compiled configuration`. |

Two variables take a value from a Harness without replacing the controller's.

* `OTEL_RESOURCE_ATTRIBUTES` is merged. The value in `spec.env` is kept, and the agent identity attributes that the controller adds win where the two name the same attribute.
* `OTEL_EXPORTER_OTLP_HEADERS` has no controller value to replace. No Helm setting produces it and the controller never adds it, but a value in `spec.env` reaches every harness unchanged. To attach headers without holding them in an Actor environment, export to an in-cluster collector that adds them.

### Baggage propagation

Baggage is a W3C header that travels with a request alongside its trace context. Each entry in that header is a member, which pairs a name with a string value. Every service that the request reaches can read the members that it carries.

By default, kagent sets `OTEL_PROPAGATORS` to `tracecontext` on every harness. That value propagates trace context and drops baggage. A caller's baggage therefore does not reach the tools that an agent calls or the agent's model provider. To carry baggage as well, set `OTEL_PROPAGATORS` to `tracecontext,baggage` in the Harness `spec.env` field. The kagent controller reads its own value from the `controller.env` Helm value, so enabling baggage on a runtime does not enable it on the controller.

`OTEL_PROPAGATORS` is a list of wire formats that apply to both incoming and outgoing requests. If an incoming request has a format that is not in the list, the format is not read. Similarly, the runtime does not write an omitted format to an outgoing request. When the list omits `baggage`, the runtime's own members are dropped too.

When `baggage` is listed, the `kagent` harness adds the request's identity to the baggage of each model call and each MCP tool call.

| Member | Model calls | MCP tool calls |
| ------ | ----------- | -------------- |
| `gen_ai.agent.name` | Yes | Yes |
| `gen_ai.conversation.id` | Yes | Yes |
| `a2a.task.id` | Yes | Yes |
| `gen_ai.tool.call.id` | No | Yes |

These members serve as identifiers only, and the runtime can replace a caller's member of the same name.

> [!WARNING]
> **Enabling baggage sends the caller's own members to your model provider.** A caller baggage member that kagent does not replace is forwarded unchanged in the `baggage` header of each model API request and each MCP request. This means that a caller controls what reaches those external services in the header. Enable baggage only where you trust what your callers attach.

Review and plan for the following considerations.
* The `claude` and `codex` harnesses receive `OTEL_PROPAGATORS`, but kagent does not add identity to their model and tool calls. The four members reach only the `kagent` harness.
* kagent never copies a baggage member onto a span. To make these values searchable, add a baggage-to-attributes span processor to the service that receives the request or to its OpenTelemetry Collector.

When an agent requires an MCP server, the first tool listing or tool call opens a session with the MCP server, and every later request to that server shares it. The session makes three requests: the event stream, the replies to server requests, and the close. These requests do not carry trace context or baggage, because these name a request that has already ended.
## Check that an agent can run

To check the status of a Harness, AgentTemplate, or Agent, check the status of only the Agent. The Agent's status reports for all three resources, because neither a Harness nor an AgentTemplate reports a status of its own.

An Agent that is not `Ready` states the reason in its conditions.

```bash
kubectl describe agent <agent-name> -n kagent
```

The following conditions report the three stages that an Agent passes through.

| Condition | Report |
| --------- | ------ |
| `ResolvedRefs` | Whether the resources that the Agent depends on exist. The controller resolves the Harness, the AgentTemplate, and the ModelConfig, and also the WorkerPool that the Harness references. A missing WorkerPool is the most common failure, and the Agent then reports the reason as `WorkerPoolNotFound`. |
| `Compatible` | Whether the harness accepts the resolved configuration. A rejected model provider, a reserved environment variable, and an unsupported AgentTemplate feature all fail here. |
| `Ready` | Whether Agent Substrate finished preparing the agent's capacity. |

An Agent can also reconcile and still report a non-blocking decision in `status.warnings`, such as Claude binding every tool on an MCP server. For the conditions in full, see [Your first agent]({{< link path="tutorials/build-and-configure/your-first-agent" >}}).

## Clean up

Delete the resources for each example that you applied. The `--ignore-not-found` flag skips the examples that you did not apply.

```bash
kubectl delete agent codex-agent claude-agent byo-agent workspace-agent -n kagent --ignore-not-found
kubectl delete agenttemplate codex-template claude-template byo-template -n kagent --ignore-not-found
kubectl delete harness my-harness rootless-docker codex-harness claude-harness byo-harness -n kagent --ignore-not-found
kubectl delete modelconfig codex-model-config claude-model-config -n kagent --ignore-not-found
kubectl delete secret github-git -n kagent --ignore-not-found
```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="tutorials/build-and-configure/your-first-agent" >}}` title="Your first agent" subtitle="Apply a Harness, an AgentTemplate, and an Agent, then start a conversation with it." >}}
  {{< card link=`{{< link path="features/agents/agent-memory" >}}` title="Agent memory" subtitle="Give agents on this Harness memory that outlasts a single conversation." >}}
  {{< card link=`{{< link path="setup/model-providers/about-model-providers" >}}` title="About model providers" subtitle="Understand how a ModelConfig reaches a running agent." >}}
{{< /cards >}}
