---
title: Quickstart
linkTitle: Quickstart
description: Install kagent and configure the model providers that your agents use.
weight: 5
author: kagent.dev
# This page lays out its own cards, so skip the auto-generated child grid.
disableCards: true
# Tab groups with the same tab names switch together, so picking a provider for
# the API key also picks it for the install command.
tabs:
  sync: true
---

{{< tutorial-banner title="Quickstart" text="Install kagent and Agent Substrate on your Kubernetes cluster with one command, then open the dashboard and build your first agent." cta="Install with CLI" anchor="install-kagent" art="logo" >}}

{{% panel title="Before you begin" id="before-you-begin" %}}
1. Install the following tools.
   * [`kubectl`](https://kubernetes.io/docs/tasks/tools/#kubectl), the Kubernetes command line tool.
   * [`helm`](https://helm.sh/docs/intro/install/) 3, the Kubernetes package manager. The kagent CLI runs `helm` to install each chart.
   * [`kind`](https://kind.sigs.k8s.io/docs/user/quick-start/#installation) v0.32.0 or later, only if you create a local cluster.

2. Have a Kubernetes cluster at version **1.37 or later**.

   {{< tabs >}}
   {{% tab name="Local Kind" %}}
   Create a local kind cluster.<span class="kind-tab-marker"></span>
   ```bash
   kind create cluster --name kagent --image kindest/node:v1.37.0
   ```
   {{% /tab %}}

   {{% tab name="Kubernetes" %}}
   You do not need to change the API server configuration.

   Confirm that the cluster serves the required APIs.
   ```bash
   kubectl api-resources --api-group=certificates.k8s.io
   ```

   Example output:
   ```console
   NAME                           SHORTNAMES   APIVERSION               NAMESPACED   KIND
   certificatesigningrequests     csr          certificates.k8s.io/v1   false        CertificateSigningRequest
   clustertrustbundles                         certificates.k8s.io/v1   false        ClusterTrustBundle
   podcertificaterequests                      certificates.k8s.io/v1   true         PodCertificateRequest
   ```
   {{% /tab %}}
   {{< /tabs >}}

3. Set the API key of your model provider.

   {{< tabs >}}
   {{% tab name="OpenAI" %}}
   ```bash
   export OPENAI_API_KEY="your-api-key-here"
   ```
   {{% /tab %}}

   {{% tab name="Anthropic" %}}
   ```bash
   export ANTHROPIC_API_KEY="your-api-key-here"
   ```
   {{% /tab %}}

   {{% tab name="Gemini" %}}
   ```bash
   export GOOGLE_API_KEY="your-api-key-here"
   ```
   {{% /tab %}}


   {{% tab name="Others" %}}
   For every other provider, such as Ollama, xAI, Azure OpenAI, Amazon Bedrock, Google Vertex AI, or a provider of your own, see [Configure model providers]({{< link path="setup/model-providers" >}}).
   {{% /tab %}}
   {{< /tabs >}}

For the full requirements, see [Advanced Install]({{< link path="setup/installation#before-you-begin" >}}).
{{% /panel %}}

{{% panel title="Install with CLI" id="install-kagent" %}}
The CLI installation suits evaluation, because it deploys a development PostgreSQL database. To pin a release or pass your own chart values, see [Customize the CLI installation]({{< link path="setup/installation#customize-the-cli-installation" >}}).

1. Install the kagent CLI and run it. The first command downloads the `kagent` CLI. The second installs the CRDs, Agent Substrate, a development PostgreSQL database, and kagent into your cluster, and takes a few minutes. `kagent install` reads the API key that you set in [Before you begin](#before-you-begin), and uses OpenAI unless you name another provider in the `--provider` flag.

   {{< tabs >}}
   {{% tab name="OpenAI" %}}
   OpenAI retired `gpt-5-mini`, the model that `kagent install` sets up for OpenAI in kagent 1.0.2 and earlier. The following commands save a Helm values file that sets `gpt-6.1-terra` instead, and a CLI configuration file that passes the values file to `kagent install`. Keep both files. You need them to [export the installation to Helm]({{< link path="operations/run-and-maintain/export-to-helm" >}}) later.

   ```bash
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
   {{% /tab %}}

   {{% tab name="Anthropic" %}}
   ```bash
   curl -sL https://kagent.dev/install | bash && kagent install --provider Anthropic
   ```
   {{% /tab %}}

   {{% tab name="Gemini" %}}
   ```bash
   curl -sL https://kagent.dev/install | bash && kagent install --provider Gemini
   ```
   {{% /tab %}}


   {{% tab name="Others" %}}
   `kagent install` sets up one of the providers in the other tabs. To use a different provider, install with one of them, then add yours as described in [Configure model providers]({{< link path="setup/model-providers" >}}).
   {{% /tab %}}
   {{< /tabs >}}

   <details class="doc-details">
   <summary>Password prompt, or an older kagent already installed?</summary>
   <p>The install script puts the CLI in <code>/usr/local/bin</code>, and asks for your password to write there. To install without <code>sudo</code>, into <code>$HOME/bin</code>, run the script with <code>bash -s -- --no-sudo</code>.</p>
   <p>If an older <code>kagent</code> is already on your path, your shell can keep running that one, and <code>kagent install</code> then installs the older release. Run <code>kagent version</code> and check that <code>kagent_version</code> is the release that the script downloaded.</p>
   </details>

   <div class="kind-only">

   {{< reuse-image src="img/kagent-install-cli-kind.gif" alt="A terminal creating a kind cluster, running the kagent install command, and listing the running kagent pods" caption="Figure: Installing kagent on a local kind cluster with the CLI, sped up" >}}

   </div>

2. Open the kagent dashboard. The dashboard lists your agents, models, MCP servers, and the tools that kagent discovered.

   {{< tabs >}}
   {{% tab name="macOS" %}}
   ```bash
   kagent dashboard
   ```

   The command forwards the UI to `http://localhost:8082` and opens it in your browser.
   {{% /tab %}}

   {{% tab name="Linux and Windows" %}}
   ```bash
   kubectl port-forward -n kagent svc/kagent-ui 8082:8080
   ```

   Open `http://localhost:8082` in your browser. On these platforms, `kagent dashboard` only prints this command.
   {{% /tab %}}
   {{< /tabs >}}

   {{< reuse-image src="img/kagent-ui-dashboard.png" srcDark="img/kagent-ui-dashboard-dark.png" alt="The kagent dashboard after a fresh installation" caption="Figure: The kagent dashboard after a fresh installation" >}}

Then [build your first agent]({{< link path="build-your-first-agent" >}}).
{{% /panel %}}

{{% panel title="Next steps" id="next-steps" %}}
{{< cards cols="3" >}}
  {{< card title="Build your first agent" path="/build-your-first-agent/" >}}
  {{< card title="Verify the installation" path="/setup/installation/#verify-the-installation" >}}
  {{< card title="Configure model providers" path="/setup/model-providers/" >}}
{{< /cards >}}
{{% /panel %}}
