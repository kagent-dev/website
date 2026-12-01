# Build Guide Attachments

Attachments to the Build Guide for Observing and Evaluating Agent Workloads on Kubernetes. Each
assumes the guide's Environment setup block and its two helper blocks have been run in your shell.

## Attachment A: The Collector's configuration

Step 4 installs the Collector with one long values block. This attachment says what each part of
it does, so you can change it without breaking a pipeline.

### A.1 What comes in and where it goes

One OTLP receiver, on gRPC 4317 and HTTP 4318, takes everything. Four exporters send it on:

| Exporter | Destination | Carries |
|---|---|---|
| `otlp_grpc/tempo` | Tempo, port 4317, without TLS | Every trace |
| `otlp_http/loki` | Loki's OTLP endpoint, `:3100/otlp` | Every log, agentevals' score events included |
| `prometheus` | An endpoint on the Collector itself, port 8889, which Prometheus scrapes | Every metric |
| `otlp_http/agentevals` | agentevals, port 4318 | Agent runtime traces and logs only |

The chart exposes 8889 on the Collector's Service as the port named `metrics-export`, which is the
name Step 4's ServiceMonitor selects.

### A.2 The metric made from spans

The `signal_to_metrics` connector sits between the `traces` pipeline, as an exporter, and the
`metrics` pipeline, as a receiver. For each span that matches its condition it records one sample
of a histogram named `gen_ai.invoke_agent.duration`, in seconds, from the span's start and end
times. Prometheus exposes it as `gen_ai_invoke_agent_duration_seconds`.

| Setting | Value |
|---|---|
| Condition | The span's `gen_ai.operation.name` is `invoke_agent`, and its instrumentation scope is neither `github.com/kagent-dev/kagent/go/adk/pkg/a2a/server` nor `kagent.core.a2a` |
| Labels from the span | `gen_ai.agent.name`, `gen_ai.request.model`, `error.type`, each when present |
| Labels from the resource | `service.name`, and when present `service.namespace`, `service.version`, `kagent.runtime`, `gen_ai.main_agent.id` |
| Buckets | 0.5, 1, 2, 5, 10, 30, 60, 120 and 300 seconds |

### A.3 The processors

| Processor | Pipelines | What it does |
|---|---|---|
| `batch` | All | Groups telemetry before export. It is why a turn takes a few seconds to appear |
| `delta_to_cumulative` | `metrics` | Converts delta metrics to cumulative ones, which is what Prometheus expects |
| `transform/harness_native_genai` | `traces` | On spans from a resource whose `kagent.genai.producer` is `runtime`, and whose `llm_request.context` is not `standalone`, deletes the attributes `gen_ai.operation.name`, `gen_ai.system`, `gen_ai.request.model`, `gen_ai.response.finish_reasons` and `gen_ai.usage.*` |
| `filter/agent_runtimes_only` | `traces/agentevals`, `logs/agentevals` | Drops every span and log record whose resource has no `kagent.runtime` attribute |
| `filter/kagent_taskstore` | `traces/agentevals` | Drops spans whose RPC method or name starts with `kagent.runtime.v1.TaskStoreService/` |

The two filters exist for agentevals. It groups spans into sessions by `gen_ai.conversation.id` and
falls back to the trace ID, so without the first filter every Substrate, gateway and controller
background trace would show up as a session. kagent writes a TaskStore RPC span for each streamed
chunk, and agentevals keeps only the first 10,000 spans of a trace, so without the second a long
turn could lose its `invoke_agent` span.

### A.4 The Prometheus endpoint

| Setting | Why |
|---|---|
| `metric_expiration: 60m` | The default, 5 minutes, drops a series five minutes after its last update, so each burst of agent turns would start a new series and `rate()` and `increase()` would miss turns |
| `resource_to_telemetry_conversion.enabled: true` | Copies each resource's attributes onto its metrics as labels. It is why every metric through the Collector has a `service_name` label |

## Attachment B: Two agents on two models

The guide scores one agent against itself, which measures how much it varies from run to run. The
same steps answer a different question: is a cheaper model good enough? Declare two agents with the
same prompt and tools on different models, take the stronger model's session as the golden run, and
score the cheaper one against it.

**What this attachment claims, and what it does not.** This path has not been run. It needs a key
with access to `gpt-4.1`.

### B.1 The agents

`k8s-agent` runs on `gpt-4.1` and is the golden run. `k8s-agent-mini` runs on the default
ModelConfig and is scored against it. Both reuse the OpenAI key in the `default-model-config`
Secret, run on the `kagent` Harness, and get only read-only Kubernetes tools from
`kagent-tool-server`:

```bash run id=b-demo-agents when=manual
kubectl apply -f- <<'EOF'
apiVersion: api.kagent.dev/v1alpha3
kind: ModelConfig
metadata:
  name: gpt-41
  namespace: kagent
spec:
  provider: OpenAI
  model: gpt-4.1
  apiKeySecret: default-model-config
  apiKeySecretKey: OPENAI_API_KEY
  stream: true
---
apiVersion: api.kagent.dev/v1alpha3
kind: Agent
metadata:
  name: k8s-agent
  namespace: kagent
spec:
  harnessRef:
    name: kagent
  template:
    inline:
      description: Read-only Kubernetes assistant on gpt-4.1 (golden run for agentevals).
      modelConfig:
        name: gpt-41
      systemPrompt: You are a Kubernetes assistant. Use your tools to answer questions about the cluster. Keep answers short.
      tools:
        - mcp:
            server:
              kind: RemoteMCPServer
              name: kagent-tool-server
            tools:
              - k8s_get_resources
              - k8s_describe_resource
              - k8s_get_events
              - k8s_get_pod_logs
---
apiVersion: api.kagent.dev/v1alpha3
kind: Agent
metadata:
  name: k8s-agent-mini
  namespace: kagent
spec:
  harnessRef:
    name: kagent
  template:
    inline:
      description: Read-only Kubernetes assistant on gpt-4.1-mini (scored against k8s-agent).
      modelConfig:
        name: default-model-config
      systemPrompt: You are a Kubernetes assistant. Use your tools to answer questions about the cluster. Keep answers short.
      tools:
        - mcp:
            server:
              kind: RemoteMCPServer
              name: kagent-tool-server
            tools:
              - k8s_get_resources
              - k8s_describe_resource
              - k8s_get_events
              - k8s_get_pod_logs
EOF
kubectl wait agent/k8s-agent agent/k8s-agent-mini -n kagent --for=condition=Ready --timeout=300s
```

### B.2 The sessions

The same loop as Step 13, over both agents:

```bash run id=b-demo-sessions when=manual
forwards
AGENTS=(k8s-agent k8s-agent-mini)
RUNS=2
for agent in "${AGENTS[@]}"; do
  for run in $(seq 1 "$RUNS"); do
    session=$(kagent_cli agent session create --agent "$agent" -o json | jq -r .session.id)
    echo "== $agent run $run ($session)"
    kagent_cli agent invoke --session "$session" \
      -t "Use your tools to list the namespaces in this cluster, then tell me how many pods are running in the kagent namespace. Answer in two short sentences."
    kagent_cli agent invoke --session "$session" \
      -t "Now use your tools to list the services in the agentevals namespace. One sentence."
  done
done
```

### B.3 The score

Follow Step 14 with one change: set a `k8s-agent` session as the EvalSet, and read the results for
the `k8s-agent-mini` sessions. `tool_trajectory_avg_score` shows whether the cheaper model called
the same tools, and `final_response_match_v2` whether its answers mean the same.

## Attachment C: Troubleshooting

Each entry gives the symptom, the cause and the fix. None was reproduced on purpose for this guide.

**C.1 The Collector restarts in a loop and nothing reaches any backend.** Cause: a regular
expression in its configuration has a single backslash (`\.`) where it needs two (`\\.`), so the
Collector cannot parse its configuration. An unquoted heredoc, or an editor that normalizes escapes,
is enough to do it. Fix: restore the doubled backslashes in the `filter/kagent_taskstore` and
`transform/harness_native_genai` processors, and run Step 4's `helm-otel-collector` block again.
Find the line it rejected:

```bash run id=c-collector-config-error when=manual
kubectl get pods -n telemetry -l app.kubernetes.io/instance=otel-collector
kubectl logs deployment/otel-collector -n telemetry --previous --tail=20 || true
```

**C.2 Every trace query in Grafana fails, and Loki and Prometheus work.** Cause: the Tempo data
source points at port 3100. Tempo's HTTP API listens on 3200; 3100 is Loki's, and the Tempo Service
has no such port. Fix: set the data source's URL to `http://tempo.telemetry.svc.cluster.local:3200`
in Step 3's values and run the `helm-kube-prometheus-stack` block again.

**C.3 The Collector logs export errors for `otlp_http/agentevals`.** Cause: its `traces/agentevals`
and `logs/agentevals` pipelines send to agentevals, which is not installed yet or is not running.
The other pipelines are unaffected. Fix: run Step 5, or check the evaluator:

```bash run id=c-agentevals-state when=manual
kubectl get pods -n agentevals
kubectl get secret agentevals-judge -n agentevals -o name || echo "the agentevals-judge Secret is missing"
```

**C.4 The agentevals pod does not start.** Cause: its values load the judge's key from the
`agentevals-judge` Secret, and the Secret does not exist. Fix: run Step 5's `secret-agentevals-judge`
block, then `helm-agentevals` again. `c-agentevals-state` above shows both.

**C.5 Agents show `Ready=False` with reason `ActorTemplateRejected`.** Cause: kagent 1.0.0-rc3 and
later set a golden egress policy on every ActorTemplate, and Substrate rejects it unless the
`GoldenEgressPolicy` preview gate is on. Fix: run Step 6's `helm-substrate-otel` block, which sets
the gate. Check what the release has:

```bash run id=c-preview-gates when=manual
helm get values substrate -n ate-system -o json | jq -c '.preview'
kubectl get agents -n kagent -o custom-columns='NAME:.metadata.name,READY:.status.conditions[?(@.type=="Ready")].status,REASON:.status.conditions[?(@.type=="Ready")].reason'
```

**C.6 The kagent upgrade in Step 7 fails with `conflict with "app" ... .spec.apiKeySecret`, or
points the default ModelConfig back at the chart's Secret.** Cause: the model API key was changed in
the kagent UI, and the upgrade re-applies the chart's `default-model-config`. Helm 4 reports the
conflict; Helm 3 silently takes the field back. Fix: pass the current key to the chart on the same
upgrade, and with Helm 4 also take the field back. This assumes the default OpenAI provider; use
the `providers.<provider>` key that matches your install. Helm 3 has no `--force-conflicts` flag, so
drop it there. The key is read from your shell, so this is not a block the runner executes:

```bash
helm upgrade kagent oci://ghcr.io/kagent-dev/kagent/helm/kagent \
  --version ${KAGENT_VERSION} --namespace kagent --reuse-values \
  --set providers.openAI.apiKey="$OPENAI_API_KEY" --force-conflicts
```

**C.7 A chat after Step 7 leaves no trace.** Cause: kagent bakes telemetry settings into each agent
revision. The agent is still on the revision from before the upgrade, or the chat was opened before
the new revision was ready. Fix: wait until the desired and latest revisions match, then start a new
chat:

```bash run id=c-agent-revisions when=manual
kubectl get agents -n kagent \
  -o custom-columns='NAME:.metadata.name,READY:.status.conditions[?(@.type=="Ready")].status,DESIRED:.status.desiredRevision,LATEST:.status.latestSuccessfulRevision'
```

**C.8 `final_response_match_v2`, `hallucinations_v1` or a `rubric_based_*` metric fails, and the
other metrics score.** Cause: those metrics call a judge model, and agentevals has no key for it.
Fix: check which keys it found, then run Step 5's `secret-agentevals-judge` block and restart it:

```bash run id=c-judge-key when=manual
svc_get agentevals agentevals:8001 /api/config | jq -c '.data.apiKeys'
```

**C.9 A check through a port-forward is refused, or a UI stops loading.** Cause: the port-forward
was attached to a pod that a rollout has since replaced, or something else holds the local port.
Fix: run `forwards` again, or the `forward` line for Grafana (Step 12) or agentevals (Step 14).
`forward` reports a port that something else holds; see what does:

```bash run id=c-port-check when=manual
for port in "${KAGENT_API_PORT}" "${KAGENT_UI_PORT}" "${GRAFANA_PORT}" "${AGENTEVALS_PORT}"; do
  holder=$(lsof -nP -iTCP:"${port}" -sTCP:LISTEN 2>/dev/null | awk 'NR == 2 {print $1 " pid " $2}' || true)
  echo "${port}: ${holder:-free}"
done
```
