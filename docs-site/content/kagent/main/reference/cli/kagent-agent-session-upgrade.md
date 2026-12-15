---
title: kagent agent session upgrade
description: Upgrade a Session to a newer revision of its Agent.
weight: 150
---

Upgrade a Session to a newer revision of its Agent, keeping the conversation.

The Session must be idle: finish, answer, or cancel any turn first. If the new
revision cannot run the Session, it stays on its current revision.

```bash
kagent agent session upgrade ID [flags]
```

**Flags:**
- `-h, --help[=true|false]` - help for upgrade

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
