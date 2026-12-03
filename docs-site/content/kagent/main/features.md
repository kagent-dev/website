---
title: Features
description: Configure what your agents can do and where they run, from the agent itself to its tools, sandboxes, schedules, policies, and models.
weight: 35
author: kagent.dev
# Hub page for the Features stage of the docs sub-navigation. Each area keeps
# its own section in the left nav, so this page stays out of it.
sidebarHidden: true
---

{{< tutorial-banner cta="Start with Agents" page="agents" flow="Agents|Skills and MCP|Sandboxes|Schedules|Policies|MCP server|Models|UI" >}}

{{< cards cols="3" >}}
  {{< card title="Agents" subtitle="Configure how an agent runs and what it knows, from its harness to its prompt and memory." path="/agents/" icon="user-group" >}}
  {{< card title="Skills and MCP" subtitle="Give an agent capabilities through skills and Model Context Protocol tools." path="/skills-and-mcp/" icon="puzzle" >}}
  {{< card title="Sandboxes" subtitle="Run commands and work with files in isolated environments created on demand." path="/sandboxes/" icon="cube-transparent" >}}
  {{< card title="Schedules" subtitle="Run an agent on a cron schedule, with a fresh Session for each run." path="/agents/scheduled-runs/" icon="clock" >}}
  {{< card title="Policies" subtitle="Grant an agent or sandbox access to outside hosts, and inject credentials into those requests." path="/agents/egress-policies/" icon="shield-check" >}}
  {{< card title="MCP server" subtitle="Work with your agents and Sandboxes from Claude Code, Codex, Cursor, or any MCP client." path="/mcp-server/" icon="chat-alt-2" >}}
  {{< card title="Models" subtitle="Connect kagent to an LLM provider with a ModelConfig resource." path="/setup/model-providers/" icon="sparkles" >}}
  {{< card title="UI" subtitle="Open the kagent UI, read what each page reports, and serve it behind a reverse proxy." path="/ui/" icon="desktop-computer" >}}
{{< /cards >}}
