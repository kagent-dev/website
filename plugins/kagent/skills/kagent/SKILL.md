---
name: kagent
description: >
  Install, configure, use, and troubleshoot kagent, which runs AI agents on Kubernetes with Agent
  Substrate. Use when the user wants to install kagent, connect a model provider, build or invoke an
  agent (Harness, AgentTemplate, Agent, Session), give an agent MCP tools, skills, schedules, or egress
  policies, use kagent sandboxes as scratch workspaces, or find out why an agent is not ready.
---

# kagent

kagent runs AI agents on Kubernetes. You describe an agent as Kubernetes
resources, and kagent runs each conversation with it in its own sandbox on Agent
Substrate. kagent also provides standalone Sandboxes: scratch environments that
people, applications, and agents create on demand to run commands and work with
files.

## Rules

1. **Use the current docs, not memory.** kagent 1.0 replaced the earlier API, and
   commands from older releases no longer apply. Before you run or recommend a
   procedure, fetch the documentation index at
   <https://kagent.dev/docs/kagent/latest/llms.txt>, find the page by its title,
   and read its Markdown version, which the index links. Use
   `/docs/kagent/main/llms.txt` only for a development build, and
   `/docs/kagent/0.x/` only for a 0.x installation.
2. **Check the installation first.** Run the commands in
   [Identify the installation](#identify-the-installation) before you change
   anything. If the installed version differs from the docs that you read, say so.
3. **Confirm before changing a shared cluster.** Show the manifest or command, and
   wait for the user's go-ahead before you apply it, delete anything, or upgrade.
   Creating a local kind cluster for the user is fine once they ask for one.
4. **Keep secrets out of chat.** Read API keys from environment variables or
   Kubernetes Secrets. Never print, echo, or paste a key into a manifest.
5. **Do not invent fields, flags, or endpoints.** Check `kagent <command> --help`,
   `kubectl explain <kind>.spec`, and the docs. When a capability is missing, say
   that it is missing instead of falling back to an earlier API.
6. **Verify every change.** An applied manifest is not a working agent. Check the
   agent's conditions and get a reply from it before you report success.

## Identify the installation

```bash
kubectl config current-context
kagent version
kubectl get pods -n kagent
kubectl get pods -n ate-system
kubectl get harness,agenttemplate,agent,modelconfig -n kagent
```

`ate-system` holds Agent Substrate. A cluster with pods in `kagent` but none in
`ate-system`, or Agent resources other than `api.kagent.dev/v1alpha3`, is not a
kagent 1.0 installation. Use the 0.x docs for it, or install 1.0.

## Install kagent

Read the **Quickstart** page first. In short, kagent needs a Kubernetes cluster
at version 1.37 or later, with `kubectl` and `helm` 3 installed. `kind` v0.32.0 or
later creates a local cluster. The CLI installs kagent and Agent Substrate with one
command, and uses OpenAI unless you pass another provider:

```bash
curl -sL https://kagent.dev/install | bash
export OPENAI_API_KEY=...        # the user sets this; do not ask them to paste it
kagent install
```

For another provider, set that provider's key variable and pass
`kagent install --provider <Provider>`. The **Configure model providers** pages
list the providers and their variables. For Helm, production, or your own
PostgreSQL database, follow **Install kagent**, **Install with Helm**, and
**Advanced Install**.

The install creates a `default-model-config` ModelConfig from the API key, and the
`kagent-default`, `codex-default`, and `claude-default` Harnesses in the `kagent`
namespace.

To open the UI, run `kagent dashboard` on macOS. On Linux and Windows, run
`kubectl port-forward -n kagent svc/kagent-ui 8082:8080` and open
`http://localhost:8082`.

## Build and run an agent

Three resources define a runnable agent, and a Session is one conversation with it:

- **Harness** (`api.kagent.dev/v1alpha3`): the runtime, such as kagent's own, Codex,
  or Claude, and the WorkerPool that runs it.
- **AgentTemplate**: the behavior, meaning the model, system prompt, tools, skills,
  and subagents.
- **Agent**: pairs one AgentTemplate (referenced or inline) with one Harness, and
  owns readiness.
- **Session**: a conversation with an Agent. It is not a Kubernetes resource.
  kagent stores it and serves it over gRPC and A2A.

Follow the **Build your first agent** page for the manifests and the UI steps. Then:

```bash
kagent agent get <agent>                     # READY must be True
kagent agent session create --agent <agent> --request-id <id> -o json
kagent agent invoke --session <session-id> --task "<message>"
```

Generate a request ID once per Session and reuse it when you retry a create, so
that a retry does not create a second Session. Keep the returned Session ID.
`kagent agent invoke` does not create a Session. `kagent agent session delete`
deletes the conversation, not the agent. `kagent apply -f FILE` creates or updates
an Agent or AgentTemplate.

## Add capabilities

Find each page in the documentation index by its title.

| The user wants | Read |
| --- | --- |
| Another model provider | The "Run the agent on another model" step of **Build your first agent**, and the provider's page under **Configure model providers** |
| Tools from an MCP server | **Add an MCP server**, then **About tools** |
| Reusable know-how | **Add a skill**, **Add a plugin**, **Skills** |
| A prompt kept in one place | **Create a prompt library**, **System prompts** |
| Runs on a schedule | **Schedule an agent**, **Scheduled runs** |
| Approval before a tool runs | **Human in the loop** |
| Access to outside hosts, or injected credentials | **Create a policy**, **Egress policies** |
| A complete example to copy | **Use cases**: personal assistant, K8s SRE, sandbox coding agent, scheduled agent, CVE agent, documentation agent |

## Use a sandbox for your own task

When a task benefits from an isolated tools environment, use kagent sandboxes to
run scripts, test code, transform supplied data, or generate artifacts. A Sandbox
does not need a kagent Agent or Session. Read
[Working in sandboxes](references/sandboxes.md) first. It covers the CLI, the MCP
tools, a worked example, recovery, and how to give an agent sandbox tools.

- With a shell and the kagent CLI, use `kagent sandbox`. It moves bytes, polls
  output, and returns exit codes outside the model context.
- Otherwise use the authenticated kagent `/mcp` connection, if one is configured.
- Sandboxes have no outbound network access unless an egress policy allows it.
  Use the programs already in the template's image, and upload inputs.
- Retrieve results before you delete a sandbox that you created. If one must stay,
  report its ID, expiration, and remaining artifacts.

## Troubleshoot an agent

1. Check the conditions. An Agent reports `Accepted`, `EgressPoliciesApplied`,
   `ResolvedRefs`, `Compatible`, and `Ready`, and lists non-blocking compatibility
   decisions in `status.warnings`.

   ```bash
   kubectl get agent <agent> -n <namespace> -o jsonpath='{.status.conditions}' | jq
   ```

2. `READY` stays `False` for about a minute after you apply an Agent, while kagent
   builds a snapshot of its runtime. `UNKNOWN` means that the controller has not
   reconciled it yet.
3. The first condition that is not `True` names the stage that failed: the spec
   (`Accepted`), a policy (`EgressPoliciesApplied`), a reference to a template,
   Harness, ModelConfig, or tool (`ResolvedRefs`), the fit between the
   configuration and the Harness runtime (`Compatible`), or the compiled revision
   (`Ready`).
4. For logs and deeper checks, read the **Debug** page.
5. When the agent is ready but a Session fails, the problem can be in Agent
   Substrate. Each Session runs on an Actor named `session-<session-id>`, in an
   atespace named after the Agent's namespace. If the
   `agent-substrate-troubleshoot` skill is installed, continue with it.

## How kagent 1.0 works

- One Session pins a compiled revision of one Agent, including its template tree.
- AgentTemplate references are same-namespace.
- Shared subagents (`tools[].subAgent.templateRef`) run inside their parent's
  runtime.
- Harness and SandboxTemplate own runtime configuration. AgentTemplate describes
  behavior only.
- A2A carries the conversation and its history. Session APIs own a conversation's
  lifecycle, metadata, and sharing, and Checkpoint APIs own checkpoints and forks.
- A Sandbox's lifetime and files are independent of any Session. Agent Substrate is
  the only compute backend.
