---
title: Operate
description: Run kagent day to day, from the runtime that hosts your agents to observability, upgrades, and moving off 0.x.
weight: 85
author: kagent.dev
# Hub page for the Operate stage of the docs sub-navigation. Each area keeps
# its own section in the left nav, so this page stays out of it.
sidebarHidden: true
---

{{< tutorial-banner cta="Start with the Substrate runtime" page="about/substrate-runtime" flow="Runtime::Agent Substrate|Observe::traces, metrics, logs|Run and maintain::tune and upgrade|Migrate::from 0.x" >}}

{{< cards cols="2" >}}
  {{< card title="Runtime" subtitle="How Agent Substrate isolates, suspends, and resumes the Actors that run your agents." path="/about/substrate-runtime/" icon="server" >}}
  {{< card title="Observability" subtitle="Set up an OpenTelemetry stack and review the traces, metrics, and logs that kagent reports." path="/observability/" icon="chart-bar" >}}
  {{< card title="Operations" subtitle="Run, tune, and maintain a kagent installation after it is up." path="/operations/" icon="cog" >}}
  {{< card title="Migrate from 0.x" subtitle="Move an existing 0.x installation and its resources to kagent 1.0." path="/operations/upgrade-from-0x/" icon="arrow-circle-up" >}}
{{< /cards >}}
