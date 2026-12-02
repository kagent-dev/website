The `AzureOpenAI` provider calls an Azure OpenAI deployment. It differs from the [OpenAI]({{< link path="setup/model-providers/openai" >}}) provider in that it addresses a named deployment in your own Azure resource rather than a model on OpenAI's API.

## Create the ModelConfig

1. Save your Azure OpenAI API key as an environment variable.
   ```bash
   export AZURE_OPENAI_API_KEY=<your-azure-openai-api-key>
   ```

2. Create a Kubernetes Secret that stores the API key. Create the Secret in the same namespace as the ModelConfig, such as `kagent`.
   ```bash
   kubectl create secret generic azure-openai-api-key -n kagent --from-literal api-key=$AZURE_OPENAI_API_KEY
   ```

3. Create a `ModelConfig` for your Azure OpenAI deployment.
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: ModelConfig
   metadata:
     name: azure-openai-model-config
     namespace: kagent
   spec:
     apiKeySecret: azure-openai-api-key
     apiKeySecretKey: api-key
     model: gpt-4o-mini
     provider: AzureOpenAI
     azureOpenAI:
       azureEndpoint: https://<account>.openai.azure.com/
       apiVersion: "2025-03-01-preview"
       azureDeployment: gpt-4o-mini
   EOF
   ```

   | Field | Description |
   | ----- | ----------- |
   | `apiKeySecret` | The name of the Kubernetes Secret that stores the API key, in the same namespace as this ModelConfig. |
   | `apiKeySecretKey` | The key within that Secret that holds the API key. |
   | `model` | The model that the deployment serves. |
   | `provider` | The provider to use, `AzureOpenAI`. |
   | `azureOpenAI.azureEndpoint` | The endpoint of your Azure OpenAI resource. This field is required. |
   | `azureOpenAI.apiVersion` | The Azure OpenAI API version to call. This field is required unless `apiFormat` is `responses`. |
   {{% version include-if="1.0.x" %}}| `azureOpenAI.azureDeployment` | The name of the deployment within the resource. |{{% /version %}}{{% version exclude-if="1.0.x" %}}| `azureOpenAI.azureDeployment` | The name that you gave the model deployment when you created it in your Azure OpenAI resource. The name can differ from the model name. |{{% /version %}}

## Azure OpenAI provider settings

The `azureOpenAI` block takes the following settings. For every field, including its type, default, and validation rules, see the [API reference]({{< link path="reference/api-ref#azureopenaiconfig" >}}).

| Field | Description |
| ----- | ----------- |
| `azureEndpoint` | The endpoint of the Azure OpenAI resource. Required. |
| `apiFormat` | Which Azure OpenAI HTTP API to call, either `chatCompletions` or `responses`. Defaults to `chatCompletions`. |
| `apiVersion` | The Azure OpenAI API version. Required unless `apiFormat` is `responses`. |
{{% version include-if="1.0.x" %}}| `azureDeployment` | The deployment name within the resource. |{{% /version %}}{{% version exclude-if="1.0.x" %}}| `azureDeployment` | The name that you gave the model deployment when you created it in your Azure OpenAI resource. The name can differ from the model name. |{{% /version %}}{{% version include-if="1.0.x" %}}
| `azureAdToken` | A Microsoft Entra ID token to send instead of an API key. |{{% /version %}}
| `temperature` | How much randomness the model applies when it picks the next token. |
| `topP` | The nucleus sampling cutoff. |
| `maxTokens` | A cap on the tokens generated in one response. |

## Choose an API format

`apiFormat` selects which Azure OpenAI HTTP API the runtime calls. Keep the default unless a model that you deployed serves the Responses API only, because the two formats differ in how they address a deployment and in whether they take a dated API version.

| Value | What the runtime calls | `azureOpenAI.apiVersion` |
| ----- | ---------------------- | ------------------------ |
| `chatCompletions` | The dated deployments path, which addresses `azureDeployment` under a pinned API version. This value is the default. | Required. The API server rejects a ModelConfig that omits it. |
| `responses` | The Azure Responses API at `<azureEndpoint>/openai/v1/`. This surface does not take a dated version. | Omit this field. |

The following ModelConfig calls the Responses API.

```yaml
apiVersion: api.kagent.dev/v1alpha3
kind: ModelConfig
metadata:
  name: azure-openai-responses
  namespace: kagent
spec:
  apiKeySecret: azure-openai-api-key
  apiKeySecretKey: api-key
  model: gpt-4o-mini
  provider: AzureOpenAI
  azureOpenAI:
    azureEndpoint: https://<account>.openai.azure.com/
    apiFormat: responses
    azureDeployment: gpt-4o-mini
```

## Send a file to the model

In the `responses` format, the `kagent` runtime sends a file to Azure as a link or as inline bytes. Azure fetches a link only in the turn that sends it. In later turns, the runtime replaces the link with the bare URL as text.

A link reaches Azure regardless of its media type. Inline bytes reach Azure as a file only for an image, a PDF, or a `.docx`, `.xlsx`, or `.pptx` file. Azure documents file input only for PDF files. A `.docx`, `.xlsx`, or `.pptx` file might fail on Azure, although the runtime sends it.

{{< reuse "kagent-docs/snippets/setup/responses-api-files.md" >}}

## Authentication

{{% version exclude-if="1.0.x" %}}
The `azureAdToken` field is not available in a ModelConfig. Use one of the following credential configurations.

{{% /version %}}
| Configuration | Credential |
| ------------- | ---------- |
| `apiKeySecret` is set | The API key from the referenced Secret. |{{% version include-if="1.0.x" %}}
| `azureOpenAI.azureAdToken` is set | The Microsoft Entra ID token given in the field. |{{% /version %}}
| `tokenPassthrough: true` | The bearer token from the caller's request, forwarded to Azure OpenAI as the API key. This is not Microsoft Entra ID authentication, and it is mutually exclusive with `apiKeySecret`. |
| `actorJwt` is set | A newly issued Actor token, sent in the `api-key` header. This is not Microsoft Entra ID authentication, and it is mutually exclusive with `apiKeySecret`, `apiKeySecretKey`, and `tokenPassthrough`. For more information, see [Authenticate as the Actor]({{< link path="setup/model-providers/about-model-providers#authenticate-as-the-actor" >}}). |

> [!WARNING]
> **Azure Workload Identity is not currently supported.** In earlier versions of kagent, omitting the credential fields fell back to Azure Workload Identity, which depended on an annotated ServiceAccount on the agent's pod. An agent now runs as a Substrate Actor rather than as a pod that kagent controls, so there is no per-agent ServiceAccount to federate an Azure identity onto. Supply a credential with one of the configurations in the preceding table.

## Use the ModelConfig

Reference the ModelConfig by name from an AgentTemplate in the same namespace. To use the ModelConfig from another namespace, see [Share a ModelConfig across namespaces]({{< link path="setup/model-providers/about-model-providers#share-a-modelconfig-across-namespaces" >}}).

```yaml
spec:
  modelConfig:
    name: azure-openai-model-config
```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="get-started/your-first-agent" >}}` title="Your first agent" subtitle="Create an agent that uses this model, and hold a conversation with it." >}}
  {{< card link=`{{< link path="setup/model-providers/azure-ai-foundry" >}}` title="Azure AI Foundry" subtitle="Reach models served through an Azure AI Foundry deployment." >}}
{{< /cards >}}
