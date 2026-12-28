{{< reuse "kagent-docs/snippets/name-product.md" >}} and Agent Substrate report metrics in two different ways. The kagent controller serves a Prometheus `/metrics` endpoint that Prometheus scrapes. Agent runtimes and Agent Substrate push metrics over the OpenTelemetry Protocol (OTLP) to a collector, which serves them for Prometheus to scrape. Both collection paths are off by default. The [OTel stack]({{< link path="operations/observability/otel-stack" >}}) and [Lightweight OTel stack]({{< link path="operations/observability/lightweight-otel-stack" >}}) guides turn on both collection paths and set up Prometheus to collect them.

## kagent controller metrics

### Enable the metrics endpoint

{{% version include-if="1.0.x" %}}
The controller serves its metrics over HTTPS, and accepts a scrape only from a ServiceAccount that holds the `<fullname>-metrics-reader` ClusterRole. Enabling the endpoint creates a dedicated metrics Service and that ClusterRole.
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
By default, the controller serves its metrics over HTTPS, and accepts a scrape only from a ServiceAccount that is bound to the `<fullname>-metrics-reader` ClusterRole. Enabling the endpoint creates a dedicated metrics Service and the metrics role-based access control (RBAC) resources.
{{% /version %}}

```yaml
controller:
  metrics:
    enabled: true
config:
  metrics:
    bindAddress: ":8443"
    secure: true
```

{{% version include-if="1.0.x" %}}
These two sections divide the listener from its Kubernetes packaging. `config.metrics` sets the address that the controller binds and whether it serves over HTTPS. `controller.metrics` creates the Service, the ClusterRoles, and the optional ServiceMonitor. Setting `controller.metrics.enabled` to `false` overrides `config.metrics.bindAddress` with `0`, which disables the listener as well. Change the port through `config.metrics.bindAddress`, because the chart derives the Service `targetPort` and the pod `containerPort` from it at template time.
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
These two sections divide the listener from its Kubernetes packaging. `config.metrics` sets the address that the controller binds and whether it serves over HTTPS. `controller.metrics` creates the Service and the optional ServiceMonitor. When `config.metrics.secure` is set to `true`, it also creates the metrics ClusterRoles and ClusterRoleBinding. When `controller.metrics.enabled` is set to `false`, the chart overrides `config.metrics.bindAddress` with `0`. The `0` value also turns off the listener. The chart derives the Service `targetPort` and the pod `containerPort` from `config.metrics.bindAddress` at template time, so to change the port, set `config.metrics.bindAddress`. To give the metrics Service its own address families, see [Service IP families]({{< link path="operations/run-and-maintain/operational-considerations#service-ip-families" >}}).

To serve metrics over plain HTTP without authentication or authorization, set `config.metrics.secure` to `false`. With this setting, the chart omits the metrics RBAC resources, including when `rbac.namespaces` or `global.watchNamespaces` restricts the installation to specific namespaces. The Service keeps port `8443`, and the name of the port changes from `https` to `http-metrics`.

```yaml
controller:
  metrics:
    enabled: true
config:
  metrics:
    secure: false
```
{{% /version %}}

Grant your Prometheus instance access in one of the following ways.

{{% version include-if="1.0.x" %}}
- **With the Prometheus Operator**: Set `controller.metrics.serviceMonitor.enabled` to `true`. The chart creates a ServiceMonitor for the metrics Service. Also set `controller.metrics.serviceMonitor.prometheusServiceAccount.name` and `.namespace` to the ServiceAccount that Prometheus runs as, and the chart binds the metrics reader ClusterRole to it. The chart renders the ServiceMonitor only when the cluster serves the `monitoring.coreos.com/v1` API. For an example, see [OTel stack]({{< link path="operations/observability/otel-stack#send-kagent-telemetry-to-the-collector" >}}).
- **Without the Prometheus Operator**: Bind the `<fullname>-metrics-reader` ClusterRole to the Prometheus ServiceAccount yourself, and add a scrape job for the `<fullname>-controller-metrics` Service on port `8443`. The job must use HTTPS, send the ServiceAccount token, and skip verification of the controller's self-signed certificate. For an example, see [Lightweight OTel stack]({{< link path="operations/observability/lightweight-otel-stack#install-prometheus" >}}).
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
- **With the Prometheus Operator**: Set `controller.metrics.serviceMonitor.enabled` to `true`. The chart creates a ServiceMonitor for the metrics Service. When `config.metrics.secure` is set to `true`, also set `controller.metrics.serviceMonitor.prometheusServiceAccount.name` and `.namespace` to the ServiceAccount that Prometheus runs as, and the chart binds the metrics reader ClusterRole to it. The chart renders the ServiceMonitor only when the cluster serves the `monitoring.coreos.com/v1` API. For an example, see [OTel stack]({{< link path="operations/observability/otel-stack#send-kagent-telemetry-to-the-collector" >}}).
- **Without the Prometheus Operator**: Add a scrape job for the `<fullname>-controller-metrics` Service on port `8443`. When `config.metrics.secure` is set to `true`, bind the `<fullname>-metrics-reader` ClusterRole to the Prometheus ServiceAccount yourself. The job must use HTTPS, send the ServiceAccount token, and skip verification of the controller's self-signed certificate. When `config.metrics.secure` is set to `false`, the job uses plain HTTP and does not send a token. For an example, see [Lightweight OTel stack]({{< link path="operations/observability/lightweight-otel-stack#install-prometheus" >}}).
{{% /version %}}

### Metric reference

Besides the standard Go runtime and process metrics, the controller reports the following metrics.

| Metric | Type | Measures |
| ------ | ---- | -------- |
| `rpc_server_call_duration_seconds` | Histogram | Time that each request to the controller's gRPC API takes, by `rpc_method` and `rpc_response_status_code`. The `rpc_method` label names the full gRPC method, such as `kagent.api.v1.SessionService/CreateSession`. The `_count` series counts the requests. Agent Substrate components report the same metric. To keep the two apart in a query, filter by the scrape job. |
| `controller_runtime_reconcile_total`, `controller_runtime_reconcile_errors_total`, `controller_runtime_reconcile_time_seconds` | Counter, counter, histogram | Reconciliations of kagent resources, by controller, and how long each one takes. A rising error count means that the controller cannot bring a resource to its desired state. |
| `workqueue_depth`, `workqueue_queue_duration_seconds`, `workqueue_retries_total` | Gauge, histogram, counter | Work waiting for a reconciler, how long it waits, and how often it is retried. |
| `leader_election_master_status` | Gauge | `1` on the controller replica that holds the leader lease. With several replicas, exactly one reports `1`. |
| `rest_client_requests_total` | Counter | Requests from the controller to the Kubernetes API server, by status code. |
| `kagent_runtime_revision_gc_pending` | Gauge | Runtime revisions that the last successful discovery found eligible for cleanup. The controller reports a cached count, so a scrape does not make a database or network call. The metric is absent until a discovery succeeds, and `0` reports a discovery that matched nothing. A failed discovery holds the previous value rather than clearing it. |{{% version include-if="1.0.x" %}}
| `kagent_runtime_revision_gc_duration_seconds` | Histogram | Time that one revision cleanup attempt takes, by the `kagent_gc_stage` label: `discovery` or `collection`. A `collection` attempt covers the database claim, the Agent Substrate read and deletion, and the database finalization. A failed attempt carries an `error_type` label holding a gRPC status code name, or `_OTHER` for every other failure, so the series that carry the label give both the failure rate and the reason. |{{% /version %}}{{% version exclude-if="1.0.x" %}}
| `kagent_runtime_revision_gc_duration_seconds` | Histogram | Time that one cleanup attempt takes, by the `kagent_gc_stage` label: `discovery` or `collection`. A `discovery` attempt covers the database query that lists every revision eligible for cleanup, and it updates `kagent_runtime_revision_gc_pending`. A `collection` attempt covers the database claim, the Agent Substrate read and deletion, and the database finalization. A failed attempt carries an `error_type` label holding a gRPC status code name, or `_OTHER` for every other failure, so the series that carry the label give both the failure rate and the reason. |{{% /version %}}
{{% version exclude-if="1.0.x" %}}

The controller also reports the following counters.

| Metric | Type | Measures |
| ------ | ---- | -------- |
| `kagent_session_quiescence_claimed_total` | Counter | Session quiescence claims that the controller acquired before runtime I/O. Repeated quiescence of the same Session counts again, and a claim counts even when later processing fails. |
| `kagent_push_delivery_claimed_total` | Counter | Push delivery attempts that the controller acquired before delivery I/O. Push retries count as separate attempts, and a claim counts even when later delivery fails. |
| `kagent_session_quiescence_failed_total` | Counter | Session suspension attempts that failed after the controller claimed the work. A rising value can indicate a Session that cannot suspend, and that Session refuses sends until recovery succeeds. |
| `kagent_session_resume_abandoned_total` | Counter | Interrupted Actor resumes that a controller replica abandoned, by the `kagent_session_resume_drop_reason` label: `queue_full` or `retry_budget_exhausted`. |

The session quiescence and push delivery counters carry the `kagent_worker_trigger` label. The label value is `signal`, `recovery`, `startup`, `retry`, or `backlog`. Use `recovery` to count timer-driven discoveries of work. Follow-on claims use `backlog`, including worker handoffs and push delivery capacity refills. Empty scans and failed claim requests do not increase either counter. When the recovery timer finds work, the controller also writes the `recovery scan found work` log message with the `operation`, `recovery_interval_seconds`, and first `session_id` or `registration_id` fields.
{{% /version %}}

The Agent Substrate `atecontroller` component reports the same `controller_runtime_*` and `workqueue_*` metrics for its own reconcilers. To keep the two apart in a query, filter by the scrape job, such as `job="kagent-controller-metrics"` in the OTel stack.

## Agent runtime metrics

When the kagent Helm release sets an endpoint in `config.runtimeDefaults.telemetry.metrics`, agent runtimes export metrics over OTLP. A runtime reports the histogram in this section only when kagent's own A2A wrapper opens the `invoke_agent` span for it. For the runtimes that open that span themselves, both stack guides derive the metric from the spans instead. The stack guides convert these OpenTelemetry metrics to Prometheus names in the collector.

| Metric | Type | Measures |
| ------ | ---- | -------- |
| `gen_ai_invoke_agent_duration_seconds` | Histogram | Time that one `invoke_agent` execution segment takes. The `claude`, `codex`, `langgraph`, `crewai`, and `byo` runtimes record it themselves, because kagent's wrapper opens their `invoke_agent` span and measures it. The `kagent`, `adk-python`, and `openai-agents` runtimes open that span in their own instrumentation, so the wrapper stays a transport span and records no duration. Both stack guides add a `signal_to_metrics` connector that derives the metric from those spans before any sampling in the collector. Between the two paths, every runtime reports the metric, except a `byo` image that is not built on `kagent-core` and opens no `invoke_agent` span of its own. |
| `gen_ai_client_inference_duration_seconds` | Histogram | Time that one `chat` span takes on the `codex` or `claude` runtime. Codex reports no call times, so those durations are estimates. A zero-length call records no duration. |
| `gen_ai_client_inference_operation_input_tokens` and `gen_ai_client_inference_operation_output_tokens` | Histogram | Input and output tokens for one `codex` or `claude` model call. A partial call records input tokens, but not output tokens, because its output count is a lower bound. |
| `gen_ai_client_inference_usage_input_tokens_total`, `gen_ai_client_inference_usage_output_tokens_total`, `gen_ai_client_inference_usage_cache_read_input_tokens_total`, `gen_ai_client_inference_usage_cache_write_input_tokens_total`, and `gen_ai_client_inference_usage_reasoning_output_tokens_total` | Counter | Token totals from `codex` and `claude` model calls. At the end of a Claude turn, the runtime also adds the tokens that Claude's own total reports but no `chat` span records, such as most of a subagent's output. |
| `gen_ai_execute_tool_duration_seconds` | Histogram | Time that one `execute_tool` span takes on the `codex` or `claude` runtime. A declined tool call has no span, so it records no duration. |
| `gen_ai_invoke_agent_inference_calls` and `gen_ai_invoke_agent_tool_calls` | Histogram | Counts of the agent's own model calls and tool calls in one `codex` or `claude` execution segment. The counts exclude subagent calls. |

{{% version include-if="1.1.x,1.0.x" %}}
The metric carries labels for the Agent name, model, and error type when those values exist. When the collector copies resource attributes to labels, the metric also carries labels such as `service_name`, `service_namespace`, `service_version`, `kagent_runtime`, and `gen_ai_main_agent_id`.
{{% /version %}}{{% version exclude-if="1.1.x,1.0.x" %}}
Each metric has labels for the Agent name, model, and error type when those values exist. The `gen_ai_invoke_agent_*` metrics also have the `gen_ai_operation_name` label, with the value `invoke_agent`. The `gen_ai_client_inference_usage_reasoning_output_tokens_total` counter no longer has a `gen_ai_token_modality` label. When the collector copies resource attributes to labels, each metric also has labels such as `service_name`, `service_namespace`, `service_version`, `kagent_runtime`, and `gen_ai_main_agent_id`.
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
The `gen_ai_client_inference_*` metrics also have the `server_address` and `server_port` labels for the model endpoint. Use these labels to split inference latency and token usage by the configured endpoint. The value is the endpoint that the ModelConfig configures, not an endpoint observed per request. The endpoint comes from the ModelConfig's base URL, endpoint, or host, from the Amazon Bedrock region or Vertex AI location, or from the resolved Microsoft Foundry endpoint. When the ModelConfig sets none of these, the provider's public endpoint applies.
{{% /version %}}

## Agent Substrate metrics

### Export the metrics

Agent Substrate exports metrics over OTLP when both of its Helm releases have an OTLP endpoint. The same setting also turns on Agent Substrate traces and logs.

```bash
helm upgrade substrate-atelet \
  {{< reuse "kagent-docs/snippets/helm-substrate-path.md" >}}/substrate-atelet \
  --version {{< reuse "kagent-docs/versions/agent-substrate-chart.md" >}} \
  --namespace ate-system \
  --reuse-values \
  --set otel.endpoint=http://otel-collector.telemetry.svc.cluster.local:4317
helm upgrade substrate \
  {{< reuse "kagent-docs/snippets/helm-substrate.md" >}} \
  --version {{< reuse "kagent-docs/versions/agent-substrate-chart.md" >}} \
  --namespace ate-system \
  --reuse-values \
  --set otel.endpoint=http://otel-collector.telemetry.svc.cluster.local:4317
```

To send metrics somewhere other than traces and logs, set `otel.metrics.endpoint` instead. To stop exporting metrics while keeping the other signals, leave `otel.endpoint` empty, and set `otel.traces.endpoint` and `otel.logs.endpoint` instead. Setting `otel.metrics.enabled` to `false` is not enough in version {{< reuse "kagent-docs/versions/agent-substrate.md" >}}, because only the router's agentgateway reads it, and the other Agent Substrate components keep exporting. Agent Substrate exports a batch of metrics every 60 seconds, so a new installation shows its first values about a minute after you set the endpoint.

### Metric reference

The collector's Prometheus exporter converts each OpenTelemetry metric name to a Prometheus name. The exporter replaces dots with underscores, and adds a unit suffix, such as `_seconds` or `_bytes`, and a `_total` suffix for counters. The following table lists the Prometheus names. Every metric also carries a `service_name` label for the Agent Substrate component that reported it, when the collector copies resource attributes to labels, as both stack guides configure.

| Metric | Reported by | Type | Measures |
| ------ | ----------- | ---- | -------- |
| `ate_workerpool_desired_workers` | `atecontroller` | Gauge | Worker pods that a WorkerPool requests, from its `spec.replicas`. |
| `ate_workerpool_ready_workers` | `atecontroller` | Gauge | Worker pods that are ready in a WorkerPool. A value below `ate_workerpool_desired_workers` means that the pool cannot run as many Actors as it should. |
| `ate_workerpool_workers` | `ateapi` | Gauge | Live Workers per pool, split by the `ate_worker_state` label into `idle` and `assigned`. Few idle Workers means that new and resumed Actors are about to wait for capacity. |
| `ate_scheduler_assignment_duration_seconds` | `ateapi` | Histogram | Time to assign an Actor to a Worker, by the `ate_scheduler_outcome` label: `assigned`, `no_free_worker`, or `error`. |
| `ate_scheduler_eligible_workers` | `ateapi` | Histogram | Unassigned Workers that could take an Actor at scheduling time. |
| `ate_actor_lifecycle_operation_duration_seconds` | `ateapi` | Histogram | Time that each Actor operation takes, by the `ate_actor_operation_name` label, such as `create`, `resume`, and `suspend`. A failed operation carries an `error_type` label. |
| `ate_actor_restore_duration_seconds` | `atelet` | Histogram | Time for each phase of restoring an Actor from a snapshot on its Worker's node, by the `ate_snapshot_phase` label, such as `download`, `oci_unpack`, and `ateom_restore`. This is where most of the time to resume an Actor goes. |
| `ate_actor_checkpoint_duration_seconds` | `atelet` | Histogram | Time for each phase of writing a snapshot when an Actor suspends. |
| `atelet_snapshot_size_bytes` | `atelet` | Histogram | Uncompressed size of each snapshot. |
| `ate_imagecache_requests_total` | `atelet` | Counter | Lookups in the node-local image cache, by the `ate_imagecache_outcome` label. A cache miss pays for pulling and unpacking the image, so a low hit ratio predicts slow resumes. |
| `ate_actor_stats_cpu_time_seconds_total` | `atelet` | Counter | CPU time of the Actors that run on a node, by template. Use `rate()` to find the templates that use a node's CPU. |
| `ate_actor_stats_memory_usage_bytes` | `atelet` | Gauge | Memory of the Actors that run on a node, by template, including page cache that the node can reclaim. |
| `ate_actor_stats_memory_working_set_bytes` | `atelet` | Gauge | Working set memory of the Actors that run on a node, by template, without reclaimable page cache. Compare this value with a memory limit. |
| `ate_actor_stats_sampled_actors` | `atelet` | Gauge | Actors on a node that have a current resource measurement. Divide the other `ate_actor_stats_*` metrics by this value to get a per-Actor average for a template. |
| `ate_actor_crashes_total` | `ateapi` | Counter | Actors that moved to the terminal crashed state, by failure reason. The metric appears only after the first crash. |
| `rpc_server_call_duration_seconds`, `rpc_client_call_duration_seconds` | `ateapi`, `atelet` | Histogram | Latency, rate, and errors of the gRPC calls between Agent Substrate components. |

## Example queries

Run the following queries in Prometheus or Grafana.

- Ready Workers compared with desired Workers, per WorkerPool.
  ```text
  ate_workerpool_ready_workers / ate_workerpool_desired_workers
  ```

- The 95th percentile time to resume an Actor, per phase.
  ```text
  histogram_quantile(0.95, sum by (le, ate_snapshot_phase) (rate(ate_actor_restore_duration_seconds_bucket[5m])))
  ```

- The rate of requests to the kagent gRPC API, by method. The query uses the job name from the OTel stack. In the lightweight stack, the job is `kagent-controller`.
  ```text
  sum by (rpc_method) (rate(rpc_server_call_duration_seconds_count{job="kagent-controller-metrics"}[5m]))
  ```

- The rate of failed reconciliations in the kagent controller, by reconciler. The query uses the job name from the OTel stack. In the lightweight stack, the job is `kagent-controller`.
  ```text
  sum by (controller) (rate(controller_runtime_reconcile_errors_total{job="kagent-controller-metrics"}[5m]))
  ```

{{% version exclude-if="1.0.x" %}}
- Timer-driven session quiescence discoveries in the last hour.
  ```text
  increase(kagent_session_quiescence_claimed_total{kagent_worker_trigger="recovery"}[1h])
  ```

{{% /version %}}
- The 95th percentile agent invocation duration, per Agent. Because both stack guides configure the collector to derive the metric, the query covers every runtime that opens an `invoke_agent` span.
  ```text
  histogram_quantile(0.95, sum by (le, gen_ai_agent_name) (rate(gen_ai_invoke_agent_duration_seconds_bucket[5m])))
  ```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="operations/observability/otel-stack" >}}` title="OTel stack" subtitle="Collect traces, logs, and metrics in Grafana." >}}
  {{< card link=`{{< link path="operations/run-and-maintain/tune-agent-substrate" >}}` title="Tune Agent Substrate" subtitle="Size WorkerPools and adjust the runtime settings that these metrics measure." >}}
{{< /cards >}}
