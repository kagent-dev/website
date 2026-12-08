{{< reuse-image src="img/kagent-ui-build-agent.gif" alt="The kagent UI creating an agent named personal-assistant with an inline template, then opening its chat page" caption="Figure: Creating the personal-assistant agent in the UI, sped up" >}}

1. In the sidebar, click **Agents**, and then click **New Agent**.

2. In the **Name** field, enter `personal-assistant`. Leave the **Namespace** as `kagent`.

3. In the **Harness** section, leave **Shared harness** set to `kagent-default`.

4. In the **Template** section, select **Inline**. An inline template belongs to this agent only, which is the shortest path to a working agent.

5. Fill in the template.

   | Field | Value |
   | --- | --- |
   | **Model configuration** | `kagent/default-model-config`, the model that the installation set up from your API key. |
   | **Description** | `My personal assistant` |
   | **System prompt** | `You are my personal assistant. Be friendly and concise. Help me plan my day, draft messages, and answer questions.` |

   Leave the other fields as they are. You add tools in [Add an MCP server]({{< link path="tutorials/add-tools-and-skills/add-an-mcp-server" >}}).

6. Click **Create agent**. The UI returns to the **Agents** list, where the agent shows the **Preparing** status while kagent builds a snapshot of its runtime.

7. Click **Refresh** until the status changes to **Ready**. This step usually takes less than a minute.

8. Click the agent name, `personal-assistant`, to open its chat page. Enter a message, such as `What can you help me with?`, and click **Send**. Each chat that you start is a Session with the agent.
