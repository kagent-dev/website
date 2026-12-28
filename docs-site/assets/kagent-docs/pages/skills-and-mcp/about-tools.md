An {{< gloss "AgentTemplate" >}}AgentTemplate{{< /gloss >}}'s `spec.tools` list defines what an agent can do beyond its system prompt. Each entry is a **{{< gloss "Tool binding" >}}tool binding{{< /gloss >}}**, and each binding connects the agent to one source.

- `mcp`: Tools from a {{< gloss "Model Context Protocol" >}}Model Context Protocol{{< /gloss >}} (MCP) server.
- `subAgent`: Another AgentTemplate that takes work from the agent that you are configuring.

You must set exactly one of these fields on a binding. An `mcp` binding can reference a RemoteMCPServer in another namespace when the server admits the AgentTemplate's namespace. A `subAgent` binding always resolves in the AgentTemplate's own namespace.

## MCP tools

An `mcp` binding references an MCP server. The optional `tools` list limits which of that server's tools the agent gets. On the kagent and Codex harnesses, a list narrows the binding to the tools that you name. To give the agent every tool that the server offers, omit the list or leave it empty.

```yaml
tools:
  - mcp:
      server:
        kind: RemoteMCPServer
        name: my-mcp-server
      tools:
        - search_docs
        - fetch_page
      requireApproval: true
```

| Field | Description |
| ----- | ----------- |
| `mcp.server.kind` | Required. The kind of server resource. `RemoteMCPServer` is the only accepted value. |
| `mcp.server.name` | Required. The server's name. |
| `mcp.server.namespace` | Optional. The server's namespace. Defaults to the AgentTemplate's namespace. For the conditions that a server in another namespace must meet, see [Share an MCP server across namespaces](#share-an-mcp-server-across-namespaces). |
| `mcp.tools` | Optional. The names of the tools to bind, up to 50. Duplicates are collapsed. Omit the list, or leave it empty, to expose every tool on the server. On the Claude {{< gloss "Harness" >}}Harness{{< /gloss >}}, a list does not narrow the server. See [Tool selection on the Claude harness](#tool-selection-on-the-claude-harness). |
| `mcp.requireApproval` | Optional. Pauses the agent for a person's approval before each call to a tool that this binding exposes. On the Claude harness, the pause covers every tool on the server, because Claude approves one server at a time rather than one tool at a time. Omit the field to run the bound tools without approval. For more information, see [Human in the loop]({{< link path="features/agents/human-in-the-loop#require-approval-for-a-tool" >}}). |

### Runtime tool discovery {#runtime-tool-discovery}

On the kagent harness, an agent discovers MCP tools when it prepares an invocation. Startup, readiness checks, and Session resume do not wait for HTTP or Server-Sent Events (SSE) connections. These paths do not start `stdio` MCP processes.

Runtime discovery applies the `mcp.tools` list before the model sees the catalog. If one server's catalog cannot be listed, that server's tools are omitted for the current Agent2Agent (A2A) execution. Tools from other MCP servers remain available. The next execution retries the omitted server, and the agent logs a warning each time it omits one. To find a server that the agent skipped, see [An agent is missing tools from an MCP server]({{< link path="operations/run-and-maintain/debug#missing-mcp-tools" >}}). When the server publishes cache metadata, the cached catalog stays filtered. The cached catalog is refreshed when the server's cache expires or when the server sends a tool-list change notification.

This runtime discovery is separate from controller-side discovery. Controller-side discovery records `status.discoveredTools` on the RemoteMCPServer and fills UI tool pickers, as described in [Tools ecosystem]({{< link path="reference/tools-ecosystem#read-the-tools-that-a-server-serves" >}}).

### Tool selection on the Claude harness

Claude's MCP configuration does not have a per-tool allowlist. On the Claude harness, the `tools` list does not narrow a server, and the agent reaches every tool that the server serves. kagent admits the {{< gloss "Revision" >}}revision{{< /gloss >}} either way. Unless the list exactly matches the tools that kagent currently discovers on the server, kagent also records a warning on the Agent.

```sh
kubectl get agent <name> -n <namespace> -o jsonpath='{.status.warnings}'
```

To keep an agent on the Claude harness away from a tool, limit what the server exposes rather than what the binding selects. Give the agent its own RemoteMCPServer that serves only the tools that you intend. Where you do not control what the server serves, put the MCP server behind agentgateway and apply [tool access](https://agentgateway.dev/docs/kubernetes/latest/documentation/mcp/tool-access/) rules to the route. Those rules filter a disallowed tool out of the `tools/list` response, so the agent never sees it. Then set the RemoteMCPServer's `url` field to that route. To put more than one MCP server behind one route, see [Virtual MCP](https://agentgateway.dev/docs/kubernetes/latest/documentation/mcp/virtual/).

For the bundled tool server, see the installation-level settings that drop providers and write tools in [Tools ecosystem]({{< link path="reference/tools-ecosystem#narrow-what-kagent-tool-server-serves" >}}).

### Caller token passthrough

An MCP server that authorizes each user individually needs the caller's token. For the authorizing server, set `tokenPassthrough: true` on its RemoteMCPServer resource. The agent sends the bearer token from the incoming A2A request to the server as its `Authorization` header. When the incoming request does not present a bearer token, runtime discovery omits the server's tools for the current execution.

```yaml
apiVersion: api.kagent.dev/v1alpha3
kind: RemoteMCPServer
metadata:
  name: user-mcp-server
  namespace: kagent
  labels:
    kagent.dev/discovery: disabled
spec:
  description: An MCP server that authenticates each caller.
  url: https://mcp.example.com/mcp
  protocol: STREAMABLE_HTTP
  tokenPassthrough: true
```

| Field | Description |
| ----- | ----------- |
| `kagent.dev/discovery` label | The controller does not have a caller token, so controller-side tool discovery against this server fails. Set the label to `disabled` to turn discovery off. For more information, see [Turn tool discovery off for a server]({{< link path="reference/tools-ecosystem#turn-tool-discovery-off-for-a-server" >}}). |
| `tokenPassthrough` | Sends the caller's bearer token as `Authorization: Bearer <token>`. The RemoteMCPServer cannot also set an `Authorization` header in `headersFrom`. The `codex` and `claude` harnesses reject a RemoteMCPServer that sets this field. For more information, see [Tool and skill support]({{< link path="features/agents/agent-harness#tool-and-skill-support" >}}). |

Every model and MCP server that an agent reaches at the server's origin must also forward the caller's token. Otherwise, the Agent reports the `Compatible` condition as `False`. For more information, see [Forward the caller's token]({{< link path="setup/model-providers/about-model-providers#forward-the-callers-token" >}}).

### Actor token authentication

A Secret-backed header is the same for every agent that binds the server, so the MCP server cannot tell the agents apart. [Caller token passthrough](#caller-token-passthrough) identifies the user who started the Session, and an unattended run has no user. When an MCP server must authorize or audit each agent, send a token that identifies the calling {{< gloss "Actor" >}}Actor{{< /gloss >}} instead.

Set `actorJwt` on the RemoteMCPServer, and the egress gateway sends a newly issued Actor token as `Authorization: Bearer <token>` on each call. The gateway mints, injects, and refreshes the token, so the RemoteMCPServer needs no Secret, and you have no credential to rotate.

```yaml
apiVersion: api.kagent.dev/v1alpha3
kind: RemoteMCPServer
metadata:
  name: agent-mcp-server
  namespace: kagent
spec:
  description: An MCP server that authenticates each Actor.
  url: https://mcp.example.com/mcp
  protocol: STREAMABLE_HTTP
  actorJwt:
    audiences: [agent-mcp]
    expirationSeconds: 900
```

The following fields set the token that the server receives.{{% upstream %}} For the token's claims and how the server validates it, see [Actor tokens for other services]({{< link path="operations/runtime/identity#actor-tokens-for-other-services" >}}).{{% /upstream %}}

| Field | Description |
| ----- | ----------- |
| `actorJwt.audiences` | The services that can accept the token, between 1 and 16 values. The server checks that its own audience is in the list. `kagent-runtime` is reserved and rejected. |
| `actorJwt.expirationSeconds` | Optional. The token lifetime, between 300 and 3600 seconds. Defaults to 900. |

A RemoteMCPServer sets at most one of `actorJwt` and `tokenPassthrough`, and `headersFrom` cannot set an `Authorization` header alongside `actorJwt`. Because the controller does not have an Actor token, kagent turns off controller-side tool discovery for this server automatically. The server does not need a `kagent.dev/discovery` label. The server's tools do not appear in the UI tool picker, and the agent discovers them at runtime. To bind specific tools, name them in the binding's `tools` list.

{{% version exclude-if="1.0.x" %}}
### Token exchange authentication {#token-exchange-authentication}

Some MCP servers trust only a token endpoint, not the Agent Substrate issuer directly. For these servers, set `tokenExchange` on the RemoteMCPServer. The egress gateway mints an Actor token, exchanges that token at the token endpoint, and sends the exchanged token as `Authorization: Bearer <token>`.

```yaml
apiVersion: api.kagent.dev/v1alpha3
kind: RemoteMCPServer
metadata:
  name: agent-mcp-server
  namespace: kagent
spec:
  description: An MCP server that authenticates exchanged Actor tokens.
  url: https://mcp.example.com/mcp
  protocol: STREAMABLE_HTTP
  tokenExchange:
    tokenUrl: https://sts.example.com/v1/token
    subjectActorJwt:
      audiences: [mcp-sts]
      expirationSeconds: 900
    audiences: [agent-mcp]
    scopes: [tools]
```

The `tokenExchange` field uses the same settings that an EgressPolicy credential rule uses. For the field descriptions, see [Exchange the Actor token]({{< link path="features/policies#exchange-the-actor-token" >}}). The token endpoint does not need its own egress destination, because the gateway calls the endpoint directly. If the endpoint uses a private certificate authority, configure that trust on the Agent Substrate egress gateway with the Substrate chart's `atenetEgress.tokenExchangeCABundle` value.

A RemoteMCPServer sets at most one of `actorJwt`, `tokenExchange`, and `tokenPassthrough`. The `headersFrom` field cannot set an `Authorization` header alongside `tokenExchange`. Because the controller does not have an Actor token to exchange, kagent turns off controller-side tool discovery for this server automatically. The server's tools do not appear in the UI tool picker, and the agent discovers them at runtime.

{{% /version %}}

### Share an MCP server across namespaces

A platform team can run one RemoteMCPServer in a shared namespace and let agents in other namespaces bind it. Sharing works only when every one of the following conditions is met:

- The binding's `mcp.server.namespace` field names the server's namespace.
- The server's `allowedNamespaces` field admits the AgentTemplate's namespace.
- The controller watches both namespaces. A reference cannot extend the controller's watch scope.
- When the server sends a Secret-backed header through `headersFrom`, Agent Substrate lets the Agent's namespace read Secrets in the server's namespace. To add this grant, set `credentialProvider.namespacePolicies` on the Agent Substrate release, as described in [Share a ModelConfig across namespaces]({{< link path="setup/model-providers/about-model-providers#share-a-modelconfig-across-namespaces" >}}). A server without a Secret-backed header does not need this grant.

The following RemoteMCPServer admits every watched namespace and sends a header from a Secret in its own namespace.

```yaml
apiVersion: api.kagent.dev/v1alpha3
kind: RemoteMCPServer
metadata:
  name: shared-tools
  namespace: shared-config
spec:
  description: Shared tools for every team
  url: https://tools.example.com/mcp
  protocol: STREAMABLE_HTTP
  headersFrom:
    - name: X-Api-Key
      valueFrom:
        type: Secret
        name: mcp-auth
        key: token
  allowedNamespaces:
    from: All
```

An AgentTemplate in another namespace binds the server by name and namespace.

```yaml
tools:
  - mcp:
      server:
        kind: RemoteMCPServer
        name: shared-tools
        namespace: shared-config
```

The following fields control which namespaces can bind the server.

| Field | Description |
| ----- | ----------- |
| `allowedNamespaces.from` | `Same` admits the server's own namespace and is the default. `All` admits every namespace that the controller watches. `Selector` admits the namespaces whose labels match `selector`. Admission lets a namespace bind the server. It does not let users in that namespace list, read, or edit the RemoteMCPServer. |
| `allowedNamespaces.selector` | A label selector over namespaces, with `matchLabels` and `matchExpressions`. Required when `from` is set to `Selector`. On an installation that you restrict to specific namespaces, `Selector` requires a Namespace grant for the controller. For more information, see [Grant Namespace access for selector-based sharing]({{< link path="operations/run-and-maintain/multiple-namespaces#grant-namespace-access-for-selector-based-sharing" >}}). |

For the bundled `kagent-tool-server`, see [Reach kagent-tool-server from another namespace]({{< link path="reference/tools-ecosystem#reach-kagent-tool-server-from-another-namespace" >}}).

{{% version exclude-if="1.0.x" %}}
### Images in tool results {#images-in-tool-results}

On the kagent harness, the conversation view in the kagent UI shows images from a successful MCP tool result inline with the result. PNG, JPEG, GIF, and WebP images render, up to 2 MiB each, encoded as base64. Images of other types, images from a failed tool result, and images over a size limit appear in the text result as placeholders.

{{% /version %}}
## Subagents as tools

A `subAgent` binding references another AgentTemplate in the same namespace so that one agent can route work to another agent. The model reads the `description` when it decides whether to route work here. A description that states plainly what the bound agent is for therefore matters more than the detail of its configuration.

{{% version include-if="1.0.x" %}}
```yaml
tools:
  - subAgent:
      name: log-searcher
      description: Search application logs for a time range and a query string.
      templateRef:
        name: log-search-agent
```
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
```yaml
tools:
  - subAgent:
      name: log-searcher
      description: Search application logs for a time range and a query string.
      templateRef:
        name: log-search-agent
      mode: Handoff
```
{{% /version %}}

{{% version include-if="1.0.x" %}}Every field is required.{{% /version %}}{{% version exclude-if="1.0.x" %}}Every field except `mode` is required.{{% /version %}} For the complete schema, see the [API reference]({{< link path="reference/api-ref#subagenttoolbinding" >}}).

| Field | Description |
| ----- | ----------- |
| `subAgent.name` | The name that the model sees for this binding. |
| `subAgent.description` | The text that tells the parent agent when to route work here. |
| `subAgent.templateRef.name` | The AgentTemplate to bind, in the same namespace. |{{% version exclude-if="1.0.x" %}}
| `subAgent.mode` | Optional. How the parent runs the bound agent. `Handoff`, the default, transfers the conversation to the bound agent. `AsTool` returns the bound agent's result to the parent. |{{% /version %}}

kagent compiles the bound template into the parent agent's own configuration and runs it inside the parent's {{< gloss "Actor" >}}Actor{{< /gloss >}}, so the two agents share one sandbox. A bound template is not an MCP server and does not have an endpoint of its own. A bound template also does not need an {{< gloss "Agent" >}}Agent{{< /gloss >}} resource because the parent's Agent runs it.

{{% version include-if="1.0.x" %}}
> [!IMPORTANT]
> **A subagent binding hands over the conversation rather than returning an answer.** The parent's model transfers the turn to the bound agent, which then answers it and keeps answering the turns that follow in the same conversation. The parent does not receive the bound agent's output and cannot summarize it or combine it with a second agent's. Plan a tree around routing a conversation to the right specialist, rather than around a coordinator that collects results. For a worked example, see [Agent delegation]({{< link path="tutorials/connect-agents/agent-delegation" >}}).
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
By default, a subagent binding hands over the conversation rather than returning an answer. The parent's model transfers the turn to the bound agent, which then answers it and keeps answering the turns that follow in the same conversation. The parent does not receive the bound agent's output. For a worked example, see [Agent delegation]({{< link path="tutorials/connect-agents/agent-delegation" >}}).

To have the parent collect results instead, set `mode` to `AsTool`. Each call then runs the bound agent inside the parent's Actor with no history from the parent's conversation, and returns its result to the parent. The parent can summarize that result or combine it with another agent's result. The bound agent cannot ask a person for input or approval, so kagent rejects an `AsTool` binding whose agent binds an MCP server that sets `requireApproval`. The `kagent` harness implements `AsTool`, and a BYO image must implement the binding itself. The `codex` and `claude` harnesses do not support `AsTool`, and kagent rejects the binding. An `AsTool` binding also cannot be combined with in-process STS token exchange. In the UI, `AsTool` appears as **Return result to parent**.
{{% /version %}}

> [!NOTE]
> Dedicated subagents, which would give a bound agent its own Harness, Session, and Actor, are not part of the served API. The `subAgent.agentRef` field that would select one is unavailable, so `templateRef` is the only binding that you can write.

### Subagent tree rules

A bound agent runs inside its parent, so kagent constrains the shape of the resulting tree. kagent rejects a violation while it compiles the Agent, before any revision exists.

- **One level of nesting.** A bound agent cannot bind another agent.
- **No cycles.** An AgentTemplate cannot reach itself through a chain of bindings.
- **No reuse within one tree.** The same AgentTemplate cannot appear twice in the same tree.
- **Unique binding names.** Two bindings on one AgentTemplate cannot share a `name`.

When kagent rejects a tree, the Agent's `Compatible` condition becomes `False`. The condition reports the reason `UnsupportedConfiguration`, and its message identifies the rule that failed. A binding that names an AgentTemplate that does not exist fails before any rule is checked, so the Agent's `ResolvedRefs` condition reports `ReferenceResolutionFailed` instead. Read the conditions in the output of the following command.

```sh
kubectl get agent <name> -n <namespace> \
  -o jsonpath='{range .status.conditions[*]}{.type}{"="}{.status}{" "}{.reason}{": "}{.message}{"\n"}{end}'
```

The Claude and Codex harnesses add restrictions. A bound agent cannot have tools, skills, or plugins of its own, and must use the same model provider and authentication as its parent. A tree that compiles on the kagent harness can therefore fail after you move it to a Harness that runs Claude or Codex.

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="tutorials/add-tools-and-skills/your-first-mcp-tool" >}}` title="Your first MCP tool" subtitle="Bind an MCP server to an AgentTemplate." >}}
  {{< card link=`{{< link path="tutorials/connect-agents/agent-delegation" >}}` title="Delegate work to another agent" subtitle="Bind one AgentTemplate to another as a subagent tool." >}}
  {{< card link=`{{< link path="features/skills-and-mcp/skills" >}}` title="Skills" subtitle="Give an agent know-how alongside its tools." >}}
{{< /cards >}}
