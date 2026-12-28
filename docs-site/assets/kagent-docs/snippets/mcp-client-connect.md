{{< tabs >}}
{{% tab name="Claude Code" %}}
To limit the entry to the current project, add `--scope project`.
{{% upstream %}}
```bash
claude mcp add --transport http kagent http://localhost:8083/mcp
```
{{% /upstream %}}

For an authenticated connection, add the token as a header.
```bash
claude mcp add --transport http kagent http://localhost:8083/mcp \
  --header "Authorization: Bearer $TOKEN"
```
{{% /tab %}}
{{% tab name="Codex" %}}
Add the server to the [Codex CLI](https://learn.chatgpt.com/docs/extend/mcp?surface=cli).
{{% upstream %}}
```bash
codex mcp add kagent --url http://localhost:8083/mcp
```
{{% /upstream %}}

For an authenticated connection, configure Codex to read the token from the `TOKEN` environment variable. Export that variable in the shell where you run Codex.
```bash
codex mcp add kagent --url http://localhost:8083/mcp \
  --bearer-token-env-var TOKEN
```
{{% /tab %}}
{{% tab name="Cursor" %}}
Add the server to your Cursor MCP settings. {{% upstream %}}If your installation does not require authentication, omit `headers`.{{% /upstream %}}
```json
{
  "mcpServers": {
    "kagent": {
      "url": "http://localhost:8083/mcp",
      "headers": {
        "Authorization": "Bearer <token>"
      }
    }
  }
}
```
{{% /tab %}}
{{% tab name="curl" %}}
A `curl` client does not need to register the server. Confirm the endpoint instead. Streamable HTTP replies are framed as events, so each response arrives on a `data:` line.
{{% upstream %}}
```bash
curl -s -X POST http://localhost:8083/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"curl","version":"0"}}}'
```
{{% /upstream %}}

For an authenticated connection, add the token as a header.
```bash
curl -s -X POST http://localhost:8083/mcp \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"curl","version":"0"}}}'
```

Example output:
```console
event: message
data: {"jsonrpc":"2.0","id":1,"result":{"capabilities":{"extensions":{"io.modelcontextprotocol/tasks":{}},"tools":{"listChanged":true}},"protocolVersion":"2025-06-18","serverInfo":{"name":"kagent","version":"v1.0.0"}}}
```
{{% /tab %}}
{{< /tabs >}}
