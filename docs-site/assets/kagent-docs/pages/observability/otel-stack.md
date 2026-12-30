Deploy an open source observability stack based on OpenTelemetry (OTel) that collects telemetry from both kagent and Agent Substrate. The stack includes the following components:

- **Logs**: Log collection and storage with Grafana [Loki](https://github.com/grafana/loki).
- **Traces**: Distributed tracing with Grafana [Tempo](https://github.com/grafana/tempo).
- **Metrics**: Time-series metrics collection with [Prometheus](https://github.com/prometheus/prometheus).
- **Collection**: Telemetry collection and routing with the [OpenTelemetry Collector](https://github.com/open-telemetry/opentelemetry-collector).
- **Visualization**: Dashboards and queries across all three signals with [Grafana](https://github.com/grafana/grafana).

For a smaller stack with Jaeger and Prometheus only, see [Lightweight OTel stack]({{< link path="operations/observability/lightweight-otel-stack" >}}).

## About the stack

{{< reuse "kagent-docs/snippets/name-product.md" >}} and Agent Substrate each export their own telemetry over the OpenTelemetry Protocol (OTLP), and neither exports anything by default. The collector gives both a single address to send to, and holds the rules for where each signal goes next. The kagent controller also serves Prometheus metrics, which Prometheus scrapes directly.
</br></br>

```mermaid
flowchart LR
    subgraph sources["Your cluster"]
        kagent["kagent controller<br/>and agent runtimes"]
        substrate["Agent Substrate"]
    end
    collector["OTel collector"]
    subgraph backends["Backends"]
        tempo["Tempo"]
        loki["Loki"]
        prom["Prometheus"]
    end
    grafana["Grafana"]
    kagent -->|traces, logs, runtime metrics| collector
    substrate -->|traces, logs, metrics| collector
    kagent -->|metrics scrape| prom
    collector --> tempo
    collector --> loki
    collector -->|metrics scrape| prom
    tempo --> grafana
    loki --> grafana
    prom --> grafana
    classDef boundary fill:#a78bfa26,stroke:#a78bfa,stroke-width:2px
    classDef inner fill:#80808033,stroke:#9ca3af,stroke-width:1px
    class sources,backends boundary
    class kagent,substrate,collector,tempo,loki,prom,grafana inner
```

The following table lists what each source sends. For the meaning of each signal, see [Tracing]({{< link path="operations/observability/tracing" >}}) and [Metrics]({{< link path="operations/observability/metrics" >}}).

| Source | Traces | Logs | Metrics |
| ------ | ------ | ---- | ------- |
| kagent controller and agent runtimes | One trace per agent request, across the controller, the Agent Substrate proxy, and the agent runtime. | Log records from the agent runtimes. Prompts and replies are not among them on the `kagent` runtime, which puts them on spans instead. For how to capture them, see [Audit prompts]({{< link path="operations/observability/audit-prompts" >}}). | Agent runtimes export runtime metrics over OTLP. Prometheus scrapes reconciliation, work queue, and gRPC API metrics from the controller's `/metrics` endpoint. |
| Agent Substrate | Separate traces for its own work, such as routing a request to a Worker and resuming an Actor. | A record of every Actor state change, and the router access log. | Actor lifecycle, scheduling, snapshot, image cache, and WorkerPool capacity metrics. |

Agent Substrate traces do not join the trace of the agent request that caused them. To see why a request was slow to start, look up the Agent Substrate trace from the same time window.

## Before you begin

1. [Install kagent]({{< link path="setup" >}}).
2. [Create your first agent]({{< link path="tutorials/build-and-configure/your-first-agent" >}}), so that you have an {{< gloss "Agent" >}}Agent{{< /gloss >}} to send requests to. That guide also installs the kagent CLI. The steps on this page need the {{< reuse "kagent-docs/versions/kagent.md" >}} CLI, because the CLIs of other releases, newer ones included, do not have the Session commands that these steps use. To check your version, run `kagent version`.
3. Install [`jq`](https://jqlang.org/download/), to read the Session ID and revision out of the CLI's JSON output.
4. Make sure that your cluster has about 1.5 GB of memory available in addition to kagent. On a kind cluster, the memory limit is the memory that you give Docker.

## Install Tempo and Loki

Install the backends that store traces and logs. Both run as a single replica, which suits evaluation. Tempo keeps its traces in memory, and Loki keeps its logs on a small persistent volume, so your cluster needs a default StorageClass, which a kind cluster has. For production, follow the Grafana guidance for [Tempo](https://grafana.com/docs/tempo/latest/set-up-for-tracing/setup-tempo/deploy/kubernetes/helm-chart/) and [Loki](https://grafana.com/docs/loki/latest/setup/install/helm/).

1. Install Tempo, with an OTLP receiver for traces.
   ```bash
   helm upgrade --install tempo tempo \
     --repo https://grafana-community.github.io/helm-charts \
     --version {{< reuse "kagent-docs/versions/tempo.md" >}} \
     --namespace telemetry --create-namespace \
     --values - <<EOF
   persistence:
     enabled: false
   tempo:
     receivers:
       otlp:
         protocols:
           grpc:
             endpoint: 0.0.0.0:4317
           http:
             endpoint: 0.0.0.0:4318
   EOF
   ```

2. Install Loki in single-binary mode, with its logs on the local filesystem. The values file disables the two Loki memcached caches, because the chart requests roughly 10 GB of memory for them by default and a single-node cluster cannot schedule that request.
   ```bash
   helm upgrade --install loki loki \
     --repo https://grafana-community.github.io/helm-charts \
     --version {{< reuse "kagent-docs/versions/loki.md" >}} \
     --namespace telemetry \
     --values - <<EOF
   loki:
     commonConfig:
       replication_factor: 1
     schemaConfig:
       configs:
         - from: 2024-04-01
           store: tsdb
           object_store: filesystem
           schema: v13
           index:
             prefix: loki_index_
             period: 24h
     auth_enabled: false
     limits_config:
       allow_structured_metadata: true
     storage:
       type: filesystem
   singleBinary:
     replicas: 1
     persistence:
       enabled: true
       size: 2Gi
   gateway:
     enabled: false
   test:
     enabled: false
   monitoring:
     selfMonitoring:
       enabled: false
       grafanaAgent:
         installOperator: false
   lokiCanary:
     enabled: false
   chunksCache:
     enabled: false
   resultsCache:
     enabled: false
   memberlist:
     service:
       publishNotReadyAddresses: true
   deploymentMode: SingleBinary
   backend:
     replicas: 0
   read:
     replicas: 0
   write:
     replicas: 0
   ingester:
     replicas: 0
   querier:
     replicas: 0
   queryFrontend:
     replicas: 0
   queryScheduler:
     replicas: 0
   distributor:
     replicas: 0
   compactor:
     replicas: 0
   indexGateway:
     replicas: 0
   bloomGateway:
     replicas: 0
   EOF
   ```

3. Verify that the pods are running.
   ```bash
   kubectl get pods -n telemetry
   ```
   Example output:
   ```console
   NAME      READY   STATUS    RESTARTS   AGE
   loki-0    2/2     Running   0          90s
   tempo-0   1/1     Running   0          2m
   ```

## Install Prometheus and Grafana

Install the [kube-prometheus-stack](https://github.com/prometheus-community/helm-charts/tree/main/charts/kube-prometheus-stack) chart, which includes Prometheus, the Prometheus Operator, and Grafana. The values add Tempo and Loki as Grafana data sources, and turn off Alertmanager and the node exporter to save memory.

1. Install the chart.
   ```bash
   helm upgrade --install kube-prometheus-stack kube-prometheus-stack \
     --repo https://prometheus-community.github.io/helm-charts \
     --version {{< reuse "kagent-docs/versions/kube-prometheus-stack.md" >}} \
     --namespace telemetry \
     --values - <<EOF
   alertmanager:
     enabled: false
   nodeExporter:
     enabled: false
   prometheus:
     prometheusSpec:
       serviceMonitorSelectorNilUsesHelmValues: false
       podMonitorSelectorNilUsesHelmValues: false
   grafana:
     additionalDataSources:
     - name: Tempo
       type: tempo
       uid: tempo
       url: http://tempo.telemetry.svc.cluster.local:3200
     - name: Loki
       type: loki
       uid: loki
       url: http://loki.telemetry.svc.cluster.local:3100
   EOF
   ```

   {{< reuse "kagent-docs/snippets/review-table.md" >}}

   | Field | Description |
   | ----- | ----------- |
   | `serviceMonitorSelectorNilUsesHelmValues` | Set to `false` so that Prometheus scrapes every ServiceMonitor in the cluster, including the ones that the kagent chart and this guide create. By default, Prometheus scrapes only the ServiceMonitors that carry the chart's release label. |
   | `additionalDataSources` | Adds Tempo and Loki to Grafana. Tempo serves its query API on port `3200`, and Loki on port `3100`. The chart adds Prometheus as a data source on its own. |

2. Verify that Prometheus and Grafana are running.
   ```bash
   kubectl get pods -n telemetry -l 'app.kubernetes.io/name in (prometheus,grafana)'
   ```
   Example output:
   ```console
   NAME                                             READY   STATUS    RESTARTS   AGE
   kube-prometheus-stack-grafana-7599d6f796-lb4l5   3/3     Running   0          2m
   prometheus-kube-prometheus-stack-prometheus-0    2/2     Running   0          2m
   ```

## Install the OTel collector

Install a collector that receives OTLP on ports `4317` for gRPC and `4318` for HTTP, and forwards each signal to its backend. The collector sends traces to Tempo and logs to Loki, and serves metrics on port `8889` for Prometheus to scrape. The configuration uses the `contrib` collector image, because the Prometheus exporter is not part of the core image.

1. Install the collector.
   ```bash
   helm upgrade --install otel-collector opentelemetry-collector \
     --repo https://open-telemetry.github.io/opentelemetry-helm-charts \
     --version {{< reuse "kagent-docs/versions/otel-collector.md" >}} \
     --namespace telemetry \
     --values - <<'EOF'
   fullnameOverride: otel-collector
   mode: deployment
   image:
     repository: otel/opentelemetry-collector-contrib
   ports:
     metrics-export:
       enabled: true
       containerPort: 8889
       servicePort: 8889
       protocol: TCP
   config:
     receivers:
       otlp:
         protocols:
           grpc:
             endpoint: 0.0.0.0:4317
           http:
             endpoint: 0.0.0.0:4318
     processors:
       batch: {}
       delta_to_cumulative: {}
       transform/harness_native_genai:
         error_mode: ignore
         trace_statements:
           - context: span
             conditions:
               - resource.attributes["kagent.genai.producer"] == "runtime" and not span.attributes["llm_request.context"] == "standalone"
             statements:
               - delete_matching_keys(span.attributes, "^gen_ai\\.(operation\\.name|system|request\\.model|response\\.finish_reasons|usage\\..*)$")
     connectors:
       signal_to_metrics:
         spans:
           - name: gen_ai.invoke_agent.duration
             description: The duration of one agent invocation, derived from its span.
             unit: s
             conditions:
               - span.attributes["gen_ai.operation.name"] == "invoke_agent" and instrumentation_scope.name != "github.com/kagent-dev/kagent/go/adk/pkg/a2a/server" and instrumentation_scope.name != "kagent.core.a2a"
             histogram:
               buckets: [0.5, 1, 2, 5, 10, 30, 60, 120, 300]
               value: Seconds(span.end_time - span.start_time)
             attributes:
               - key: gen_ai.agent.name
                 optional: true
               - key: gen_ai.request.model
                 optional: true
               - key: error.type
                 optional: true
             include_resource_attributes:
               - key: service.name
               - key: service.namespace
                 optional: true
               - key: service.version
                 optional: true
               - key: kagent.runtime
                 optional: true
               - key: gen_ai.main_agent.id
                 optional: true
     exporters:
       otlp_grpc/tempo:
         endpoint: tempo.telemetry.svc.cluster.local:4317
         tls:
           insecure: true
       otlp_http/loki:
         endpoint: http://loki.telemetry.svc.cluster.local:3100/otlp
       prometheus:
         endpoint: 0.0.0.0:8889
         resource_constant_labels:
           included: ["*"]
     service:
       pipelines:
         traces:
           receivers: [otlp]
           processors: [transform/harness_native_genai, batch]
           exporters: [signal_to_metrics, otlp_grpc/tempo]
         logs:
           receivers: [otlp]
           processors: [batch]
           exporters: [otlp_http/loki]
         metrics:
           receivers: [otlp, signal_to_metrics]
           processors: [delta_to_cumulative, batch]
           exporters: [prometheus]
   EOF
   ```

   The `resource_constant_labels` setting copies OTel resource attributes, such as the service name, onto each metric as labels. The `*` pattern copies every resource attribute. Without it, you cannot tell which Agent Substrate component reported a metric.

   {{< reuse "kagent-docs/snippets/signal-to-metrics-connector.md" >}}

2. Create a ServiceMonitor so that Prometheus scrapes the metrics that the collector serves.
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: monitoring.coreos.com/v1
   kind: ServiceMonitor
   metadata:
     name: otel-collector
     namespace: telemetry
   spec:
     selector:
       matchLabels:
         app.kubernetes.io/instance: otel-collector
     endpoints:
     - port: metrics-export
       interval: 15s
   EOF
   ```

3. Verify that the collector is running.
   ```bash
   kubectl get pods -n telemetry -l app.kubernetes.io/instance=otel-collector
   ```
   Example output:
   ```console
   NAME                              READY   STATUS    RESTARTS   AGE
   otel-collector-5f774c87bc-hpzsk   1/1     Running   0          40s
   ```

## Send kagent telemetry to the collector

Turn on the kagent trace, log, and metrics exporters, and point them at the collector. Also turn on the controller's metrics endpoint, together with the ServiceMonitor that the kagent chart creates for it.

1. Save the current revision of your Agent. A later step uses it to tell when kagent recompiles the Agent with the new settings. The command first waits for any recompile that is still in progress, such as one from an earlier Helm upgrade, so that it saves a finished revision.
   ```bash
   for i in $(seq 1 60); do
     REVISIONS=$(kubectl get agent my-first-agent -n kagent \
       -o jsonpath='{.status.desiredRevision} {.status.latestSuccessfulRevision}')
     [ "${REVISIONS% *}" = "${REVISIONS#* }" ] && break
     sleep 5
   done
   export OLD_REVISION=${REVISIONS#* }
   echo "Current revision: $OLD_REVISION"
   ```

2. Upgrade the kagent Helm release.
   ```bash
   helm upgrade kagent \
     {{< reuse "kagent-docs/snippets/helm-path.md" >}}/{{< reuse "kagent-docs/snippets/helm-kagent.md" >}} \
     --version {{< reuse "kagent-docs/versions/kagent.md" >}} \
     --namespace kagent \
     --reuse-values \
     --values - <<EOF
   config:
     telemetry:
       traces:
         endpoint: http://otel-collector.telemetry.svc.cluster.local:4317
         protocol: grpc
       logs:
         endpoint: http://otel-collector.telemetry.svc.cluster.local:4317
         protocol: grpc
       metrics:
         endpoint: http://otel-collector.telemetry.svc.cluster.local:4317
         protocol: grpc
     runtimeDefaults:
       telemetry:
         traces:
           endpoint: http://otel-collector.telemetry.svc.cluster.local:4317
           protocol: grpc
         logs:
           endpoint: http://otel-collector.telemetry.svc.cluster.local:4317
           protocol: grpc
         metrics:
           endpoint: http://otel-collector.telemetry.svc.cluster.local:4317
           protocol: grpc
   controller:
     metrics:
       enabled: true
       serviceMonitor:
         enabled: true
         prometheusServiceAccount:
           name: kube-prometheus-stack-prometheus
           namespace: telemetry
   EOF
   ```

   {{< reuse "kagent-docs/snippets/review-table.md" >}}

   | Field | Description |
   | ----- | ----------- |
   | `config.telemetry` | The endpoint and protocol that the controller's own signals export to. An `http://` endpoint sends plaintext. For each field, see [Tracing]({{< link path="operations/observability/tracing#enable-tracing" >}}). |
   | `config.runtimeDefaults.telemetry` | The same set for every agent runtime that the controller starts. The controller's own settings do not propagate to a runtime, so both blocks name the collector. |
   | `telemetry.traces` | Exports traces. A signal exports when you set its endpoint, and stays off when you omit the endpoint, so neither block takes an `enabled` field. |
   | `telemetry.logs` | Exports log records. The `kagent` runtime never puts prompts or replies in a log record. For where that content goes, see [Audit prompts]({{< link path="operations/observability/audit-prompts" >}}). |
   | `telemetry.metrics` | Exports runtime metrics, such as `gen_ai.invoke_agent.duration`. |
   | `controller.metrics.enabled` | Serves the controller's Prometheus metrics on port `8443` over HTTPS. |
   | `controller.metrics.serviceMonitor` | Creates a ServiceMonitor for the metrics endpoint. The `prometheusServiceAccount` setting binds the metrics reader role to the Prometheus ServiceAccount, which authorizes the scrape. |

3. Wait for the controller to roll out.
   ```bash
   kubectl rollout status deployment/kagent-controller -n kagent --timeout=300s
   ```

4. Wait for kagent to recompile the Agent. The controller rebuilds each Agent after the controller restarts. A Session that you create before the rebuild finishes starts from the previous revision, without the new settings. The following command prints `Recompiled` when the new revision is ready.
   ```bash
   for i in $(seq 1 60); do
     [ "$(kubectl get agent my-first-agent -n kagent \
       -o jsonpath='{.status.latestSuccessfulRevision}')" != "$OLD_REVISION" ] \
       && echo "Recompiled" && break
     sleep 5
   done
   ```
   If the command finishes without printing `Recompiled`, the upgrade did not change the settings that kagent compiles into the Agent. Either the settings were already in place, or the chart did not recognize the `otel` keys. Helm accepts a key that a chart does not define without an error, so check that you upgraded to version {{< reuse "kagent-docs/versions/kagent.md" >}} of the chart, which uses the keys on this page.

## Send Agent Substrate telemetry to the collector

Point Agent Substrate at the collector. A single `otel.endpoint` setting turns on traces, logs, and metrics for every Agent Substrate component.

1. Upgrade both Agent Substrate Helm releases.
   ```bash
   helm upgrade substrate-atelet \
     {{< reuse "kagent-docs/snippets/helm-substrate-path.md" >}}/substrate-atelet \
     --version {{< reuse "kagent-docs/versions/agent-substrate-chart.md" >}} \
     --namespace ate-system \
     --reuse-values \
     --set otel.endpoint=http://otel-collector.telemetry.svc.cluster.local:4317 \
     --set-json otel.traces.samplingRatio=1.0 \
     --wait --timeout 10m
   helm upgrade substrate \
     {{< reuse "kagent-docs/snippets/helm-substrate.md" >}} \
     --version {{< reuse "kagent-docs/versions/agent-substrate-chart.md" >}} \
     --namespace ate-system \
     --reuse-values \
     --set otel.endpoint=http://otel-collector.telemetry.svc.cluster.local:4317 \
     --set-json otel.traces.samplingRatio=1.0 \
     --wait --timeout 10m
   ```

   Agent Substrate keeps 1% of its traces by default, so a few test requests rarely produce one. A `samplingRatio` of `1.0` keeps every trace so that you can see results right away. Lower it again for production, because the router then records a trace for every request that it forwards.

2. Verify that the Agent Substrate pods are running.
   ```bash
   kubectl get pods -n ate-system
   ```

## Send a request

Create a Session that picks up the new telemetry settings, and send it a few requests to produce traces, logs, and metrics.

1. Create a new Session. A Session keeps the runtime configuration that it was created with, so only a new Session exports telemetry.
   ```bash
   export SESSION_ID=$(kagent agent session create --agent my-first-agent -o json | jq -r '.session.id')
   ```

2. Confirm that the Session runs the Agent's current revision. The command waits until kagent finishes compiling the Agent, then compares that revision with the one that the Session started from. If the command prints `Outdated`, the Session was created from an earlier revision, and exports without the new settings. Create another Session, and run the command again.
   ```bash
   for i in $(seq 1 60); do
     REVISIONS=$(kubectl get agent my-first-agent -n kagent \
       -o jsonpath='{.status.desiredRevision} {.status.latestSuccessfulRevision}')
     [ "${REVISIONS% *}" = "${REVISIONS#* }" ] && break
     sleep 5
   done
   SESSION_REVISION=$(kagent agent session get $SESSION_ID -o json | jq -r '.session.preparedRevision')
   [ "$SESSION_REVISION" = "${REVISIONS#* }" ] && echo "Current" || echo "Outdated"
   ```

3. Send a few requests to produce telemetry.
   ```bash
   export SESSION_ID=$(kagent agent session create --agent my-first-agent -o json | jq -r '.session.id')
   kagent agent invoke --session $SESSION_ID --task "What is 2+2?"
   kagent agent invoke --session $SESSION_ID --task "What did I just ask you?"
   ```

## Explore the telemetry in Grafana

Log in to Grafana, and query each backend from the **Explore** view.

1. Get the Grafana password for the `admin` user.
   ```bash
   kubectl get secret -n telemetry kube-prometheus-stack-grafana \
     -o jsonpath='{.data.admin-password}' | base64 --decode; echo
   ```

2. Forward the Grafana port, and leave the command running.
   ```bash
   kubectl port-forward -n telemetry svc/kube-prometheus-stack-grafana 3000:80
   ```

3. In your browser, open Grafana at [http://localhost:3000](http://localhost:3000), and log in as `admin` with the password from the first step.

4. Open **Explore**, and review each signal.
   {{< tabs >}}
   {{% tab name="Traces" %}}
   Select the **Tempo** data source, then select the **Search** query type. From the **Service Name** list, select `my-first-agent`, the service that the Agent reports as, and run the query. Open a trace to see the controller, proxy, and agent runtime spans of one request.

   To see Agent Substrate's own work, select one of its services from the **Service Name** list instead: `ateapi`, `atelet`, `atecontroller`, or `ateom-gvisor`. For what each service reports, see [Agent Substrate traces]({{< link path="operations/observability/tracing#agent-substrate-traces" >}}).
   {{% /tab %}}
   {{% tab name="Logs" %}}
   Select the **Loki** data source, and run the following query to show the state changes of your agent's Actor. Agent Substrate names the Actor `session-` followed by the Session ID, so replace `<session-id>` with the value of `$SESSION_ID` from the previous section.
   ```text
   {service_name="ateapi"} | ate_actor_name="session-<session-id>"
   ```

   Each record carries the new state of the Actor, such as `resuming`, `running`, or `suspended`. For the meaning of each record, see [Actor state changes]({{< link path="operations/observability/substrate-telemetry#actor-state-changes" >}}).

   To see the router access log, with an entry for every request that the router forwards, query `{service_name="agentgateway"}` instead.

   Loki does not hold the prompts and replies of the `kagent` runtime, because that runtime puts them on spans rather than in log records. To audit them, see [Audit prompts]({{< link path="operations/observability/audit-prompts" >}}).
   {{% /tab %}}
   {{% tab name="Metrics" %}}
   Select the **Prometheus** data source, and run a query. For example, the following query returns the number of ready Workers in each WorkerPool.
   ```text
   ate_workerpool_ready_workers
   ```

   The following query returns the rate of gRPC requests that the kagent controller serves, by method.
   ```text
   sum by (rpc_method) (rate(rpc_server_call_duration_seconds_count{job="kagent-controller-metrics"}[5m]))
   ```

   For more metrics, see [Metrics]({{< link path="operations/observability/metrics" >}}).
   {{% /tab %}}
   {{< /tabs >}}

{{% version exclude-if="1.0.x" %}}
## Export kagent's own logs {#export-kagent-logs}

By default, the kagent controller and the agent runtimes write their own logs only to the container output. The `telemetry.logs` exporter sends other log records, such as GenAI events. To also send kagent's own logs to Loki, set `bridgeLogs` to `true` in each telemetry block.

Review the following behavior before you turn on the setting.

- The setting takes effect only in a process that also has a logs endpoint, so keep `telemetry.logs` set in the same block.
- The logs still go to the container output. If your collector also reads container output, such as with a `filelog` receiver, exclude the kagent pods from that receiver. Otherwise, every record arrives twice. The collector in this guide reads only OTLP, so it needs no change.
- Each record carries its severity and its timestamp. A record that is written inside a span also carries the trace and span IDs of that span.
- Records below the configured log level are dropped, as in the container output. A few records that a process writes before its telemetry starts go only to the container output.
- As with the other telemetry settings, the change reaches an agent runtime only after kagent recompiles the Agent. Only a Session that you create after the recompile sends its logs.

To send kagent's own logs to Loki, complete the following steps.

1. Save the current revision of your Agent. A later step uses it to tell when kagent recompiles the Agent with the new setting.
   ```bash
   for i in $(seq 1 60); do
     REVISIONS=$(kubectl get agent my-first-agent -n kagent \
       -o jsonpath='{.status.desiredRevision} {.status.latestSuccessfulRevision}')
     [ "${REVISIONS% *}" = "${REVISIONS#* }" ] && break
     sleep 5
   done
   export OLD_REVISION=${REVISIONS#* }
   echo "Current revision: $OLD_REVISION"
   ```

2. Upgrade the kagent Helm release.
   ```bash
   helm upgrade kagent \
     {{< reuse "kagent-docs/snippets/helm-path.md" >}}/{{< reuse "kagent-docs/snippets/helm-kagent.md" >}} \
     --version {{< reuse "kagent-docs/versions/kagent.md" >}} \
     --namespace kagent \
     --reuse-values \
     --set config.telemetry.bridgeLogs=true \
     --set config.runtimeDefaults.telemetry.bridgeLogs=true
   ```

   {{< reuse "kagent-docs/snippets/review-table.md" >}}

   | Field | Description |
   | ----- | ----------- |
   | `config.telemetry.bridgeLogs` | Sends the controller's logs over OTLP. |
   | `config.runtimeDefaults.telemetry.bridgeLogs` | Sends the logs of every agent runtime over OTLP, including the `kagent`, `claude`, and `codex` harnesses and a `byo` image that is built on the kagent Python helpers. A `byo` image that turns off the helper's tracing, such as with `tracing=False`, sends no logs. For the `claude` and `codex` harnesses, the setting sends the harness runtime's own logs, not the output of the Claude Code or Codex CLI. |

3. Wait for the controller to roll out.
   ```bash
   kubectl rollout status deployment/kagent-controller -n kagent --timeout=300s
   ```

4. Wait for kagent to recompile the Agent. A Session that you create before the rebuild finishes starts from the previous revision, without the new setting. The following command prints `Recompiled` when the new revision is ready.
   ```bash
   for i in $(seq 1 60); do
     [ "$(kubectl get agent my-first-agent -n kagent \
       -o jsonpath='{.status.latestSuccessfulRevision}')" != "$OLD_REVISION" ] \
       && echo "Recompiled" && break
     sleep 5
   done
   ```

5. Create a Session and send a request, as in [Send a request](#send-a-request).

6. In Grafana, select the **Loki** data source, and run the following query to show the controller's own logs.
   ```text
   {service_name="kagent-controller"}
   ```

   To show the logs of the agent runtime, query `{service_name="my-first-agent"}` instead. The runtime uses the name of its Agent as its service name.

{{% /version %}}

## Clean up

1. Turn off telemetry export in kagent and Agent Substrate.
   ```bash
   helm upgrade kagent \
     {{< reuse "kagent-docs/snippets/helm-path.md" >}}/{{< reuse "kagent-docs/snippets/helm-kagent.md" >}} \
     --version {{< reuse "kagent-docs/versions/kagent.md" >}} \
     --namespace kagent --reuse-values \
     --set config.telemetry=null \
     --set config.runtimeDefaults.telemetry=null \
     --set controller.metrics.enabled=false \
     --set controller.metrics.serviceMonitor.enabled=false
   helm upgrade substrate-atelet \
     {{< reuse "kagent-docs/snippets/helm-substrate-path.md" >}}/substrate-atelet \
     --version {{< reuse "kagent-docs/versions/agent-substrate-chart.md" >}} \
     --namespace ate-system --reuse-values \
     --set otel.endpoint="" \
     --set-json otel.traces.samplingRatio=0.01
   helm upgrade substrate \
     {{< reuse "kagent-docs/snippets/helm-substrate.md" >}} \
     --version {{< reuse "kagent-docs/versions/agent-substrate-chart.md" >}} \
     --namespace ate-system --reuse-values \
     --set otel.endpoint="" \
     --set-json otel.traces.samplingRatio=0.01
   ```

2. Remove the collector, the backends, and the `telemetry` namespace. Delete the Prometheus resource first, while the Prometheus Operator still runs. The resource carries a finalizer that only the operator removes, so if the operator is uninstalled first, the `telemetry` namespace stays in `Terminating`.
   ```bash
   kubectl delete servicemonitor otel-collector -n telemetry
   kubectl delete prometheus kube-prometheus-stack-prometheus -n telemetry
   helm uninstall otel-collector kube-prometheus-stack loki tempo -n telemetry
   kubectl delete namespace telemetry
   ```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="operations/observability/tracing" >}}` title="Tracing" subtitle="Read the spans and attributes of an agent request." >}}
  {{< card link=`{{< link path="operations/observability/metrics" >}}` title="Metrics" subtitle="Review the metrics that kagent and Agent Substrate report." >}}
{{< /cards >}}
