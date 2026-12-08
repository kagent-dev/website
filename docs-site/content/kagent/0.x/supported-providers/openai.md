---
title: OpenAI
description: Learn how to configure OpenAI models in kagent.
weight: 7
author: kagent.dev
---

## Configuring OpenAI

1. Create a Kubernetes Secret that stores the API key, replace `<your_api_key>` with an actual API key:

```shell
export OPENAI_API_KEY=<your_api_key>
kubectl create secret generic kagent-openai -n kagent --from-literal OPENAI_API_KEY=$OPENAI_API_KEY
```

2. Create a `ModelConfig` resource that references the secret and key name. For standard models such as GPT-4 and GPT-3.5, kagent automatically configures the appropriate model capabilities.

```yaml
apiVersion: kagent.dev/v1alpha2
kind: ModelConfig
metadata:
  name: default-model-config
  namespace: kagent
spec:
  apiKeySecret: kagent-openai
  apiKeySecretKey: OPENAI_API_KEY
  model: gpt-4o-mini
  provider: OpenAI
  openAI: {}
```

3. Apply the resource to the cluster.

Once the resource is applied, you can select the model from the Model dropdown in the UI when creating or updating agents.

## Reasoning effort

For OpenAI reasoning models (o-series, GPT-5), you can control how many reasoning tokens the model generates before producing a response with the `openAI.reasoningEffort` field. Valid values are `none`, `minimal`, `low`, `medium`, `high`, and `xhigh`.

For models that require reasoning to be explicitly disabled (such as some GPT-5 variants), set `reasoningEffort: none`. For standard models that do not support it, omit the field.

```yaml
spec:
  provider: OpenAI
  model: o3
  openAI:
    reasoningEffort: medium
```

## Max completion tokens

For OpenAI reasoning models (o-series, GPT-5), use `openAI.maxCompletionTokens` to cap the total number of tokens the model can generate in a response, including both visible output tokens and reasoning tokens.

> **Note**: Do not use `openAI.maxTokens` for reasoning models. OpenAI deprecated `max_tokens` for the Chat Completions API, and reasoning models reject it outright with a 400 error. Use `maxCompletionTokens` instead.

```yaml
spec:
  provider: OpenAI
  model: o3
  openAI:
    reasoningEffort: medium
    maxCompletionTokens: 16000
```

For standard (non-reasoning) models and OpenAI-compatible endpoints, `openAI.maxTokens` continues to work as before. The two fields are independent.

## Responses API

By default, kagent uses the [Chat Completions API](https://developers.openai.com/api/reference/resources/chat). To switch to the [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses) instead, set `openAI.apiFormat: responses` on the `ModelConfig`. This is also compatible with gateways such as AgentGateway that expose the Responses API.

```yaml
spec:
  provider: OpenAI
  model: gpt-4o
  openAI:
    apiFormat: responses
```

Omit `apiFormat` (or set it to `chatCompletions`) to continue using Chat Completions. Native tool use and stateful Responses API chaining are not yet supported.
