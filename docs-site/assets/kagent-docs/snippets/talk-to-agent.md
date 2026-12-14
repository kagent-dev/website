1. Wait for the agent to report `Ready`.
   ```bash
   kubectl wait agent/{{< param "tutorial.agent" >}} -n kagent --for=condition=Ready --timeout=5m
   ```

2. Create a Session against the agent, and save its ID. The command uses [`jq`](https://jqlang.org/download/) to read the ID out of the JSON output.
   ```bash
   export SESSION_ID=$(kagent agent session create --agent {{< param "tutorial.agent" >}} -o json | jq -r '.session.id')
   ```

3. Send a message to the Session.
   ```bash
   kagent agent invoke --session $SESSION_ID --task "{{< param "tutorial.task" >}}"
   ```

   {{% param "tutorial.reply" %}} The wording of the reply depends on the model.
