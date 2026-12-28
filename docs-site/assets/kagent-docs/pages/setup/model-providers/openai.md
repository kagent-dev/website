The `OpenAI` provider calls the OpenAI API directly.

> [!NOTE]
> This provider works on the `kagent`, `byo`, and `codex` runtimes, but not on `claude`. A `codex` Harness additionally requires `openAI.apiFormat: responses` and does not accept any other `openAI` setting beyond `baseUrl`. For more information, see [Agent harness]({{< link path="features/agents/agent-harness#model-provider-support" >}}). It also backs every OpenAI-compatible endpoint, so several other providers in this section set `provider: OpenAI` and point `openAI.baseUrl` somewhere else.

## Create the ModelConfig

1. Save your [OpenAI API key](https://platform.openai.com/api-keys) as an environment variable.
   ```bash
   export OPENAI_API_KEY=<your_api_key>
   ```

2. Create a Kubernetes Secret that stores the API key. Create the Secret in the same namespace as the ModelConfig, such as `kagent`. If you set an API key when you installed kagent, the chart already created this Secret. The command updates the Secret in that case.
   ```bash
   kubectl create secret generic kagent-openai -n kagent --from-literal OPENAI_API_KEY=$OPENAI_API_KEY \
     --dry-run=client -o yaml | kubectl apply -f -
   ```

3. Create a `ModelConfig` that references the Secret.
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: ModelConfig
   metadata:
     name: openai-model-config
     namespace: kagent
   spec:
     apiKeySecret: kagent-openai
     apiKeySecretKey: OPENAI_API_KEY
     model: gpt-4o-mini
     provider: OpenAI
     openAI: {}
   EOF
   ```

   | Field | Description |
   | ----- | ----------- |
   | `apiKeySecret` | The name of the Kubernetes Secret that stores the API key, in the same namespace as this ModelConfig. |
   | `apiKeySecretKey` | The key within that Secret that holds the API key. |
   | `model` | The model to use. For the available models, see the [OpenAI model docs](https://developers.openai.com/api/docs/models). |
   | `provider` | The provider to use, `OpenAI`. |
   | `openAI` | Settings that only the OpenAI provider takes. An empty block is valid, and is the common case for OpenAI itself. |

## OpenAI provider settings

The `openAI` block takes the following optional settings. For every field, including its type, default, and validation rules, see the [API reference]({{< link path="reference/api-ref#openaiconfig" >}}).

| Field | Description |
| ----- | ----------- |
| `baseUrl` | An alternative API endpoint. Set this to point the OpenAI provider at an OpenAI-compatible service rather than at OpenAI. |
| `organization` | The OpenAI organization to bill requests to. |
| `apiFormat` | Which OpenAI HTTP API to call, either `chatCompletions` or `responses`. Defaults to `chatCompletions`. Use `responses` for gateways and models that require the Responses API. |
| `maxTokens` | A cap on the tokens generated in one response, sent as the deprecated `max_tokens` parameter. Reasoning models reject it. Mutually exclusive with `maxCompletionTokens`. |
| `maxCompletionTokens` | A cap on visible output plus reasoning tokens, sent as `max_completion_tokens`. Reasoning models require this field in place of `maxTokens`. Mutually exclusive with `maxTokens`. |
| `reasoningEffort` | How many reasoning tokens the model generates before it answers. Accepted values are `none`, `minimal`, `low`, `medium`, `high`, and `xhigh`. Support varies by model, and some models require `none` to use tools through the Chat Completions API. |
| `temperature` | How much randomness the model applies when it picks the next token. |
| `topP` | The nucleus sampling cutoff. |
| `frequencyPenalty` | How strongly to discourage repeating tokens that already appeared. |
| `presencePenalty` | How strongly to discourage reusing topics that already appeared. |
| `seed` | A fixed seed, for more repeatable output. |
| `n` | How many completions to request. |
| `timeout` | How long to wait on a request to the provider. |

{{% version include-if="1.0.x" %}}The `openAI` block in `v1alpha3` does not include the `tokenExchange` field that 0.x accepted. When a ModelConfig sets `tokenExchange`, the API server rejects the ModelConfig and reports the field as unknown.{{% /version %}}{{% version exclude-if="1.0.x" %}}The `openAI` block in `v1alpha3` does not include the `tokenExchange` field that 0.x accepted. To exchange an Actor token for an OpenAI-compatible provider token, set the root `spec.tokenExchange` field on the ModelConfig. For more information, see [Exchange the Actor token]({{< link path="setup/model-providers/about-model-providers#exchange-the-actor-token" >}}).{{% /version %}}

## Send a file to the model

When `apiFormat` is `responses`, the `kagent` runtime sends supported files through the Responses API without first extracting them as text. The provider fetches a link only in the turn that sends it. In later turns, the runtime replaces the link with the bare URL as text.

{{< reuse "kagent-docs/snippets/setup/responses-api-files.md" >}}

## Use the ModelConfig

Reference the ModelConfig by name from an AgentTemplate in the same namespace. To use the ModelConfig from another namespace, see [Share a ModelConfig across namespaces]({{< link path="setup/model-providers/about-model-providers#share-a-modelconfig-across-namespaces" >}}).

```yaml
spec:
  modelConfig:
    name: openai-model-config
```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="tutorials/build-and-configure/your-first-agent" >}}` title="Your first agent" subtitle="Create an agent that uses this model, and hold a conversation with it." >}}
  {{< card link=`{{< link path="setup/model-providers/byo-openai" >}}` title="BYO OpenAI-compatible endpoint" subtitle="Point the OpenAI provider at a different service." >}}
{{< /cards >}}
