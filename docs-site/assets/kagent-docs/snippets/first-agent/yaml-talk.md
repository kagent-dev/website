1. Send a message to the Session. The CLI holds the conversation over the {{< gloss "A2A" >}}A2A{{< /gloss >}} (Agent2Agent) protocol.
   ```bash
   kagent agent invoke --session $SESSION_ID --task "What is 2+2?"
   ```

   The agent's reply prints as text. The wording of the reply depends on the model.
   ```console
   2+2 equals 4.
   ```

2. Send a follow-up message to the same Session. A Session holds the {{< gloss "Transcript" >}}transcript{{< /gloss >}} of its conversation, so the agent answers with the earlier turns in context.
   ```bash
   kagent agent invoke --session $SESSION_ID --task "What did I just ask you?"
   ```

   ```console
   You asked what 2+2 is.
   ```

> [!NOTE]
> A Session gives its Worker back at the end of every turn. The Session itself stays `READY`, because suspension applies to the Actor running underneath it rather than to the conversation, and the next `kagent agent invoke` resumes that Actor automatically. To understand what happens to the Actor in between, see [Suspend and resume]({{< link path="about/substrate-runtime/suspend-and-resume" >}}).

The `invoke` command takes a few more options that are useful beyond a first conversation.

| Option | Description |
| ------ | ----------- |
| `--file` | Read the task from a file, or from standard input with `-`, instead of passing it inline with `--task`. |
| `--stream` | Print the reply as the agent produces it, rather than waiting for the complete answer. |

> [!TIP]
> Run `kagent` with no arguments to open an interactive workspace in your terminal, where you can browse your Sessions and chat with them without passing an ID to each command.
