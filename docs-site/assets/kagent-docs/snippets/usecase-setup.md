If kagent already runs in your cluster, skip these steps.

1. Install [`kubectl`](https://kubernetes.io/docs/tasks/tools/#kubectl), [`helm`](https://helm.sh/docs/intro/install/) 3, and [`kind`](https://kind.sigs.k8s.io/docs/user/quick-start/#installation) v0.32.0 or later.

2. Create a local kind cluster. To use a Kubernetes cluster that you already run, at version 1.37 or later, skip this step.
   ```bash
   kind create cluster --name kagent --image kindest/node:v1.37.0
   ```

3. Set the API key of your model provider, then install the kagent CLI and run it. `kagent install` sets up the CRDs, Agent Substrate, a development PostgreSQL database, and kagent, and takes a few minutes.

   {{< tabs >}}
   {{% tab name="OpenAI" %}}
   {{% version include-if="1.0.x" %}}
   OpenAI retired `gpt-5-mini`, the model that `kagent install` sets up for OpenAI in kagent 1.0.2 and earlier, so the following commands set `gpt-6.1-terra` in a Helm values file. For more information, see [Install with CLI]({{< link path="quickstart#install-kagent" >}}).

   ```bash
   export OPENAI_API_KEY="your-api-key-here"
   cat > kagent-values.yaml <<EOF
   providers:
     openAI:
       model: gpt-6.1-terra
   EOF
   cat > kagent-config.yaml <<EOF
   install:
     kagent:
       valuesFiles: [kagent-values.yaml]
   EOF
   curl -sL https://kagent.dev/install | bash && kagent --config kagent-config.yaml install
   ```
   {{% /version %}}
   {{% version exclude-if="1.0.x" %}}
   ```bash
   export OPENAI_API_KEY="your-api-key-here"
   curl -sL https://kagent.dev/install | bash && kagent install
   ```
   {{% /version %}}
   {{% /tab %}}

   {{% tab name="Anthropic" %}}
   ```bash
   export ANTHROPIC_API_KEY="your-api-key-here"
   curl -sL https://kagent.dev/install | bash && kagent install --provider Anthropic
   ```
   {{% /tab %}}

   {{% tab name="Gemini" %}}
   ```bash
   export GOOGLE_API_KEY="your-api-key-here"
   curl -sL https://kagent.dev/install | bash && kagent install --provider Gemini
   ```
   {{% /tab %}}

   {{< /tabs >}}

4. Check that the kagent pods run. Every pod reports `Running`.
   ```bash
   kubectl get pods -n kagent
   ```
