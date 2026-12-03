---
title: Create a prompt library
description: Create a library of reusable prompt fragments in the kagent UI.
weight: 12
author: kagent.dev
---

{{< tutorial-banner >}}

A prompt library is a named set of prompt fragments, such as a tone of voice or a list of safety rules. Agents include a fragment by its key, so the text lives in one place and a change reaches every agent that uses it. kagent installs one library, `kagent-builtin-prompts`. In this tutorial, you create your own in the kagent UI.

## Before you begin

1. [Install kagent]({{< link path="install" >}}).
## Steps

Follow the steps in the kagent UI, or apply the same resources as YAML from the command line.

<div class="choice-tabs">

{{< tabs >}}
{{% tab name="kagent UI" %}}
**Open the kagent UI**

```bash
kagent dashboard
```

The command forwards the UI to `http://localhost:8082`, and on macOS also opens it in your browser. Leave it running while you work.

**Create the library**

{{< reuse-image src="img/kagent-ui-prompt-library.gif" alt="The kagent UI creating a prompt library named assistant-prompts with two fragments" caption="Figure: Creating a prompt library with two fragments, sped up" >}}

1. In the sidebar, click **Prompts**, and then click **New Library**.

2. In the **Name** field, enter `assistant-prompts`. Leave the **Namespace** as `kagent`.

3. Click **Add fragment**, and enter a key and the fragment text.

   | Key | Fragment text |
   | --- | --- |
   | `tone` | `Be friendly and concise. Use plain language and short sentences.` |

4. Click **Add fragment** again, and add a second fragment.

   | Key | Fragment text |
   | --- | --- |
   | `safety-rules` | `Never share personal data. Say so when you are not sure of an answer.` |

   Beside each fragment, the form shows the tag that pulls the fragment into a prompt, such as `{{ include "assistant-prompts/tone" }}`.

5. Click **Create library**. The **Prompts** page lists the library with its keys.

**Use a fragment in an agent**

kagent stores a library as a ConfigMap of the same name, in the namespace that you chose. An agent can use it in two ways.

* **As the whole system prompt:** In the template form, set **System prompt** to **Read from a ConfigMap**, so that the prompt comes from one key of the library.
* **As part of a prompt:** List the library as a data source of the template, and place the `include` tag where the fragment belongs. For the YAML, see [Template the prompt]({{< link path="agents/system-prompts#template-the-prompt" >}}).
{{% /tab %}}

{{% tab name="YAML" %}}
Every step in the kagent UI tab creates Kubernetes resources. Apply the same resources from the command line instead, for example to keep them in a Git repository. A prompt library is a ConfigMap with the `kagent.dev/prompt-library` label, and each fragment is one key.

<details class="doc-details" open>
<summary>The assistant-prompts library</summary>

```yaml
kubectl apply -f - <<EOF
apiVersion: v1
kind: ConfigMap
metadata:
  name: assistant-prompts
  namespace: kagent
  labels:
    kagent.dev/prompt-library: "true"
data:
  tone: Be friendly and concise. Use plain language and short sentences.
  safety-rules: Never share personal data. Say so when you are not sure of an answer.
EOF
```

</details>
{{% /tab %}}
{{< /tabs >}}

</div>

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="agents/system-prompts" >}}` title="System prompts" subtitle="Write, store, and template the prompt of an agent." >}}
  {{< card link=`{{< link path="get-started/schedule-an-agent" >}}` title="Schedule an agent" subtitle="Run your agent automatically." >}}
{{< /cards >}}
