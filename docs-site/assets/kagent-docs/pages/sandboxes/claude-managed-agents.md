> [!WARNING]
> This integration is experimental. Its settings are environment variables with the `EXPERIMENTAL_` prefix, and they can change in a future release without notice.

[Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/self-hosted-sandboxes) can run their tools in a self-hosted sandbox. Anthropic hosts the agent loop, and your infrastructure runs the code that the agent executes. kagent can be that infrastructure. The kagent controller claims work from an Anthropic self-hosted environment, creates a Sandbox for each Claude Session, and starts Anthropic's worker in it. The Sandbox suspends when the Session is idle, and it resumes with its files intact when the Session continues.

## About self-hosted sandboxes

The integration is a launcher in the kagent controller. It is off by default, and it reads its settings from controller environment variables.

1. The launcher polls your Anthropic environment for work. It authenticates with the environment key, which stays in the controller and never enters a Sandbox.
2. When a Claude Session needs a sandbox, the launcher creates a kagent Sandbox from the SandboxTemplate that you configure, named `anthropic-<session-id>`.
3. The launcher starts `ant beta:worker run` in the Sandbox, with `/data/workspace` as the working directory. The worker receives only the credentials that are scoped to that piece of work.
4. The worker runs the agent's tool calls until the Session is idle for 5 minutes, and then exits. The launcher then suspends the Sandbox, which releases its compute.
5. When the same Claude Session needs its sandbox again, the launcher resumes the Sandbox and starts a new worker. The files under `/data` are still there.

Each Sandbox lives for 12 hours by default, after which kagent deletes it, even if it is suspended. Only the leader controller replica runs the launcher.

| Where the agent loop runs | What runs in your cluster |
| ------------------------- | ------------------------- |
| On the Claude Platform, as a Claude Managed Agent | One Sandbox per Claude Session, running the `ant` worker and the agent's tool calls |

## Before you begin

1. Install the [`ant` command line interface (CLI)](https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart), and sign in.

2. Create a [self-hosted environment](https://platform.claude.com/docs/en/managed-agents/self-hosted-sandboxes) on the Claude Platform, and generate its environment key. Save both values.
   ```bash
   export ANTHROPIC_ENVIRONMENT_ID=env_xxx
   export ANTHROPIC_ENVIRONMENT_KEY="<environment-key>"
   ```

3. Install kagent from a build that includes the integration, and set the [sandbox values]({{< link path="features/sandboxes/templates#before-you-begin" >}}).

## Set up the Sandbox template

The launcher runs the `ant` CLI inside the Sandbox, so the template's tools image must include it. The experimental image pinned in the blog includes the `ant` CLI. It is separate from the installation's `config.sandboxes.guestImage`, which supplies kagent's process and file service. This draft uses the blog's tools image while the integration is under development.

1. Create an EgressPolicy that lets the worker reach Anthropic, and a SandboxTemplate that selects it. Every Sandbox has no outbound access by default, and the worker cannot run without access to the Anthropic API.
   ```yaml
   kubectl apply -f - <<'EOF'
   apiVersion: api.kagent.dev/v1alpha3
   kind: EgressPolicy
   metadata:
     name: anthropic-managed-agents
     namespace: kagent
   spec:
     destinations:
        - origin: "https://*.anthropic.com"
   ---
   apiVersion: api.kagent.dev/v1alpha3
   kind: SandboxTemplate
   metadata:
     name: claude
     namespace: kagent
   spec:
     workload:
        # Experimental tools image from the blog, including the ant CLI.
        image: ghcr.io/kagent-dev/kagent/sandbox-guest@sha256:94b1f9e216eee8778797d54b9d6e2b17b74089157d708097577b1479e4d92bd0
     substrate:
       workerPoolRef:
         name: kagent-default
       snapshotPolicy:
         location: s3://ate-snapshots/kagent/
     egressPolicyRefs:
       - name: anthropic-managed-agents
   EOF
   ```

   For wildcard matches to Anthropic, use the quoted YAML value `"https://*.anthropic.com"` as shown. A destination that injects a credential must use an exact hostname instead of a wildcard. For the accepted forms, see [Origin format and limits]({{< link path="features/policies#origin-format" >}}).

   The workload image must contain a complete 64-character SHA-256 digest, such as the example.

2. Wait until the template is ready.
   ```bash
   kubectl wait -n kagent --for=condition=Ready sandboxtemplate/claude --timeout=15m
   ```

## Turn on the launcher

The launcher runs in the kagent controller and claims work from your Anthropic environment. Store the environment key in a Secret, and then set the launcher's environment variables on the controller through a Helm upgrade.

1. Store the environment key in a Secret in the controller's namespace.
   ```bash
   kubectl create secret generic anthropic-environment-key -n kagent \
     --from-literal=key="${ANTHROPIC_ENVIRONMENT_KEY}"
   ```

2. Create `anthropic-launcher-values.yaml`. The shell substitutes the `$ANTHROPIC_ENVIRONMENT_ID` that you exported in the previous steps. If your release already sets `controller.env`, include those entries in this file before upgrading: Helm replaces the list rather than appending to it.
   ```bash
   cat > anthropic-launcher-values.yaml <<EOF
   controller:
     env:
       - name: EXPERIMENTAL_ANTHROPIC_SELF_HOSTED_SANDBOXES_ENABLED
         value: "true"
       - name: EXPERIMENTAL_ANTHROPIC_SELF_HOSTED_SANDBOXES_ENVIRONMENT_ID
         value: "$ANTHROPIC_ENVIRONMENT_ID"
       - name: EXPERIMENTAL_ANTHROPIC_SELF_HOSTED_SANDBOXES_ENVIRONMENT_KEY
         valueFrom:
           secretKeyRef:
             name: anthropic-environment-key
             key: key
       - name: EXPERIMENTAL_ANTHROPIC_SELF_HOSTED_SANDBOXES_TEMPLATE_NAMESPACE
         value: kagent
       - name: EXPERIMENTAL_ANTHROPIC_SELF_HOSTED_SANDBOXES_TEMPLATE_NAME
         value: "claude"
   EOF
   ```

   [Upgrade the existing Helm release]({{< link path="setup/installation#install-with-helm" >}}). Use the same experimental chart version that you installed, as shown by `helm list -n kagent`.
   ```bash
   export KAGENT_CHART_VERSION=$(helm list -n kagent -o json \
     | jq -er '.[] | select(.name == "kagent") | .chart | ltrimstr("kagent-")')
   helm upgrade kagent \
     {{< reuse "kagent-docs/snippets/helm-path.md" >}}/{{< reuse "kagent-docs/snippets/helm-kagent.md" >}} \
     --namespace kagent --version "$KAGENT_CHART_VERSION" \
     --reuse-values -f anthropic-launcher-values.yaml --wait
   ```

   | Variable | Description |
   | -------- | ----------- |
   | `EXPERIMENTAL_ANTHROPIC_SELF_HOSTED_SANDBOXES_ENABLED` | Set to `true` to start the launcher. When the value is omitted or `false`, the launcher stays off and the other variables are ignored. |
   | `EXPERIMENTAL_ANTHROPIC_SELF_HOSTED_SANDBOXES_ENVIRONMENT_ID` | Required. The Anthropic environment whose work the launcher claims. |
   | `EXPERIMENTAL_ANTHROPIC_SELF_HOSTED_SANDBOXES_ENVIRONMENT_KEY` | Required. The environment key, which the launcher uses to poll for work and to send heartbeats. The controller does not pass it into any Sandbox. |
   | `EXPERIMENTAL_ANTHROPIC_SELF_HOSTED_SANDBOXES_TEMPLATE_NAMESPACE` | Required. The namespace of the SandboxTemplate. |
   | `EXPERIMENTAL_ANTHROPIC_SELF_HOSTED_SANDBOXES_TEMPLATE_NAME` | Required. The name of the SandboxTemplate. |
   | `EXPERIMENTAL_ANTHROPIC_SELF_HOSTED_SANDBOXES_BASE_URL` | Optional. An override for the Anthropic API endpoint, for both the launcher and the worker. The value must be an `http` or `https` URL without credentials, a query, or a fragment. |
   | `EXPERIMENTAL_ANTHROPIC_SELF_HOSTED_SANDBOXES_TTL` | Optional. The lifetime of each Sandbox, which is also the timeout of its worker. Defaults to `12h`. The value is a positive duration, such as `2h30m`, and the installation's maximum Sandbox lifetime still applies. |

   If the configuration is invalid, the controller logs an error and starts without the launcher.

3. Check the controller logs for errors from the launcher.
   ```bash
   kubectl logs -n kagent deployment/kagent-controller | grep -i "anthropic self-hosted"
   ```

## Run a Claude Session

Create a Claude Managed Agent and a Session in your self-hosted environment, and then watch the launcher back that Session with a kagent Sandbox. The steps also show the Sandbox suspend when the worker is idle, keep its files across the resume, and block a destination that the EgressPolicy does not allow.

1. Create a Claude Managed Agent, and save its ID.
   ```bash
   AGENT_ID=$(ant --format json beta:agents create \
     --name "kagent-sandbox-agent" \
     --model claude-haiku-5-5 \
     --system "You are a coding agent. Your working directory is /data/workspace. Be concise." \
     --tool '{type: agent_toolset_20260401}' | jq -r .id)
   ```

2. Create a Session for the agent in your self-hosted environment.
   ```bash
   SESSION_ID=$(ant --format json beta:sessions create \
     --agent "$AGENT_ID" \
     --environment-id "$ANTHROPIC_ENVIRONMENT_ID" | jq -r .id)
   ```

3. Connect to the Session.
   
   ```bash
   ant beta:sessions connect "$SESSION_ID"
   ```

4. Ask the agent to create a file, such as `/data/workspace/helloworld.txt` that contains `Hello world!`.

   ```bash
   > Write a file /data/workspace/helloworld.txt that says, "Hello world!"
   ```

   In the `ant` terminal session, you can see the `kagent-sandbox-agent` write the file. The launcher claims the work and creates a Sandbox named `anthropic-<session-id>` from the `claude` template. The agent's tool calls run in that Sandbox. You see a response similar to the following:

   ```console
   I created `/data/workspace/helloworld.txt` containing `"Hello world!"` followed by a newline.
   ```

5. After 5 minutes without work, the worker exits and kagent suspends the Sandbox. In the Claude Console, the status becomes **Idle**. 

6. Ask the agent to read the file back. kagent resumes the Sandbox, and the file is still there.

   ```bash
   > Read me the contents of /data/workspace/helloworld.txt
   ```

   Example output:

   ```console
   The file contains:
     
     Hello world!
   ```

7. Ask the agent to fetch a page from a destination that the EgressPolicy does not allow. The request fails, because the Sandbox cannot reach that destination.

   ```bash
   > Use wget to tell me about kagent.dev
   ```

   Example output:

   ```console
   wget can't reach kagent.dev from this environment
   ```

   Note that if the session has access to other tools, such as Claude's `web_search` or `web_fetch`, the agent might fall back to use those allowed tools. The EgressPolicy prevents access only for the tools that run in the kagent Sandbox, not in the Claude environment.

## View the Sandboxes

The launcher creates each Sandbox under its own identity, not yours, so `kagent sandbox list` does not show them. In an installation without authentication, the `--user-id` flag selects the identity to list as. The launcher's identity combines the `kagent:anthropic-self-hosted-sandboxes` authority with your environment ID, each encoded in URL-safe base64 without padding.

```bash
USER_ID="$(printf '%s' 'kagent:anthropic-self-hosted-sandboxes' | base64 | tr '+/' '-_' | tr -d '=\n')"
USER_ID="${USER_ID}.$(printf '%s' "$ANTHROPIC_ENVIRONMENT_ID" | base64 | tr '+/' '-_' | tr -d '=\n')"
kagent sandbox list --user-id "$USER_ID"
```

Example output:
```console
ID            TEMPLATE       STATE                    OPERATION               EXPIRES               FAILURE
01a1b853-xxx  kagent/claude  RUNTIME_STATE_SUSPENDED  RUNTIME_OPERATION_NONE  2026-11-08T11:24:07Z
```

## Run more than one controller replica

Only the leader controller replica polls Anthropic and launches workers. When leadership moves to another replica, the new leader finds the existing Sandboxes by name and continues to use them. The chart sets `controller.terminationGracePeriodSeconds` to `180` by default, so that a launch that is in progress can finish before the leader releases its lease. Workers that are already running continue in their Sandboxes while leadership changes.

## Clean up

Remove the launcher and the resources that you created in the following steps.

1. Turn off the launcher. In `anthropic-launcher-values.yaml`, set `EXPERIMENTAL_ANTHROPIC_SELF_HOSTED_SANDBOXES_ENABLED` to `"false"`, and then run the `helm upgrade` command from [Turn on the launcher](#turn-on-the-launcher) again. With the value set to `false`, the launcher stays off and ignores the other variables.

2. Delete each Sandbox that the launcher created. Use the `USER_ID` from [View the Sandboxes](#view-the-sandboxes), and the IDs that `kagent sandbox list` returns for that identity.
   ```bash
   kagent sandbox delete <sandbox-id> --user-id "$USER_ID"
   ```

3. Delete the Secret, the SandboxTemplate, and the EgressPolicy.
   ```bash
   kubectl delete secret anthropic-environment-key -n kagent
   kubectl delete sandboxtemplate claude -n kagent
   kubectl delete egresspolicy anthropic-managed-agents -n kagent
   ```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="features/sandboxes/about" >}}` title="About sandboxes" subtitle="Review the lifecycle, storage, and network rules that apply to every Sandbox." >}}
  {{< card link=`{{< link path="features/policies" >}}` title="Egress policies" subtitle="Grant the agent's Sandbox access to more destinations, and inject credentials." >}}
{{< /cards >}}
