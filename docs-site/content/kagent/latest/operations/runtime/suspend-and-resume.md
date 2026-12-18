---
title: Suspend and resume
description: Learn how Agent Substrate suspends idle Actors to snapshots and resumes them on demand.
weight: 20
author: kagent.dev
aliases:
  - /kagent/latest/about/substrate-runtime/suspend-and-resume/
  - /kagent/latest/substrate-runtime/suspend-and-resume/
---

{{< reuse "kagent-docs/pages/about/substrate-runtime/suspend-and-resume.md" >}}

## Idle wakeups and interrupted resumes {#idle-wakeups-and-interrupted-resumes}

A Session still suspends at every turn boundary. When its Actor wakes and receives no work, the runtime reports the Session as idle after the idle timeout, and the controller suspends the Actor again. To change the timeout, see [Controller configuration]({{< link path="operations/run-and-maintain/operational-considerations#controller-configuration" >}}).

A failed or canceled send can interrupt an Actor while it is resuming. When the runtime did not accept the message, kagent queues resume recovery for the Actor and does not replay the message. Each recovery retries for up to two minutes, and each controller replica runs up to eight recoveries at once. When the queue is full or the two minutes run out, kagent abandons the recovery and increments `kagent_session_resume_abandoned_total`. A later send can still resume the Actor.

For how kagent handles an Actor that crashes during a turn, see [Node operations]({{< link path="operations/run-and-maintain/operational-considerations#node-operations" >}}).
