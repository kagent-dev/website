{{< tutorial-banner >}}

This guide walks you through creating an agent, from applying a Harness and an AgentTemplate to holding a conversation with the Agent that pairs them. You apply the Harness, the AgentTemplate, and the Agent as Kubernetes resources. Then, you create and talk to a Session with the kagent CLI. For definitions of each of these components, review the [core concepts]({{< link path="overview/core-concepts" >}}). For an overview of how each component fits together in {{< reuse "kagent-docs/snippets/name-product.md" >}}, review the [architecture]({{< link path="overview/kagent-architecture" >}}). For the complete schema of every field that this guide sets, see the [API reference]({{< link path="reference/api-ref" >}}).

## Before you begin

{{< reuse "kagent-docs/snippets/first-agent/yaml-prereqs.md" >}}

## Create a Harness, an AgentTemplate, and an Agent

{{< reuse "kagent-docs/snippets/first-agent/yaml-resources.md" >}}

## Create a Session

{{< reuse "kagent-docs/snippets/first-agent/yaml-session.md" >}}

## Talk to your agent

{{< reuse "kagent-docs/snippets/first-agent/yaml-talk.md" >}}

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="tutorials/add-tools-and-skills/your-first-mcp-tool" >}}` title="Your first MCP tool" subtitle="Bind a Model Context Protocol tool so that your agent can act on live cluster data." >}}
  {{< card link=`{{< link path="overview/agent-substrate-architecture" >}}` title="Agent Substrate architecture" subtitle="Understand what happens to your Session's Actor when it sits idle." >}}
  {{< card link=`{{< link path="features/agents/agent-harness" >}}` title="Agent harness" subtitle="Choose from the full set of Harness runtime options." >}}
  {{< card link=`{{< link path="features/skills-and-mcp/skills" >}}` title="Skills" subtitle="Give your agent capabilities beyond its system prompt." >}}
{{< /cards >}}

## Optional: Clean up

> [!IMPORTANT]
> Other guides build on the Harness, AgentTemplate, and Agent that you created here, including [Your first MCP tool]({{< link path="tutorials/add-tools-and-skills/your-first-mcp-tool" >}}) and [Agent Substrate]({{< link path="tutorials/run-agents-safely/agent-substrate" >}}). Unless you are finished with the kagent guides, leave the resources in place.

To remove the resources, follow these steps.

1. Delete every Session that was created against the Agent. Later guides create their own sessions against the same Agent, so delete them all rather than only the one that you saved. Deleting the Agent does not delete the Sessions that were created against it, so delete the sessions first.
   ```bash
   kagent agent session list -o json \
     | jq -r '.sessions[] | select(.agent.ref.name == "my-first-agent") | .id' \
     | xargs -n1 kagent agent session delete
   ```

2. Delete the Agent, the AgentTemplate, and the Harness.
   ```bash
   kubectl delete agent my-first-agent -n kagent
   kubectl delete agenttemplate my-first-template -n kagent
   kubectl delete harness my-first-harness -n kagent
   ```
