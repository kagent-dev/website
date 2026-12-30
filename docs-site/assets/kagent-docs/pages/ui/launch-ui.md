The {{< reuse "kagent-docs/snippets/name-product.md" >}} UI is a read-and-write console for everything that the controller knows about, including the agents that you defined, the conversations that the agents hold, and the Agent Substrate capacity that those conversations run on. The kagent chart installs the UI alongside the controller, so a cluster that follows [Install kagent]({{< link path="setup" >}}) already runs a UI instance.

## About the kagent UI

The UI runs as its own service next to the controller, and it works on the same resources that `kubectl` and the kagent CLI do. Creating, editing, or deleting a resource in the UI changes the custom resource itself. The **Substrate** page also reads the Agent Substrate API, so it shows the Workers and Actors that run your conversations.

The steps on this page forward the UI to your machine. To serve the UI from outside the cluster, see [Expose the UI outside the cluster](#expose-the-ui-outside-the-cluster). To serve it under a sub-path behind a reverse proxy, see [Serve the UI under a sub-path]({{< link path="features/ui/reverse-proxy" >}}).

## Before you begin

1. [Install kagent]({{< link path="setup" >}}) in your cluster.

2. Confirm that the UI service exists.

   ```bash
   kubectl get svc -n kagent {{< reuse "kagent-docs/snippets/name-ui.md" >}}
   ```

   Example output:

   ```console
   NAME        TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)    AGE
   {{< reuse "kagent-docs/snippets/name-ui.md" >}}   ClusterIP   10.96.174.203   <none>        8080/TCP   3m
   ```

## Open the dashboard

The UI service is a `ClusterIP` by default, so it is reachable only from inside the cluster. Forward it to your machine with the kagent CLI or with `kubectl`. Both routes end at the same address, `http://localhost:8082`.

{{< tabs >}}
{{% tab name="kagent CLI" %}}
1. Run the dashboard command to forward the service and open the dashboard in your default browser.

   ```bash
   kagent dashboard
   ```

   Example output:

   ```console
   kagent dashboard is available at http://localhost:8082
   Press the Enter Key to stop the port-forward...
   ```

2. When you are done, press `Enter` in the terminal to stop the port-forward.

{{% version include-if="1.0.x" %}}
> [!NOTE]
> `kagent dashboard` opens a browser only on macOS. On Linux and Windows the command prints the `kubectl` port-forward command and exits, so follow the port-forward steps instead.
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
> [!NOTE]
> When `kagent dashboard` cannot open a browser, the command prints the error and keeps the port-forward running. Open the printed URL in a browser yourself.
{{% /version %}}
{{% /tab %}}
{{% tab name="Port-forward for local testing" %}}
1. Forward the `{{< reuse "kagent-docs/snippets/name-ui.md" >}}` service to your machine, and leave the command running.

   ```bash
   kubectl port-forward -n kagent service/{{< reuse "kagent-docs/snippets/name-ui.md" >}} 8082:8080
   ```

2. Open [http://localhost:8082](http://localhost:8082) in your browser.

3. When you are done, press `Ctrl+C` in the terminal that runs the port-forward.
{{% /tab %}}
{{< /tabs >}}

The dashboard opens on a summary of what the controller has loaded. {{% version include-if="1.0.x" %}}On a fresh installation, the dashboard counts zero agents and zero conversations.{{% /version %}}{{% version exclude-if="1.0.x" %}}After `kagent install` with the default profile, the dashboard counts one agent, the example `platform-agent`, and zero conversations. When no agents and no AgentTemplates exist, such as after a Helm installation that leaves `examples.enabled` set to `false`, the dashboard shows a getting-started view with a **Get started** button. The button opens the [Quickstart wizard](#quickstart).{{% /version %}} The dashboard also counts the model configuration and the {{< gloss "Model Context Protocol" >}}Model Context Protocol{{< /gloss >}} (MCP) servers that the chart installed.

{{% version include-if="1.0.x" %}}
{{< reuse-image-light src="img/kagent-ui-dashboard.png" alt="The kagent dashboard after a fresh installation" caption="Figure: The kagent dashboard after a fresh installation" >}}
{{< reuse-image-dark srcDark="img/kagent-ui-dashboard-dark.png" alt="The kagent dashboard after a fresh installation" caption="Figure: The kagent dashboard after a fresh installation" >}}
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
{{< reuse-image-light src="img/kagent-ui-dashboard.png" alt="The kagent dashboard of a Helm installation without the example agent" caption="Figure: The kagent dashboard of a Helm installation without the example agent" >}}
{{< reuse-image-dark srcDark="img/kagent-ui-dashboard-dark.png" alt="The kagent dashboard of a Helm installation without the example agent" caption="Figure: The kagent dashboard of a Helm installation without the example agent" >}}
{{% /version %}}

## Explore the UI

The left menu groups the console pages by the resource that each page reads.

| Page | Shows |
| ---- | ----- |
| **Dashboard** | Counts of agents, model configurations, MCP servers, and discovered tools, plus recent conversations. |
| **Agents** | Every {{< gloss "Agent" >}}Agent{{< /gloss >}}, {{< gloss "AgentTemplate" >}}AgentTemplate{{< /gloss >}}, and {{< gloss "Harness" >}}Harness{{< /gloss >}}, and the conversations held with each Agent. |
| **Schedules** | Agents that receive a fixed prompt on a cron schedule. Each execution starts a new conversation. For more information, see [Scheduled runs]({{< link path="features/schedules" >}}). |
| **Models** | The {{< gloss "ModelConfig" >}}ModelConfig{{< /gloss >}} resources that agents reference, and the providers behind them. The ModelConfig form offers `apiFormat` and `reasoningEffort` as lists of the accepted values. |
| **MCP Servers** | Connected {{< gloss "RemoteMCPServer" >}}RemoteMCPServer{{< /gloss >}} resources and the tools discovered from each. |
| **Policies** | The [EgressPolicy]({{< link path="features/policies" >}}) resources, which list the extra HTTP(S) hosts that agents and sandbox templates can reach. The page has one tab, **Egress Policies**. For more information, see [Manage policies in the UI]({{< link path="features/policies#manage-policies-in-the-ui" >}}). |
| **Prompts** | Prompt libraries, which store reusable fragments that an AgentTemplate includes in its instructions. |
| **Substrate** | WorkerPools, Actors, and Workers, read from both Kubernetes and the Agent Substrate API. |{{% version exclude-if="1.1.x,1.0.x" %}}
| **Settings** | Information about this kagent installation, at `/settings`. The page has one tab, **About**. The tab shows the running version, the build date when the image records one, and a link to the `kagent-dev/kagent` repository. A tagged release also has a **View release notes** button. A local build shows its commit hash in place of the version. |{{% /version %}}

{{% version exclude-if="1.1.x,1.0.x" %}}
To check which version of kagent is running, select the version at the bottom of the sidebar. The version opens the **About** tab of the **Settings** page. The UI reports the Helm chart version, so an override of the UI image tag does not change the reported version.
{{% /version %}}

Start at the **Agents** page to review your agents and the resources behind them. The page lists each resource kind on its own tab: **Agents**, **Templates**, and **Harnesses**.

{{< reuse-image-light src="img/kagent-ui-agents.png" alt="The Agents page, listing agents, templates, and harnesses" caption="Figure: The Agents page" >}}
{{< reuse-image-dark srcDark="img/kagent-ui-agents-dark.png" alt="The Agents page, listing agents, templates, and harnesses" caption="Figure: The Agents page" >}}

The **Agents** tab authors the Agent custom resource directly. Create one to pair a template with a Harness, edit one to change either side, and delete one to retire the pairing. Deleting an Agent leaves its Sessions in place, along with the AgentTemplate and Harness that it referenced. For CLI steps, see [Create your first agent]({{< link path="tutorials/build-and-configure/your-first-agent" >}}).
{{% version exclude-if="1.0.x" %}}

Most resources have a details page. Select a row on the **Templates**, **Harnesses**, **Models**, **Schedules**, **Prompts**, or **Policies** list to open it, or hold Ctrl or Cmd as you select the row to open the page in a new tab. On the **Agents** tab, selecting a row starts a new conversation with the agent. To open an agent's page, select the agent's name in the side panel of one of its conversations.

An agent's page shows its status, namespace, and current revision. The header has the **New conversation**, **Edit agent**, **New agent from this**, and **Delete agent** buttons, and the page has three tabs.

| Tab | Shows |
| --- | ----- |
| **Overview** | The parts of the agent, including the Harness and its runtime, AgentTemplate, model, instructions, MCP tools, and agent templates that the agent calls as tools. Each tool shows whether it asks for approval before it runs. |
| **Conversations** | The agent's conversations, which you can search by name, ID, or the person who started them. |
| **Schedules** | The schedules that run the agent. |

The Harness, MCP server, and Model pages show the resource's configuration. The Harness and MCP server pages also list what uses the resource.

| Page | Shows |
| ---- | ----- |
| Harness | The runtime, workload image, worker pool, snapshot location, and environment. The **Used by** card lists the Agents and AgentTemplates that use the Harness. |
| MCP server | The server's tools on the **Tools** tab, and the AgentTemplates that reference the server on the **Referenced by** tab. One search box filters both tabs. |
| Model | The provider, model, credential type, allowed namespaces, parameters, and default headers. |
{{% /version %}}

{{% version exclude-if="1.0.x" %}}
The Agent form asks for the Harness first and preselects one. When no suitable Harness exists, **New harness** opens the Harness form inline, and the Agent form keeps what you entered. The form warns you when the chosen Harness and ModelConfig are incompatible, and it shows a field's validation error after you leave or fill in that field. When you save, the form shows every remaining error. When the last update of an Agent failed, the agent's page shows the reason.

The **Harnesses** tab creates Harnesses and edits them in place. For the kagent, Codex, and Claude runtimes, the image is optional, because each runtime has a default. The worker pool field suggests the WorkerPools in the Harness's namespace as you type. The snapshot location starts with a default value that you can change. To [place Actors on a WorkerPool in another namespace]({{< link path="operations/run-and-maintain/multiple-namespaces#place-actors-on-a-workerpool-in-another-namespace" >}}), set `spec.substrate.workerPoolRef.namespace` in the Harness YAML. When you edit a Harness that uses a WorkerPool in another namespace, the form shows that namespace. When you save, the form keeps the reference unless you select a different WorkerPool.

Use the actions menu at the end of a row to create a resource from an existing one. Use the menu when you want a variant of a resource, such as a second Harness with a different worker pool.

1. On the **Agents** page, open the actions menu at the end of the row for the resource that you want to copy.
2. Select the create option for the tab that you are on.
   - **Agents** tab: **New agent from this**
   - **Templates** tab: **New agent template from this**
   - **Harnesses** tab: **New harness from this**
3. In the create form, change the name. The form fills in the settings of the existing resource and a name that ends in `-copy`.
4. Change any other settings, then save the new resource.

{{% /version %}}
{{% version exclude-if="1.1.x,1.0.x" %}}
### Check which version is running {#check-version}

The bottom of the sidebar shows the running kagent version. In the expanded sidebar, the version appears next to the **Version** label. For a local build, the sidebar shows the first seven characters of the commit hash instead. To open the **About** tab of the **Settings** page, select the version or select **Settings** at the bottom of the sidebar.

The rows on the **About** tab depend on whether the UI is a tagged release or a local build.

| Row | Shows |
| --- | ----- |
| **Version** | The version of the kagent Helm chart that installed the UI, with a **Copy** button. If you override the UI image tag, the row still shows the chart version. |
| **Commit** | Replaces the **Version** row on a local build. The full commit hash of the UI image, with a **Copy** button. |
| **Build Date** | The build date of the UI image, in UTC. When the image does not have a build date, the **About** tab hides the row. |
| **Repository** | A link to the `kagent-dev/kagent` GitHub repository. |

For a tagged release, the **View release notes** button opens the GitHub release page of the running version.

When the UI has neither a version nor a commit hash, the sidebar does not show a version. The **About** tab shows `Version unknown.` instead of the rows.

To check the version from the command line, run [`kagent version`]({{< link path="reference/cli/kagent-version" >}}).

{{% /version %}}
{{% version exclude-if="1.0.x" %}}
## Create the example agents with the Quickstart {#quickstart}

The Quickstart wizard at `/agents/quickstart` creates the example Harness, AgentTemplates, and Agents that the chart ships, including the `platform-agent`. To open it, select **Quickstart** on the dashboard or the **Agents** page. The empty **Agents**, **Templates**, and **Harnesses** tabs also link to it.

{{< reuse-image-light src="img/kagent-ui-quickstart.png" alt="The Harness step of the Quickstart wizard" caption="Figure: The Harness step of the Quickstart wizard" >}}
{{< reuse-image-dark srcDark="img/kagent-ui-quickstart-dark.png" alt="The Harness step of the Quickstart wizard" caption="Figure: The Harness step of the Quickstart wizard" >}}

1. In the **Harness** step, select an existing Harness, or create the example Harness on the default WorkerPool.
2. In the **Model** step, select the ModelConfig that the new AgentTemplates use, or create one.
3. In the **Templates** step, create the specialist AgentTemplates, such as the Kubernetes, Helm, and Istio specialists. Each template loads a built-in skill from the `kagent-tools` image. When the `examples.enabled` Helm value is `false`, the built-in skills are not installed, and the step shows a `helm upgrade` command to copy in place of a **Create** button. After you run the command, reload the page.
4. In the **Agents** step, create the `platform-agent`, which passes each question to the specialist AgentTemplate for its area. To use the specialists directly, create one Agent for each template.
5. In the **Summary** step, review the resources that the wizard created. Select a name to open the resource. You can start a conversation with an agent after it reports ready.

### Customize the Quickstart for a private chart

The Quickstart `helm upgrade` command, the documentation links in the UI, and the community links on the getting-started view assume an installation from the public chart. To change them, set the following environment variables in the `ui.env` Helm value. A variable that you omit or leave empty keeps its default.

| Variable | Description | Default |
| -------- | ---- | ------- |
| `KAGENT_UI_CHART_REF` | The chart in the Quickstart `helm upgrade` command, such as a chart in a private registry. | `oci://ghcr.io/kagent-dev/kagent/helm/kagent` |
| `KAGENT_UI_ENABLE_TOOLS_HINT` | Whether the command adds `--set kagent-tools.enabled=true`. When set to `false`, the Quickstart shows a note about the tool server and its cluster-admin default. | `true` |
| `KAGENT_UI_DOCS_URL` | Where the UI's documentation links point, including the link to sandbox templates. | `https://kagent.dev/docs/kagent` |
| `KAGENT_UI_SHOW_COMMUNITY_LINKS` | Whether the getting-started view shows the GitHub and Community links. | `true` |

For example, the following values point the Quickstart at a mirrored chart and hide the community links. A values file replaces the whole `ui.env` list. Include any entries that you already set. For a Helm installation, save the current values and pass them to `helm upgrade` together with this file, as in [Prepare to upgrade]({{< link path="operations/run-and-maintain/upgrade#prepare-to-upgrade" >}}). For a CLI installation, set the values in the `install.kagent.values` field of the [CLI configuration file]({{< link path="setup/installation#cli-helm-values" >}}).

```yaml
ui:
  env:
    - name: KAGENT_UI_CHART_REF
      value: oci://registry.example.com/kagent/helm/kagent
    - name: KAGENT_UI_SHOW_COMMUNITY_LINKS
      value: "false"
```
{{% /version %}}

## Read a conversation

{{% version include-if="1.0.x" %}}Opening an agent{{% /version %}}{{% version exclude-if="1.0.x" %}}Starting a new conversation with an agent{{% /version %}} and sending a message creates a {{< gloss "Session" >}}Session{{< /gloss >}}, which is one conversation scheduled onto an Agent Substrate {{< gloss "Actor" >}}Actor{{< /gloss >}}. The conversation view shows the transcript, the tool calls that the agent made along the way, and the checkpoint controls for the conversation.

{{< reuse-image-light src="img/kagent-ui-chat.png" alt="A conversation with an agent, showing a named snapshot and the controls on its mark" caption="Figure: A conversation with an agent" >}}
{{< reuse-image-dark srcDark="img/kagent-ui-chat-dark.png" alt="A conversation with an agent, showing a named snapshot and the controls on its mark" caption="Figure: A conversation with an agent" >}}

The UI labels a {{< gloss "Checkpoint" >}}checkpoint{{< /gloss >}} **Snapshot**. The label names the pin, not the Agent Substrate {{< gloss "Snapshot" >}}snapshot{{< /gloss >}} beneath it. Agent Substrate writes a snapshot each time an Actor suspends, and a checkpoint pins one of those snapshots so that Agent Substrate does not collect it.

To take a checkpoint, select the save icon beside the message box. kagent pins the snapshot that the Session most recently suspended to, and records how far the transcript advanced. To understand how pinning works, and why a turn must be complete first, see [Checkpoints]({{< link path="operations/runtime/suspend-and-resume#checkpoints" >}}).

A checkpoint appears in the transcript as a mark that shows the snapshot name and the following controls.

- **Fork** starts a new Session from the checkpoint. The new Session replays the conversation through the pinned turn and then continues on its own. For what a fork keeps from its source, see [Checkpoints]({{< link path="operations/runtime/suspend-and-resume#checkpoints" >}}).
- **Rename** replaces the default snapshot name, which kagent generates from the Session ID and the pinned turn when it creates the checkpoint. Clearing the name restores that generated default.
- **Delete** removes the checkpoint and releases the snapshot that it pinned. Agent Substrate is then free to collect that snapshot.

Select the mark to open the record behind it. The record shows the checkpoint's ID, turn, state, and age.

> [!NOTE]
> A checkpoint is always taken at the latest turn boundary, so the UI offers checkpoint controls on your own most recent message and not on earlier ones.

{{% version exclude-if="1.1.x,1.0.x" %}}
The **Share** action copies a link to the conversation at its latest finished turn. In the share dialog, you can update an out-of-date link, select **Allow continuing conversation as a fork**, or select **Stop sharing**. For the access model and the warning for custom images, see [Share a point in the conversation]({{< link path="features/agents/share-a-session#share-a-point-in-the-conversation" >}}).
{{% /version %}}

The bell icon on the latest message of a task opens **Task notifications**. Use it to add, edit, or remove the callback URLs that kagent posts task updates to. A new callback receives only the updates that its task sends after you register it, and only when the task needs input or reaches a final state. After the task finishes, you can view and remove its callbacks, but you cannot add or edit them. For how kagent delivers and signs a callback, see [Register task callbacks]({{< link path="tutorials/connect-agents/a2a-agents#task-callbacks" >}}).

The UI renders an agent's replies as markdown. A fenced code block whose language is `mermaid` appears as a diagram, in the light or dark theme that the UI uses. While a diagram loads, or when its source does not parse, the UI shows the source in a code block, so a reply never loses content.
{{% version exclude-if="1.0.x" %}}

Tool calls appear in a collapsible group. Each row opens to show the arguments and result as JSON, and for an MCP tool, the tool description and a link to its server.

When the agent asks to run a tool that requires approval, the UI shows an approval prompt.

- For one tool, select **Approve** or **Reject**. After **Reject**, enter an optional reason in **Deny reason**, and then select **Send rejection**.
- For several tools, select **Allow** or **Deny** on each row, or select **Allow all** or **Deny all**. A denied row has a **Deny reason** field. After every row has a decision, select **Submit decisions**.

After you send your decision, a record of the allowed and denied tools replaces the prompt.

On chat pages, select **Keyboard shortcuts** in the sidebar, or press `?`, to open the shortcuts dialog. In the dialog, you can change, clear, or reset each configurable shortcut, or restore all defaults. On macOS, `Cmd` replaces `Ctrl` in the following defaults.

| Action | Default shortcut | Configurable |
| ------ | ---------------- | ------------ |
| Send a message | `Enter` | No |
| Add a new line | `Shift+Enter` | No |
| Send a message (alternate) | `Ctrl+Enter` | Yes |
| Go to the message box | `/` | Yes |
| Start or stop dictation | `Ctrl+Shift+Space` | Yes |
| Stop dictation | `Esc` | No |
| Jump to the latest message | `End` | Yes |
| Show shortcuts | `?` | Yes |
| Show shortcuts while you type | `Ctrl+/` | Yes |

While the agent replies, the **Send** button becomes **Queue**. A queued message appears in the **Queued** list above the message box, and the UI sends queued messages one at a time, each after the agent finishes its turn. When a turn fails, the UI stops sending the queue.

- To change a queued message, select it. The message returns to the message box, together with every message that was queued after it.
- To remove a queued message, select its delete icon.
- To move the whole queue back into the message box, press Up Arrow in an empty message box, or with the cursor at the start of the box.
- To reuse a message that you already sent in the conversation, press Up Arrow until the message appears in the message box. Press Down Arrow to step forward again. When messages are queued, the first Up Arrow restores the queue instead.

**Stop** also moves the queue into the message box without sending it. The queue stays in place when you leave the conversation and return, but reloading the page discards it.

To dictate a message, select the microphone button beside the message box, and then speak. The UI adds the words after any text that you typed, in your browser's language. Any edit to the message box, such as typing, pasting, or deleting, stops dictation. The button appears only in a browser that supports the Web Speech API, such as Chrome. The browser performs the speech recognition, and Chrome does so by sending the audio to a Google service.
{{% /version %}}

## Attach files to a message

{{% version include-if="1.0.x" %}}
In the chat interface for agents on the `kagent` runtime, you can attach files to send with a message. An agent reads any files that you attach, so you can ask the agent about a log, a manifest, or a screenshot without pasting the contents into the message box.
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
In the conversation view for agents on the `kagent` runtime, you can attach files to send with a message. The agent reads the attached files. You can ask the agent about a log, a manifest, or a screenshot without pasting the contents into the message box.
{{% /version %}}

Stage files in any of the following ways.

- Select the paperclip beside the message box, then choose the files.{{% version include-if="1.0.x" %}}
- Drop files anywhere on the chat page.{{% /version %}}{{% version exclude-if="1.0.x" %}}
- Drop files anywhere in the conversation view.{{% /version %}}
- Paste a file or an image from your clipboard. A clipboard that also contains plain text pastes the text instead, so that a copy from a word processor keeps its text rather than its image rendering.

Sent files stay in the transcript as download chips, and reloading the page redraws them. How a file reaches the model depends on its type and on the agent's model provider.

- **Text files**, such as Markdown, CSV, JSON, YAML, and HTML, reach the model as text, regardless of the provider.
- **PDF, Word (`.docx`), Excel (`.xlsx`), and PowerPoint (`.pptx`) files** depend on the API format of the model. When the ModelConfig sets `apiFormat: responses` in its `openAI` or `azureOpenAI` block, the model receives the file and reads the document itself. Every other model receives the note `[Uploaded file "report.pdf" (application/pdf) could not be read as text.]` instead of the contents. When the files in a Session total more than 50 MB, the model receives only the newest files, and a note replaces each older file.
- **Images** reach the providers that accept them. Amazon Bedrock, Ollama, and SAP AI Core receive a note in place of the image.

When the message text includes a link to a file of an accepted type other than HTML, such as `https://example.com/q3-report.pdf`, the UI also sends the link as a file link. When the ModelConfig sets `apiFormat: responses`, or the provider is Gemini, the model fetches the file itself. The provider must therefore be able to reach the link. The UI does not send a link to an IP address or to a local hostname, such as one that ends in `.svc` or `.local`, because the provider cannot reach such a host. Every other model receives the link as text, and an agent with a fetch tool can read the file from it. Only the message that includes a link sends it as a file. In later turns, the model receives the bare URL as text.

An empty file, or one that contains only whitespace, reaches the model as the note `[Uploaded file "notes.txt" (text/plain) contained no extractable text.]`, so the agent reports the gap.

Different components between the browser and the model enforce the attachment limits:

| Limit | Value | Enforced by |
| ----- | ----- | ----------- |
| Accepted file types | Plain text, Markdown, CSV, JSON, XML, YAML, HTML, PDF, Word (`.docx`), Excel (`.xlsx`), and PowerPoint (`.pptx`) files, and PNG, JPEG, GIF, and WebP images | The UI, as you stage each file. The UI reports a rejected file by name. |
| Total size of the files in one message | 10 MB | The UI, as you stage each file. |
| Text read from one file | 200,000 characters | The runtime, which appends `[truncated]` to a longer file. |
| gRPC message that the kagent API accepts | 16 MiB | The controller's gRPC server, and every kagent gRPC client. The limit is a compiled-in constant that a Helm value cannot change. |
| Request body that the UI's nginx accepts | `ui.nginx.clientMaxBodySize`, default `20m` | The UI pod's nginx. The default sits just above the 16 MiB gRPC message limit. |

The UI falls back to the file extension when the browser does not report a media type for a file, or reports the wrong one. For example, browsers do not report a media type for `.md` files.

If you host a reverse proxy in front of the UI, the proxy applies its own body-size limit. A default nginx allows only `1m`. To raise the limit, see [Serve the UI under a sub-path]({{< link path="features/ui/reverse-proxy#configure-the-reverse-proxy" >}}).

## Check Agent Substrate capacity

The **Substrate** page shows whether Agent Substrate has capacity to run an agent. It reads WorkerPools and ActorTemplates from Kubernetes, and live Actors and Worker assignments from the Agent Substrate API.

{{< reuse-image-light src="img/kagent-ui-substrate.png" alt="The Substrate page, showing one worker pool and no running actors" caption="Figure: The Substrate page" >}}
{{< reuse-image-dark srcDark="img/kagent-ui-substrate-dark.png" alt="The Substrate page, showing one worker pool and no running actors" caption="Figure: The Substrate page" >}}

Read the page from the top tiles down.

| Tile | Means |
| ---- | ----- |
| **Worker pools** | {{< gloss "WorkerPool" >}}WorkerPools{{< /gloss >}} that an operator has provisioned. A Harness cannot run an agent until at least one WorkerPool exists. |
| **Templates ready** | {{< gloss "ActorTemplate" >}}ActorTemplates{{< /gloss >}} that have compiled and are ready to be instantiated. |
| **Actors running** | Live Actors. Each Actor runs one Session. |
| **Workers busy** | {{< gloss "Worker" >}}Workers{{< /gloss >}} currently assigned to an Actor, against the total provisioned. |
| **Requested filters** | The filters this page asked for, not what the API returned. Reads `none` until you set a filter, then `K8s: <namespace>; ATE: <atespace>`, with `any` in place of a filter that you leave empty. |

{{% version include-if="1.0.x" %}}On a fresh installation, the page reports one WorkerPool, zero ActorTemplates, and zero Actors, because an agent does not exist yet.{{% /version %}}{{% version exclude-if="1.0.x" %}}On a fresh installation that has no agents, such as a Helm installation that leaves `examples.enabled` set to `false`, the page reports one WorkerPool, zero ActorTemplates, and zero Actors. After `kagent install` with the default profile, the page also reports the ActorTemplate of the example `platform-agent`, because kagent prepares an agent's runtime before anyone starts a conversation with it.{{% /version %}} The **Workers busy** tile reads `0/1`, and the Workers table lists the pool's single worker with the pod that backs it. That unassigned worker confirms that capacity is provisioned and waiting for the first agent. The Actors table reads `No actors visible in this scope.`

When you [restrict kagent to specific namespaces]({{< link path="operations/run-and-maintain/multiple-namespaces#restrict-kagent-to-specific-namespaces" >}}), the Substrate page reads only the watched namespaces and the atespaces whose names kagent derives from those namespaces. Empty filters cover every watched namespace. A filter that specifies any other namespace or atespace fails with a `PermissionDenied` error. An installation that watches every namespace reads the entire Agent Substrate.

> [!NOTE]
> When the Substrate page cannot reach the Agent Substrate API, it reports the failure rather than an empty result. A warning above the tables shows the error, and the Actors table reads `This read could not reach ate-api, so there may be actors it did not see.` On a cluster that does have agents, `No actors visible in this scope.` means that the read succeeded and matched nothing, so check the **Kubernetes namespace** and **ATE atespace** filters.

## Expose the UI outside the cluster

Port-forwarding suits local access and stops when you close the terminal. For a deployment that a team reaches, change how the chart publishes the service. Add any of the following values to the `helm upgrade --install kagent` command from [Install kagent with Helm]({{< link path="setup/installation#install-kagent-helm" >}}).

### LoadBalancer service

To provision a cloud load balancer for the UI, set the service type.

```yaml
ui:
  service:
    type: LoadBalancer
```

Then read the external address from the service.

```bash
kubectl get svc -n kagent {{< reuse "kagent-docs/snippets/name-ui.md" >}}
```

### OpenShift route

On OpenShift clusters, kagent creates an edge-terminated `Route` for the UI whenever the `route.openshift.io/v1` API is present. The route is enabled by default through `ui.route.enabled`.

The chart raises the default HAProxy timeout to 120 minutes, because agent conversations keep long-lived streaming connections open, and a shorter timeout terminates them mid-reply. To change the timeout, set the annotation.

```yaml
ui:
  openshiftRoute:
    annotations:
      haproxy.router.openshift.io/timeout: 60m
```

To front the UI with your own ingress instead, set `ui.route.enabled: false` so that kagent does not create the route.

### Gateway API HTTPRoute

On a cluster that runs a Kubernetes Gateway API implementation such as kgateway, Istio, or Envoy Gateway, publish the UI through an `HTTPRoute`.

```yaml
ui:
  httpRoute:
    enabled: true
    parentRefs:
      - name: my-gateway
        namespace: gateway-system
    hostnames:
      - kagent.example.com
```

The `parentRefs` field is required when `enabled` is `true`, and it must reference a `Gateway` that already exists. The `HTTPRoute` resource also requires the Gateway API custom resource definitions (`gateway.networking.k8s.io/v1`) in the cluster.

{{% version exclude-if="1.0.x" %}}
## Clean up

If you created the example agents with the [Quickstart](#quickstart), delete the resources that its **Summary** step listed.
{{% /version %}}

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="tutorials/build-and-configure/your-first-agent" >}}` title="Create your first agent" subtitle="Pair an AgentTemplate with a Harness, then hold a conversation with the result." >}}
  {{< card link=`{{< link path="operations/observability/tracing" >}}` title="Tracing" subtitle="Follow one agent request from the controller through to the Actor that ran it." >}}
  {{< card link=`{{< link path="operations/observability/audit-prompts" >}}` title="Audit prompts" subtitle="Capture every prompt and reply in your traces for security and compliance review." >}}
{{< /cards >}}
