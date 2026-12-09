{{% version include-if="1.0.x" %}}
A tool's own arguments and reply are recorded separately, on the `execute_tool` span of each tool call, in the `gcp.vertex.agent.tool_call_args` and `gcp.vertex.agent.tool_response` attributes. `config.runtimeDefaults.telemetry.captureContent` does not govern those two attributes. The runtime records them whenever tracing is on.
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
The runtime records a tool's arguments and successful result on the `execute_tool` span of each tool call, in `gen_ai.tool.call.arguments` and `gen_ai.tool.call.result`, under the same `config.runtimeDefaults.telemetry.captureContent` setting as prompts and replies. A Harness that sets `ADK_TELEMETRY_SCHEMA_VERSION_OPT_IN` to `otel_semconv_1_36` records them in `gcp.vertex.agent.tool_call_args` and `gcp.vertex.agent.tool_response` whenever tracing is on.
{{% /version %}}

Treat the two tool attributes as part of the audit record. On an agent whose tools return sensitive data, account for them as a disclosure.
