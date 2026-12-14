---
title: Operations
description: Run kagent day to day, from the runtime that hosts your agents to observability, upgrades, and moving off 0.x.
# The page lays out its own cards, so skip the auto-generated child grid.
disableCards: true
weight: 85
author: kagent.dev
aliases:
  - /kagent/latest/operate/
---

{{< tutorial-banner cta="Start with the Substrate runtime" page="runtime" >}}

{{< cards cols="2" >}}
  {{< card title="Runtime" subtitle="How Agent Substrate isolates, suspends, and resumes the Actors that run your agents." path="/operations/runtime/" icon="server" >}}
  {{< card title="Observability" subtitle="Set up an OpenTelemetry stack and review the traces, metrics, and logs that kagent reports." path="/operations/observability/" icon="chart-bar" >}}
  {{< card title="Operations" subtitle="Run, tune, and maintain a kagent installation after it is up." path="/operations/run-and-maintain/" icon="cog" >}}
  {{< card title="Migrate from 0.x" subtitle="Move an existing 0.x installation and its resources to kagent 1.0." path="/operations/run-and-maintain/upgrade-from-0x/" icon="arrow-circle-up" >}}
{{< /cards >}}
