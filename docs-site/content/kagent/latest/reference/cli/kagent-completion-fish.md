---
title: kagent completion fish
description: Generate the autocompletion script for fish.
weight: 230
---

Generate the autocompletion script for the fish shell.

To load completions in your current shell session:

	kagent completion fish | source

To load completions for every new session, execute once:

	kagent completion fish > ~/.config/fish/completions/kagent.fish

You will need to start a new shell for this setup to take effect.

```bash
kagent completion fish [flags]
```

**Flags:**
- `-h, --help[=true|false]` - help for fish
- `--no-descriptions[=true|false]` - disable completion descriptions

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
