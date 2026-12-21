---
title: kagent config
description: Inspect and validate configuration.
weight: 260
---

Inspect and validate configuration

```bash
kagent config [command]
```

**Subcommands:**
- [`kagent config schema`]({{< link path="reference/cli/kagent-config-schema" >}}) - Print the protobuf descriptor set, including validation rules
- [`kagent config validate`]({{< link path="reference/cli/kagent-config-validate" >}}) - Validate configuration without connecting to services
- [`kagent config view`]({{< link path="reference/cli/kagent-config-view" >}}) - Print effective configuration without expanding secret files

**Flags:**
- `--component string` - Configuration type: cli or controller (default "cli")
- `-h, --help[=true|false]` - help for config

**Global Flags:**
- `--api-url string` - KAgent control-plane API URL (default "http://localhost:8083")
- `--ca-file string` - CA certificate file for KAgent endpoints
- `--config string` - Configuration file (default: user config directory/kagent/config.yaml)
- `--gateway-url string` - KAgent A2A and MCP gateway URL (default "http://localhost:8083")
- `--log-level string` - Log level: debug, info, warn, error (default "info")
- `-n, --namespace string` - Namespace (default "kagent")
- `-o, --output-format string` - Output format (default "table")
- `--server-name string` - TLS server name for KAgent endpoints
- `--timeout duration` - Timeout (default 5m0s)
- `--user-id string` - Caller identity used to select the server-side data partition (default "admin@kagent.dev")
- `-v, --verbose[=true|false]` - Verbose output
