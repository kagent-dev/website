---
title: Tutorials
description: Learn kagent by building, with use cases to follow from start to finish, short tutorials for single tasks, and examples that put several features together.
weight: 6
author: kagent.dev
# This page lays out its own path and cards, so skip the auto-generated child grid.
disableCards: true
aliases:
  - /kagent/latest/examples/
  - /kagent/latest/get-started/
---

{{< tutorial-banner title="Learn kagent by building" text="Pick a use case and follow it from an empty installation to a working agent, or go straight to the one task that you need." cta="Start with a personal AI assistant" page="use-cases/personal-assistant" >}}

## Use cases

Real agents, each built from start to finish. Pick any one. If you are new to kagent, start with the personal AI assistant. To look up how a feature works rather than build with it, see [Features]({{< link path="features" >}}).

{{< tile-grid cols="3" >}}
  {{< tile title="Build a personal AI assistant" page="use-cases/personal-assistant" image="img/kagent-tutorial-personal-assistant.png" text="An assistant with a personality of its own, a weather tool, and a morning routine that runs without you asking." note="Best place to start" >}}
  {{< tile title="Build a K8s SRE" page="use-cases/k8s-sre" image="img/kagent-tutorial-k8s-sre.png" text="An agent that reads the cluster on its own to find out what is wrong, and asks for your approval before it changes anything." note="You learn: tool selection and approval" >}}
  {{< tile title="Build a sandbox coding agent" page="use-cases/sandbox-coding-agent" image="img/kagent-tutorial-code-runner.png" text="An agent that writes Python, runs it in an isolated Sandbox, reports the output, and cleans up after itself." note="You learn: sandbox templates and tools" >}}
  {{< tile title="Build a scheduled agent" page="use-cases/scheduled-agent" image="img/kagent-tutorial-scheduled-agent.png" text="An agent that writes a cluster health report every day and leaves it for you to read." note="You learn: schedules and run history" >}}
  {{< tile title="Build a CVE agent" page="use-cases/cve-agent" image="img/kagent-tutorial-cve-agent.png" text="An agent that reads the CISA catalog of exploited vulnerabilities and reports the newest entries." note="You learn: built-in tools and outside access" >}}
  {{< tile title="Build a documentation agent" page="use-cases/documentation-agent" image="img/kagent-tutorial-documentation-agent.png" text="An agent that searches your own documentation, crawled into a vector database and served over MCP." note="You learn: retrieval over MCP, from the command line" >}}
{{< /tile-grid >}}

Each tutorial in the following sections covers one task and takes a few minutes. Examples go further: each puts several features together, mostly from the command line.

## Build and configure

Create an agent, then change how and when it runs.

{{< cards cols="3" >}}
  {{< card title="Build an agent" subtitle="Create an agent from one form, then a shared template." path="/tutorials/build-and-configure/build-an-agent/" icon="/icons/tutorial-agent.svg" >}}
  {{< card title="Add a model" subtitle="Run an agent on a second provider." path="/tutorials/build-and-configure/add-a-model/" icon="/icons/tutorial-model.svg" >}}
  {{< card title="Create a prompt library" subtitle="Keep reusable prompt text in one place." path="/tutorials/build-and-configure/prompt-library/" icon="/icons/tutorial-prompts.svg" >}}
  {{< card title="Schedule an agent" subtitle="Run an agent automatically." path="/tutorials/build-and-configure/schedule-an-agent/" icon="/icons/tutorial-schedule.svg" >}}
  {{< card title="Human in the loop" subtitle="Make an agent ask before it runs a tool." path="/tutorials/build-and-configure/human-in-the-loop/" icon="/icons/tutorial-approval.svg" >}}
{{< /cards >}}

## Add tools and skills

Give an agent tools from an MCP server, and know-how that it can reuse.

{{< cards cols="2" >}}
  {{< card title="Add an MCP server" subtitle="Register a server and give its tools to an agent." path="/tutorials/add-tools-and-skills/add-an-mcp-server/" icon="/icons/tutorial-mcp.svg" >}}
  {{< card title="Add a skill" subtitle="Package know-how as a skill and attach it." path="/tutorials/add-tools-and-skills/add-a-skill/" icon="/icons/tutorial-skill.svg" >}}
  {{< card title="Add a plugin" subtitle="Ship several skills together as one plugin." path="/tutorials/add-tools-and-skills/add-a-plugin/" icon="/icons/tutorial-plugin.svg" >}}
  {{< card title="Skills in depth" subtitle="Example: how skills load at run time, new versions, plugins, and troubleshooting." path="/tutorials/add-tools-and-skills/skills/" icon="/icons/example-skills.svg" >}}
{{< /cards >}}

## Connect agents

Have agents hand work to each other, and call any agent over the Agent2Agent (A2A) protocol.

{{< cards cols="3" >}}
  {{< card title="Delegate work to another agent" subtitle="Example: bind one AgentTemplate to another as a subagent tool." path="/tutorials/connect-agents/agent-delegation/" icon="/icons/example-delegation.svg" >}}
  {{< card title="Call an agent over A2A" subtitle="Example: read an Agent's card, send it a message, and stream a reply." path="/tutorials/connect-agents/a2a-agents/" icon="/icons/example-a2a.svg" >}}
  {{< card title="Run your own agent image" subtitle="Example: run a BYO agent image on a byo Harness." path="/tutorials/connect-agents/a2a-byo/" icon="/icons/example-byo.svg" >}}
{{< /cards >}}

## Run agents safely

Run code in isolation, see how Agent Substrate suspends and forks a Session, and control what an agent can reach.

{{< cards cols="2" >}}
  {{< card title="Set up a sandbox template" subtitle="Create a template and run a command in a Sandbox." path="/tutorials/run-agents-safely/sandbox-template/" icon="/icons/tutorial-sandbox.svg" >}}
  {{< card title="Agent Substrate" subtitle="Example: suspend an Actor, checkpoint its state, and fork a Session." path="/tutorials/run-agents-safely/agent-substrate/" icon="/icons/example-substrate.svg" >}}
  {{< card title="Create a policy" subtitle="Create an egress policy and attach it." path="/tutorials/run-agents-safely/egress-policy/" icon="/icons/tutorial-policy.svg" >}}
  {{< card title="Block PII in model requests" subtitle="Example: add an agentgateway prompt guard in front of a model." path="/tutorials/run-agents-safely/agentgateway/" icon="/icons/example-gateway.svg" >}}
{{< /cards >}}
