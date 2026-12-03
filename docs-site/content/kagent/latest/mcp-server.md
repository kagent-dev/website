---
title: kagent MCP server
linkTitle: MCP server
description: Work with kagent from Claude Code, Codex, Cursor, or any other MCP client. The controller serves an MCP server that discovers and invokes agents, manages Sessions and checkpoints, and runs work in Sandboxes.
weight: 36
author: kagent.dev
# Listed as MCP server under Features in the left nav (see the `sidebar` list
# on this version's landing page), so it stays out of the tree itself.
sidebarHidden: true
---

{{< tutorial-banner cta="Connect a client" anchor="connect-a-client" flow="Your MCP client::Claude Code, Codex, Cursor|/mcp on port 8083::Streamable HTTP|Agent and Session tools::talk to your agents|Sandbox tools::run work in a Sandbox" >}}

Every kagent installation serves a Model Context Protocol (MCP) server. Point an MCP client at it, and the client can do from a chat what you otherwise do in the kagent UI or with the CLI: find your agents, talk to them, read back what they did, pin and fork their Sessions, and run code in a Sandbox in your cluster.

## How it works

The MCP server runs on the controller's HTTP port, so a default installation already serves it at `/mcp` on port `8083`. The same port serves the gRPC API.

- **Transport**: Clients connect over Streamable HTTP. Standalone Server-Sent Events (SSE) and stdio are unsupported.
- **State**: The handler is stateless. Each request stands alone, and a client does not need to establish an MCP session first.
- **Extensions**: The server advertises the `io.modelcontextprotocol/tasks` extension, so a client can invoke an agent without waiting for the reply. For more information, see [Invoke without waiting]({{< link path="examples/agents-via-mcp#invoke-without-waiting" >}}).
- **Authentication**: The server uses the controller's authentication mode. When authentication is on, the client sends an `Authorization: Bearer <token>` header. For the available modes, see [Controller authentication modes]({{< link path="about/substrate-runtime/identity#controller-authentication-modes" >}}).

{{< reuse "kagent-docs/snippets/examples/mcp-endpoint-warning.md" >}}

## Connect a client

1. {{< reuse "kagent-docs/snippets/sandbox-api-port-forward.md" >}}

2. {{< reuse "kagent-docs/snippets/sandbox-api-auth.md" >}}

3. Add `http://localhost:8083/mcp` to your client.

   {{< tabs >}}
   {{% tab name="Claude Code" %}}
   To limit the entry to the current project, add `--scope project`.
   ```bash
   claude mcp add --transport http kagent http://localhost:8083/mcp
   ```

   For an authenticated connection, add the token as a header.
   ```bash
   claude mcp add --transport http kagent http://localhost:8083/mcp \
     --header "Authorization: Bearer $TOKEN"
   ```
   {{% /tab %}}
   {{% tab name="Codex" %}}
   Add the server to the [Codex CLI](https://developers.openai.com/codex/mcp/).
   ```bash
   codex mcp add kagent --url http://localhost:8083/mcp
   ```

   For an authenticated connection, configure Codex to read the token from the `TOKEN` environment variable.
   ```bash
   codex mcp add kagent --url http://localhost:8083/mcp \
     --bearer-token-env-var TOKEN
   ```
   {{% /tab %}}
   {{% tab name="Cursor" %}}
   Add the server to your Cursor MCP settings. If your installation does not require authentication, omit `headers`.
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
   ```bash
   curl -s -X POST http://localhost:8083/mcp \
     -H 'Content-Type: application/json' \
     -H 'Accept: application/json, text/event-stream' \
     -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"curl","version":"0"}}}'
   ```
   {{% /tab %}}
   {{< /tabs >}}

4. Ask your client to list your agents, for example `Which kagent agents can I use?`. The client calls `list_agents` and shows the Agents that you can see.

## What you can do

### Agents and Sessions

Discover agents, hold conversations, read back what an agent did, and checkpoint and fork Sessions. An Agent is addressed by its namespace and name, and a Session by its own universally unique identifier (UUID). Every tool that returns a Session reports its `agent` as `<namespace>/<name>`.

{{< reuse "kagent-docs/snippets/mcp-agent-tools.md" >}}

### Sandboxes

Create a Sandbox from a template, move files in and out, and run processes in it. The MCP tools move data through the model's context, so their limits are tighter than the CLI's and the gRPC API's. For the limits, see [Limits]({{< link path="sandboxes/mcp-clients#limits" >}}).

{{< reuse "kagent-docs/snippets/sandbox-mcp-tools.md" >}}

### Prompts

The server also gives the client instructions on how to use a Sandbox safely. A client that supports MCP prompts additionally lists two prompts that start a sandbox workflow. A prompt only returns instructions to the client. It does not call any tool by itself.

{{< reuse "kagent-docs/snippets/sandbox-mcp-prompts.md" >}}

## Guides

{{< cards cols="2" >}}
  {{< card title="Use agents from an MCP client" subtitle="List and invoke agents, answer their questions, and checkpoint Sessions from Claude Code, Cursor, or curl." path="/examples/agents-via-mcp/" icon="chat" >}}
  {{< card title="Use sandboxes from an MCP client" subtitle="Run your client's code in a Sandbox in your cluster from Claude Code, Codex, Cursor, or curl." path="/sandboxes/mcp-clients/" icon="terminal" >}}
{{< /cards >}}
