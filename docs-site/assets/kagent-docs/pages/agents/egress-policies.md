An {{< gloss "Agent" >}}Agent{{< /gloss >}} reaches only the destinations that its AgentTemplate needs, such as its model provider, its Model Context Protocol (MCP) servers, and its skill sources. {{< reuse "kagent-docs/snippets/name-product.md" >}} infers these destinations and compiles them into the agent's [egress policy]({{< link path="operations/runtime/networking-and-egress#policy-generation" >}}). The egress gateway denies every other destination.

## About egress policies

To grant an Agent or SandboxTemplate access to destinations beyond the inferred set, create an EgressPolicy resource. The Agent or SandboxTemplate selects one or more policies by name in its `spec.egressPolicyRefs` field. An EgressPolicy only adds access, and cannot remove a destination that kagent inferred from the model or the tools.

A policy can also have the gateway add a credential to each request. The credential can be a value from a Kubernetes Secret, a token that identifies the calling agent{{% version exclude-if="1.0.x" %}}, or a value from an [external credential provider](#use-an-external-credential-provider){{% /version %}}. The credential never enters the agent's sandbox. Typical uses include a package registry that a skill installs from, or an internal API that a tool script calls.

## Before you begin

Create the resource that you want to grant access to. The examples on this page use the `kagent` namespace.
* **Agent**: [Create your first agent]({{< link path="tutorials/build-and-configure/your-first-agent" >}}), so that you have the `my-first-agent` Agent. Use commands in the "Agent" tabs in the following steps.
* **Standalone sandbox**: Create a SandboxTemplate named `python`, as described in [Create a SandboxTemplate]({{< link path="features/sandboxes/templates#create-a-sandboxtemplate" >}}). Use commands in the "Standalone sandbox" tabs in the following steps.

## Grant access to a destination

Create an EgressPolicy that lists the destinations that you want to grant access to, and then select the policy on the Agent or SandboxTemplate. The following example shows the steps for an Agent.

1. Check that the destination is blocked before you grant access.
   {{< tabs >}}
   {{% tab name="Agent" %}}
   Create a Session and ask the Agent to open a connection with its `bash` tool. (The kagent runtime image does not include `curl`.)
   ```bash
   export SESSION_ID=$(kagent agent session create --agent my-first-agent -o json | jq -r '.session.id')
   kagent agent invoke --session $SESSION_ID \
     --task "Use your bash tool to run exactly this command, then reply with only its output: bash -c 'exec 3<>/dev/tcp/registry.npmjs.org/443 && echo reachable || echo blocked'"
   ```

   Example output:
   ```console
   blocked
   ```
   {{% /tab %}}
   {{% tab name="Standalone sandbox" %}}
   Create a Sandbox from the template, and run the check in it. The check uses `bash`, so the tools image of the template must include `bash`.
   ```bash
   export SANDBOX_ID=$(kagent sandbox create python --request-id egress-check -o json | jq -r '.id')
   kagent sandbox exec $SANDBOX_ID -- bash -c 'exec 3<>/dev/tcp/registry.npmjs.org/443 && echo reachable || echo blocked'
   ```

   Example output:
   ```console
   Process proc-5182872b055b6f61a9dc86cc in sandbox 0198c3f1-2a44-7c90-b5e1-9d8f3a7b2c04: started (stdout offset 0, stderr offset 0)
   blocked
   bash: line 1: registry.npmjs.org: Name or service not known
   bash: line 1: /dev/tcp/registry.npmjs.org/443: Invalid argument
   Process proc-5182872b055b6f61a9dc86cc: PROCESS_STATE_EXITED, exit_code=0
   ```

   The process exits with code `0` in either case, so read the word that the command prints and not the exit code.
   {{% /tab %}}
   {{< /tabs >}}

   A destination that no grant allows does not resolve, so the connection fails. 

2. Create the EgressPolicy in the namespace of the Agent or SandboxTemplate. A resource can select only the policies in its own namespace. This example grants access to the npm registry and the Node.js download site.
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: EgressPolicy
   metadata:
     name: node-dependencies
     namespace: kagent
   spec:
     destinations:
       - origin: https://registry.npmjs.org
       - origin: https://nodejs.org
   EOF
   ```

   {{< reuse "kagent-docs/snippets/review-table.md" >}} Each destination grants one origin, and the grant covers every path on that origin. For the complete schema, see the [API reference]({{< link path="reference/api-ref#egresspolicy" >}}).

   | Field | Description |
   | ----- | ----------- |
   | `destinations` | {{% version include-if="1.1.x,1.0.x" %}}The destinations to grant, from 1 to 64 entries.{{% /version %}}{{% version exclude-if="1.1.x,1.0.x" %}}Optional. The HTTP(S) destinations to grant, up to 64 entries. A policy must set `destinations`, `tlsPassthrough`, or both.{{% /version %}} |
   | `destinations[].origin` | A scheme, a DNS hostname, and an optional port, such as `https://registry.npmjs.org` or `https://search.example.com:8443`. An origin has no path, and a wildcard can replace only the leftmost label of the hostname, such as `https://*.example.com`. For all of the accepted forms and the limits, see [Origin format and limits](#origin-format). |{{% version include-if="1.0.x" %}}
   | `destinations[].authentication` | Optional. A credential for the gateway to add to each request. For more information, see [Inject a credential](#inject-a-credential). |{{% /version %}}{{% version exclude-if="1.0.x" %}}
   | `destinations[].rules` | Optional. A list of 1 to 16 credential rules for the gateway to apply to each request. For more information, see [Inject a credential](#inject-a-credential). |{{% /version %}}

3. Update the Agent or SandboxTemplate to reference the policy in the `spec.egressPolicyRefs` field.{{% version exclude-if="1.0.x" %}} Each reference takes a `name`, and an optional `group` and `kind` that default to `api.kagent.dev` and `EgressPolicy`. Each name can appear only once in the list, even in references to different kinds. The API server rejects a `group` other than `api.kagent.dev` unless the reference also sets a `kind` other than `EgressPolicy`. kagent resolves only the `EgressPolicy` kind. A reference to another kind passes API validation. The `EgressPoliciesApplied` condition then reports `InvalidKind`.

   > [!NOTE]
   > A kagent 1.0.x controller ignores `group` and `kind`, and selects the EgressPolicy of the same name. Before you roll back to kagent 1.0.x, remove every reference to another kind.
   {{% /version %}}
   {{< tabs >}}
   {{% tab name="Agent" %}}
   The AgentTemplate and the Harness cannot select a policy, so two Agents that share an AgentTemplate can have different access. The grant applies to the whole {{< gloss "Actor" >}}Actor{{< /gloss >}}, including the subagents that run in it.
   ```bash
   kubectl patch agent my-first-agent -n kagent --type merge \
     -p '{"spec":{"egressPolicyRefs":[{"name":"node-dependencies"}]}}'
   ```
   {{% /tab %}}
   {{% tab name="Standalone sandbox" %}}
   Every Sandbox that is created from the template receives the grant.
   ```bash
   kubectl patch sandboxtemplate python -n kagent --type merge \
     -p '{"spec":{"egressPolicyRefs":[{"name":"node-dependencies"}]}}'
   ```
   {{% /tab %}}
   {{< /tabs >}}

4. Check that kagent accepted the policy. The `EgressPoliciesApplied` condition reports `True` with the reason `Applied` when kagent has validated every selected policy and sent its rules to the egress gateway. The condition does not test a request, so it can report `True` for a moment before running Sessions pick up the change.
   {{< tabs >}}
   {{% tab name="Agent" %}}
   ```bash
   kubectl get agent my-first-agent -n kagent \
     -o jsonpath='{range .status.conditions[?(@.type=="EgressPoliciesApplied")]}{.status} {.reason} {.message}{end}'
   ```
   {{% /tab %}}
   {{% tab name="Standalone sandbox" %}}
   ```bash
   kubectl get sandboxtemplate python -n kagent \
     -o jsonpath='{range .status.conditions[?(@.type=="EgressPoliciesApplied")]}{.status} {.reason} {.message}{end}'
   ```
   {{% /tab %}}
   {{< /tabs >}}

   Example output:
   ```console
   True Applied All requested egress grants are admitted
   ```

5. Send the same request again. The condition from the previous step does not test a request, so this result shows whether the Agent or Sandbox reaches the destination now.
   {{< tabs >}}
   {{% tab name="Agent" %}}
   Use the same Session.
   ```bash
   kagent agent invoke --session $SESSION_ID \
     --task "Use your bash tool to run exactly this command, then reply with only its output: bash -c 'exec 3<>/dev/tcp/registry.npmjs.org/443 && echo reachable || echo blocked'"
   ```

   Example output:
   ```console
   reachable
   ```
   {{% /tab %}}
   {{% tab name="Standalone sandbox" %}}
   Use the same Sandbox. It picks up the grant without being created again.
   ```bash
   kagent sandbox exec $SANDBOX_ID -- bash -c 'exec 3<>/dev/tcp/registry.npmjs.org/443 && echo reachable || echo blocked'
   ```

   Example output:
   ```console
   Process proc-360e1e86c15990081d976630 in sandbox 0198c3f1-2a44-7c90-b5e1-9d8f3a7b2c04: started (stdout offset 0, stderr offset 0)
   reachable
   Process proc-360e1e86c15990081d976630: PROCESS_STATE_EXITED, exit_code=0
   ```
   {{% /tab %}}
   {{< /tabs >}}

   The update is asynchronous, so if the result still says `blocked`, wait a few seconds and send the request again.

The grant reaches existing workloads as well as new ones. kagent updates the policy of every running and suspended Actor without restarting it. For an Agent, this update covers every {{< gloss "Session" >}}Session{{< /gloss >}}. For a SandboxTemplate, the update covers every Sandbox that was created from the template. The update is asynchronous, so a request that is sent immediately after the change might still use the previous policy. A grant is not part of a snapshot. If you revoke a grant while a Session or Sandbox is suspended, the grant stays revoked when the Session or Sandbox resumes.

{{% version exclude-if="1.1.x,1.0.x" %}}
## Pass TLS through the gateway {#pass-tls-through-the-gateway}

The gateway intercepts HTTPS so that it can authorize each request and inject credentials. A client that pins its server's certificate authority (CA) rejects the gateway's certificate, and a protocol over TLS that is not HTTP gives the gateway no request to read. For these destinations, add a `tlsPassthrough` entry to the EgressPolicy. The gateway matches the connection once, on the TLS server name and port, and forwards the connection without decrypting it. Passthrough has the following consequences:

- The gateway cannot authorize, record, or change individual requests, so the client can reach every path and protocol on a granted hostname and port.
- An entry takes no credential rules. A credential that the client needs must already be in the runtime.
- A connection that sends no server name, or that starts as cleartext and upgrades to TLS, does not match.
- Revoking a grant stops new connections only. An open connection continues until either side closes it or the Actor suspends.
- The server name is the only name that the gateway checks. Behind a shared address, such as a content delivery network, a client can name a granted host in the handshake and reach another site inside the connection.

Prefer a `destinations` entry whenever the client can trust the gateway CA.

1. Create an EgressPolicy with a `tlsPassthrough` entry. The following policy grants HTTPS access to the npm registry and passes TLS through to the build cache.
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: EgressPolicy
   metadata:
     name: node-dependencies
     namespace: kagent
   spec:
     destinations:
       - origin: https://registry.npmjs.org
     tlsPassthrough:
       - hostnames:
           - cache.example.com
         ports:
           numbers:
             - 443
   EOF
   ```

   {{< reuse "kagent-docs/snippets/review-table.md" >}}

   | Field | Description |
   | ----- | ----------- |
   | `tlsPassthrough` | Optional. TLS connections that the gateway forwards without decrypting. Each hostname and port pair counts as one destination toward the limit of 64 for each policy. A pair that is also an intercepted `destinations` origin conflicts. In the same policy, the `EgressPoliciesApplied` condition reports `InvalidEgressPolicy`. Across policies, or with a destination that kagent inferred from a model, MCP server, artifact, or control-plane call, the condition reports `EgressGrantConflict`. |
   | `tlsPassthrough[].hostnames` | Required. DNS names that the client sends as the TLS server name. A wildcard can replace only the leftmost label, such as `*.example.com`, and does not conflict with an exact hostname that it matches. Do not include a scheme, port, path, IP address, or `*` alone. |
   | `tlsPassthrough[].ports.numbers` | Required. The destination ports to grant, from 1 to 16 entries. Ports have no default. |

2. Select the policy on the Agent or SandboxTemplate, as described in [Grant access to a destination](#grant-access-to-a-destination).

{{% /version %}}

## Inject a credential

The gateway can add a credential to each request for an origin. The agent sends the header with a placeholder value, and the gateway replaces this value as the request passes through. The credential is not stored in the agent's revision and never reaches the sandbox. The following steps inject a value from a Kubernetes Secret. To inject a token that identifies the calling agent, see [Inject the Actor's token](#inject-the-actors-token).

1. Create the Secret in the namespace of the EgressPolicy. To rotate the credential later, update the Secret. The gateway reads the value from the Secret, so the agent's revision does not change. The gateway caches a credential for up to five minutes, so requests can carry the previous value until the cache refreshes. You do not need to restart the agent or the sandbox.
   ```bash
   kubectl create secret generic ticket-auth -n kagent \
     --from-literal=token=<your-api-token>
   ```

   Deleting the Secret revokes the whole grant, not only the credential. The policy becomes invalid, the `EgressPoliciesApplied` condition reports `InvalidEgressPolicy`, and requests to the destination fail. Recreating the Secret restores the grant. If the new Secret holds a different value, the gateway can keep injecting the previous value until its credential cache refreshes.

2. Create an EgressPolicy with {{% version include-if="1.0.x" %}}an `authentication` block{{% /version %}}{{% version exclude-if="1.0.x" %}}a credential rule{{% /version %}} for the destination.
   {{% version include-if="1.0.x" %}}
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: EgressPolicy
   metadata:
     name: ticket-api
     namespace: kagent
   spec:
     destinations:
       - origin: https://tickets.example.com
         authentication:
           header: Authorization
           prefix: "Bearer "
           secretKeyRef:
             name: ticket-auth
             key: token
   EOF
   ```
   {{% /version %}}{{% version exclude-if="1.0.x" %}}
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: EgressPolicy
   metadata:
     name: ticket-api
     namespace: kagent
   spec:
     destinations:
       - origin: https://tickets.example.com
         rules:
           - header: Authorization
             prefix: "Bearer "
             secretKeyRef:
               name: ticket-auth
               key: token
   EOF
   ```
   {{% /version %}}

   {{< reuse "kagent-docs/snippets/review-table.md" >}} The gateway sets the header to the prefix followed by the Secret value.

   | Field | Description |
   | ----- | ----------- |
   | `origin` | The destination. An origin with a credential must be exact, so the API server rejects a wildcard origin. On a cleartext `http` origin, the credential is readable on the path between the gateway and the destination. Use an `http` origin with a credential only for an in-cluster service whose traffic a service mesh encrypts. |{{% version include-if="1.0.x" %}}
   | `authentication.header` | The request header that carries the credential, such as `Authorization` or `X-API-Key`. The API server rejects the headers that control routing and framing, such as `Host` and `Content-Length`, and the `Proxy-Authorization`, `Proxy-Authenticate`, and `Cookie` headers. |
   | `authentication.prefix` | Optional. Text that the gateway puts before the Secret value. The prefix is literal. Include the trailing space, as in `"Bearer "`. When the prefix is omitted or empty, the header contains only the Secret value. |
   | `authentication.secretKeyRef` | The Secret and key that store the credential. Both `name` and `key` are required, and the reference cannot be optional. A destination sets exactly one of `secretKeyRef` and `actorJwt`. For the token alternative, see [Inject the Actor's token](#inject-the-actors-token). |{{% /version %}}{{% version exclude-if="1.0.x" %}}
   | `rules` | The credential rules for the destination, from 1 to 16 entries. Each rule applies to every request to the origin. Header names must be unique, ignoring case. A destination cannot set both `rules` and the deprecated `authentication` field. |
   | `rules[].header` | The request header that carries the credential, such as `Authorization` or `X-API-Key`. The API server rejects the headers that control routing and framing, such as `Host` and `Content-Length`, and the `Proxy-Authorization`, `Proxy-Authenticate`, and `Cookie` headers. |
   | `rules[].prefix` | Optional. Text that the gateway puts before the credential value. The prefix is literal. Include the trailing space, as in `"Bearer "`. When the prefix is omitted or empty, the header contains only the credential value. |
   | `rules[].secretKeyRef` | The Secret and key that store the credential. Both `name` and `key` are required, and the reference cannot be optional. Each rule sets exactly one of `secretKeyRef`, `actorJwt`, `tokenExchange`, and `credentialProvider`. For token alternatives, see [Inject the Actor's token](#inject-the-actors-token) and [Exchange the Actor token](#exchange-the-actor-token). For a credential that is not stored in a Secret, see [Use an external credential provider](#use-an-external-credential-provider). |{{% /version %}}

3. Select the policy. A merge patch replaces the whole `egressPolicyRefs` list, so the command also keeps `node-dependencies`. Include every policy that the resource needs.
   {{< tabs >}}
   {{% tab name="Agent" %}}
   ```bash
   kubectl patch agent my-first-agent -n kagent --type merge \
     -p '{"spec":{"egressPolicyRefs":[{"name":"node-dependencies"},{"name":"ticket-api"}]}}'
   ```
   {{% /tab %}}
   {{% tab name="Standalone sandbox" %}}
   ```bash
   kubectl patch sandboxtemplate python -n kagent --type merge \
     -p '{"spec":{"egressPolicyRefs":[{"name":"node-dependencies"},{"name":"ticket-api"}]}}'
   ```
   {{% /tab %}}
   {{< /tabs >}}

4. In the script or SDK that sends the request, send the header with a placeholder value. The gateway replaces a header that the request already sends, and it does not add a header that is missing. Selecting a policy does not configure a tool or set an environment variable. The client must also trust the egress gateway's certificate authority. kagent provides this certificate authority to every Actor. For the variables that carry the trust bundle, see [Environment variables on an Actor]({{< link path="features/agents/agent-harness#environment-variables-on-an-actor" >}}).
   ```bash
   curl -H 'Authorization: Bearer kagent-credential-injected' \
     https://tickets.example.com/tickets
   ```

### Inject the Actor's token

A Secret-backed credential is the same for every agent that selects the policy, so the destination cannot tell the agents apart. When an internal API must authorize or audit each agent, inject a token that identifies the calling {{< gloss "Actor" >}}Actor{{< /gloss >}} instead. This method covers the requests that an agent's own code sends, such as a `curl` command or a script that a skill runs. For model and MCP server calls, set `actorJwt` on the ModelConfig or the RemoteMCPServer{{% upstream %}}, as described in [Actor tokens for other services]({{< link path="operations/runtime/identity#actor-tokens-for-other-services" >}}){{% /upstream %}}.

The gateway mints, injects, and refreshes the token, so the policy needs no Secret, and you have no credential to rotate.

1. Create an EgressPolicy with {{% version include-if="1.0.x" %}}an `authentication` block{{% /version %}}{{% version exclude-if="1.0.x" %}}a credential rule{{% /version %}} that sets `actorJwt`. The gateway replaces the header with the prefix followed by a newly issued Actor token.
   {{% version include-if="1.0.x" %}}
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: EgressPolicy
   metadata:
     name: ticket-api
     namespace: kagent
   spec:
     destinations:
       - origin: https://tickets.example.com
         authentication:
           header: Authorization
           prefix: "Bearer "
           actorJwt:
             audiences: [ticket-api]
             expirationSeconds: 900
   EOF
   ```
   {{% /version %}}{{% version exclude-if="1.0.x" %}}
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: EgressPolicy
   metadata:
     name: ticket-api
     namespace: kagent
   spec:
     destinations:
       - origin: https://tickets.example.com
         rules:
           - header: Authorization
             prefix: "Bearer "
             actorJwt:
               audiences: [ticket-api]
               expirationSeconds: 900
   EOF
   ```
   {{% /version %}}

   {{< reuse "kagent-docs/snippets/review-table.md" >}}{{% upstream %}} For the token's claims and how the destination validates it, see [Actor tokens for other services]({{< link path="operations/runtime/identity#actor-tokens-for-other-services" >}}).{{% /upstream %}}

   | Field | Description |
   | ----- | ----------- |{{% version include-if="1.0.x" %}}
   | `authentication.actorJwt.audiences` | The services that can accept the token, between 1 and 16 values. The destination checks that its own audience is in the list. `kagent-runtime` is reserved and rejected. |
   | `authentication.actorJwt.expirationSeconds` | Optional. The token lifetime, between 300 and 3600 seconds. Defaults to 900. |{{% /version %}}{{% version exclude-if="1.0.x" %}}
   | `rules[].actorJwt.audiences` | The services that can accept the token, between 1 and 16 values. The destination checks that its own audience is in the list. The API server rejects the reserved value `kagent-runtime`. |
   | `rules[].actorJwt.expirationSeconds` | Optional. The token lifetime, between 300 and 3600 seconds. Defaults to 900. |{{% /version %}}

2. Select the policy. A merge patch replaces the whole `egressPolicyRefs` list, so include every policy that the resource needs.
   {{< tabs >}}
   {{% tab name="Agent" %}}
   ```bash
   kubectl patch agent my-first-agent -n kagent --type merge \
     -p '{"spec":{"egressPolicyRefs":[{"name":"node-dependencies"},{"name":"ticket-api"}]}}'
   ```
   {{% /tab %}}
   {{% tab name="Standalone sandbox" %}}
   ```bash
   kubectl patch sandboxtemplate python -n kagent --type merge \
     -p '{"spec":{"egressPolicyRefs":[{"name":"node-dependencies"},{"name":"ticket-api"}]}}'
   ```
   {{% /tab %}}
   {{< /tabs >}}

3. In the client that sends the request, send the header with a placeholder value.
   ```bash
   curl -H 'Authorization: Bearer kagent-credential-injected' \
     https://tickets.example.com/tickets
   ```

{{% version exclude-if="1.0.x" %}}
### Exchange the Actor token {#exchange-the-actor-token}

Some destinations trust only a token endpoint, not the Agent Substrate issuer directly. For these destinations, use `tokenExchange` to exchange the Actor token for an access token that the destination accepts, as defined by OAuth 2.0 Token Exchange (RFC 8693). The gateway does not send client credentials to the token endpoint, so the endpoint must accept the Actor token as the only credential. When the token endpoint uses a private CA, store the CA in a ClusterTrustBundle named `atenet-token-exchange-ca`. To use another ClusterTrustBundle or a ConfigMap key in the Agent Substrate namespace, set the Substrate chart's `atenetEgress.tokenExchangeCABundle` value. The gateway reads the CA at startup, so restart the `atenet-egress` Deployment after each change.

1. Create an EgressPolicy with a credential rule that sets `tokenExchange`. The gateway sends the Actor token to the token endpoint as the `subject_token`, and replaces the header's placeholder value with the returned access token.
   ```yaml
   kubectl apply -f - <<EOF
   apiVersion: api.kagent.dev/v1alpha3
   kind: EgressPolicy
   metadata:
     name: ticket-api
     namespace: kagent
   spec:
     destinations:
       - origin: https://tickets.example.com
         rules:
           - header: Authorization
             prefix: "Bearer "
             tokenExchange:
               tokenUrl: https://sts.example.com/v1/token
               subjectActorJwt:
                 audiences: [ticket-sts]
                 expirationSeconds: 900
               audiences: [ticket-api]
               resources: [https://tickets.example.com]
               scopes: [read]
               requestedTokenType: urn:ietf:params:oauth:token-type:access_token
   EOF
   ```

   {{< reuse "kagent-docs/snippets/review-table.md" >}} For the Actor token's claims and how the token endpoint validates it, see [Actor tokens for other services]({{< link path="operations/runtime/identity#actor-tokens-for-other-services" >}}).

   | Field | Description |
   | ----- | ----------- |
   | `rules[].tokenExchange.tokenUrl` | The HTTPS token endpoint. The URL must use a DNS hostname and cannot include user information, a query string, or a fragment. The token endpoint does not need its own egress destination, because the gateway calls the endpoint directly. |
   | `rules[].tokenExchange.subjectActorJwt.audiences` | The audiences for the Actor token that the gateway sends to the token endpoint. The token endpoint checks this audience. The API server rejects the reserved value `kagent-runtime`. |
   | `rules[].tokenExchange.subjectActorJwt.expirationSeconds` | Optional. The Actor token lifetime, between 300 and 3600 seconds. Defaults to 900. Some token endpoints end the exchanged token when the Actor token expires. |
   | `rules[].tokenExchange.audiences` | Optional. Target services of the exchanged token. Each value is sent as a separate `audience` parameter. |
   | `rules[].tokenExchange.resources` | Optional. Target resources of the exchanged token. Each value must be an absolute Uniform Resource Identifier (URI) without a fragment, and is sent as a separate `resource` parameter. |
   | `rules[].tokenExchange.scopes` | Optional. Permissions to request on the exchanged token. The gateway joins the values into the `scope` parameter. |
   | `rules[].tokenExchange.requestedTokenType` | Optional. The `requested_token_type` parameter, such as `urn:ietf:params:oauth:token-type:access_token`. |
   | `rules[].tokenExchange.additionalParameters` | Optional. Extra form parameters for the token endpoint, up to 16 entries. Names can repeat, but parameter names cannot be RFC 8693 parameters that `tokenExchange` sets through its own fields, such as `subject_token`, `resource`, `audience`, `scope`, or `requested_token_type`. Parameter values are stored in plain text, so do not put secrets in them. |

2. Select the policy. A merge patch replaces the whole `egressPolicyRefs` list, so include every policy that the resource needs.
   {{< tabs >}}
   {{% tab name="Agent" %}}
   ```bash
   kubectl patch agent my-first-agent -n kagent --type merge \
     -p '{"spec":{"egressPolicyRefs":[{"name":"node-dependencies"},{"name":"ticket-api"}]}}'
   ```
   {{% /tab %}}
   {{% tab name="Standalone sandbox" %}}
   ```bash
   kubectl patch sandboxtemplate python -n kagent --type merge \
     -p '{"spec":{"egressPolicyRefs":[{"name":"node-dependencies"},{"name":"ticket-api"}]}}'
   ```
   {{% /tab %}}
   {{< /tabs >}}

3. In the client that sends the request, send the header with a placeholder value.
   ```bash
   curl -H 'Authorization: Bearer kagent-credential-injected' \
     https://tickets.example.com/tickets
   ```

### Use an external credential provider {#use-an-external-credential-provider}

Some credentials are minted on demand and never stored in a Kubernetes Secret, such as a GitHub App installation token. For these credentials, the gateway can fetch the value from an external credential provider that an administrator registers with Agent Substrate. Every namespace in the installation can use a registered provider. With each request, the gateway sends the provider the SPIFFE ID of the calling Actor. The provider must authorize the request by that identity.

The provider that you register must be a gRPC service that implements the `FetchSecret` method of the Agent Substrate `CredentialProvider` API. The provider must accept connections only from the identity of the egress gateway, `spiffe://cluster.local/ns/ate-system/sa/atenet-egress`. For Google Cloud Secret Manager, use the [credprovider-gcp-secret-manager](https://github.com/agent-substrate-plugins/credprovider-gcp-secret-manager) provider. To build a provider for another secret store, see [For credential provider developers](https://github.com/agent-substrate/substrate/blob/v{{< reuse "kagent-docs/versions/agent-substrate-chart.md" >}}/docs/guides/egress-credential-injection.md#for-credential-provider-developers) in the Agent Substrate documentation.

1. Save a Substrate values file that registers the provider with the Agent Substrate egress gateway.
   ```bash
   cat > substrate-credential-provider.yaml <<EOF
   atenetEgress:
     extraCredentialProviders:
       - name: github-app.example.com
         address: github-app-provider.credentials.svc.cluster.local:8443
         cacheTtl: 60s
   EOF
   ```

   {{< reuse "kagent-docs/snippets/review-table.md" >}}

   | Field | Description |
   | ----- | ----------- |
   | `name` | The provider name that policies use. |
   | `address` | The `host:port` that the gateway dials over mTLS. The provider's serving certificate must chain to the Agent Substrate `servicedns` CA and list the address host as a subject alternative name. |
   | `cacheTtl` | Optional. How long the gateway reuses a fetched credential. Defaults to `5m`. A credential that the provider revokes stays in use until the cache entry expires. `0s` sends every request to the provider. |

2. Apply the values file to the Agent Substrate release.
   {{< tabs >}}
   {{% tab name="kagent CLI" %}}
   List the file in the `install.substrate.valuesFiles` field of your CLI configuration file, and run the installer again. For the configuration file, see [Pass Helm values to the kagent chart]({{< link path="setup/installation#cli-helm-values" >}}).
   ```bash
   kagent --config kagent-config.yaml install
   ```
   {{% /tab %}}
   {{% tab name="Helm" %}}
   Save the current values of the `substrate` release.
   ```bash
   helm get values substrate -n ate-system -o yaml > substrate-values.yaml
   ```
   Upgrade the release with both files. The provider file is last, so its values override the saved values. A later values file replaces a whole list. If the saved values already set `atenetEgress.extraCredentialProviders`, copy those entries into the provider file.
   ```bash
   helm upgrade substrate \
     {{< reuse "kagent-docs/snippets/helm-substrate.md" >}} \
     --version {{< reuse "kagent-docs/versions/agent-substrate-chart.md" >}} \
     --namespace ate-system \
     -f substrate-values.yaml \
     -f substrate-credential-provider.yaml
   ```
   {{% /tab %}}
   {{< /tabs >}}

3. Create an EgressPolicy with a rule that sets `credentialProvider`.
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
         rules:
           - header: Authorization
             prefix: "token "
             credentialProvider:
               name: github-app.example.com
               path: my-org/token
   EOF
   ```

   {{< reuse "kagent-docs/snippets/review-table.md" >}}

   | Field | Description |
   | ----- | ----------- |
   | `rules[].credentialProvider.name` | The name of a registered provider, as a lowercase DNS name. The API server rejects the reserved names `k8s.io`, `kagent.dev`, and any name that ends in `.kagent.dev`. kagent does not check that the provider is registered, so a request to an unregistered provider fails at the gateway. |
   | `rules[].credentialProvider.path` | The credential within the provider, as one or more segments separated by `/`. Each segment starts with a letter or digit, and contains only letters, digits, `.`, `_`, and `-`. The provider defines what the path means. The gateway requests `ate-secret://<name>/<namespace>/<path>`, where `<namespace>` is always the namespace of the EgressPolicy, so this example requests `ate-secret://github-app.example.com/kagent/my-org/token`. |

4. Select the policy. A merge patch replaces the whole `egressPolicyRefs` list, so include every policy that the resource needs.
   {{< tabs >}}
   {{% tab name="Agent" %}}
   ```bash
   kubectl patch agent my-first-agent -n kagent --type merge \
     -p '{"spec":{"egressPolicyRefs":[{"name":"node-dependencies"},{"name":"github-api"}]}}'
   ```
   {{% /tab %}}
   {{% tab name="Standalone sandbox" %}}
   ```bash
   kubectl patch sandboxtemplate python -n kagent --type merge \
     -p '{"spec":{"egressPolicyRefs":[{"name":"node-dependencies"},{"name":"github-api"}]}}'
   ```
   {{% /tab %}}
   {{< /tabs >}}

5. In the script or SDK that sends the request, send the `Authorization` header with a placeholder value. The gateway replaces the placeholder with the prefix followed by the value that the provider returns. The gateway does not add a header that the request omits.
   ```bash
   curl -H 'Authorization: token kagent-credential-injected' \
     https://api.github.com/installation/repositories
   ```

### Add more credential headers {#add-more-credential-headers}

Some destinations need more than one credential header on every request. Add one rule for each header on the same destination. The following example sends a Secret-backed API credential and an Actor token to the same origin.

```yaml
kubectl apply -f - <<EOF
apiVersion: api.kagent.dev/v1alpha3
kind: EgressPolicy
metadata:
  name: ticket-api
  namespace: kagent
spec:
  destinations:
    - origin: https://tickets.example.com
      rules:
        - header: Authorization
          prefix: "Bearer "
          secretKeyRef:
            name: ticket-auth
            key: token
        - header: X-Actor-Token
          prefix: "Bearer "
          actorJwt:
            audiences: [ticket-api]
            expirationSeconds: 900
EOF
```

The gateway does not add a missing header. Send each header in the request with a placeholder value.
{{% /version %}}

## Origin format and limits {#origin-format}

An origin can have only one value for each scheme, host, and port. The scheme must be `http` or `https`. When the port is omitted, kagent uses `443` for `https` and `80` for `http`. The API server rejects an origin that contains a path, a query, a fragment, user information, or an IP address.

A wildcard can replace the leftmost label of the hostname. For example, `https://*.example.com` matches `api.example.com`, but it matches neither `example.com` nor `a.b.example.com`. The API server rejects `*` and `https://*.com`.

A wildcard origin cannot take a credential, because the API server rejects {{% version include-if="1.0.x" %}}an `authentication` block{{% /version %}}{{% version exclude-if="1.0.x" %}}a credential rule{{% /version %}} on a wildcard origin. When a wildcard and an exact origin with a credential both match a request, the exact origin's credential wins, and the gateway injects it. The credential applies only to that scheme, host, and port. A request to another host that the wildcard matches, or to the same host on another port, arrives with its placeholder unchanged.

The API server rejects an `egressPolicyRefs` list that selects more than 16 policies and a policy that lists more than 64 destinations.{{% version exclude-if="1.1.x,1.0.x" %}} Each `destinations` entry counts once, and each `tlsPassthrough` hostname and port pair counts once.{{% /version %}} The compiled policy limit also counts the destinations that kagent inferred, so an Agent with many tools reaches it sooner.

| Limit | Value |
| ----- | ----- |
| Policies that one Agent or SandboxTemplate selects | 16 |
| Destinations in one policy | 64 |
| Rules in the compiled policy of one Actor | 256 |
| Credential headers for one origin | 16 |

## Manage policies in the UI {#manage-policies-in-the-ui}

You can create, edit, and delete EgressPolicy resources in the **Policies** page of the kagent UI without `kubectl`. The **Egress Policies** tab on the page lists the policies that you can read, with each policy's name, namespace, origins, and authentication type, which can be **None**, **Secret key**, {{% version include-if="1.0.x" %}}or **Actor JWT**{{% /version %}}{{% version exclude-if="1.0.x" %}}**Actor JWT**, or **Credential provider**{{% /version %}}.{{% version exclude-if="1.1.x,1.0.x" %}} The **Origins** column also lists each TLS passthrough hostname and port as `host:port`.{{% /version %}} You can filter the list by name, origins, or namespaces by using the search box. For how to open the UI, see [Launch the UI]({{< link path="features/ui/launch-ui" >}}).

Select a policy in the list to open its details page. The page lists each destination with {{% version include-if="1.0.x" %}}its header, prefix, and credential{{% /version %}}{{% version exclude-if="1.0.x" %}}its rules, and each rule with its header, prefix, and credential{{% /version %}}.{{% version exclude-if="1.1.x,1.0.x" %}} The page also lists TLS passthrough entries as read-only hostnames and ports.{{% /version %}} The **Used by** table lists the Agents and SandboxTemplates in the policy's namespace that select the policy, and shows **Applied**, **Not applied**, or **Not reported yet** for each one. The table includes only the resources that you can read, so it can list fewer resources than actually use the policy.

The form checks each destination before it saves the policy. When an origin is a wildcard, the form turns off authentication for that destination and explains why.{{% version exclude-if="1.0.x" %}} A destination can have up to 16 rules, one for each header. When you save a policy that uses the deprecated `authentication` field, the form writes the credential as a `rules` entry.{{% /version %}}{{% version exclude-if="1.1.x,1.0.x" %}} The form keeps existing TLS passthrough entries, but does not edit them. To change those entries, edit the policy YAML.{{% /version %}} A destination that uses Actor JWT authentication needs a header and at least one audience. Its **Token lifetime (seconds)** must be 300 to 3600, and a blank value uses 900 seconds. Saving an edit replaces the policy's whole destination list with the destinations that the form shows.

If someone saves the policy after you open it, the form shows **Your copy is out of date** and asks you to reload. Reloading discards your unsaved changes, so make them again after the reload.

When you delete a policy that Agents or SandboxTemplates still select, the confirmation dialog states how many of them you can see. Those resources lose access to the policy's destinations immediately, and the deletion cannot be undone.

When you create or edit an Agent, the **Egress policies** field lists the policies in the Agent's namespace, because an Agent cannot select a policy from another namespace. The **Details** section of a conversation with the Agent lists the selected policies under **Egress policies**, and each one links to its policy page.

For who can reach this path, see [Access control](#access-control).

## Access control

An EgressPolicy is namespace-scoped, and kagent does not check who may select it. A user who can create or edit an Agent or a SandboxTemplate in a namespace can select every EgressPolicy in that namespace and use its credentials. Treat the namespace as the boundary for sharing policies and the Secrets that they reference. To give each team a namespace of its own, see [Run agents in multiple namespaces]({{< link path="operations/run-and-maintain/multiple-namespaces" >}}).{{% upstream %}} For more information about how Kubernetes role-based access control (RBAC) governs who can write these resources, see [The Kubernetes plane]({{< link path="operations/runtime/identity#the-kubernetes-plane" >}}).{{% /upstream %}}

To control who can grant access, give the permission to create and edit EgressPolicy resources only to administrators. The kagent controller also writes EgressPolicy resources, with its own service account, for the **Policies** page of the kagent UI and the `EgressPolicyService` API.{{% upstream %}} By default, kagent does not authenticate that path, so any caller that reaches the kagent API can create, edit, or delete a policy regardless of their Kubernetes permissions. For more information, see [Resources that the API writes]({{< link path="operations/runtime/identity#resources-that-the-api-writes" >}}).{{% /upstream %}}

{{% downstream %}}
To control who can read and change EgressPolicy resources through the **Policies** page and the `EgressPolicyService` API, grant the `kagent:egress-policies` resource in an EnterpriseKagentRBACPolicy resource. The `view` level lists and reads EgressPolicy resources, and the `manage` level creates, updates, and deletes them. Both levels accept the `namespace` and `name` constraints. For more information, see [Restrict access to specific resources]({{< link path="security/policies#restrict-access-to-specific-resources" >}}).
{{% /downstream %}}

The gateway keeps a credential out of the sandbox, but it cannot stop an allowed destination from returning the credential in a response. Grant a credential only to a destination that you trust with it.

## Troubleshooting

The `EgressPoliciesApplied` condition on the Agent or SandboxTemplate reports whether kagent admitted the grants. This condition is independent of `Ready`. An Agent with a missing or invalid policy still reports `Ready`, and it still serves Sessions with its inferred destinations. The UI follows the same rule, so an Agent whose condition is `False` does not appear as failed.

The condition message names the affected policies, and the reason identifies the problem.

| Status | Reason | Meaning |
| ------ | ------ | ------- |
| `True` | `Applied` | kagent admitted every selected policy. |
| `False` | `EgressPolicyNotFound` | A selected policy does not exist, or is being deleted. |
| `False` | `InvalidEgressPolicy` | A policy, a Secret reference, or the `egressPolicyRefs` list is invalid. For example, the Secret or its key does not exist. |
| `False` | `EgressGrantConflict` | A new grant conflicts with an existing one. kagent holds the new grants, and keeps the previously admitted grants that are still selected and compatible. |{{% version exclude-if="1.0.x" %}}
| `False` | `InvalidKind` | A reference sets a `group` or `kind` other than those of an EgressPolicy. |{{% /version %}}

A problem with one policy does not block the others. A policy that is missing or invalid does not grant any access, and the remaining policies still apply. An `egressPolicyRefs` list that is itself invalid revokes every grant for that resource.{{% version include-if="1.0.x" %}} For example, one name that is not a valid Kubernetes resource name, such as `Node-Deps`, revokes the grants of every other policy in the list.{{% /version %}}{{% version exclude-if="1.0.x" %}} A name that is not a valid Kubernetes resource name, such as `Node-Deps`, never reaches the controller, because the API server rejects the resource when you apply it.{{% /version %}}

A grant conflict happens in the following cases:

- Two policies set a different Secret or prefix for the same origin and header.
- A grant sets a credential for an origin that already has a credential from the model or a tool. The credential from the model or the tool always takes precedence.
- A grant sets a credential for an origin that uses token passthrough. Token passthrough and a Secret credential cannot share an origin.
{{% version exclude-if="1.1.x,1.0.x" %}}
- A grant passes TLS through to the same host and port that another grant intercepts as HTTP(S).
{{% /version %}}
- The compiled policy would exceed 256 rules.

The `EgressPoliciesApplied` condition reports admission, not delivery. The admission check confirms that the Secret and its key exist, but not the value. When the gateway cannot produce a credential that a request needs, it denies the request with `503 Service Unavailable` instead of sending the placeholder upstream. The denial happens, for example, when the Secret key holds an empty value, or when the credential provider is unavailable for a credential that the gateway has not cached. A request without the credential header still goes through.

In a Session or a standalone Sandbox, a destination that no grant allows does not resolve. A client therefore reports a name-resolution error, not an HTTP error. For example, `curl` fails with `Could not resolve host` and exit code `6`, and BusyBox `wget` reports `bad address`. A plain HTTP request that still reaches the gateway, such as one sent to an IP address, is refused with `403 Forbidden`. An HTTPS request to an IP address fails during the TLS handshake. For how to find a denied request in the gateway's log, see [Diagnose a denied request]({{< link path="operations/runtime/networking-and-egress#diagnose-a-denied-request" >}}).

A destination that redirects to another origin needs a grant for that origin as well. For example, a package registry often serves downloads from a separate host, so an install fails at that host until the policy grants it too.

## Clean up

1. Remove the policies from the resource.
   {{< tabs >}}
   {{% tab name="Agent" %}}
   ```bash
   kubectl patch agent my-first-agent -n kagent --type json \
     -p '[{"op":"remove","path":"/spec/egressPolicyRefs"}]'
   ```
   {{% /tab %}}
   {{% tab name="Standalone sandbox" %}}
   ```bash
   kubectl patch sandboxtemplate python -n kagent --type json \
     -p '[{"op":"remove","path":"/spec/egressPolicyRefs"}]'
   ```
   {{% /tab %}}
   {{< /tabs >}}

2. Delete the EgressPolicy resources and the Secret.
   ```bash
   kubectl delete egresspolicy node-dependencies ticket-api -n kagent
   kubectl delete secret ticket-auth -n kagent
   ```

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="operations/runtime/networking-and-egress" >}}` title="Egress control" subtitle="Learn how the egress gateway authorizes each connection." >}}
  {{< card link=`{{< link path="features/sandboxes" >}}` title="Sandboxes" subtitle="Create sandboxes that people, applications, and agents can run commands in." >}}
{{< /cards >}}
