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
  - group: Documentation
    items:
      - title: About
        page: about
        tree: true
      - title: Setup
        page: setup
        items:
          - title: Install with Helm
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
  {{< card title="Documentation" path="/about/" icon="book-open" >}}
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

Build a working agent in the kagent UI. Start with Build an agent, or pick a use case that takes you from an empty installation to an agent that you can use.

{{< cards cols="3" >}}
  {{< card title="Build an agent" subtitle="Start here. Create your first agent from one form." path="/tutorials/build-and-configure/build-an-agent/" icon="/icons/tutorial-agent.svg" >}}
  {{< card title="Build a personal AI assistant" subtitle="A personality, a weather tool, and a morning routine." path="/tutorials/use-cases/personal-assistant/" icon="/icons/tutorial-prompts.svg" >}}
  {{< card title="Build a K8s SRE" subtitle="Investigates your cluster and asks before it acts." path="/tutorials/use-cases/k8s-sre/" icon="/icons/tutorial-policy.svg" >}}
  {{< card title="Build a sandbox coding agent" subtitle="Writes code and runs it in an isolated Sandbox." path="/tutorials/use-cases/sandbox-coding-agent/" icon="/icons/tutorial-sandbox.svg" >}}
  {{< card title="Build a scheduled agent" subtitle="Reports on your cluster every day." path="/tutorials/use-cases/scheduled-agent/" icon="/icons/tutorial-schedule.svg" >}}
  {{< card title="Build a CVE agent" subtitle="Reports the newest exploited vulnerabilities from CISA." path="/tutorials/use-cases/cve-agent/" icon="/icons/tutorial-model.svg" >}}
  {{< card title="Add an MCP server" subtitle="Give any agent tools from a server." path="/tutorials/add-tools-and-skills/add-an-mcp-server/" icon="/icons/tutorial-mcp.svg" >}}
  {{< card title="Human in the loop" subtitle="Make an agent ask before it runs a tool." path="/tutorials/build-and-configure/human-in-the-loop/" icon="/icons/tutorial-approval.svg" >}}
  {{< card title="Tutorials" subtitle="Every use case and single-task tutorial." path="/tutorials/" icon="/icons/tutorial-plugin.svg" >}}
{{< /cards >}}

## What's new in 1.0

{{< reuse "kagent-docs/snippets/name-product.md" >}} 1.0 moves the runtime from Kubernetes Deployments to [Agent Substrate](https://github.com/agent-substrate/substrate), introducing Harness, AgentTemplate, and Agent as the new API surface, with a Session for each running conversation. For a summary of what changed in 1.0, see the [Release notes]({{< link path="release-notes/1.0#100" >}}).