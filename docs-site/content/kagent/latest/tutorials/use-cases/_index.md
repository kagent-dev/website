---
title: Use cases
description: Build real agents from start to finish, each one a complete use case.
weight: 10
author: kagent.dev
# This page lists its own cards, the same ones as its section on the
# Tutorials page, so skip the auto-generated child grid.
disableCards: true
---

{{< tutorial-banner >}}

Real agents, each built from start to finish. Pick any one. If you are new to kagent, start with the personal AI assistant. To look up how a feature works rather than build with it, see [Features]({{< link path="features" >}}).

{{< tile-grid cols="3" >}}
  {{< tile title="Build a personal AI assistant" page="personal-assistant" image="img/kagent-tutorial-personal-assistant.png" text="An assistant with a personality of its own, a weather tool, and a morning routine that runs without you asking." note="Best place to start" >}}
  {{< tile title="Build a K8s SRE" page="k8s-sre" image="img/kagent-tutorial-k8s-sre.png" text="An agent that reads the cluster on its own to find out what is wrong, and asks for your approval before it changes anything." note="You learn: tool selection and approval" >}}
  {{< tile title="Build a sandbox coding agent" page="sandbox-coding-agent" image="img/kagent-tutorial-code-runner.png" text="An agent that writes Python, runs it in an isolated Sandbox, reports the output, and cleans up after itself." note="You learn: sandbox templates and tools" >}}
  {{< tile title="Build a scheduled agent" page="scheduled-agent" image="img/kagent-tutorial-scheduled-agent.png" text="An agent that writes a cluster health report every day and leaves it for you to read." note="You learn: schedules and run history" >}}
  {{< tile title="Build a CVE agent" page="cve-agent" image="img/kagent-tutorial-cve-agent.png" text="An agent that reads the CISA catalog of exploited vulnerabilities and reports the newest entries." note="You learn: built-in tools and outside access" >}}
  {{< tile title="Build a documentation agent" page="documentation-agent" image="img/kagent-tutorial-documentation-agent.png" text="An agent that searches your own documentation, crawled into a vector database and served over MCP." note="You learn: retrieval over MCP, from the command line" >}}
{{< /tile-grid >}}
