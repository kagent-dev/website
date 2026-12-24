---
title: API reference
description: Look up every field in the kagent v1alpha3 custom resources, including Agent, AgentTemplate, Harness, SandboxTemplate, ModelConfig, and RemoteMCPServer.
weight: 10
author: kagent.dev
---

## Packages
- [api.kagent.dev/v1alpha3](#apikagentdevv1alpha3)

## api.kagent.dev/v1alpha3

Package v1alpha3 contains API Schema definitions for the api.kagent.dev v1alpha3 API group.

### Resource Types
- [Agent](#agent)
- [AgentTemplate](#agenttemplate)
- [EgressPolicy](#egresspolicy)
- [Harness](#harness)
- [ModelConfig](#modelconfig)
- [ModelProviderConfig](#modelproviderconfig)
- [RemoteMCPServer](#remotemcpserver)
- [SandboxTemplate](#sandboxtemplate)

#### ActorJWT

ActorJWT identifies the executing Actor independently of the invocation caller.
The gateway injects the token; its value never enters the runtime.

_Appears in:_
- [EgressRule](#egressrule)
- [ModelConfigSpec](#modelconfigspec)
- [ModelInvocationAuth](#modelinvocationauth)
- [RemoteMCPServerSpec](#remotemcpserverspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `audiences` _string array_ | Audiences names the services permitted to accept this token. The runtime<br />control-plane audience is reserved and cannot be exported downstream. |  | MaxItems: 16 <br />MinItems: 1 <br />items:MaxLength: 512 <br />items:MinLength: 1 <br />**Required** <br /> |
| `expirationSeconds` _integer_ | ExpirationSeconds requests a token lifetime. Substrate refreshes tokens at<br />the gateway independently of the invocation caller's token lifetime. | 900 | Maximum: 3600 <br />Minimum: 300 <br /> |

#### Agent

Agent is a runnable definition with an explicit template and harness.

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `apiVersion` _string_ | `api.kagent.dev/v1alpha3` | | |
| `kind` _string_ | `Agent` | | |
| `kind` _string_ | Kind is a string value representing the REST resource this object represents.<br />Servers may infer this from the endpoint the client submits requests to.<br />Cannot be updated.<br />In CamelCase.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#types-kinds |  |  |
| `apiVersion` _string_ | APIVersion defines the versioned schema of this representation of an object.<br />Servers should convert recognized schemas to the latest internal value, and<br />may reject unrecognized values.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#resources |  |  |
| `metadata` _[ObjectMeta](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#objectmeta-v1-meta)_ | Refer to Kubernetes API documentation for fields of `metadata`. |  |  |
| `spec` _[AgentSpec](#agentspec)_ |  |  | **Required** <br /> |
| `status` _[AgentStatus](#agentstatus)_ |  |  |  |

#### AgentSpec

AgentSpec pairs portable behavior with a platform-managed runtime. References
are local to the Agent's namespace, including references nested in inline
template specs.

_Appears in:_
- [Agent](#agent)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `workspace` _[WorkspaceSpec](#workspacespec)_ | Workspace selects the initial repository captured during preparation.<br />Omit it to start with an empty workspace. |  |  |
| `template` _[AgentTemplateSource](#agenttemplatesource)_ | Template selects the portable behavior this Agent exposes. |  | ExactlyOneOf: [inline ref] <br />**Required** <br /> |
| `harnessRef` _[LocalObjectReference](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#localobjectreference-v1-core)_ | HarnessRef selects the platform-managed runtime configuration that executes<br />the behavior. It is immutable: an existing Session can only be upgraded to<br />a revision that runs on the Harness its conversation was written under. |  | **Required** <br /> |
| `egressPolicyRefs` _[EgressPolicyReference](#egresspolicyreference) array_ | EgressPolicyRefs grants additional access to the whole runtime, including<br />shared subagents. Policies resolve in this Agent's namespace. Integration<br />access inferred from models and tools is always included. Changes update<br />existing Sessions without a new invocation or runtime restart. Names are<br />unique across kinds. |  | MaxItems: 16 <br /> |

#### AgentStatus

AgentStatus reports compilation and preparation of an Agent.

_Appears in:_
- [Agent](#agent)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `observedGeneration` _integer_ |  |  |  |
| `desiredRevision` _string_ |  |  | MinLength: 1 <br /> |
| `latestSuccessfulRevision` _string_ |  |  | MinLength: 1 <br /> |
| `workloadImage` _string_ | WorkloadImage is the digest-pinned image selected for the desired revision.<br />Existing Sessions may still use an older revision and image. |  | Pattern: `^[^[:space:]@]+@sha256:[a-f0-9]\{64\}$` <br /> |
| `warnings` _string array_ | Warnings reports non-blocking compatibility decisions made while compiling<br />this Agent. |  | MaxItems: 100 <br /> |
| `conditions` _[Condition](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#condition-v1-meta) array_ | Conditions report runtime readiness and independent egress grant admission.<br />EgressPoliciesApplied is False for EgressPolicyNotFound, InvalidEgressPolicy,<br />InvalidKind, or EgressGrantConflict; Applied means all grants are admitted.<br />Grant issues do not affect Ready. |  | MaxItems: 5 <br /> |

#### AgentTemplate

AgentTemplate defines portable agent behavior.

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `apiVersion` _string_ | `api.kagent.dev/v1alpha3` | | |
| `kind` _string_ | `AgentTemplate` | | |
| `kind` _string_ | Kind is a string value representing the REST resource this object represents.<br />Servers may infer this from the endpoint the client submits requests to.<br />Cannot be updated.<br />In CamelCase.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#types-kinds |  |  |
| `apiVersion` _string_ | APIVersion defines the versioned schema of this representation of an object.<br />Servers should convert recognized schemas to the latest internal value, and<br />may reject unrecognized values.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#resources |  |  |
| `metadata` _[ObjectMeta](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#objectmeta-v1-meta)_ | Refer to Kubernetes API documentation for fields of `metadata`. |  |  |
| `spec` _[AgentTemplateSpec](#agenttemplatespec)_ |  |  | AtMostOneOf: [outputSchema outputSchemaFrom] <br />**Required** <br /> |

#### AgentTemplatePromptSource

AgentTemplatePromptSource makes a same-namespace ConfigMap available to a prompt template.

_Appears in:_
- [AgentTemplatePromptTemplateSpec](#agenttemplateprompttemplatespec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `name` _string_ |  |  | MinLength: 1 <br />**Required** <br /> |
| `alias` _string_ | Alias is the name used by include. The ConfigMap name is used when omitted. |  | MinLength: 1 <br /> |

#### AgentTemplatePromptTemplateSpec

AgentTemplatePromptTemplateSpec enables Go template rendering and ConfigMap includes.

_Appears in:_
- [AgentTemplateSpec](#agenttemplatespec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `dataSources` _[AgentTemplatePromptSource](#agenttemplatepromptsource) array_ | DataSources are same-namespace ConfigMaps available to include("source/key"). |  | MaxItems: 20 <br /> |

#### AgentTemplateSkill

AgentTemplateSkill identifies one standalone skill and its immutable source.

_Appears in:_
- [AgentTemplateSpec](#agenttemplatespec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `name` _string_ |  |  | MinLength: 1 <br />**Required** <br /> |
| `source` _[ArtifactSource](#artifactsource)_ |  |  | ExactlyOneOf: [oci git bucket] <br />**Required** <br /> |

#### AgentTemplateSource

AgentTemplateSource selects portable behavior inline or by local reference.

_Validation:_
- ExactlyOneOf: [inline ref]

_Appears in:_
- [AgentSpec](#agentspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `inline` _[AgentTemplateSpec](#agenttemplatespec)_ | Inline defines the Agent's portable behavior directly. It cannot be set<br />together with Ref. |  | AtMostOneOf: [outputSchema outputSchemaFrom] <br /> |
| `ref` _[LocalObjectReference](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#localobjectreference-v1-core)_ | Ref names an AgentTemplate in the Agent's namespace. It cannot be set<br />together with Inline. |  |  |

#### AgentTemplateSpec

AgentTemplateSpec defines portable agent behavior.

_Validation:_
- AtMostOneOf: [outputSchema outputSchemaFrom]

_Appears in:_
- [AgentTemplate](#agenttemplate)
- [AgentTemplateSource](#agenttemplatesource)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `modelConfig` _[ModelConfigReference](#modelconfigreference)_ | ModelConfig is required by managed harnesses and optional for BYO harnesses. |  |  |
| `description` _string_ |  |  |  |
| `systemPrompt` _string_ |  |  |  |
| `systemPromptFrom` _[ConfigMapKeyReference](#configmapkeyreference)_ | SystemPromptFrom references prompt text in a same-namespace ConfigMap. |  |  |
| `outputSchema` _[JSON](https://pkg.go.dev/k8s.io/apiextensions-api/pkg/apis/apiextensions/v1#JSON)_ | OutputSchema constrains successful terminal output when this template is<br />compiled as the root agent. |  | Type: object <br /> |
| `outputSchemaFrom` _[ConfigMapKeyReference](#configmapkeyreference)_ | OutputSchemaFrom references a JSON Schema stored as JSON in a<br />same-namespace ConfigMap key. |  |  |
| `outputSchemaStrict` _boolean_ | OutputSchemaStrict tells OpenAI, Azure OpenAI, and Foundry (openai format)<br />to limit generation to the output schema. kagent then checks the schema<br />against OpenAI's strict mode rules on every provider. |  |  |
| `promptTemplate` _[AgentTemplatePromptTemplateSpec](#agenttemplateprompttemplatespec)_ |  |  |  |
| `tools` _[ToolBinding](#toolbinding) array_ |  |  | ExactlyOneOf: [mcp subAgent] <br />MaxItems: 50 <br /> |
| `skills` _[AgentTemplateSkill](#agenttemplateskill) array_ |  |  | MaxItems: 50 <br /> |
| `plugins` _[PluginBundle](#pluginbundle) array_ |  |  | MaxItems: 20 <br /> |

#### AllowedNamespaces

AllowedNamespaces defines which namespaces are allowed to reference this resource.
This mechanism provides a bidirectional handshake for cross-namespace references,
following the pattern used by Gateway API for cross-namespace route attachments.

By default (when not specified), only references from the same namespace are allowed.

_Appears in:_
- [DiscoveredModelConfigTemplate](#discoveredmodelconfigtemplate)
- [ModelConfigSpec](#modelconfigspec)
- [RemoteMCPServerSpec](#remotemcpserverspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `from` _[FromNamespaces](#fromnamespaces)_ | From indicates where references to this resource can originate.<br />Possible values are:<br />* All: References from all namespaces are allowed.<br />* Same: Only references from the same namespace are allowed (default).<br />* Selector: References from namespaces matching the selector are allowed. | Same | Enum: [All Same Selector] <br /> |
| `selector` _[LabelSelector](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#labelselector-v1-meta)_ | Selector is a label selector for namespaces that are allowed to reference this resource.<br />Only used when From is set to "Selector". |  |  |

#### AnthropicConfig

AnthropicConfig contains Anthropic-specific configuration options

_Appears in:_
- [ModelConfigSpec](#modelconfigspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `baseUrl` _string_ | Base URL for the Anthropic API (overrides default) |  |  |
| `maxTokens` _integer_ | Maximum tokens to generate |  |  |
| `temperature` _string_ | Temperature for sampling |  |  |
| `topP` _string_ | Top-p sampling parameter |  |  |
| `topK` _integer_ | Top-k sampling parameter |  |  |
| `promptCaching` _boolean_ | PromptCaching enables Anthropic prompt caching by marking the reusable<br />prefix of every Messages API request with `cache_control` breakpoints:<br />the last tool definition, the last system prompt block and the last<br />content block of the most recent conversation turn. Anthropic caches the<br />prefix up to each breakpoint and bills a cache hit at a fraction of the<br />normal input price on later requests within the TTL. Because the<br />conversation breakpoint moves with every turn, each call of an agent<br />loop reads the whole previous history from the cache and writes only<br />the new turn.<br />Recommended for tool-using agents that make many model calls per task<br />with a stable system prompt and tool set — without it the full history<br />is billed as fresh input on every call. Cache writes are billed at a<br />premium over normal input, so a prefix has to be read at least once to<br />pay off, and each model has a minimum cacheable prefix (1024–4096<br />tokens depending on the model) below which the markers are silently<br />ignored.<br />See https://platform.claude.com/docs/en/build-with-claude/prompt-caching<br />for the current list of supported models, minimum prefix sizes and<br />pricing. | false |  |
| `cacheTTL` _string_ | CacheTTL controls how long Anthropic retains a cached prefix when<br />PromptCaching is enabled. Only meaningful when PromptCaching is true.<br />  - "5m" (default): the standard 5-minute cache. Each cache hit refreshes<br />    the window, so an agent loop whose calls are less than 5 minutes<br />    apart keeps its prefix cached for the whole task.<br />  - "1h": the extended 1-hour cache, useful for tasks whose model calls<br />    are spaced more than 5 minutes apart.<br />NOTE: "1h" is NOT strictly better than "5m". 1-hour cache writes are<br />billed at a higher per-token rate than 5-minute writes. Only choose<br />"1h" when calls are spaced far enough apart that a 5-minute cache would<br />expire between them; otherwise the higher write cost is wasted. See the<br />Anthropic prompt-caching docs above. | 5m | Enum: [5m 1h] <br /> |

#### AnthropicVertexAIConfig

_Appears in:_
- [ModelConfigSpec](#modelconfigspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `projectID` _string_ | The project ID |  | **Required** <br /> |
| `location` _string_ | The project location |  | **Required** <br /> |
| `temperature` _string_ | Temperature |  |  |
| `topP` _string_ | Top-p sampling parameter |  |  |
| `topK` _string_ | Top-k sampling parameter |  |  |
| `stopSequences` _string array_ | Stop sequences |  |  |
| `maxTokens` _integer_ | Maximum tokens to generate |  |  |

#### ArtifactSource

ArtifactSource selects exactly one immutable artifact.

_Validation:_
- ExactlyOneOf: [oci git bucket]

_Appears in:_
- [AgentTemplateSkill](#agenttemplateskill)
- [PluginBundle](#pluginbundle)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `oci` _string_ | OCI is a digest-pinned image reference. |  | Pattern: `^[^[:space:]@]+@sha256:[0-9a-f]\{64\}$` <br /> |
| `git` _[GitArtifact](#gitartifact)_ |  |  |  |
| `bucket` _[BucketArtifact](#bucketartifact)_ |  |  |  |
| `path` _string_ | Path selects a directory within the immutable artifact. |  | MaxLength: 1024 <br /> |

#### AzureOpenAIConfig

AzureOpenAIConfig contains Azure OpenAI-specific configuration options

_Appears in:_
- [ModelConfigSpec](#modelconfigspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `azureEndpoint` _string_ | Endpoint for the Azure OpenAI API |  | **Required** <br /> |
| `apiVersion` _string_ | API version for the Azure OpenAI API. Required unless apiFormat is responses. |  |  |
| `azureDeployment` _string_ | Deployment name for the Azure OpenAI API |  |  |
| `temperature` _string_ | Temperature for sampling |  |  |
| `maxTokens` _integer_ | Maximum tokens to generate |  | Minimum: 1 <br /> |
| `topP` _string_ | Top-p sampling parameter |  |  |
| `apiFormat` _[OpenAIAPIFormat](#openaiapiformat)_ | APIFormat selects chatCompletions (default, the dated deployments path) or<br />responses (the /openai/v1 surface, which needs no apiVersion and reads files by link). | chatCompletions | Enum: [chatCompletions responses] <br /> |

#### BYOHarness

BYOHarness selects an image that implements kagent's private A2A contract.

_Appears in:_
- [HarnessSpec](#harnessspec)

#### BaseVertexAIConfig

_Appears in:_
- [AnthropicVertexAIConfig](#anthropicvertexaiconfig)
- [GeminiVertexAIConfig](#geminivertexaiconfig)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `projectID` _string_ | The project ID |  | **Required** <br /> |
| `location` _string_ | The project location |  | **Required** <br /> |
| `temperature` _string_ | Temperature |  |  |
| `topP` _string_ | Top-p sampling parameter |  |  |
| `topK` _string_ | Top-k sampling parameter |  |  |
| `stopSequences` _string array_ | Stop sequences |  |  |

#### BedrockConfig

BedrockConfig contains AWS Bedrock-specific configuration options.

_Appears in:_
- [ModelConfigSpec](#modelconfigspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `region` _string_ | AWS region where the Bedrock model is available (e.g., us-east-1, us-west-2) |  | **Required** <br /> |
| `additionalModelRequestFields` _[JSON](https://pkg.go.dev/k8s.io/apiextensions-api/pkg/apis/apiextensions/v1#JSON)_ | AdditionalModelRequestFields passes model-specific parameters to Bedrock's<br />additionalModelRequestFields in the Converse API. Use this for provider-specific<br />options that are not part of the standard InferenceConfiguration block, such as<br />Claude extended thinking or top_k. Values are forwarded as-is to the API.<br />Example: \{"top_k": 5, "thinking": \{"type": "enabled", "budget_tokens": 16000\}\} |  | Type: object <br /> |
| `promptCaching` _boolean_ | PromptCaching enables Bedrock prompt caching by appending a CachePoint<br />block at the end of the Converse request's `system` content array and<br />the end of the `toolConfig.tools` array. Bedrock will cache the prefix up to and<br />including those cache points across requests in the same region for<br />roughly 5 minutes after first use, billing the cached portion at a<br />reduced rate on cache hits.<br />Recommended for tool-using agents that make many Converse calls per<br />task with a stable system prompt and tool set — the per-call input<br />token count can drop by 70-90% on hit. Has no effect on models that<br />don't support caching; the marker is ignored by Bedrock for those.<br />See https://docs.aws.amazon.com/bedrock/latest/userguide/prompt-caching.html<br />for the current list of supported models and minimum prefix sizes. | false |  |
| `cacheTTL` _string_ | CacheTTL controls how long Bedrock retains a cached prefix when<br />PromptCaching is enabled. Only meaningful when PromptCaching is true.<br />  - "5m" (default): Bedrock's standard 5-minute sliding cache. Each cache<br />    hit refreshes the window. Supported by all prompt-caching models.<br />  - "1h": extended-TTL caching, useful for tasks whose Converse calls are<br />    spaced more than 5 minutes apart.<br />NOTE: "1h" is NOT strictly better than "5m". Extended-TTL cache writes are<br />billed at a higher per-token rate than 5-minute writes, and 1h is supported<br />on a narrower set of models. Only choose "1h" when calls are spaced far<br />enough apart that a 5-minute cache would expire between them; otherwise the<br />higher write cost is wasted. See the AWS prompt-caching docs above. | 5m | Enum: [5m 1h] <br /> |
| `guardrail` _[BedrockGuardrailConfig](#bedrockguardrailconfig)_ |  |  |  |
| `readTimeout` _integer_ | ReadTimeout is the Bedrock HTTP client read timeout in seconds, applied by<br />both the Python and Go ADK runtimes. Raise this for agents that make long<br />Converse calls (large tool-augmented turns, extended reasoning). On the<br />Python ADK it overrides botocore's ~60s read timeout, which otherwise<br />aborts long completions with a ReadTimeoutError; on the Go ADK it bounds<br />the whole Converse request (default 30m). When unset, each runtime's<br />default is used. |  | Minimum: 1 <br /> |
| `connectTimeout` _integer_ | ConnectTimeout is the Bedrock HTTP client connection-establishment timeout<br />in seconds, applied by both the Python and Go ADK runtimes. It bounds<br />connection setup only, not the response read. When unset, each runtime's<br />default is used (Python ADK: botocore; Go ADK: net dialer). |  | Minimum: 1 <br /> |

#### BedrockGuardrailConfig

_Appears in:_
- [BedrockConfig](#bedrockconfig)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `identifier` _string_ | Identifier is the guardrail ID or full ARN. AWS accepts either a bare<br />guardrail ID or an arn:aws:bedrock:...:guardrail/... ARN, so the value is<br />only length-bounded here (AWS caps guardrailIdentifier at 2048 chars). |  | MaxLength: 2048 <br />MinLength: 1 <br />**Required** <br /> |
| `version` _string_ | Version is the guardrail version: a numeric version (e.g. "1") or "DRAFT". |  | MaxLength: 8 <br />MinLength: 1 <br />**Required** <br /> |
| `trace` _string_ |  | disabled | Enum: [disabled enabled enabled_full] <br /> |

#### BucketArtifact

BucketArtifact selects the supported object-store provider.

_Appears in:_
- [ArtifactSource](#artifactsource)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `s3` _[S3Object](#s3object)_ |  |  | **Required** <br /> |

#### ClaudeHarness

ClaudeHarness selects the Claude runtime adapter.

_Appears in:_
- [HarnessSpec](#harnessspec)

#### CodexHarness

CodexHarness selects the Codex runtime adapter.

_Appears in:_
- [HarnessSpec](#harnessspec)

#### ConfigMapKeyReference

ConfigMapKeyReference identifies a key in a same-namespace ConfigMap.

_Appears in:_
- [AgentTemplateSpec](#agenttemplatespec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `name` _string_ |  |  | MinLength: 1 <br />**Required** <br /> |
| `key` _string_ |  |  | MinLength: 1 <br />**Required** <br /> |

#### DiscoveredModelConfigTemplate

DiscoveredModelConfigTemplate supplies shared settings for discovered ModelConfigs.

_Appears in:_
- [ModelProviderConfigSpec](#modelproviderconfigspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `auth` _[ModelInvocationAuth](#modelinvocationauth)_ | Auth configures invocation credentials. Omit to add no explicit credentials.<br />Discovery credentials are not inherited. |  | AtMostOneOf: [actorJwt secretRef tokenPassthrough] <br /> |
| `allowedNamespaces` _[AllowedNamespaces](#allowednamespaces)_ | AllowedNamespaces controls which namespaces may reference discovered models<br />and their invocation credentials. Omitted policy permits only the same namespace. |  |  |

#### EgressCredentialProvider

EgressCredentialProvider names one credential of an external credential provider.
The gateway asks the provider for &lt;name&gt;/&lt;resource namespace&gt;/&lt;path&gt;, where the
namespace is that of the resource naming the provider, and
passes the executing Actor's identity, which the provider must authorize.

_Appears in:_
- [EgressRule](#egressrule)
- [GitWorkspaceSource](#gitworkspacesource)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `name` _string_ | Name is the provider's name as registered with the egress gateway, a<br />lowercase DNS name. k8s.io and kagent.dev names are reserved. |  | MaxLength: 253 <br />Pattern: `^[a-z0-9]([-a-z0-9]\{0,61\}[a-z0-9])?(\.[a-z0-9]([-a-z0-9]\{0,61\}[a-z0-9])?)*$` <br />**Required** <br /> |
| `path` _string_ | Path identifies the credential within the provider, as one or more<br />segments separated by "/". The provider defines its meaning. The<br />namespace of the resource naming the provider always precedes it and<br />cannot be overridden. |  | MaxLength: 512 <br />Pattern: `^[A-Za-z0-9][A-Za-z0-9._-]*(/[A-Za-z0-9][A-Za-z0-9._-]*)*$` <br />**Required** <br /> |

#### EgressDestination

EgressDestination grants access to one HTTP(S) origin, including all its paths.

_Appears in:_
- [EgressPolicySpec](#egresspolicyspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `origin` _string_ | Origin is a scheme, DNS hostname, and optional port. A wildcard replaces<br />exactly one leftmost DNS label, for example https://*.example.com. |  | MaxLength: 270 <br />Pattern: `^https?://(\*\.([a-z0-9]([-a-z0-9]\{0,61\}[a-z0-9])?\.)+\|([a-z0-9]([-a-z0-9]\{0,61\}[a-z0-9])?\.)*)[a-z]([-a-z0-9]\{0,61\}[a-z0-9])?(:([1-9][0-9]\{0,3\}\|[1-5][0-9]\{4\}\|6[0-4][0-9]\{3\}\|65[0-4][0-9]\{2\}\|655[0-2][0-9]\|6553[0-5]))?$` <br />**Required** <br /> |
| `authentication` _[EgressRule](#egressrule)_ | Authentication is a single rule.<br />Deprecated: use Rules. Authentication is mutually exclusive with Rules. |  | ExactlyOneOf: [secretKeyRef actorJwt credentialProvider] <br /> |
| `rules` _[EgressRule](#egressrule) array_ | Rules inject credentials at the gateway. Each rule applies to every<br />request to the origin and replaces one placeholder header that the request<br />must send; credential values are never supplied to the runtime. Header<br />names must be unique, ignoring case. |  | ExactlyOneOf: [secretKeyRef actorJwt credentialProvider] <br />MaxItems: 16 <br />MinItems: 1 <br /> |

#### EgressPolicy

EgressPolicy is a reusable grant of additional network access. Workloads in its
namespace select it explicitly; changes update their existing runtime Actors.

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `apiVersion` _string_ | `api.kagent.dev/v1alpha3` | | |
| `kind` _string_ | `EgressPolicy` | | |
| `kind` _string_ | Kind is a string value representing the REST resource this object represents.<br />Servers may infer this from the endpoint the client submits requests to.<br />Cannot be updated.<br />In CamelCase.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#types-kinds |  |  |
| `apiVersion` _string_ | APIVersion defines the versioned schema of this representation of an object.<br />Servers should convert recognized schemas to the latest internal value, and<br />may reject unrecognized values.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#resources |  |  |
| `metadata` _[ObjectMeta](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#objectmeta-v1-meta)_ | Refer to Kubernetes API documentation for fields of `metadata`. |  |  |
| `spec` _[EgressPolicySpec](#egresspolicyspec)_ |  |  | **Required** <br /> |

#### EgressPolicyReference

EgressPolicyReference identifies an egress policy in the owner's namespace.

_Appears in:_
- [AgentSpec](#agentspec)
- [SandboxTemplateSpec](#sandboxtemplatespec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `group` _string_ | Group is the referenced API group. It defaults to api.kagent.dev. |  | MaxLength: 253 <br />Pattern: `^[a-z0-9]([-a-z0-9]*[a-z0-9])?(\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*$` <br /> |
| `kind` _string_ | Kind is the referenced kind. It defaults to EgressPolicy. |  | MaxLength: 63 <br />MinLength: 1 <br />Pattern: `^[a-zA-Z]([-a-zA-Z0-9]*[a-zA-Z0-9])?$` <br /> |
| `name` _string_ | Name is the referenced policy's name. |  | MaxLength: 253 <br />MinLength: 1 <br />Pattern: `^[a-z0-9]([-a-z0-9]*[a-z0-9])?(\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*$` <br />**Required** <br /> |

#### EgressPolicySpec

EgressPolicySpec grants additional HTTP(S) access to workloads in its namespace.

_Appears in:_
- [EgressPolicy](#egresspolicy)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `destinations` _[EgressDestination](#egressdestination) array_ | Destinations are additional origins the workload may reach. |  | MaxItems: 64 <br />MinItems: 1 <br />**Required** <br /> |

#### EgressRule

EgressRule replaces one request header with a prefix and credential on every
request to the destination's origin.

_Validation:_
- ExactlyOneOf: [secretKeyRef actorJwt credentialProvider]

_Appears in:_
- [EgressDestination](#egressdestination)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `header` _string_ | Header is the request header carrying the credential, for example<br />Authorization or X-API-Key. |  | MaxLength: 256 <br />Pattern: `^[!#$%&'*+.^_\|~0-9A-Za-z-]+$` <br />**Required** <br /> |
| `prefix` _string_ | Prefix is prepended verbatim to the credential value, for example "Bearer ".<br />Include any separating space. Omitted or empty means no prefix. |  | MaxLength: 256 <br />Pattern: `^[^\x00-\x08\x0a-\x1f\x7f]*$` <br /> |
| `secretKeyRef` _[SecretKeySelector](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#secretkeyselector-v1-core)_ | SecretKeyRef selects a required key in the EgressPolicy's namespace. |  |  |
| `actorJwt` _[ActorJWT](#actorjwt)_ | ActorJWT authenticates as the executing Actor. The gateway mints and injects the token. |  |  |
| `credentialProvider` _[EgressCredentialProvider](#egresscredentialprovider)_ | CredentialProvider selects a credential served by an external credential<br />provider registered with the egress gateway. Kagent does not check that the<br />provider or the credential exists. |  |  |

#### FoundryAPIFormat

_Underlying type:_ _string_

FoundryAPIFormat selects the Foundry API format for a Foundry ModelConfig.

_Appears in:_
- [FoundryConfig](#foundryconfig)

| Field | Description |
| --- | --- |
| `OpenAI` |  |
| `Anthropic` |  |

#### FoundryConfig

FoundryConfig contains Azure AI Foundry-specific configuration options.

Authentication is implicit and mirrors the other cloud providers: if
spec.apiKeySecret is set the API key is used; if it is absent, the Foundry
runtime falls back to DefaultAzureCredential (which resolves to Azure
Workload Identity in-cluster, or the az CLI in local development). There is
no auth-type selector.

_Appears in:_
- [ModelConfigSpec](#modelconfigspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `endpoint` _string_ | Endpoint is the Foundry or Azure AI Services account endpoint<br />(e.g., https://my-account.cognitiveservices.azure.com/).<br />Mutually exclusive with EndpointFrom. |  |  |
| `endpointFrom` _[ConfigMapKeySelector](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#configmapkeyselector-v1-core)_ | EndpointFrom resolves the Foundry endpoint from a ConfigMap key, such as<br />one written by Azure Service Operator. Mutually exclusive with Endpoint.<br />The selector's optional flag only controls how a missing key is handled: when<br />set to true, the missing key is ignored while reading the ConfigMap, but a<br />Foundry endpoint must always be supplied, so an unresolved endpointFrom still<br />leaves the model unusable and the agent fails to start. |  |  |
| `deployment` _string_ | Deployment is the Foundry model deployment name. |  | **Required** <br /> |
| `apiVersion` _string_ | APIVersion is the Foundry OpenAI-compatible data-plane API version.<br />Ignored when APIFormat is Anthropic (the Messages surface is versioned via<br />the anthropic-version header instead). | 2024-10-21 |  |
| `apiFormat` _[FoundryAPIFormat](#foundryapiformat)_ | APIFormat selects the Foundry API format: "OpenAI" (default, chat<br />completions) or "Anthropic" (Claude models served over the Anthropic<br />Messages API). | OpenAI | Enum: [OpenAI Anthropic] <br /> |

#### FromNamespaces

_Underlying type:_ _string_

FromNamespaces specifies namespace from which references to this resource are allowed.
This follows the same pattern as Gateway API's cross-namespace route attachment.
See: https://gateway-api.sigs.k8s.io/guides/multiple-ns/#cross-namespace-route-attachment

_Validation:_
- Enum: [All Same Selector]

_Appears in:_
- [AllowedNamespaces](#allowednamespaces)

| Field | Description |
| --- | --- |
| `All` | NamespacesFromAll allows references from all namespaces.<br /> |
| `Same` | NamespacesFromSame only allows references from the same namespace as the target resource (default).<br /> |
| `Selector` | NamespacesFromSelector allows references from namespaces matching the selector.<br /> |

#### GeminiConfig

GeminiConfig contains Gemini (AI Studio, API-key) specific configuration options

_Appears in:_
- [ModelConfigSpec](#modelconfigspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `baseUrl` _string_ | BaseURL is the complete API prefix for a custom Gemini endpoint, including<br />any required version (for example, https://gateway.example.com/team/v1).<br />The client appends /models/\{model\}:generateContent or its streaming equivalent.<br />Authentication for custom endpoints uses apiKeySecret or actorJwt, when configured. |  | MinLength: 1 <br />Pattern: `^https?://[^/?#@ ]+(/[^?# ]*)?$` <br /> |
| `maxOutputTokens` _integer_ | Maximum output tokens to generate for a single response |  | Minimum: 1 <br /> |

#### GeminiVertexAIConfig

GeminiVertexAIConfig contains Gemini Vertex AI-specific configuration options

_Appears in:_
- [ModelConfigSpec](#modelconfigspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `projectID` _string_ | The project ID |  | **Required** <br /> |
| `location` _string_ | The project location |  | **Required** <br /> |
| `temperature` _string_ | Temperature |  |  |
| `topP` _string_ | Top-p sampling parameter |  |  |
| `topK` _string_ | Top-k sampling parameter |  |  |
| `stopSequences` _string array_ | Stop sequences |  |  |
| `maxOutputTokens` _integer_ | Maximum output tokens |  | Minimum: 1 <br /> |
| `candidateCount` _integer_ | Candidate count |  |  |
| `responseMimeType` _string_ | Response mime type |  |  |

#### GitArtifact

GitArtifact identifies immutable content at a full Git commit ID.

_Appears in:_
- [ArtifactSource](#artifactsource)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `url` _string_ |  |  | MinLength: 1 <br />Pattern: `^https?://[^[:space:]]+$` <br />**Required** <br /> |
| `commit` _string_ |  |  | Pattern: `^([0-9a-fA-F]\{40\}\|[0-9a-fA-F]\{64\})$` <br />**Required** <br /> |

#### GitWorkspaceSource

GitWorkspaceSource prepares one repository. New instances reuse the prepared
commit; resumes and forks preserve their saved files without fetching again.

_Validation:_
- AtMostOneOf: [credentialRef credentialProvider]

_Appears in:_
- [WorkspaceSpec](#workspacespec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `url` _string_ | URL is an HTTPS repository URL without embedded credentials or a query. |  | MaxLength: 2048 <br />Pattern: `^https://[^[:space:]@?#]+$` <br />**Required** <br /> |
| `ref` _string_ | Ref selects a full commit SHA (recommended), branch, or tag.<br />Branches and tags are resolved during preparation; moving them does not<br />update the prepared workspace automatically. Use a SHA for reproducibility. |  | MaxLength: 256 <br />MinLength: 1 <br />Pattern: `^[A-Za-z0-9][A-Za-z0-9._/-]*$` <br />**Required** <br /> |
| `credentialRef` _[SecretKeySelector](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#secretkeyselector-v1-core)_ | CredentialRef selects a same-namespace Secret key containing the complete<br />Git HTTPS Authorization value. Only golden preparation receives this grant. |  |  |
| `credentialProvider` _[EgressCredentialProvider](#egresscredentialprovider)_ | CredentialProvider selects a credential of an external credential provider<br />that returns the complete Git HTTPS Authorization value. The provider<br />must be registered with the egress gateway. Only golden preparation receives this grant. |  |  |

#### Harness

Harness defines a reusable agent runtime and infrastructure policy.

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `apiVersion` _string_ | `api.kagent.dev/v1alpha3` | | |
| `kind` _string_ | `Harness` | | |
| `kind` _string_ | Kind is a string value representing the REST resource this object represents.<br />Servers may infer this from the endpoint the client submits requests to.<br />Cannot be updated.<br />In CamelCase.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#types-kinds |  |  |
| `apiVersion` _string_ | APIVersion defines the versioned schema of this representation of an object.<br />Servers should convert recognized schemas to the latest internal value, and<br />may reject unrecognized values.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#resources |  |  |
| `metadata` _[ObjectMeta](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#objectmeta-v1-meta)_ | Refer to Kubernetes API documentation for fields of `metadata`. |  |  |
| `spec` _[HarnessSpec](#harnessspec)_ |  |  | ExactlyOneOf: [kagent codex claude byo] <br />**Required** <br /> |

#### HarnessCapabilities

HarnessCapabilities adds and drops Linux capabilities, with the fields of a
Kubernetes container's securityContext.capabilities. The lists are our own so
that they can carry the limits Substrate enforces.

_Appears in:_
- [HarnessSecurityContext](#harnesssecuritycontext)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `add` _[Capability](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#capability-v1-core) array_ | Add lists capabilities granted on top of the actor's default set. Only<br />the names Substrate lets a container add are accepted. |  | MaxItems: 64 <br />items:Enum: [AUDIT_WRITE CHOWN DAC_OVERRIDE FOWNER FSETID KILL NET_BIND_SERVICE SETFCAP SETGID SETPCAP SETUID SYS_CHROOT] <br /> |
| `drop` _[Capability](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#capability-v1-core) array_ | Drop lists capabilities removed from the actor's default set, named<br />without the CAP_ prefix. ALL removes the whole set. |  | MaxItems: 64 <br /> |

#### HarnessResources

HarnessResources sets the compute limits of each runtime started from a
Harness. Substrate requires both limits; an omitted limit uses the
controller's runtimeDefaults value.

_Appears in:_
- [HarnessSpec](#harnessspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `cpu` _[Quantity](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#quantity-resource-api)_ | CPU limits the CPU of each runtime. Omitted uses runtimeDefaults.cpu. |  |  |
| `memory` _[Quantity](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#quantity-resource-api)_ | Memory limits the memory of each runtime. Omitted uses<br />runtimeDefaults.memory. |  |  |

#### HarnessSecurityContext

HarnessSecurityContext sets the security options of each actor that runs an
agent on a Harness.

_Appears in:_
- [HarnessSpec](#harnessspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `capabilities` _[HarnessCapabilities](#harnesscapabilities)_ | Capabilities adds and drops Linux capabilities relative to the actor's<br />default set. Drop applies first, so dropping ALL and adding names gives<br />exactly those names.<br />What the runtime's process holds depends on the user its image runs as.<br />A process that runs as root, as a BYO image or a workload image<br />override may, holds the resulting capabilities itself. The built-in<br />runtimes do not run as root, so their process holds none of them: the<br />capabilities bound what a setuid-root program it starts can gain, such<br />as newuidmap for a rootless container engine. The non-root behaviour was<br />verified on the gVisor sandbox class only. |  |  |

#### HarnessSpec

HarnessSpec defines a reusable runtime and its infrastructure policy.

Workload fields that only some adapters support are enforced here, one rule
per adapter constraint, each written as "if adapter, then workload constraint".

The adapter is immutable. Each adapter keeps a conversation in its own format,
so a Session written under one cannot continue under another.

_Validation:_
- ExactlyOneOf: [kagent codex claude byo]

_Appears in:_
- [Harness](#harness)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `kagent` _[KagentHarness](#kagentharness)_ |  |  |  |
| `codex` _[CodexHarness](#codexharness)_ |  |  |  |
| `claude` _[ClaudeHarness](#claudeharness)_ |  |  |  |
| `byo` _[BYOHarness](#byoharness)_ |  |  |  |
| `workload` _[HarnessWorkload](#harnessworkload)_ | Workload overrides the built-in runtime image and its command. BYO requires it. |  |  |
| `env` _[RuntimeEnvVar](#runtimeenvvar) array_ |  |  | MaxItems: 100 <br /> |
| `securityContext` _[HarnessSecurityContext](#harnesssecuritycontext)_ | SecurityContext sets the security options of actors started from this Harness. |  |  |
| `resources` _[HarnessResources](#harnessresources)_ | Resources overrides the controller's runtimeDefaults CPU and memory limits<br />for runtimes started from this Harness. |  |  |
| `substrate` _[RuntimeSubstratePolicy](#runtimesubstratepolicy)_ |  |  | **Required** <br /> |

#### HarnessWorkload

HarnessWorkload identifies the immutable runtime image used by a Harness.

_Appears in:_
- [HarnessSpec](#harnessspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `image` _string_ | Image overrides the release's built-in runtime image. Supported by all<br />harnesses and required by byo. It must be an OCI image reference pinned<br />by sha256 digest. |  | Pattern: `^[^[:space:]@]+@sha256:[a-f0-9]\{64\}$` <br /> |
| `command` _string array_ | Command overrides the image entrypoint. Supported by kagent and byo<br />harnesses and required by byo; claude and codex harnesses reject it. |  | MaxItems: 32 <br />MinItems: 1 <br /> |
| `args` _string array_ | Args overrides the image command arguments. Supported by kagent and byo<br />harnesses; claude and codex harnesses reject it. |  | MaxItems: 64 <br />MinItems: 1 <br /> |

#### KagentHarness

KagentHarness configures the kagent runtime adapter.

_Appears in:_
- [HarnessSpec](#harnessspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `memory` _[KagentHarnessMemory](#kagentharnessmemory)_ | Memory enables long-term memory for agents using this Harness. |  |  |
| `compaction` _[KagentHarnessCompaction](#kagentharnesscompaction)_ | Compaction summarizes older session events so the prompt stays small as<br />a conversation grows. Omitted leaves the history uncompacted. |  | AtLeastOneOf: [compactionInterval tokenThreshold] <br /> |

#### KagentHarnessCompaction

KagentHarnessCompaction selects the compaction strategies and the model that
writes the summaries. The sliding window (compactionInterval, overlapSize)
summarizes each group of completed invocations; tail retention
(tokenThreshold, eventRetentionSize) bounds the prompt by summarizing
everything but the most recent events once the prompt grows past a token
count. At least one strategy must be configured.

_Validation:_
- AtLeastOneOf: [compactionInterval tokenThreshold]

_Appears in:_
- [KagentHarness](#kagentharness)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `compactionInterval` _integer_ | CompactionInterval is the number of new user-initiated invocations that,<br />once fully represented in the session, triggers a sliding-window<br />compaction of those invocations. |  | Minimum: 1 <br /> |
| `overlapSize` _integer_ | OverlapSize is the number of already-compacted invocations pulled back<br />into the next sliding window so consecutive summaries overlap. |  | Minimum: 0 <br /> |
| `tokenThreshold` _integer_ | TokenThreshold is the prompt token count at which tail-retention<br />compaction summarizes the history before the next model call. |  | Minimum: 1 <br /> |
| `eventRetentionSize` _integer_ | EventRetentionSize is the number of most recent events that tail<br />retention keeps uncompacted. |  | Minimum: 1 <br /> |
| `summarizer` _[KagentHarnessSummarizer](#kagentharnesssummarizer)_ | Summarizer selects the model and prompt that write the summaries.<br />Omitted summarizes with the agent's own model and the runtime's default<br />prompt. |  |  |

#### KagentHarnessMemory

KagentHarnessMemory configures kagent's long-term memory service.

_Appears in:_
- [KagentHarness](#kagentharness)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `modelConfigRef` _[ModelConfigReference](#modelconfigreference)_ | ModelConfigRef references the embedding ModelConfig (defaulting to the Harness namespace). |  | **Required** <br /> |
| `ttlDays` _integer_ | TTLDays controls how many days a stored memory entry remains valid. |  | Minimum: 1 <br /> |

#### KagentHarnessSummarizer

KagentHarnessSummarizer configures the model that summarizes compacted events.

_Appears in:_
- [KagentHarnessCompaction](#kagentharnesscompaction)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `modelConfigRef` _[ModelConfigReference](#modelconfigreference)_ | ModelConfigRef references the ModelConfig (defaulting to the Harness namespace) that<br />writes the summaries. Omitted uses the agent's own model. |  |  |
| `promptTemplate` _string_ | PromptTemplate replaces the runtime's default summarization prompt. It<br />must contain \{conversation_history\}, which the runtime replaces with the<br />rendered events. |  | MinLength: 1 <br /> |

#### MCPServerReference

MCPServerReference identifies an MCP server.

_Appears in:_
- [MCPToolBinding](#mcptoolbinding)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `apiGroup` _string_ | APIGroup is not supported.<br />Deprecated: use Group. |  |  |
| `group` _string_ | Group is the referenced API group. It defaults to api.kagent.dev. |  | MaxLength: 253 <br />Pattern: `^[a-z0-9]([-a-z0-9]*[a-z0-9])?(\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*$` <br /> |
| `kind` _string_ | Kind is the referenced kind. It defaults to RemoteMCPServer. | RemoteMCPServer | MaxLength: 63 <br />MinLength: 1 <br />Pattern: `^[a-zA-Z]([-a-zA-Z0-9]*[a-zA-Z0-9])?$` <br /> |
| `name` _string_ | Name is the referenced server's name. |  | MaxLength: 253 <br />MinLength: 1 <br />**Required** <br /> |
| `namespace` _string_ | Namespace is the referenced server's namespace. Empty means the owner's namespace. |  | MaxLength: 63 <br /> |

#### MCPTool

_Appears in:_
- [RemoteMCPServerStatus](#remotemcpserverstatus)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `name` _string_ |  |  | **Required** <br /> |
| `description` _string_ |  |  | **Required** <br /> |

#### MCPToolBinding

MCPToolBinding binds tools from an authorized MCP server.

_Appears in:_
- [ToolBinding](#toolbinding)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `server` _[MCPServerReference](#mcpserverreference)_ | Server is the MCP server that provides the tools. |  | **Required** <br /> |
| `tools` _string array_ | Tools optionally limits which server tools are exposed. An omitted or empty<br />list exposes every tool. Harnesses that cannot enforce a partial selection<br />may expose the whole server and report a warning. |  | MaxItems: 50 <br />items:MinLength: 1 <br /> |
| `requireApproval` _boolean_ | RequireApproval pauses before each invocation of a tool exposed by this<br />binding. It applies to the selected tools, or to every server tool when<br />Tools is omitted or empty. |  |  |

#### MistralConfig

MistralConfig contains Mistral-specific configuration options.
Mistral exposes an OpenAI-compatible wire protocol; the runtime posts to
{baseURL}/chat/completions with a Bearer token from MISTRAL_API_KEY.

_Appears in:_
- [ModelConfigSpec](#modelconfigspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `baseUrl` _string_ | Base URL for the Mistral API (overrides default https://api.mistral.ai/v1) |  |  |
| `temperature` _string_ | Temperature for sampling |  |  |
| `topP` _string_ | Top-p sampling parameter |  |  |
| `maxTokens` _integer_ | Maximum tokens to generate |  | Minimum: 1 <br /> |
| `timeout` _integer_ | Timeout in seconds for the underlying HTTP client |  | Minimum: 1 <br /> |

#### ModelConfig

ModelConfig is the Schema for the modelconfigs API.

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `apiVersion` _string_ | `api.kagent.dev/v1alpha3` | | |
| `kind` _string_ | `ModelConfig` | | |
| `kind` _string_ | Kind is a string value representing the REST resource this object represents.<br />Servers may infer this from the endpoint the client submits requests to.<br />Cannot be updated.<br />In CamelCase.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#types-kinds |  |  |
| `apiVersion` _string_ | APIVersion defines the versioned schema of this representation of an object.<br />Servers should convert recognized schemas to the latest internal value, and<br />may reject unrecognized values.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#resources |  |  |
| `metadata` _[ObjectMeta](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#objectmeta-v1-meta)_ | Refer to Kubernetes API documentation for fields of `metadata`. |  |  |
| `spec` _[ModelConfigSpec](#modelconfigspec)_ |  |  | AtMostOneOf: [actorJwt apiKeySecret tokenPassthrough] <br /> |
| `status` _[ModelConfigStatus](#modelconfigstatus)_ |  |  |  |

#### ModelConfigReference

ModelConfigReference identifies a model.

_Appears in:_
- [AgentTemplateSpec](#agenttemplatespec)
- [KagentHarnessMemory](#kagentharnessmemory)
- [KagentHarnessSummarizer](#kagentharnesssummarizer)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `group` _string_ | Group is the referenced API group. It defaults to api.kagent.dev. |  | MaxLength: 253 <br />Pattern: `^[a-z0-9]([-a-z0-9]*[a-z0-9])?(\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*$` <br /> |
| `kind` _string_ | Kind is the referenced kind. It defaults to ModelConfig. |  | MaxLength: 63 <br />MinLength: 1 <br />Pattern: `^[a-zA-Z]([-a-zA-Z0-9]*[a-zA-Z0-9])?$` <br /> |
| `name` _string_ | Name is the referenced model's name. |  | MaxLength: 253 <br />MinLength: 1 <br />Pattern: `^[a-z0-9]([-a-z0-9]*[a-z0-9])?(\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*$` <br />**Required** <br /> |
| `namespace` _string_ | Namespace is the referenced model's namespace. Empty means the owner's namespace. |  | MaxLength: 63 <br />Pattern: `^$\|^[a-z0-9]([-a-z0-9]*[a-z0-9])?$` <br /> |

#### ModelConfigSpec

ModelConfigSpec defines the desired state of ModelConfig.

_Validation:_
- AtMostOneOf: [actorJwt apiKeySecret tokenPassthrough]

_Appears in:_
- [ModelConfig](#modelconfig)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `actorJwt` _[ActorJWT](#actorjwt)_ | ActorJWT authenticates as the executing Actor through the provider's credential header.<br />Substrate mints and injects the token at the egress gateway. |  |  |
| `model` _string_ |  |  | **Required** <br /> |
| `allowedNamespaces` _[AllowedNamespaces](#allowednamespaces)_ | AllowedNamespaces controls which namespaces may use this model and its credentials.<br />Omitted policy permits only references from the same namespace. |  |  |
| `stream` _boolean_ | Stream controls LLM response streaming for the kagent harness. Set to false<br />for model endpoints that do not support streaming. Defaults to true. | true |  |
| `apiKeySecret` _string_ | The name of the secret that contains the API key. Must be a reference to the name of a secret in the same namespace as the referencing ModelConfig.<br />For the SAPAICore provider, the secret must contain two keys: "client_id" and "client_secret"<br />(the OAuth2 client credentials for SAP AI Core). The apiKeySecretKey field is not used for SAPAICore. |  |  |
| `apiKeySecretKey` _string_ | The key in the secret that contains the API key.<br />Not used for the SAPAICore provider (which always reads "client_id" and "client_secret" from the secret). |  |  |
| `tokenPassthrough` _boolean_ | TokenPassthrough enables forwarding the bearer token from incoming A2A requests<br />directly to the LLM provider as the API key. This is useful for organizations<br />with federated identity that want to avoid separate secret management.<br />Mutually exclusive with apiKeySecret. |  |  |
| `defaultHeaders` _object (keys:string, values:string)_ |  |  |  |
| `provider` _[ModelProvider](#modelprovider)_ | The provider of the model | OpenAI | Enum: [Anthropic OpenAI AzureOpenAI Ollama Gemini GeminiVertexAI AnthropicVertexAI Bedrock SAPAICore Foundry Mistral] <br /> |
| `openAI` _[OpenAIConfig](#openaiconfig)_ | OpenAI-specific configuration |  | AtMostOneOf: [maxTokens maxCompletionTokens] <br /> |
| `anthropic` _[AnthropicConfig](#anthropicconfig)_ | Anthropic-specific configuration |  |  |
| `azureOpenAI` _[AzureOpenAIConfig](#azureopenaiconfig)_ | Azure OpenAI-specific configuration |  |  |
| `ollama` _[OllamaConfig](#ollamaconfig)_ | Ollama-specific configuration |  |  |
| `gemini` _[GeminiConfig](#geminiconfig)_ | Gemini-specific configuration |  |  |
| `geminiVertexAI` _[GeminiVertexAIConfig](#geminivertexaiconfig)_ | Gemini Vertex AI-specific configuration |  |  |
| `anthropicVertexAI` _[AnthropicVertexAIConfig](#anthropicvertexaiconfig)_ | Anthropic-specific configuration |  |  |
| `bedrock` _[BedrockConfig](#bedrockconfig)_ | AWS Bedrock-specific configuration |  |  |
| `sapAICore` _[SAPAICoreConfig](#sapaicoreconfig)_ | SAP AI Core-specific configuration |  |  |
| `foundry` _[FoundryConfig](#foundryconfig)_ | Azure AI Foundry-specific configuration |  |  |
| `mistral` _[MistralConfig](#mistralconfig)_ | Mistral-specific configuration |  |  |
| `tls` _[TLSConfig](#tlsconfig)_ | TLS configuration for provider connections.<br />Enables agents to connect to internal LiteLLM gateways or other providers<br />that use self-signed certificates or custom certificate authorities. |  |  |

#### ModelConfigStatus

ModelConfigStatus defines the observed state of ModelConfig.

_Appears in:_
- [ModelConfig](#modelconfig)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `conditions` _[Condition](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#condition-v1-meta) array_ |  |  |  |
| `observedGeneration` _integer_ |  |  |  |
| `secretHash` _string_ | The secret hash stores a hash of any secrets required by the model config (i.e. api key, tls cert) to ensure agents referencing this model config detect changes to these secrets and restart if necessary. |  |  |

#### ModelDiscoveryAuth

ModelDiscoveryAuth supplies a Bearer token for discovery requests.

_Appears in:_
- [ModelProviderConfigSpec](#modelproviderconfigspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `secretRef` _[SecretKeySelector](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#secretkeyselector-v1-core)_ | SecretRef selects the discovery Bearer token from a Secret in the<br />ModelProviderConfig's namespace. The selected value must be nonempty. |  | **Required** <br /> |

#### ModelInvocationAuth

ModelInvocationAuth selects invocation credentials using ModelConfig auth semantics.
Secret references resolve in the ModelProviderConfig and generated ModelConfig namespace.

_Validation:_
- AtMostOneOf: [actorJwt secretRef tokenPassthrough]

_Appears in:_
- [DiscoveredModelConfigTemplate](#discoveredmodelconfigtemplate)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `actorJwt` _[ActorJWT](#actorjwt)_ | ActorJWT authenticates as the executing Actor. Substrate mints and injects the token. |  |  |
| `secretRef` _[SecretKeySelector](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#secretkeyselector-v1-core)_ | SecretRef selects the invocation API key from a Secret in the<br />ModelProviderConfig and generated ModelConfig namespace. |  |  |
| `tokenPassthrough` _boolean_ | TokenPassthrough forwards the incoming A2A bearer token to the model provider. |  |  |

#### ModelProvider

_Underlying type:_ _string_

ModelProvider represents the model provider type

_Validation:_
- Enum: [Anthropic OpenAI AzureOpenAI Ollama Gemini GeminiVertexAI AnthropicVertexAI Bedrock SAPAICore Foundry Mistral]

_Appears in:_
- [ModelConfigSpec](#modelconfigspec)
- [ModelProviderConfigSpec](#modelproviderconfigspec)

| Field | Description |
| --- | --- |
| `Anthropic` |  |
| `AzureOpenAI` |  |
| `OpenAI` |  |
| `Ollama` |  |
| `Gemini` |  |
| `GeminiVertexAI` |  |
| `AnthropicVertexAI` |  |
| `Bedrock` |  |
| `SAPAICore` |  |
| `Foundry` |  |
| `Mistral` |  |

#### ModelProviderConfig

ModelProviderConfig is the Schema for the modelproviderconfigs API.
It represents a model provider configuration with automatic model discovery.

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `apiVersion` _string_ | `api.kagent.dev/v1alpha3` | | |
| `kind` _string_ | `ModelProviderConfig` | | |
| `kind` _string_ | Kind is a string value representing the REST resource this object represents.<br />Servers may infer this from the endpoint the client submits requests to.<br />Cannot be updated.<br />In CamelCase.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#types-kinds |  |  |
| `apiVersion` _string_ | APIVersion defines the versioned schema of this representation of an object.<br />Servers should convert recognized schemas to the latest internal value, and<br />may reject unrecognized values.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#resources |  |  |
| `metadata` _[ObjectMeta](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#objectmeta-v1-meta)_ | Refer to Kubernetes API documentation for fields of `metadata`. |  |  |
| `spec` _[ModelProviderConfigSpec](#modelproviderconfigspec)_ |  |  |  |
| `status` _[ModelProviderConfigStatus](#modelproviderconfigstatus)_ |  |  |  |

#### ModelProviderConfigSpec

ModelProviderConfigSpec defines the desired state of ModelProviderConfig.

_Appears in:_
- [ModelProviderConfig](#modelproviderconfig)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `type` _[ModelProvider](#modelprovider)_ | Type is the discovery protocol. OpenAI-compatible endpoints are supported. |  | Enum: [Anthropic OpenAI AzureOpenAI Ollama Gemini GeminiVertexAI AnthropicVertexAI Bedrock SAPAICore Foundry Mistral] <br />**Required** <br /> |
| `endpoint` _string_ | Endpoint is the API endpoint URL for the provider.<br />If not specified, the default endpoint for the provider type will be used. |  | Pattern: `^https?://[^/?#@]+(/[^?#]*)?$` <br /> |
| `discoveryAuth` _[ModelDiscoveryAuth](#modeldiscoveryauth)_ | DiscoveryAuth authenticates requests to list models. Omit for unauthenticated discovery.<br />These credentials are never used to invoke discovered models. |  |  |
| `modelConfigTemplate` _[DiscoveredModelConfigTemplate](#discoveredmodelconfigtemplate)_ | ModelConfigTemplate configures the ModelConfigs created for discovered models<br />in this ModelProviderConfig's namespace. |  |  |

#### ModelProviderConfigStatus

ModelProviderConfigStatus defines the observed state of ModelProviderConfig.

_Appears in:_
- [ModelProviderConfig](#modelproviderconfig)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `observedGeneration` _integer_ | ObservedGeneration reflects the generation of the most recently observed ModelProviderConfig spec |  |  |
| `conditions` _[Condition](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#condition-v1-meta) array_ | Conditions represent the latest available observations of the ModelProviderConfig's state |  |  |
| `modelCount` _integer_ | ModelCount is the number of discovered models (for kubectl display) |  |  |

#### OllamaConfig

OllamaConfig contains Ollama-specific configuration options

_Appears in:_
- [ModelConfigSpec](#modelconfigspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `host` _string_ | Host for the Ollama API |  |  |
| `options` _object (keys:string, values:string)_ | Options for the Ollama API |  |  |

#### OpenAIAPIFormat

_Underlying type:_ _string_

OpenAIAPIFormat selects the OpenAI HTTP API shape used by the ADK runtime.

_Validation:_
- Enum: [chatCompletions responses]

_Appears in:_
- [AzureOpenAIConfig](#azureopenaiconfig)
- [OpenAIConfig](#openaiconfig)

| Field | Description |
| --- | --- |
| `chatCompletions` |  |
| `responses` |  |

#### OpenAIConfig

OpenAIConfig contains OpenAI-specific configuration options

_Validation:_
- AtMostOneOf: [maxTokens maxCompletionTokens]

_Appears in:_
- [ModelConfigSpec](#modelconfigspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `baseUrl` _string_ | Base URL for the OpenAI API (overrides default) |  |  |
| `organization` _string_ | Organization ID for the OpenAI API |  |  |
| `temperature` _string_ | Temperature for sampling |  |  |
| `maxTokens` _integer_ | Maximum tokens to generate. Sent as the OpenAI `max_tokens` request<br />parameter, which is deprecated and rejected by reasoning models<br />(GPT-5 / o-series). For those models set maxCompletionTokens instead.<br />Mutually exclusive with maxCompletionTokens. |  | Minimum: 1 <br /> |
| `maxCompletionTokens` _integer_ | Maximum completion tokens to generate. Sent as the OpenAI<br />`max_completion_tokens` request parameter (an upper bound on visible<br />output plus reasoning tokens). This is the parameter reasoning models<br />(GPT-5 / o-series) require in place of the deprecated maxTokens.<br />Mutually exclusive with maxTokens. |  | Minimum: 1 <br /> |
| `topP` _string_ | Top-p sampling parameter |  |  |
| `frequencyPenalty` _string_ | Frequency penalty |  |  |
| `presencePenalty` _string_ | Presence penalty |  |  |
| `seed` _integer_ | Seed value |  |  |
| `n` _integer_ | N value |  | Minimum: 1 <br /> |
| `timeout` _integer_ | Timeout |  | Maximum: 9.223372036e+09 <br />Minimum: 1 <br /> |
| `reasoningEffort` _[OpenAIReasoningEffort](#openaireasoningeffort)_ | Reasoning effort |  | Enum: [none minimal low medium high xhigh] <br /> |
| `apiFormat` _[OpenAIAPIFormat](#openaiapiformat)_ | APIFormat selects which OpenAI HTTP API the runtime uses for this model.<br />chatCompletions (default) posts to /v1/chat/completions.<br />responses posts to /v1/responses. Use responses for OpenAI-compatible<br />gateways or models that require the Responses API. | chatCompletions | Enum: [chatCompletions responses] <br /> |

#### OpenAIReasoningEffort

_Underlying type:_ _string_

OpenAIReasoningEffort represents how many reasoning tokens the model generates before producing a response.
Supported values vary by model. Set to "none" to disable reasoning; some models (e.g. gpt-5.6-terra)
require this to use function tools via the Chat Completions API.

_Validation:_
- Enum: [none minimal low medium high xhigh]

_Appears in:_
- [OpenAIConfig](#openaiconfig)

#### PluginBundle

PluginBundle selects Agent Skills from one immutable Agent Plugins package.

_Appears in:_
- [AgentTemplateSpec](#agenttemplatespec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `source` _[ArtifactSource](#artifactsource)_ |  |  | ExactlyOneOf: [oci git bucket] <br />**Required** <br /> |
| `skills` _string array_ | An empty selection enables nothing. |  | MaxItems: 50 <br />items:MinLength: 1 <br /> |

#### RemoteMCPServer

RemoteMCPServer is the Schema for the RemoteMCPServers API.

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `apiVersion` _string_ | `api.kagent.dev/v1alpha3` | | |
| `kind` _string_ | `RemoteMCPServer` | | |
| `kind` _string_ | Kind is a string value representing the REST resource this object represents.<br />Servers may infer this from the endpoint the client submits requests to.<br />Cannot be updated.<br />In CamelCase.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#types-kinds |  |  |
| `apiVersion` _string_ | APIVersion defines the versioned schema of this representation of an object.<br />Servers should convert recognized schemas to the latest internal value, and<br />may reject unrecognized values.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#resources |  |  |
| `metadata` _[ObjectMeta](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#objectmeta-v1-meta)_ | Refer to Kubernetes API documentation for fields of `metadata`. |  |  |
| `spec` _[RemoteMCPServerSpec](#remotemcpserverspec)_ |  |  | AtMostOneOf: [actorJwt tokenPassthrough] <br /> |
| `status` _[RemoteMCPServerStatus](#remotemcpserverstatus)_ |  |  |  |

#### RemoteMCPServerProtocol

_Underlying type:_ _string_

_Validation:_
- Enum: [SSE STREAMABLE_HTTP]

_Appears in:_
- [RemoteMCPServerSpec](#remotemcpserverspec)

| Field | Description |
| --- | --- |
| `SSE` |  |
| `STREAMABLE_HTTP` |  |

#### RemoteMCPServerSpec

RemoteMCPServerSpec defines the desired state of RemoteMCPServer.

_Validation:_
- AtMostOneOf: [actorJwt tokenPassthrough]

_Appears in:_
- [RemoteMCPServer](#remotemcpserver)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `actorJwt` _[ActorJWT](#actorjwt)_ | ActorJWT authenticates as the executing Actor with Authorization: Bearer.<br />Substrate injects the token; tool discovery runs inside the Actor. |  |  |
| `description` _string_ |  |  | **Required** <br /> |
| `protocol` _[RemoteMCPServerProtocol](#remotemcpserverprotocol)_ |  | STREAMABLE_HTTP | Enum: [SSE STREAMABLE_HTTP] <br /> |
| `url` _string_ |  |  | MinLength: 1 <br />**Required** <br /> |
| `headersFrom` _[ValueRef](#valueref) array_ | HeadersFrom supplies request headers. Secret-backed headers are injected by<br />the egress gateway and cannot use routing, framing, hop-by-hop,<br />proxy-authentication, or Cookie headers. At most 64 headers may be supplied. |  | ExactlyOneOf: [value valueFrom] <br />MaxItems: 64 <br />items:XValidation: \{!has(self.valueFrom) \|\| self.valueFrom.type != 'Secret' \|\| !(self.name.lowerAscii() in ['host', 'connection', 'content-length', 'transfer-encoding', 'te', 'trailer', 'upgrade', 'keep-alive', 'proxy-authorization', 'proxy-authenticate', 'cookie']) this header cannot carry an egress credential   .name &lt;nil&gt;\} <br /> |
| `tokenPassthrough` _boolean_ | TokenPassthrough forwards the bearer token from the incoming A2A request<br />to this server as its Authorization header. Requests without a caller<br />token fail. Controller tool discovery has no caller token, so servers that<br />require one should disable discovery with the kagent.dev/discovery label. |  |  |
| `timeout` _[Duration](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#duration-v1-meta)_ |  | 30s |  |
| `sseReadTimeout` _[Duration](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#duration-v1-meta)_ |  |  |  |
| `terminateOnClose` _boolean_ |  | true |  |
| `allowedNamespaces` _[AllowedNamespaces](#allowednamespaces)_ | AllowedNamespaces defines which namespaces are allowed to reference this RemoteMCPServer.<br />This follows the Gateway API pattern for cross-namespace route attachments.<br />If not specified, only Agents in the same namespace can reference this RemoteMCPServer.<br />See: https://gateway-api.sigs.k8s.io/guides/multiple-ns/#cross-namespace-route-attachment |  |  |
| `tls` _[TLSConfig](#tlsconfig)_ | TLS configuration for the upstream MCP server connection.<br />DisableVerify turns off certificate validation for development or testing.<br />Custom CA bundles are not supported. TLS must be unset for HTTP URLs. |  |  |

#### RemoteMCPServerStatus

RemoteMCPServerStatus defines the observed state of RemoteMCPServer.

_Appears in:_
- [RemoteMCPServer](#remotemcpserver)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `observedGeneration` _integer_ | INSERT ADDITIONAL STATUS FIELD - define observed state of cluster<br />Important: Run "make" to regenerate code after modifying this file |  |  |
| `conditions` _[Condition](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#condition-v1-meta) array_ |  |  |  |
| `discoveredTools` _[MCPTool](#mcptool) array_ |  |  |  |

#### RuntimeEnvVar

RuntimeEnvVar configures one literal runtime environment variable.

_Appears in:_
- [HarnessSpec](#harnessspec)
- [SandboxTemplateSpec](#sandboxtemplatespec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `name` _string_ |  |  | MinLength: 1 <br />**Required** <br /> |
| `value` _string_ | Value is a literal value, including an empty string. |  | **Required** <br /> |

#### RuntimeSnapshotPolicy

RuntimeSnapshotPolicy configures storage for Substrate snapshots.

_Appears in:_
- [RuntimeSubstratePolicy](#runtimesubstratepolicy)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `location` _string_ | Location is the snapshot storage location used by Substrate. |  | Pattern: `^[^[:space:]]+$` <br />**Required** <br /> |

#### RuntimeSubstratePolicy

RuntimeSubstratePolicy contains the Substrate policy shared by all runtime variants.

_Appears in:_
- [HarnessSpec](#harnessspec)
- [SandboxTemplateSpec](#sandboxtemplatespec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `workerPoolRef` _[WorkerPoolReference](#workerpoolreference)_ | WorkerPoolRef references a WorkerPool. An omitted namespace means the<br />resource's namespace. |  | **Required** <br /> |
| `snapshotPolicy` _[RuntimeSnapshotPolicy](#runtimesnapshotpolicy)_ | SnapshotPolicy configures runtime snapshot storage. |  | **Required** <br /> |

#### S3Object

_Underlying type:_ _struct{Endpoint string "json:\"endpoint\""; Bucket string "json:\"bucket\""; Key string "json:\"key\""; VersionID string "json:\"versionId\""; Region string "json:\"region,omitempty\""}_

S3Object identifies one immutable S3 object version.

_Appears in:_
- [BucketArtifact](#bucketartifact)

#### SAPAICoreConfig

SAPAICoreConfig contains SAP AI Core-specific configuration options.

_Appears in:_
- [ModelConfigSpec](#modelconfigspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `baseUrl` _string_ | Base URL for the SAP AI Core API (e.g., https://api.ai.prod.eu-central-1.aws.ml.hana.ondemand.com) |  | **Required** <br /> |
| `resourceGroup` _string_ | Resource group in SAP AI Core | default |  |
| `authUrl` _string_ | OAuth2 token endpoint URL (e.g., https://tenant.authentication.eu10.hana.ondemand.com) |  |  |

#### SandboxTemplate

SandboxTemplate defines standalone sandbox configuration. Creating one does not
allocate a user sandbox. The controller prepares its reusable runtime.

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `apiVersion` _string_ | `api.kagent.dev/v1alpha3` | | |
| `kind` _string_ | `SandboxTemplate` | | |
| `kind` _string_ | Kind is a string value representing the REST resource this object represents.<br />Servers may infer this from the endpoint the client submits requests to.<br />Cannot be updated.<br />In CamelCase.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#types-kinds |  |  |
| `apiVersion` _string_ | APIVersion defines the versioned schema of this representation of an object.<br />Servers should convert recognized schemas to the latest internal value, and<br />may reject unrecognized values.<br />More info: https://git.k8s.io/community/contributors/devel/sig-architecture/api-conventions.md#resources |  |  |
| `metadata` _[ObjectMeta](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#objectmeta-v1-meta)_ | Refer to Kubernetes API documentation for fields of `metadata`. |  |  |
| `spec` _[SandboxTemplateSpec](#sandboxtemplatespec)_ |  |  | **Required** <br /> |
| `status` _[SandboxTemplateStatus](#sandboxtemplatestatus)_ |  |  |  |

#### SandboxTemplateSpec

SandboxTemplateSpec defines standalone sandbox environment configuration.

_Appears in:_
- [SandboxTemplate](#sandboxtemplate)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `workspace` _[WorkspaceSpec](#workspacespec)_ | Workspace selects the repository captured during preparation. The<br />workload image must include Git when a Git source is configured. |  |  |
| `workload` _[SandboxTemplateWorkload](#sandboxtemplateworkload)_ | Workload selects the immutable runtime image. |  | **Required** <br /> |
| `env` _[RuntimeEnvVar](#runtimeenvvar) array_ | Env supplies runtime environment defaults.<br />Credential references do not grant permission to read the referenced Secret. |  | MaxItems: 100 <br /> |
| `substrate` _[RuntimeSubstratePolicy](#runtimesubstratepolicy)_ | Substrate configures compute placement and snapshot storage. References are<br />resolved in this template's namespace. |  | **Required** <br /> |
| `egressPolicyRefs` _[EgressPolicyReference](#egresspolicyreference) array_ | EgressPolicyRefs grants additional access in this template's namespace.<br />Changes update the access of existing sandboxes without restarting them.<br />Names are unique across kinds. |  | MaxItems: 16 <br /> |

#### SandboxTemplateStatus

SandboxTemplateStatus reports preparation of the current template inputs.

_Appears in:_
- [SandboxTemplate](#sandboxtemplate)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `observedGeneration` _integer_ | ObservedGeneration is the generation considered by preparation. |  |  |
| `conditions` _[Condition](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#condition-v1-meta) array_ | Conditions report runtime readiness and independent egress grant admission.<br />EgressPoliciesApplied is False for EgressPolicyNotFound, InvalidEgressPolicy,<br />InvalidKind, or EgressGrantConflict; Applied means all grants are admitted.<br />Grant issues do not affect Ready. |  |  |

#### SandboxTemplateWorkload

SandboxTemplateWorkload identifies available software without selecting an agent
or guest entrypoint. The consumer owns startup.

_Appears in:_
- [SandboxTemplateSpec](#sandboxtemplatespec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `image` _string_ | Image is an OCI image reference pinned by sha256 digest. |  | Pattern: `^[^[:space:]@]+@sha256:[a-f0-9]\{64\}$` <br />**Required** <br /> |

#### SubAgentMode

_Underlying type:_ _string_

SubAgentMode selects how the parent invokes the subagent.

_Validation:_
- Enum: [Handoff AsTool]

_Appears in:_
- [SubAgentToolBinding](#subagenttoolbinding)

| Field | Description |
| --- | --- |
| `Handoff` | SubAgentModeHandoff hands the conversation to the subagent in the<br />parent's Session. The parent transfers control and the subagent answers in<br />the same history. It is the default.<br /> |
| `AsTool` | SubAgentModeAsTool calls the subagent as a tool in an ADK session of its<br />own, seeded with a copy of the parent's state. The subagent never sees the<br />parent's history, parallel calls cannot interfere, its state writes are not<br />copied back, and it cannot pause for human input, so its MCP tools cannot<br />require approval. An MCP URL elicitation fails the call.<br /> |

#### SubAgentToolBinding

SubAgentToolBinding exposes a same-namespace AgentTemplate as a logical tool.

_Appears in:_
- [ToolBinding](#toolbinding)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `name` _string_ |  |  | MinLength: 1 <br />**Required** <br /> |
| `description` _string_ | Description tells the parent when to route work to this binding. |  | MinLength: 1 <br />**Required** <br /> |
| `templateRef` _[LocalObjectReference](https://kubernetes.io/docs/reference/generated/kubernetes-api/v1.37/#localobjectreference-v1-core)_ | TemplateRef selects a Shared subagent compiled into the parent's runtime using its Harness. |  | **Required** <br /> |
| `mode` _[SubAgentMode](#subagentmode)_ | Mode selects how the parent runs the subagent. Omitting it selects Handoff.<br />AsTool returns each call's result to the parent from a fresh in-memory ADK<br />session in the same Actor. An MCP request for URL elicitation fails the<br />call. The Go ADK implements this mode. BYO images<br />must implement the binding themselves. |  | Enum: [Handoff AsTool] <br /> |

#### TLSConfig

TLSConfig contains TLS/SSL configuration options for outbound HTTPS
connections from the agent (model provider, RemoteMCPServer).

_Appears in:_
- [ModelConfigSpec](#modelconfigspec)
- [RemoteMCPServerSpec](#remotemcpserverspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `disableVerify` _boolean_ | DisableVerify disables SSL certificate verification entirely.<br />When false (default), SSL certificates are verified.<br />When true, SSL certificate verification is disabled.<br />WARNING: This should ONLY be used in development/testing environments.<br />Production deployments MUST use proper certificates. | false |  |

#### ToolBinding

ToolBinding selects exactly one MCP or subagent tool source.

_Validation:_
- ExactlyOneOf: [mcp subAgent]

_Appears in:_
- [AgentTemplateSpec](#agenttemplatespec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `mcp` _[MCPToolBinding](#mcptoolbinding)_ |  |  |  |
| `subAgent` _[SubAgentToolBinding](#subagenttoolbinding)_ |  |  |  |

#### ValueRef

ValueRef represents a configuration value

_Validation:_
- ExactlyOneOf: [value valueFrom]

_Appears in:_
- [RemoteMCPServerSpec](#remotemcpserverspec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `name` _string_ |  |  | MaxLength: 256 <br />**Required** <br /> |
| `value` _string_ |  |  |  |
| `valueFrom` _[ValueSource](#valuesource)_ |  |  |  |

#### ValueSource

ValueSource defines a source for configuration values from a Secret or ConfigMap

_Appears in:_
- [ValueRef](#valueref)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `type` _[ValueSourceType](#valuesourcetype)_ |  |  | Enum: [ConfigMap Secret] <br />**Required** <br /> |
| `name` _string_ | The name of the ConfigMap or Secret. |  | MaxLength: 253 <br />**Required** <br /> |
| `key` _string_ | The key of the ConfigMap or Secret. |  | MaxLength: 253 <br />**Required** <br /> |

#### ValueSourceType

_Underlying type:_ _string_

_Appears in:_
- [ValueSource](#valuesource)

| Field | Description |
| --- | --- |
| `ConfigMap` |  |
| `Secret` |  |

#### WorkerPoolReference

WorkerPoolReference identifies a Substrate WorkerPool; an omitted namespace
means the owner's namespace.

_Appears in:_
- [RuntimeSubstratePolicy](#runtimesubstratepolicy)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `name` _string_ |  |  | MaxLength: 253 <br />MinLength: 1 <br />Pattern: `^[a-z0-9]([-a-z0-9]*[a-z0-9])?(\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*$` <br />**Required** <br /> |
| `namespace` _string_ |  |  | MaxLength: 63 <br />Pattern: `^$\|^[a-z0-9]([-a-z0-9]*[a-z0-9])?$` <br /> |

#### WorkspaceSpec

WorkspaceSpec selects the initial files captured in the prepared runtime.
An empty object selects an empty workspace.

_Appears in:_
- [AgentSpec](#agentspec)
- [SandboxTemplateSpec](#sandboxtemplatespec)

| Field | Description | Default | Validation |
| --- | --- | --- | --- |
| `repositories` _[GitWorkspaceSource](#gitworkspacesource) array_ | Repositories selects the Git repositories to check out during preparation.<br />Currently, at most one repository is supported. It is checked out directly<br />into /data/workspace. An empty list leaves the workspace empty. |  | AtMostOneOf: [credentialRef credentialProvider] <br />MaxItems: 1 <br /> |
