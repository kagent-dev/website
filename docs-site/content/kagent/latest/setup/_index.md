---
title: Install kagent
linkTitle: Setup
description: Install kagent and Agent Substrate, on a local kind cluster or on a Kubernetes cluster that you already run, with the kagent CLI or with Helm, then connect your model providers.
# The page lays out its own cards, so skip the auto-generated child grid.
disableCards: true
weight: 4
author: kagent.dev
aliases:
  - /kagent/latest/install/
---

{{< tutorial-banner text="Every installation puts the same pieces in your cluster: the CRDs, Agent Substrate, a PostgreSQL database, and kagent. Pick the path that fits where you install and how you manage the cluster." cta="Start with the Quickstart" page="../quickstart" art="logo" >}}

## Choose a path

| | Local kind cluster | Kubernetes cluster that you already run |
|---|---|---|
| **kagent CLI** | [Quickstart]({{< link path="quickstart" >}}) | [Quickstart]({{< link path="quickstart" >}}), then [Customize the CLI installation]({{< link path="setup/installation#customize-the-cli-installation" >}}) |
| **Helm** | [Install with Helm]({{< link path="setup/helm" >}}) | [Install with Helm]({{< link path="setup/helm" >}}) |
| **Production** | Not recommended | [Advanced Install]({{< link path="setup/installation#install-with-helm" >}}): your own PostgreSQL and certificates |

## Configure models

Agents call a model through a ModelConfig. The Quickstart and Helm installs create one for the provider that you pick, and you can add more providers at any time.

{{< cards cols="1" >}}
  {{< card title="Configure models" subtitle="Connect kagent to OpenAI, Anthropic, Gemini, Ollama, a cloud provider, or a model service of your own." path="/setup/model-providers/" icon="sparkles" >}}
{{< /cards >}}

## After you install

{{< cards cols="2" >}}
  {{< card title="Verify the installation" subtitle="Check that every component runs and that the UI answers." path="/setup/installation/#verify-the-installation" icon="clipboard-check" >}}
  {{< card title="Build your first agent" subtitle="Create your first agent in the kagent UI or as YAML." path="/build-your-first-agent/" icon="user-group" >}}
  {{< card title="Upgrade or uninstall" subtitle="Move to a later release, or remove kagent from the cluster." path="/operations/run-and-maintain/upgrade/" icon="arrow-circle-up" >}}
{{< /cards >}}
