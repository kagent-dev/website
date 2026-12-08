---
title: Create a policy
description: Create an egress policy in the kagent UI and attach it to an agent, so that the agent can call an external API.
weight: 30
author: kagent.dev
# Each step has a kagent UI tab and a YAML tab. Picking a tab in one step
# picks it in every step.
tabs:
  sync: true
aliases:
  - /kagent/latest/get-started/egress-policy/
---

{{< tutorial-banner >}}

## About this tutorial

An agent runs in a sandbox that cannot reach arbitrary hosts. It can always reach its model and its registered MCP servers. For any other HTTP or HTTPS host, you list the host in an egress policy, and attach the policy to the agent. In this tutorial, you allow an agent to reach the GitHub API, as you would for an agent that reads issues or pull requests.

For how the egress gateway enforces a policy, see [Egress policies]({{< link path="features/policies" >}}) and [Core concepts]({{< link path="about/core-concepts" >}}).

**Time:** about 5 minutes.

## Before you begin

1. Complete [Build an agent]({{< link path="tutorials/build-and-configure/build-an-agent" >}}), so that you have an agent to attach the policy to. The steps use its `personal-assistant` agent. Any agent works.

{{% steps %}}

## Create the policy

Follow each step in the kagent UI, or apply the same resources as YAML from the command line. The tab that you pick applies to every step on the page.

{{< tabs >}}
{{% tab name="kagent UI" %}}
Open the kagent UI.

{{< reuse "kagent-docs/snippets/open-ui.md" >}}

Then create the policy.

{{< reuse-image src="img/kagent-ui-egress-policy.gif" alt="The kagent UI creating an egress policy named github-api and attaching it to the personal-assistant agent" caption="Figure: Creating an egress policy and attaching it to the agent, sped up" >}}

1. In the sidebar, click **Policies**, and then click **Create egress policy**.

2. In the **Name** field, enter `github-api`. Leave the **Namespace** as `kagent`.

3. Under **Destination 1**, in the **Origin** field, enter `https://api.github.com`. An origin is a scheme, a host, and an optional port, without a path. A value such as `https://*.example.com` matches one level of subdomain.

4. Leave **Authentication** set to **None**. To have the gateway add a credential to each request, so that the agent never sees it, choose **Secret key** instead.

5. Click **Create policy**. The page of the policy lists its destinations and, under **Used by**, the agents that list it.
{{% /tab %}}

{{% tab name="YAML" %}}
Every step in the kagent UI creates Kubernetes resources. Apply the same resources from the command line instead, for example to keep them in a Git repository.

<details class="doc-details" open>
<summary>The github-api egress policy</summary>

```yaml
kubectl apply -f - <<EOF
apiVersion: api.kagent.dev/v1alpha3
kind: EgressPolicy
metadata:
  name: github-api
  namespace: kagent
spec:
  destinations:
    - origin: https://api.github.com
EOF
```

</details>
{{% /tab %}}
{{< /tabs >}}

## Attach the policy to your agent

{{< tabs >}}
{{% tab name="kagent UI" %}}
1. In the sidebar, click **Agents**. In the row of the `personal-assistant` agent, click the edit icon.

2. From the **Egress policies** list at the end of the form, choose `github-api`.

3. Click **Save agent**, and wait for the agent to return to **Ready**.
{{% /tab %}}

{{% tab name="YAML" %}}
<details class="doc-details" open>
<summary>The personal-assistant agent, with the policy attached</summary>

```yaml
kubectl apply -f - <<EOF
apiVersion: api.kagent.dev/v1alpha3
kind: Agent
metadata:
  name: personal-assistant
  namespace: kagent
spec:
  harnessRef:
    name: kagent-default
  egressPolicyRefs:
    - name: github-api
  template:
    inline:
      description: My personal assistant
      modelConfig:
        name: default-model-config
      systemPrompt: |-
        You are my personal assistant. Be friendly and concise. Help me plan my day, draft messages, and answer questions.
EOF
```

</details>
{{% /tab %}}
{{< /tabs >}}

The agent can now send requests to `https://api.github.com`. Requests to hosts that no policy lists are still blocked.

## Verify the policy

1. Check that kagent applied the policy to the agent.
   ```bash
   kubectl get agent personal-assistant -n kagent \
     -o jsonpath='{range .status.conditions[?(@.type=="EgressPoliciesApplied")]}{.status} {.reason}: {.message}{end}'
   ```

   Example output:
   ```console
   True Applied: All requested egress grants are admitted
   ```

2. Check that the agent is ready.
   ```bash
   kubectl get agent personal-assistant -n kagent
   ```

   The `READY` column shows `True`.

{{% /steps %}}

## What you built

An agent that can reach one external API, while every other host stays blocked. Along the way, you used these features:

| Feature | What you did | Read more |
| --- | --- | --- |
| Egress policies | Listed an origin that agents may reach | [Egress policies]({{< link path="features/policies" >}}) |
| Agent egress references | Attached the policy to one agent | [Egress policies]({{< link path="features/policies" >}}) |

## Clean up

1. Detach the policy from the agent. In the kagent UI, edit `personal-assistant`, clear `github-api` from the **Egress policies** list, and click **Save agent**. If you applied the YAML, reapply the agent without `egressPolicyRefs`.

2. Delete the policy.
   ```bash
   kubectl delete egresspolicy github-api -n kagent
   ```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="features/policies" >}}` title="Egress policies" subtitle="Read how policies, credentials, and the egress gateway work." >}}
  {{< card link=`{{< link path="tutorials/build-and-configure/schedule-an-agent" >}}` title="Schedule an agent" subtitle="Run your agent automatically." >}}
{{< /cards >}}
