---
title: kagent
linkTitle: "kagent main"
description: Explore concepts, guides, and reference docs for running declarative AI agents on Kubernetes with Agent Substrate, from install through day-two operations.
weight: 10
author: kagent.dev
# The landing page lays out its own cards, so skip the auto-generated child grid.
disableCards: true
# Left nav for this version, in two groups (the grouped sidebar of
# docs-theme-extras; see its docs/content/configuration/docs-navigation.md).
# Paths are relative to this page. Pages keep their URLs; this list only
# decides where they show up in the nav.
sidebar:
  - group: Get started
    items:
      - title: Overview
        page: "."
      - title: Quickstart
        page: setup
      - title: Deploy an agent
        page: deploy-an-agent
  - group: Documentation
    items:
      - title: About
        page: about
        # Listed one by one so the two architecture pages sit directly under
        # About, without their Architecture subsection.
        items:
          - page: about/what-is-kagent
          - page: about/core-concepts
          - page: about/architecture/agent-substrate
          - page: about/architecture/kagent
      - title: Setup
        page: install
        items:
          - title: Install with Helm
            page: setup/helm
          - title: Advanced Install
            page: setup/installation
          - title: Configure models
            page: setup/model-providers
            tree: true
      - title: Guides and Tutorials
        page: get-started
        # Categories: each links to its section of the Guides and Tutorials
        # page (the `anchor`) and lists its guides and tutorials. Keep them
        # in step with the sections on get-started/_index.md. The examples
        # keep their URLs under examples/, whose own page is sidebarHidden.
        items:
          - title: Use cases
            page: get-started
            anchor: use-cases
            items:
              - page: get-started/personal-assistant
              - page: get-started/k8s-sre
              - page: get-started/sandbox-coding-agent
              - page: get-started/scheduled-agent
              - page: get-started/cve-agent
              - page: examples/documentation-agent
          - title: Agents
            page: get-started
            anchor: agents
            items:
              - page: get-started/build-an-agent
              - page: get-started/add-a-model
              - page: get-started/prompt-library
              - page: get-started/schedule-an-agent
              - page: get-started/human-in-the-loop
          - title: Tools and skills
            page: get-started
            anchor: tools-and-skills
            items:
              - page: get-started/add-an-mcp-server
              - page: get-started/add-a-skill
              - page: get-started/add-a-plugin
              - title: Skills in depth
                page: examples/skills
          - title: Multi-agent and A2A
            page: get-started
            anchor: multi-agent-and-a2a
            items:
              - page: examples/agent-delegation
              - page: examples/a2a-agents
              - page: examples/a2a-byo
          - title: Sandboxes and security
            page: get-started
            anchor: sandboxes-and-security
            items:
              - page: get-started/sandbox-template
              - page: examples/agent-substrate
              - page: get-started/egress-policy
              - page: examples/agentgateway
      - title: Features
        page: features
        items:
          - page: agents
            tree: true
          - page: skills-and-mcp
            tree: true
          - page: sandboxes
            tree: true
            hide: [sandboxes/mcp-clients]
          - title: Schedules
            page: agents/scheduled-runs
          - title: Policies
            page: agents/egress-policies
          - title: MCP server
            page: mcp-server
            items:
              - title: Use agents from an MCP client
                page: examples/agents-via-mcp
              - title: Use sandboxes from an MCP client
                page: sandboxes/mcp-clients
          - page: ui
            tree: true
      - title: Operations
        page: operate
        items:
          - title: Runtime
            page: about/substrate-runtime
            tree: true
          - page: observability
            tree: true
          - title: Run and maintain
            page: operations
            tree: true
      - title: Reference
        page: reference
        tree: true
        hide: [reference/release-notes]
      - title: Release notes
        page: reference/release-notes
        tree: true
---

{{< landing-hero title="Run Agent Substrate with Kagent" ui-nav="Dashboard|Agents|Schedules|Models|MCP Servers|Policies" ui-product="kagent" ui-heading="Dashboard" ui-text="Overview of agents, models, and recent activity." ui-tiles="Agents::42::42 ready|Model configurations::6|MCP servers::14" >}}

{{< cards cols="3" >}}
  {{< card title="Quickstart" path="/setup/" icon="terminal" >}}
  {{< card title="Setup" path="/install/" icon="download" >}}
  {{< card title="Documentation" path="/about/" icon="book-open" >}}
{{< /cards >}}

## What is Kagent?

{{< landing-split figure="kagent/substrate-diagram.html" >}}
kagent and Agent Substrate run AI agents on Kubernetes together. Agent Substrate is the runtime: it gives every agent its own sandbox, puts it to sleep while it waits, and wakes it in sub-milliseconds. kagent is the control plane on top, so platform teams get one place to deploy, manage, and govern the agents that Agent Substrate runs.

[Learn more →]({{< link path="about/what-is-kagent" >}})
{{< /landing-split >}}

## Quick start

Run kagent and Agent Substrate on a local kind cluster in three commands. You need [`kubectl`](https://kubernetes.io/docs/tasks/tools/#kubectl), [`helm`](https://helm.sh/docs/intro/install/) 3, [`kind`](https://kind.sigs.k8s.io/docs/user/quick-start/#installation) v0.32.0 or later, and an API key from your model provider.

1. Create a cluster.
   ```bash
   kind create cluster --name kagent --image kindest/node:v1.37.0
   ```

2. Set your API key, then install the kagent CLI and run it. `kagent install` sets up the CRDs, Agent Substrate, a development PostgreSQL database, and kagent, and takes a few minutes.

   {{< tabs >}}
   {{% tab name="OpenAI" %}}
   ```bash
   export OPENAI_API_KEY="your-api-key-here"
   curl -sL https://kagent.dev/install | bash && kagent install
   ```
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

   {{% tab name="Ollama" %}}
   ```bash
   export OLLAMA_API_KEY="your-api-key-here"
   curl -sL https://kagent.dev/install | bash && kagent install --provider Ollama
   ```
   {{% /tab %}}
   {{< /tabs >}}

3. Open the dashboard at `http://localhost:8082`.
   ```bash
   kagent dashboard
   ```

For every step in detail, see the [Quickstart]({{< link path="setup" >}}). To install with Helm or for production, see [Install kagent]({{< link path="install" >}}). Then [deploy an agent]({{< link path="deploy-an-agent" >}}).

## Get Started

Build a working agent in the kagent UI. Start with Build an Agent, or pick a project that takes you from an empty installation to an agent that you can use.

{{< cards cols="3" >}}
  {{< card title="Build an Agent" subtitle="Start here. Create your first agent from one form." path="/get-started/build-an-agent/" icon="/icons/tutorial-agent.svg" >}}
  {{< card title="Build a personal AI assistant" subtitle="A personality, a weather tool, and a morning routine." path="/get-started/personal-assistant/" icon="/icons/tutorial-prompts.svg" >}}
  {{< card title="Build a K8s SRE" subtitle="Investigates your cluster and asks before it acts." path="/get-started/k8s-sre/" icon="/icons/tutorial-policy.svg" >}}
  {{< card title="Build a sandbox coding agent" subtitle="Writes code and runs it in an isolated Sandbox." path="/get-started/sandbox-coding-agent/" icon="/icons/tutorial-sandbox.svg" >}}
  {{< card title="Build a scheduled agent" subtitle="Reports on your cluster every day." path="/get-started/scheduled-agent/" icon="/icons/tutorial-schedule.svg" >}}
  {{< card title="Build a CVE agent" subtitle="Reports the newest exploited vulnerabilities from CISA." path="/get-started/cve-agent/" icon="/icons/tutorial-model.svg" >}}
  {{< card title="Add an MCP server" subtitle="Give any agent tools from a server." path="/get-started/add-an-mcp-server/" icon="/icons/tutorial-mcp.svg" >}}
  {{< card title="Human in the loop" subtitle="Make an agent ask before it runs a tool." path="/get-started/human-in-the-loop/" icon="/icons/tutorial-approval.svg" >}}
  {{< card title="All tutorials" subtitle="Every project and single-task tutorial." path="/get-started/" icon="/icons/tutorial-plugin.svg" >}}
{{< /cards >}}

## What's new in 1.0

{{< reuse "kagent-docs/snippets/name-product.md" >}} 1.0 moves the runtime from Kubernetes Deployments to [Agent Substrate](https://github.com/agent-substrate/substrate), introducing Harness, AgentTemplate, and Agent as the new API surface, with a Session for each running conversation. For a summary of what changed in 1.0, see the [Release notes]({{< link path="reference/release-notes/1.0#100" >}}).