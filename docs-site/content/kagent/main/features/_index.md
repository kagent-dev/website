---
title: Features
description: Configure what your agents can do and where they run, from the agent itself to its tools, sandboxes, schedules, policies, and models.
# The page lays out its own cards, so skip the auto-generated child grid.
disableCards: true
weight: 35
author: kagent.dev
sidebarHidden: true
---

{{< tutorial-banner cta="Start with Agents" page="agents" >}}

{{< cards cols="3" >}}
  {{< card title="Agents" subtitle="Configure how an agent runs and what it knows, from its harness to its prompt and memory." path="/features/agents/" icon="user-group" >}}
  {{< card title="Skills and MCP" subtitle="Give an agent capabilities through skills and Model Context Protocol tools." path="/features/skills-and-mcp/" icon="puzzle" >}}
  {{< card title="Sandboxes" subtitle="Run commands and work with files in isolated environments created on demand." path="/features/sandboxes/" icon="cube-transparent" >}}
  {{< card title="Schedules" subtitle="Run an agent on a cron schedule, with a fresh Session for each run." path="/features/schedules/" icon="clock" >}}
  {{< card title="Policies" subtitle="Grant an agent or sandbox access to outside hosts, and inject credentials into those requests." path="/features/policies/" icon="shield-check" >}}
  {{< card title="MCP server" subtitle="Work with your agents and Sandboxes from Claude Code, Codex, Cursor, or any MCP client." path="/features/mcp-server/" icon="chat-alt-2" >}}
  {{< card title="UI" subtitle="Open the kagent UI, read what each page reports, and serve it behind a reverse proxy." path="/features/ui/" icon="desktop-computer" >}}
{{< /cards >}}
