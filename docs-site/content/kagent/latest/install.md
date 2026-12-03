---
title: Set up kagent
# Sidebar label under Documentation (see the `sidebar` list on this version's
# landing page), where Install with Helm, Advanced Install, and Configure models
# sit under it. The Quickstart, under Get started, is the fastest of the paths
# that this page lists.
linkTitle: Setup
description: Install kagent and Agent Substrate, on a local kind cluster or on a Kubernetes cluster that you already run, with the kagent CLI or with Helm, then connect your model providers.
weight: 4
author: kagent.dev
sidebarHidden: true
---

{{< tutorial-banner text="Every installation puts the same pieces in your cluster: the CRDs, Agent Substrate, a PostgreSQL database, and kagent. Pick the path that fits where you install and how you manage the cluster." cta="Start with the Quickstart" page="setup" art="logo" flow="CRDs::the kagent API|Agent Substrate::sandboxed compute|PostgreSQL::kagent state|kagent::controller and UI" >}}

## Choose a path

| | Local kind cluster | Kubernetes cluster that you already run |
|---|---|---|
| **kagent CLI** | [Quickstart]({{< link path="setup" >}}) | [Quickstart]({{< link path="setup" >}}), then [Customize the CLI installation]({{< link path="setup/installation#customize-the-cli-installation" >}}) |
| **Helm** | [Install with Helm]({{< link path="setup/helm" >}}) | [Install with Helm]({{< link path="setup/helm" >}}) |
| **Production** | | [Advanced Install]({{< link path="setup/installation#install-with-helm" >}}): your own PostgreSQL and certificates |

{{< cards cols="3" >}}
  {{< card title="Quickstart" subtitle="One command with the kagent CLI, on a kind cluster or your own. A development database is included." path="/setup/" icon="terminal" >}}
  {{< card title="Install with Helm" subtitle="Helm and kubectl only, in five steps, on a development database." path="/setup/helm/" icon="cube" >}}
  {{< card title="Advanced Install" subtitle="Customize the CLI installation, or install each chart against your own PostgreSQL." path="/setup/installation/" icon="adjustments" >}}
{{< /cards >}}

## Configure models

Agents call a model through a ModelConfig. The Quickstart and Helm installs create one for the provider that you pick, and you can add more providers at any time.

{{< cards cols="1" >}}
  {{< card title="Configure models" subtitle="Connect kagent to OpenAI, Anthropic, Gemini, Ollama, a cloud provider, or a model service of your own." path="/setup/model-providers/" icon="sparkles" >}}
{{< /cards >}}

## After you install

{{< cards cols="2" >}}
  {{< card title="Verify the installation" subtitle="Check that every component runs and that the UI answers." path="/setup/installation/#verify-the-installation" icon="clipboard-check" >}}
  {{< card title="Deploy an agent" subtitle="Create your first agent in the kagent UI or as YAML." path="/deploy-an-agent/" icon="user-group" >}}
  {{< card title="Upgrade or uninstall" subtitle="Move to a later release, or remove kagent from the cluster." path="/operations/upgrade/" icon="arrow-circle-up" >}}
{{< /cards >}}
