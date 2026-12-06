---
title: Suspend and resume
description: Learn how Agent Substrate suspends idle Actors to snapshots and resumes them on demand.
weight: 20
author: kagent.dev
aliases:
  - /kagent/main/substrate-runtime/suspend-and-resume/
---

{{< reuse "kagent-docs/pages/about/substrate-runtime/suspend-and-resume.md" >}}

## Idle wakeups and interrupted resumes {#idle-wakeups-and-interrupted-resumes}

A Session still suspends at normal turn boundaries. If its Actor wakes and receives no work, the runtime waits for `config.runtimeDefaults.idleTimeout` and then reports the Session as idle so that the controller can suspend the Actor again. The default timeout is `300s`. Setting the timeout to `0s` disables this wakeup path. Existing Sessions keep the timeout from their pinned runtime revision.

A failed or canceled send can interrupt an Actor while it is resuming. When the runtime did not accept the message, kagent queues resume recovery for the same Actor and does not replay the user's message. Recovery uses a two-minute budget and up to eight attempts per controller replica. If the queue is full or the budget expires, `kagent_session_resume_abandoned_total` increases. A later send can still resume the Actor.
