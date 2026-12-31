A {{< gloss "SandboxTemplate" >}}SandboxTemplate{{< /gloss >}} defines the tools environment that a Sandbox starts from. It names a tools image, the {{< gloss "WorkerPool" >}}WorkerPool{{< /gloss >}} that runs it, and the network access that it gets. An operator creates templates, and a caller picks one by namespace and name when it creates a Sandbox. This page shows how to set up the installation for Sandboxes, choose an image, and create a template.

## About sandbox templates

A SandboxTemplate divides the decisions about a Sandbox between an operator and a caller. The operator sets the tools image, the WorkerPool, and the outbound access in the template. The caller names only the template, and every Sandbox created from it inherits those settings.

kagent prepares each template before callers can use it. kagent builds a {{< gloss "Snapshot" >}}snapshot{{< /gloss >}} of the template's runtime, and reports the template `Ready` when the snapshot exists. Each Sandbox starts from that snapshot, so a Sandbox from a prepared template is usually ready as soon as the create call returns.

## Before you begin

1. {{< reuse "kagent-docs/snippets/sandbox-config-step.md" >}}

2. {{< reuse "kagent-docs/snippets/install-cli.md" >}}

## Choose a tools image

Each Sandbox needs a container image with all of the tools, or programs, that the Sandbox can run, such as an interpreter, a compiler, or a command line tool. kagent adds its own guest program to every Sandbox to serve process and file operations, so the tools image needs nothing else. You can use a public image as it is, or build your own.

1. Pick a public image such as Python, or build an image that already contains every program that the Sandbox needs. A Sandbox has no outbound network access by default, so a command cannot install a missing package at run time unless you [grant network access](#grant-network-access).

2. Look up the image's digest. The API server rejects an image that is referenced by a tag alone, because each prepared revision must be reproducible. For a multi-architecture image, use the digest of the image index, so that each node pulls the variant for its own architecture.
   ```bash
   docker buildx imagetools inspect python:3.13-slim --format '{{json .Manifest.Digest}}'
   ```

   Example output:
   ```console
   "sha256:e48f59cdba69a3cbd9ed2cf0f348d90d45a8d350d98134cf1070bc106ee9ed90"
   ```

3. Check the image against the following requirements, which kagent applies when it runs the image.

   | Behavior | What it means for your image |
   | -------- | ---------------------------- |
   | kagent replaces the entrypoint. | The image's own `ENTRYPOINT` and `CMD` do not run. A SandboxTemplate does not take a startup command, so start any process that a task needs through a process call. |
   | kagent mounts a durable volume at `/data`. | Anything that the image places under `/data` is hidden by the mount. Install programs and files elsewhere, such as under `/opt` or `/usr/local`. |
   | Commands start in `/data/workspace`. | The guest creates `/data/workspace` and `/data/guest-logs` before the Sandbox reports ready. If the image runs as a user other than root, that user must be able to write to `/data`. |
   | The Workers must be able to pull the image. | If the image is in a private registry, configure the pull credentials for the WorkerPool's nodes. |

## Create a SandboxTemplate

A SandboxTemplate is a namespaced kagent custom resource that describes a reusable runtime for Sandbox instances.

1. Create a SandboxTemplate. The following example uses the Python image from the previous section.

   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: SandboxTemplate
   metadata:
     name: python
     namespace: kagent
   spec:
     workload:
       image: docker.io/library/python:3.13-slim@sha256:e48f59cdba69a3cbd9ed2cf0f348d90d45a8d350d98134cf1070bc106ee9ed90
     env:
       - name: LANG
         value: C.UTF-8
     substrate:
       workerPoolRef:
         name: kagent-default
       snapshotPolicy:
         location: s3://ate-snapshots/kagent/
   EOF
   ```

   {{< reuse "kagent-docs/snippets/review-table.md" >}} For the complete schema, see the [API reference]({{< link path="reference/api-ref#sandboxtemplate" >}}).

   | Field | Required | Description |
   | ----- | -------- | ----------- |
   | `workload.image` | Yes | The tools image, pinned by `sha256` digest, in the `<image>@sha256:<digest>` form. The API server rejects a reference without a digest, with the message `spec.workload.image in body should match '^[^[:space:]@]+@sha256:[a-f0-9]{64}$'`. |
   | `env` | No | Environment variables for every process in the Sandbox. This example sets `LANG=C.UTF-8` to select a UTF-8 locale for programs that read the locale setting, so they can handle non-ASCII text consistently. Each entry sets a literal `value`, which is required and can be an empty string. A template cannot read a value from a Secret, and the API server rejects a `credentialRef` entry as an unknown field. To give a Sandbox a credential, [inject it at the egress gateway](#grant-network-access) instead. |
   | `substrate.workerPoolRef.name` | Yes | The WorkerPool that runs the Sandboxes.{{% version include-if="1.0.x" %}} The pool must be in the template's namespace.{{% /version %}} The pool also decides the sandbox class, such as gVisor. |{{% version exclude-if="1.0.x" %}}
   | `substrate.workerPoolRef.namespace` | No | The namespace of the WorkerPool. When this field is omitted, the pool must be in the template's namespace. For the rules that apply to a pool in another namespace, see [Place Actors on a WorkerPool in another namespace]({{< link path="operations/run-and-maintain/multiple-namespaces#place-actors-on-a-workerpool-in-another-namespace" >}}). |{{% /version %}}
   | `substrate.snapshotPolicy.location` | Yes | The object storage location for the Sandbox's {{< gloss "Snapshot" >}}snapshots{{< /gloss >}}. |
   | `egressPolicyRefs` | No | Up to 16 EgressPolicy resources in the template's namespace that grant the Sandbox outbound access. When this field is omitted, the Sandbox has no outbound access.{{% version exclude-if="1.0.x" %}} Each reference takes a `name`, and an optional `group` and `kind` that default to `api.kagent.dev` and `EgressPolicy`.{{% /version %}} |

2. Confirm that the template is ready. kagent builds a snapshot of the template's runtime before it reports `Ready`, which can take a minute the first time that a Worker pulls the image.
   ```bash
   kubectl get sandboxtemplate python -n kagent \
     -o jsonpath='{range .status.conditions[?(@.type=="Ready")]}{.status} {.reason} {.message}{end}'
   ```

   Example output:
   ```console
   True Prepared Sandbox runtime is prepared
   ```

   If the template is not ready, the reason in the `Ready` condition tells you why. Review the following table for each reason and what to do.

   | Reason | What it means |
   | ------ | ------------- |
   | `Preparing` | kagent is still building the snapshot. Wait, then check again. |
   | `Prepared` | The template is ready, and callers can create Sandboxes from it. |
   | `ActorTemplateRetrying` | The snapshot build failed, and kagent retries it after 15 seconds, 1 minute, 4 minutes, and then every 10 minutes. The message names the failure reason, the retry number, and its time, such as `golden build failed (GoldenActorCrashed), retry 1 at 2026-11-18T21:05:03Z`. Common causes are an image that the Workers cannot pull and a wrong guest image. For the full error, read the controller logs. |
   | `PreparationFailed` | kagent cannot compile the template into a runtime and does not build a snapshot. When `config.sandboxes.guestImage` is empty or not pinned by digest, the controller logs `sandbox workload and guest images must be pinned by sha256 digest`. [Set the guest image in `sandbox-values.yaml`](#before-you-begin) and upgrade the release. kagent then prepares the template, so you do not need to recreate it. For any other cause, read the controller logs. |
   | `WorkerPoolNotFound` | {{% version include-if="1.0.x" %}}The WorkerPool that `substrate.workerPoolRef.name` references does not exist in the template's namespace. Create the WorkerPool, or set the field to an existing one.{{% /version %}}{{% version exclude-if="1.0.x" %}}The WorkerPool that `substrate.workerPoolRef` references does not exist, or its namespace is outside the controller's watch scope. Create the WorkerPool, set the reference to an existing one, or add the pool's namespace to the watch scope.{{% /version %}} |

3. Confirm that callers can see the template.
   ```bash
   kagent sandbox templates
   ```

   Example output:
   ```console
   NAMESPACE  NAME    IMAGE
   kagent     python  docker.io/library/python:3.13-slim@sha256:e48f59cdba69a3cbd9ed2cf0f348d90d45a8d350d98134cf1070bc106ee9ed90
   ```

{{% version exclude-if="1.0.x" %}}
## Start sandboxes from a repository {#start-sandboxes-from-a-repository}

To start every Sandbox of a template from a Git repository, set `spec.workspace.repositories` on the template. kagent checks out the repository into `/data/workspace` before the template reports `Ready`, and Agent Substrate saves the checkout in the template's snapshot. When you configure a repository, the tools image must include `git`.

1. Create a Secret for the repository credential, and a SandboxTemplate that selects the repository. For a public repository, omit the Secret and `credentialRef`.

   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: v1
   kind: Secret
   metadata:
     name: github-git
     namespace: kagent
   stringData:
     authorization: "Basic <base64 of user:token>"
   ---
   apiVersion: api.kagent.dev/v1alpha3
   kind: SandboxTemplate
   metadata:
     name: repo-python
     namespace: kagent
   spec:
     workload:
       image: ghcr.io/<org>/python-git@sha256:<digest>
     workspace:
       repositories:
         - url: https://github.com/<org>/<repo>.git
           ref: 0123456789abcdef0123456789abcdef01234567
           credentialRef:
             name: github-git
             key: authorization
     substrate:
       workerPoolRef:
         name: kagent-default
       snapshotPolicy:
         location: s3://ate-snapshots/kagent/
   EOF
   ```

   {{< reuse "kagent-docs/snippets/review-table.md" >}} For the complete schema, see the [API reference]({{< link path="reference/api-ref#sandboxtemplate" >}}).

   | Field | Required | Description |
   | ----- | -------- | ----------- |
   | `spec.workspace` | No | The initial workspace for Sandboxes that use the template. To start with an empty `/data/workspace` directory, omit this field or leave `repositories` empty. |
   | `spec.workspace.repositories` | No | The Git repository list to prepare before the template reports `Ready`. The list accepts at most one entry. |
   | `spec.workspace.repositories[].url` | Yes | The HTTPS repository URL. The API server rejects URLs that use `http`, include embedded credentials, include a query string, or include a fragment. |
   | `spec.workspace.repositories[].ref` | Yes | A branch, tag, or full commit SHA. |
   | `spec.workspace.repositories[].credentialRef` | No | A key in a Secret in the namespace of the SandboxTemplate. The key stores the Git `Authorization` header value. Set both the Secret `name` and the `key`. The API server rejects `optional: true`. |{{% version exclude-if="1.0.x" %}}
   | `spec.workspace.repositories[].credentialProvider` | No | An external credential provider that returns the Git `Authorization` header value. Set `name` to the registered provider and `path` to the credential within that provider. Both fields take the same values as in an [EgressPolicy]({{< link path="features/policies#use-an-external-credential-provider" >}}). The credential is always requested under the namespace of the SandboxTemplate. The field has no prefix, so the provider must return the complete header value. The provider authorizes the identity of the Actor that prepares the workspace. Set either `credentialRef` or `credentialProvider`, not both. |{{% /version %}}{{% version exclude-if="1.1.x,1.0.x" %}}
   | `spec.workspace.repositories[].depth` | No | The number of commits to fetch from `ref`. To fetch only the selected commit, omit the field. To fetch the full history of `ref`, set `0`. A depth of `2` includes every immediate parent of the selected commit, so a merge commit can yield more commits than the depth. The API server rejects a negative value. |{{% /version %}}

   {{< reuse "kagent-docs/snippets/workspace-repositories.md" >}}

2. Before callers create Sandboxes from the template, wait for the template to report `Ready`. If the preparation fails, the `Ready` reason is `ActorTemplateRetrying` while kagent retries. Common causes are a tools image without `git`, a wrong credential, and an unreachable repository. A corrected credential takes effect at the next retry, with no change to the template.

   ```bash
   kubectl get sandboxtemplate repo-python -n kagent \
     -o jsonpath='{range .status.conditions[?(@.type=="Ready")]}{.status} {.reason} {.message}{end}'
   ```

   The output starts with `True` when the preparation is complete.

Each Sandbox gets an independent writable copy of the prepared checkout. When a Sandbox is suspended and resumed, kagent restores the saved files without fetching the repository again. A change to `spec.workspace` applies only to Sandboxes that are created after the template reports `Ready` again.

{{% /version %}}

## Grant network access

A Sandbox cannot open any outbound connection until its template selects an EgressPolicy. Inside the Sandbox, a destination that no policy allows does not resolve, so a client reports a name-resolution error. For example, Python reports `Name or service not known`.

To allow a destination, [create and attach an egress policy]({{< link path="features/policies#grant-access-to-a-destination" >}}) in the template's namespace. Use the "Standalone sandbox" tab in that procedure to add the policy to `spec.egressPolicyRefs` on the `python` template. A policy change applies to running and suspended Sandboxes without recreating them.

## Update or delete a template

When you edit a template, kagent prepares a new revision. New Sandboxes use the new revision after it is ready, and existing Sandboxes keep the revision that they were created from. If the new revision fails to prepare, callers keep creating Sandboxes from the last revision that succeeded.

When you delete a template, callers can no longer create Sandboxes from it. Sandboxes that already exist keep running until they are deleted or expire.

## Clean up

> [!IMPORTANT]
> Other guides start Sandboxes from the `python` template, including [Give an agent a sandbox]({{< link path="features/sandboxes/agent-sandbox-tools" >}}) and [Run commands with the CLI]({{< link path="features/sandboxes/cli" >}}). Unless you are finished with those guides, keep the template.

Delete the templates and the Secret that you created.

```bash
kubectl delete sandboxtemplate python repo-python -n kagent --ignore-not-found
kubectl delete secret github-git -n kagent --ignore-not-found
```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="features/sandboxes/cli" >}}` title="Run commands with the CLI" subtitle="Create a Sandbox from this template, run commands, and move files." >}}
  {{< card link=`{{< link path="features/policies" >}}` title="Egress policies" subtitle="Grant a Sandbox access to a destination, and inject a credential." >}}
{{< /cards >}}
