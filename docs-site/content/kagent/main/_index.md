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
# Paths are relative to this page. Each entry is the section or page that it
# names, so the content tree, the URL, the breadcrumbs, and the search results
# all follow the nav: a page listed under Features lives under features/. When
# you add a page, put it in the directory of the nav entry that lists it.
sidebar:
  - group: Get started
    items:
      - title: Quickstart
        page: quickstart
      - title: Deploy an agent
        page: deploy-an-agent
      - title: Skills for AI assistants
        page: ai-assistants
  - group: Documentation
    items:
      - title: About
        page: about
        tree: true
      - title: Setup
        page: setup
        items:
          - title: Install
            page: setup/helm
          - title: Advanced Install
            page: setup/installation
          - title: Configure models
            page: setup/model-providers
            tree: true
      - title: Tutorials
        page: tutorials
        # One section per category. Keep them in step with the sections on
        # tutorials/_index.md.
        items:
          - title: Use cases
            page: tutorials/use-cases
            items:
              - page: tutorials/use-cases/personal-assistant
              - page: tutorials/use-cases/k8s-sre
              - page: tutorials/use-cases/sandbox-coding-agent
              - page: tutorials/use-cases/scheduled-agent
              - page: tutorials/use-cases/cve-agent
              - page: tutorials/use-cases/documentation-agent
          - title: Build and configure
            page: tutorials/build-and-configure
            items:
              - page: tutorials/build-and-configure/build-an-agent
              - page: tutorials/build-and-configure/add-a-model
              - page: tutorials/build-and-configure/prompt-library
              - page: tutorials/build-and-configure/schedule-an-agent
              - page: tutorials/build-and-configure/human-in-the-loop
          - title: Add tools and skills
            page: tutorials/add-tools-and-skills
            items:
              - page: tutorials/add-tools-and-skills/add-an-mcp-server
              - page: tutorials/add-tools-and-skills/add-a-skill
              - page: tutorials/add-tools-and-skills/add-a-plugin
              - title: Skills in depth
                page: tutorials/add-tools-and-skills/skills
          - title: Connect agents
            page: tutorials/connect-agents
            items:
              - page: tutorials/connect-agents/agent-delegation
              - page: tutorials/connect-agents/a2a-agents
              - page: tutorials/connect-agents/a2a-byo
          - title: Run agents safely
            page: tutorials/run-agents-safely
            items:
              - page: tutorials/run-agents-safely/sandbox-template
              - page: tutorials/run-agents-safely/agent-substrate
              - page: tutorials/run-agents-safely/egress-policy
              - page: tutorials/run-agents-safely/agentgateway
      - title: Features
        page: features
        items:
          - page: features/agents
            tree: true
          - page: features/skills-and-mcp
            tree: true
          - page: features/sandboxes
            tree: true
          - title: Schedules
            page: features/schedules
          - title: Policies
            page: features/policies
          - title: MCP server
            page: features/mcp-server
            tree: true
          - page: features/ui
            tree: true
      - title: Operations
        page: operations
        items:
          - title: Runtime
            page: operations/runtime
            tree: true
          - page: operations/observability
            tree: true
          - title: Run and maintain
            page: operations/run-and-maintain
            tree: true
      - title: Reference
        page: reference
        tree: true
      - title: Release notes
        page: release-notes
        tree: true
---

{{< landing-hero title="Run Agent Substrate with kagent" ui-nav="Dashboard|Agents|Schedules|Models|MCP Servers|Policies" ui-product="kagent" ui-heading="Dashboard" ui-text="Overview of agents, models, and recent activity." ui-tiles="Agents::42::42 ready|Model configurations::6|MCP servers::14" >}}

{{< cards cols="3" >}}
  {{< card title="Quickstart" path="/quickstart/" icon="terminal" >}}
  {{< card title="Setup" path="/setup/" icon="download" >}}
  {{< card title="Documentation" path="/tutorials/" icon="book-open" >}}
{{< /cards >}}

## What is kagent?

{{< landing-split figure="kagent/substrate-diagram.html" >}}
kagent and Agent Substrate run AI agents on Kubernetes together. Agent Substrate is the runtime: it gives every agent its own sandbox, puts it to sleep while it waits, and wakes it in less than 500 milliseconds. kagent is the control plane on top, so platform teams get one place to deploy, manage, and govern the agents that Agent Substrate runs.

[Learn more →]({{< link path="about/what-is-kagent" >}})
{{< /landing-split >}}

## Quick start

On a Kubernetes cluster at version 1.37 or later, with [`kubectl`](https://kubernetes.io/docs/tasks/tools/#kubectl) and [`helm`](https://helm.sh/docs/intro/install/) 3 installed, one command installs the kagent CLI, Agent Substrate, and kagent. This example uses OpenAI.

```bash
export OPENAI_API_KEY="your-api-key-here"
curl -sL https://kagent.dev/install | bash && kagent install
```

To create a local kind cluster first, use another model provider, or open the dashboard, follow the [Quickstart]({{< link path="quickstart" >}}). To install with Helm or for production, see [Install kagent]({{< link path="setup" >}}). Then [deploy an agent]({{< link path="deploy-an-agent" >}}).

## Get started

Build a working agent in the kagent UI. Start with Build an agent, and then give it a model, tools, a schedule, or an approval step.

{{< cards cols="3" >}}
  {{< card title="Build an agent" subtitle="Start here. Create your first agent from one form." path="/tutorials/build-and-configure/build-an-agent/" icon="/icons/tutorial-agent.svg" >}}
  {{< card title="Add a model" subtitle="Run an agent on a second provider." path="/tutorials/build-and-configure/add-a-model/" icon="/icons/tutorial-model.svg" >}}
  {{< card title="Add an MCP server" subtitle="Give any agent tools from a server." path="/tutorials/add-tools-and-skills/add-an-mcp-server/" icon="/icons/tutorial-mcp.svg" >}}
  {{< card title="Schedule an agent" subtitle="Run an agent automatically." path="/tutorials/build-and-configure/schedule-an-agent/" icon="/icons/tutorial-schedule.svg" >}}
  {{< card title="Human in the loop" subtitle="Make an agent ask before it runs a tool." path="/tutorials/build-and-configure/human-in-the-loop/" icon="/icons/tutorial-approval.svg" >}}
  {{< card title="Tutorials" subtitle="Every use case and single-task tutorial." path="/tutorials/" icon="/icons/tutorial-plugin.svg" >}}
{{< /cards >}}

## Popular use cases

Real agents, each built from start to finish. Each use case takes you from an empty installation to an agent that you can use. For more, see [Use cases]({{< link path="tutorials/use-cases" >}}).

{{< tile-grid cols="3" >}}
  {{< tile title="Build a sandbox coding agent" page="tutorials/use-cases/sandbox-coding-agent" image="img/kagent-tutorial-code-runner.png" text="An agent that writes Python, runs it in an isolated Sandbox, reports the output, and cleans up after itself." >}}
  {{< tile title="Build a K8s SRE" page="tutorials/use-cases/k8s-sre" image="img/kagent-tutorial-k8s-sre.png" text="An agent that reads the cluster on its own to find out what is wrong, and asks for your approval before it changes anything." >}}
  {{< tile title="Build a personal AI assistant" page="tutorials/use-cases/personal-assistant" image="img/kagent-tutorial-personal-assistant.png" text="An assistant with a personality of its own, a weather tool, and a morning routine that runs without you asking." >}}
  {{< tile title="Build a scheduled agent" page="tutorials/use-cases/scheduled-agent" image="img/kagent-tutorial-scheduled-agent.png" text="An agent that writes a cluster health report every day and leaves it for you to read." >}}
  {{< tile title="Build a CVE agent" page="tutorials/use-cases/cve-agent" image="img/kagent-tutorial-cve-agent.png" text="An agent that reads the CISA catalog of exploited vulnerabilities and reports the newest entries." >}}
  {{< tile title="Build a documentation agent" page="tutorials/use-cases/documentation-agent" image="img/kagent-tutorial-documentation-agent.png" text="An agent that searches your own documentation, crawled into a vector database and served over MCP." >}}
{{< /tile-grid >}}

## What's new in 1.0

{{< reuse "kagent-docs/snippets/name-product.md" >}} 1.0 moves the runtime from Kubernetes Deployments to [Agent Substrate](https://github.com/agent-substrate/substrate), introducing Harness, AgentTemplate, and Agent as the new API surface, with a Session for each running conversation. For a summary of what changed in 1.0, see the [Release notes]({{< link path="release-notes/1.0#100" >}}).