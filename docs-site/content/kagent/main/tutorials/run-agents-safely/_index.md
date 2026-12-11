---
title: Run agents safely
description: Run code in isolation, see how Agent Substrate suspends and forks a Session, and control what an agent can reach.
weight: 50
author: kagent.dev
# This page lists its own cards, the same ones as its section on the
# Tutorials page, so skip the auto-generated child grid.
disableCards: true
---

{{< tutorial-banner >}}

Run code in isolation, see how Agent Substrate suspends and forks a Session, and control what an agent can reach.

{{< cards cols="2" >}}
  {{< card title="Set up a sandbox template" subtitle="Create a template and run a command in a Sandbox." path="/tutorials/run-agents-safely/sandbox-template/" icon="/icons/tutorial-sandbox.svg" >}}
  {{< card title="Agent Substrate" subtitle="Example: suspend an Actor, checkpoint its state, and fork a Session." path="/tutorials/run-agents-safely/agent-substrate/" icon="/icons/example-substrate.svg" >}}
  {{< card title="Create a policy" subtitle="Create an egress policy and attach it." path="/tutorials/run-agents-safely/egress-policy/" icon="/icons/tutorial-policy.svg" >}}
  {{< card title="Block PII in model requests" subtitle="Example: add an agentgateway prompt guard in front of a model." path="/tutorials/run-agents-safely/agentgateway/" icon="/icons/example-gateway.svg" >}}
{{< /cards >}}
