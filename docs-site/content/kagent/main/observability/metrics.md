---
title: Metrics
description: Scrape the kagent controller's Prometheus metrics, export Agent Substrate metrics over OpenTelemetry, and review what each metric measures.
weight: 40
author: kagent.dev
---

{{< reuse "kagent-docs/pages/observability/metrics.md" >}}

## Session lifecycle counters {#session-lifecycle-counters}

The controller also reports counters for Session suspension and interrupted resume recovery.

| Metric | Type | Measures |
| ------ | ---- | -------- |
| `kagent_session_quiescence_failed_total` | Counter | Session suspension attempts that failed after the controller claimed the work. A rising value can indicate a Session that cannot suspend and refuses sends until recovery succeeds. |
| `kagent_session_resume_abandoned_total` | Counter | Interrupted Actor resumes that a controller replica abandoned because its queue was full or the two-minute recovery budget expired. The counter uses the `kagent_session_resume_drop_reason` label. |
