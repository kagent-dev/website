An agent is a model that works in a loop. It reads a request, decides what to do, calls tools to act or to find things out, reads the results, and repeats until it can answer. The model supplies the reasoning, and everything around it, the prompt, the tools, and the loop that runs them, makes it an agent.

In {{< reuse "kagent-docs/snippets/name-product.md" >}}, an agent is a set of Kubernetes resources. You describe the agent, and kagent runs every conversation with it in its own sandbox on [Agent Substrate]({{< link path="about/agent-substrate-architecture" >}}).

## What an agent is made of

kagent splits an agent into what it does and how it runs, and then pairs the two.

| Resource | Defines | For example |
| --- | --- | --- |
| **AgentTemplate** | What the agent does | Its model, system prompt, tools, skills, and plugins |
| **Harness** | How the agent runs | The engine that runs the loop, its container image, and the capacity that it runs on |
| **Agent** | Which template runs on which harness | `personal-assistant` pairs an assistant template with the `kagent-default` harness |

The split lets you reuse each half. Many Agents can share one AgentTemplate, so a change to the template reaches all of them. An Agent can also carry its template inline, which is the shortest path to a first agent. `kagent install` creates a `kagent-default` Harness, so a first agent needs only the template half.

For the full model, including the Session and the Actor that a conversation runs on, see [Core concepts]({{< link path="about/core-concepts" >}}).

## Who runs the loop

The Harness decides what executes the agent. Pick one per Harness.

- **`kagent`** runs kagent's built-in engine. You describe the agent in the AgentTemplate, and kagent runs the loop. This is a [declarative agent]({{< link path="features/agents/declarative-agents" >}}).
- **`codex`** and **`claude`** run a coding agent, which takes its configuration from the AgentTemplate.
- **`byo`** runs a container image of your own that exposes kagent's A2A contract. See [Bring your own agent]({{< link path="features/agents/bring-your-own-agent" >}}).

Each harness supports a different set of model providers and template features. To compare them, see [Choose a harness]({{< link path="features/agents/agent-harness#choose-a-harness" >}}).

## What an agent can use

- **A model**, through a ModelConfig that names the provider and model. See [Configure models]({{< link path="setup/model-providers" >}}).
- **A system prompt**, inline or from a ConfigMap, that sets its behavior. See [System prompts]({{< link path="features/agents/system-prompts" >}}).
- **Tools**, from Model Context Protocol (MCP) servers, and other agents bound as subagents. See [About tools]({{< link path="features/skills-and-mcp/about-tools" >}}).
- **Skills and plugins**, packaged know-how that the agent loads at run time. See [Skills]({{< link path="features/skills-and-mcp/skills" >}}) and [Plugins]({{< link path="features/skills-and-mcp/plugins" >}}).
- **Memory and context**: long-term [memory]({{< link path="features/agents/agent-memory" >}}) across conversations, and [context management]({{< link path="features/agents/context-management" >}}) that keeps a long conversation within the model's limit.
- **A structured answer** that must match a JSON Schema. See [Structured output]({{< link path="features/agents/structured-output" >}}).

## How you talk to an agent

Each conversation with an agent is a **Session**. A Session keeps the transcript of its turns, so the agent answers with the earlier turns in context, and two Sessions share nothing.

- In the kagent UI, each chat that you start is a Session.
- From the command line, `kagent agent session create` starts a Session and `kagent agent invoke` sends it a message. See [Deploy an agent]({{< link path="deploy-an-agent" >}}).
- Other programs and agents reach an agent over the A2A (Agent2Agent) protocol. See [A2A agents]({{< link path="tutorials/connect-agents/a2a-agents" >}}).
- MCP clients reach agents through the kagent [MCP server]({{< link path="features/mcp-server" >}}).
- A [schedule]({{< link path="features/schedules" >}}) starts a Session on its own, for example every morning.

To let another account join one conversation, see [Session sharing]({{< link path="features/agents/share-a-session" >}}).

## What keeps an agent in bounds

An agent runs commands that a model chose, so kagent confines every Session.

- **A sandbox per Session.** Each Session runs in its own sandboxed Actor, with its own filesystem. See [Sandboxing]({{< link path="operations/runtime/sandboxing" >}}).
- **Egress control.** An agent reaches its model and its registered MCP servers. Any other host needs an [egress policy]({{< link path="features/policies" >}}).
- **Approval before it acts.** A tool can require a person's approval before each call. See [Human in the loop]({{< link path="features/agents/human-in-the-loop" >}}).
- **Its own identity.** Each Actor has a certificate that the egress gateway checks, and API keys stay out of the agent. See [Identity]({{< link path="operations/runtime/identity" >}}).

## When an agent is ready

When you create or change an Agent, kagent compiles the Agent, its template, and its Harness into a **revision**, and prepares a snapshot of the runtime. The Agent reports `Ready` once the revision is prepared, which usually takes less than a minute. Its other conditions, `Accepted`, `EgressPoliciesApplied`, `ResolvedRefs`, and `Compatible`, show which stage failed when it is not ready. To check them, see [Check that an agent can run]({{< link path="features/agents/agent-harness#check-that-an-agent-can-run" >}}).

A Session keeps the revision that it started on. A change to the agent reaches only the Sessions that start after it.

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="deploy-an-agent" >}}` title="Deploy an agent" subtitle="Create your first agent in the kagent UI or as YAML." >}}
  {{< card link=`{{< link path="tutorials/build-and-configure/build-an-agent" >}}` title="Build an agent" subtitle="Create an agent from one form, then share its behavior in a template." >}}
  {{< card link=`{{< link path="features/agents/agent-harness" >}}` title="Agent harness" subtitle="Configure what executes an agent and what it runs on." >}}
  {{< card link=`{{< link path="about/core-concepts" >}}` title="Core concepts" subtitle="Read the full Harness, AgentTemplate, Agent, Session, and Actor model." >}}
{{< /cards >}}
