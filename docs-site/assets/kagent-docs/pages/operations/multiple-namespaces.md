When several teams run agents, give each team a namespace of its own. In this guide, you prepare a namespace to run agents, limit the controller to the namespaces that you list, and find the settings that share a model or an MCP server across namespaces.

## Default namespace layout

A {{< reuse "kagent-docs/snippets/name-product.md" >}} installation places its components and permissions in a few namespaces. The layout depends on how you installed kagent. Where a section of this guide changes a default, the default links to that section.

Both the Helm and CLI installation methods set up the following defaults:

* The controller watches every namespace. The chart grants the controller cluster-scoped role-based access control (RBAC). To narrow both scopes, see [Restrict kagent to specific namespaces](#restrict-kagent-to-specific-namespaces).
* The `ate-system` namespace runs Agent Substrate.
* The `default-model-config` ModelConfig and the `kagent-tool-server` RemoteMCPServer admit references from the `kagent` namespace only. To use them from another namespace, see [Share configuration across namespaces](#share-configuration-across-namespaces).
* Each namespace that you prepare gets an Agent Substrate credential policy of its own.

The other defaults depend on how you installed kagent:

{{< tabs >}}
{{% tab name="Helm" %}}
* The `kagent` namespace contains the controller, the UI, and the tool server. The namespace does not have a WorkerPool, because the kagent chart sets `substrateWorkerPool.create` to `false`. No namespace can run agents, including `kagent`, until you prepare it as described in [Prepare a namespace to run agents](#prepare-a-namespace-to-run-agents).
* Agent Substrate does not have a credential policy, because the Agent Substrate chart sets `credentialProvider.namespacePolicies` to an empty list.
* The chart creates `default-model-config` for the provider that `providers.default` sets, which defaults to `openAI`.
{{% /tab %}}
{{% tab name="kagent install" %}}
* The `kagent` namespace contains the controller, the UI, the tool server, the development database, and the `kagent-default` WorkerPool. It is the only namespace that can run agents. To run agents in another namespace, see [Prepare a namespace to run agents](#prepare-a-namespace-to-run-agents).
* The `podcertificate-controller-system` namespace runs the Agent Substrate Pod Certificate controller.
* Agent Substrate has one credential policy. The policy lets agents in `kagent` read only the Secrets in `kagent`.
{{% /tab %}}
{{< /tabs >}}

## Before you begin

1. [Install kagent]({{< link path="setup" >}}).
2. Install [yq](https://github.com/mikefarah/yq) version 4 and [jq](https://jqlang.org/download/). The steps use yq to edit the Agent Substrate Helm values, and jq to read a Session ID.

## Prepare a namespace to run agents

{{% version include-if="1.0.x" %}}An Agent needs a WorkerPool and an Agent Substrate credential policy in its own namespace. A Harness can select only a WorkerPool in the Harness's namespace.{{% /version %}}{{% version exclude-if="1.0.x" %}}An Agent needs a WorkerPool and an Agent Substrate credential policy. The credential policy must be in the Agent's namespace. These steps create the WorkerPool in the same namespace. To run the Actors on a pool in another namespace, see [Place Actors on a WorkerPool in another namespace](#place-actors-on-a-workerpool-in-another-namespace).{{% /version %}} Agent Substrate denies every request to read a Secret from a namespace that does not have a credential policy. The denial includes reads of that namespace's own Secrets. Without the policy, the Agent becomes ready. However, every model call fails with a `403 Forbidden` error.

The following steps prepare the `team-a` namespace.

1. Create the namespace, a ServiceAccount, and a WorkerPool. The pool must set both placement labels to its own name and namespace. For more information about the labels, see [Keep placement scoped to the pool's namespace]({{< link path="operations/run-and-maintain/tune-agent-substrate#workerpool-placement-labels" >}}).
   ```bash
   kubectl create namespace team-a
   kubectl create serviceaccount team-a-worker -n team-a
   kubectl apply -f - <<EOF
   apiVersion: ate.dev/v1
   kind: WorkerPool
   metadata:
     name: team-a-pool
     namespace: team-a
     labels:
       kagent.dev/worker-pool-name: team-a-pool
       kagent.dev/worker-pool-namespace: team-a
   spec:
     replicas: 1
     sandboxClasses:
       - name: gvisor
         configRef:
           name: gvisor-default
     workerImage: {{< reuse "kagent-docs/snippets/image-substrate.md" >}}/ateworker-gvisor:v{{< reuse "kagent-docs/versions/agent-substrate-chart.md" >}}
     template:
       serviceAccountName: team-a-worker
   EOF
   ```

2. Add an Agent Substrate credential policy for the namespace.
   1. The `credentialProvider.namespacePolicies` list that you set replaces the existing list. To keep the existing policies, save the current values of the Agent Substrate release.
      ```bash
      helm get values substrate -n ate-system --all -o yaml > substrate-current-values.yaml
      ```
   2. Write a values file that keeps the other namespaces' policies and sets the policy for this namespace. The command replaces any existing policy for the namespace. The `atespace` value is the namespace of the Agent. The `allowedNamespaces` value lists the namespaces whose Secrets the agents in that namespace can read.
      ```bash
      yq '{"credentialProvider": {"namespacePolicies": ((.credentialProvider.namespacePolicies // []) | map(select(.atespace != "team-a"))) + [{"atespace": "team-a", "allowedNamespaces": ["team-a"]}]}}' \
        substrate-current-values.yaml > substrate-namespace-policies.yaml
      cat substrate-namespace-policies.yaml
      ```
      Example output:
      ```yaml
      credentialProvider:
        namespacePolicies:
          - allowedNamespaces:
              - kagent
            atespace: kagent
          - atespace: team-a
            allowedNamespaces:
              - team-a
      ```
   3. Upgrade the Agent Substrate release by using the values file.
      ```bash
      helm upgrade substrate \
        {{< reuse "kagent-docs/snippets/helm-substrate.md" >}} \
        --version {{< reuse "kagent-docs/versions/agent-substrate-chart.md" >}} \
        --namespace ate-system \
        --reuse-values \
        -f substrate-namespace-policies.yaml
      ```

3. Confirm that the WorkerPool has a ready Worker. The `READY` column for `team-a-pool` lists `1`.
   ```bash
   kubectl get workerpools -n team-a
   ```
   Example output:
   ```console
   NAME          DESIRED   REPLICAS   READY   SANDBOXCONFIG    RESOLVED   AGE
   team-a-pool   1         1          1       gvisor-default   True       6s
   ```

4. Create a Harness in the namespace that selects the pool. The `spec.substrate.workerPoolRef` field references the pool. For the other Harness fields, see [Agent harness]({{< link path="features/agents/agent-harness" >}}).
   ```bash
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: Harness
   metadata:
     name: team-a-harness
     namespace: team-a
   spec:
     kagent: {}
     substrate:
       workerPoolRef:
         name: team-a-pool
       snapshotPolicy:
         location: s3://ate-snapshots/team-a/
   EOF
   ```

5. Create a ModelConfig and its API key Secret in the namespace. For the commands, see the page for your provider, such as [Create the ModelConfig]({{< link path="setup/model-providers/openai#create-the-modelconfig" >}}) for OpenAI, and replace `kagent` with `team-a`. To use a ModelConfig from another namespace instead, see [Share configuration across namespaces](#share-configuration-across-namespaces).

6. In a separate terminal, start a port-forward to the kagent controller, and keep it running for the next step. Without the port-forward, the `kagent` CLI looks for the controller in the `team-a` namespace. That lookup fails with `services "kagent-controller" not found`.
   ```bash
   kubectl port-forward -n kagent svc/kagent-controller 8083:8083
   ```

7. Create an AgentTemplate and an Agent in the namespace, and confirm that a turn reaches the model. A reply confirms the WorkerPool, the credential policy, and the ModelConfig together. Without the credential policy, the Agent still becomes ready, but the turn fails with a `403 Forbidden` error. The example uses `openai-model-config`, the ModelConfig name from the OpenAI page. If your ModelConfig has a different name, change `modelConfig.name` to match.
   ```bash
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: AgentTemplate
   metadata:
     name: team-a-template
     namespace: team-a
   spec:
     description: An agent in the team-a namespace
     modelConfig:
       name: openai-model-config
     systemPrompt: You are a concise, helpful assistant.
   ---
   apiVersion: api.kagent.dev/v1alpha3
   kind: Agent
   metadata:
     name: team-a-agent
     namespace: team-a
   spec:
     template:
       ref:
         name: team-a-template
     harnessRef:
       name: team-a-harness
   EOF
   kubectl wait agent/team-a-agent -n team-a --for=condition=Ready --timeout=180s
   export SESSION_ID=$(kagent -n team-a agent session create --agent team-a-agent -o json | jq -r '.session.id')
   kagent agent invoke --session $SESSION_ID --task "Reply with the word ready."
   ```
   Example output:
   ```console
   agent.api.kagent.dev/team-a-agent condition met
   ready
   ```

## Restrict kagent to specific namespaces

To limit the controller, restrict it to the namespaces that run agents. Then, verify that an unwatched namespace stays unmanaged.

`global.watchNamespaces` sets two scopes from one value. The RBAC scope is the set of namespaces where the chart grants the controller RBAC. The watch scope is the set of namespaces that the controller watches. For each listed namespace, the chart replaces the controller's reconciliation and management ClusterRoles and the tool server's ClusterRole with a Role and RoleBinding each. The ClusterRole for service account authentication and the metrics ClusterRoles stay cluster-scoped. The chart appends the install namespace to the list, so the release's own resources remain managed. You can set `global.watchNamespaces` at installation or in a later `helm upgrade` of the kagent release.

The following steps limit the controller to the `team-a` namespace from [Prepare a namespace to run agents](#prepare-a-namespace-to-run-agents), and use its `team-a-agent` Agent to verify the result.

1. Confirm that every namespace that you plan to list exists. The chart creates a Role and RoleBinding in each listed namespace, so the upgrade fails with `namespaces "<name>" not found` for a namespace that does not exist.
   ```bash
   kubectl get namespace team-a
   ```

2. Upgrade the kagent release with the list of namespaces. The change restarts the controller with the new watch scope. To return to watching every namespace later, set the value to an empty list, such as `--set-json 'global.watchNamespaces=[]'`.
   ```bash
   helm upgrade kagent \
     {{< reuse "kagent-docs/snippets/helm-path.md" >}}/{{< reuse "kagent-docs/snippets/helm-kagent.md" >}} \
     --version {{< reuse "kagent-docs/versions/kagent.md" >}} \
     --namespace kagent \
     --reuse-values \
     --set 'global.watchNamespaces={team-a}'
   ```

3. Create a namespace that `global.watchNamespaces` does not list, and create an Agent in it. The Agent's AgentTemplate and Harness do not need to exist, because the controller never reads the Agent.
   ```bash
   kubectl create namespace dev-agents
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: Agent
   metadata:
     name: dev-agent
     namespace: dev-agents
   spec:
     template:
       ref:
         name: dev-template
     harnessRef:
       name: dev-harness
   EOF
   ```

4. Confirm that the controller reconciles the Agent in the watched namespace. The `READY` column lists `True`.
   ```bash
   kubectl get agents -n team-a
   ```
   Example output:
   ```console
   NAME           READY   AGE
   team-a-agent   True    66s
   ```

5. Confirm that the Agent in the unwatched namespace stays unmanaged. The controller does not have a watch entry for that namespace. The Agent's `READY` value therefore stays empty, and the conditions command does not print any conditions.
   ```bash
   kubectl get agents -n dev-agents
   kubectl get agent dev-agent -n dev-agents -o jsonpath='{.status.conditions}'
   ```
   Example output:
   ```console
   NAME        READY   AGE
   dev-agent           20s
   ```

6. Delete the test namespace.
   ```bash
   kubectl delete namespace dev-agents
   ```

### Grant Namespace access for selector-based sharing

A ModelConfig or RemoteMCPServer whose `allowedNamespaces.from` field is set to `Selector` admits namespaces by their labels. To read those labels, the controller must list and watch Namespaces. A restricted installation grants only namespaced Roles, so the controller cannot list Namespaces. The Agent's `ResolvedRefs` condition is then `False`, with a message that contains `requires Namespace list/watch access`.

To share configuration by selector on a restricted installation, grant the controller's ServiceAccount `list` and `watch` on Namespaces.

```bash
kubectl apply -f - <<EOF
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: kagent-namespace-reader
rules:
- apiGroups: [""]
  resources: ["namespaces"]
  verbs: ["list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRoleBinding
metadata:
  name: kagent-namespace-reader
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: kagent-namespace-reader
subjects:
- kind: ServiceAccount
  name: kagent-controller
  namespace: kagent
EOF
```

The controller picks up the grant without a restart. Within a few seconds, the Agent's `ResolvedRefs` condition becomes `True`.

### Set the RBAC and watch scopes separately

The chart also has a separate key for each scope. The `rbac.namespaces` key sets the RBAC scope. The `config.kubernetes.watchNamespaces` key sets the watch scope. If the two scopes must differ, use these keys. Otherwise, use `global.watchNamespaces`. The following rules apply to the separate keys:

* `rbac.namespaces` takes precedence over `global.watchNamespaces` whenever the key is present. An explicit `rbac.namespaces: []` restores cluster-scoped RBAC. When `rbac.namespaces` is set, it must include the install namespace. Otherwise, the render fails.
* `config.kubernetes.watchNamespaces` replaces the watch scope with exactly the listed namespaces. The chart does not add the install namespace to the watch scope, so to keep watching the install namespace, list it explicitly.
* When `rbac.namespaces` is set, a `config.kubernetes.watchNamespaces` entry outside the RBAC scope fails the render, because the controller would loop on `Forbidden` errors at runtime.
* When `global.watchNamespaces` sets the RBAC scope, the chart adds the `config.kubernetes.watchNamespaces` entries to the RBAC scope, so the render does not fail.

## Share configuration across namespaces

If the target resource admits the Agent's namespace, an Agent can use a ModelConfig or a RemoteMCPServer in another namespace. A platform team can then keep one model configuration and its credentials in a shared namespace. For the conditions and the steps, see the following sections:

* [Share a ModelConfig across namespaces]({{< link path="setup/model-providers/about-model-providers#share-a-modelconfig-across-namespaces" >}})
* [Share an MCP server across namespaces]({{< link path="features/skills-and-mcp/about-tools#share-an-mcp-server-across-namespaces" >}})
* [Reach kagent-tool-server from another namespace]({{< link path="reference/tools-ecosystem#reach-kagent-tool-server-from-another-namespace" >}})

{{% version exclude-if="1.0.x" %}}
## Place Actors on a WorkerPool in another namespace

Workers need more privileges than the Pod Security `baseline` level allows. An operator can keep the workers in a separate namespace with the `privileged` level, and keep the Agents in namespaces with the `baseline` level. To select a pool in another namespace, set `substrate.workerPoolRef.namespace` on the Harness or SandboxTemplate.

```yaml
apiVersion: api.kagent.dev/v1alpha3
kind: Harness
metadata:
  name: runner
  namespace: team-a
spec:
  kagent: {}
  substrate:
    workerPoolRef:
      name: shared
      namespace: kagent-workers
    snapshotPolicy:
      location: gs://ate-snapshots/kagent/
```

The following rules apply to a pool in another namespace:

* The pool changes only where the Actors run. The Actors, Sessions, and Sandboxes stay in the Agent Substrate atespace for the namespace of the Agent or SandboxTemplate. Agent Substrate still applies the credential policy of that namespace.
* The shared pool must set both placement labels to its own name and namespace, like any other pool. For more information about the labels, see [Keep placement scoped to the pool's namespace]({{< link path="operations/run-and-maintain/tune-agent-substrate#workerpool-placement-labels" >}}).
* A Harness or SandboxTemplate can reference any pool, because a WorkerPool does not have an `allowedNamespaces` field. By default, RBAC on Harnesses and SandboxTemplates controls who can choose a pool. When tenants write their own Harnesses, restrict the allowed pools with an admission policy, such as a ValidatingAdmissionPolicy on `spec.substrate.workerPoolRef`.
* When the controller watches specific namespaces, it watches WorkerPools only in those namespaces. A reference to a pool outside the watch scope fails with `WorkerPoolNotFound`. To prevent the failure, add the pool's namespace to `global.watchNamespaces`, which sets both the watch scope and the RBAC scope. If you set the scopes separately, add the namespace to both `config.kubernetes.watchNamespaces` and `rbac.namespaces`. For both methods, see [Restrict kagent to specific namespaces](#restrict-kagent-to-specific-namespaces).
* The chart grants the controller the same Role in the pool's namespace as in every other listed namespace. The controller also watches every kagent resource in that namespace, not only the WorkerPools.
* The pool's namespace is part of the Agent's revision, so moving a Harness to another pool prepares a new revision.
{{% /version %}}

## Namespace isolation

A namespace separates the agents of one team from another team's agents in the following places:

* Kubernetes RBAC governs who can create Agents, Harnesses, AgentTemplates, and EgressPolicies in the namespace.
* The Agent Substrate credential policy limits which namespaces' Secrets the namespace's agents can read.
* An Agent or SandboxTemplate can select only the EgressPolicies in its own namespace. For more information, see [Access control]({{< link path="features/policies#access-control" >}}).
* A ModelConfig or RemoteMCPServer admits references only from the namespaces that its `allowedNamespaces` field selects.

A namespace does not separate the callers of the kagent API. The open source authorizer permits every API check. A caller that reaches the controller can start Sessions with an Agent in any watched namespace. The caller can also write AgentTemplates and Harnesses through the API without Kubernetes RBAC.

Creator scoping keeps one caller's Sessions out of another caller's list. However, creator scoping is not a security boundary. For how kagent identifies and authorizes callers, see [Identity]({{< link path="operations/runtime/identity" >}}).

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="operations/runtime/identity" >}}` title="Identity" subtitle="Learn how kagent identifies each caller and scopes a Session to its creator." >}}
  {{< card link=`{{< link path="features/policies" >}}` title="Egress policies" subtitle="Grant an agent access to more destinations, and inject credentials into its requests." >}}
  {{< card link=`{{< link path="operations/runtime/sandboxing" >}}` title="Sandboxing" subtitle="Learn how Agent Substrate isolates each Actor in its own sandbox." >}}
{{< /cards >}}
