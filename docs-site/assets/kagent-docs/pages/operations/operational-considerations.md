A default {{< reuse "kagent-docs/snippets/name-product.md" >}} installation runs one controller replica against the development database that `kagent install` creates, and schedules agents onto any node in the cluster. Each default works for a trial installation, and each needs a decision before you run {{< reuse "kagent-docs/snippets/name-product.md" >}} in production: which database to run, how many controller replicas to keep, and how to treat the nodes that host Workers.

## Controller configuration

Controller configuration fields are set in the `config` section of the {{< reuse "kagent-docs/snippets/name-product.md" >}} Helm chart values. The chart renders these settings into a configuration file at `/etc/kagent/controller.yaml`. The kagent controller reads this file at startup.

Settings that describe how Kubernetes runs the controller stay in the Helm values outside of `config`. These include images, probes, volumes, Services, and Secret references. A Secret reference belongs to both groups. The chart projects the Secret into the controller pod, then writes the path of the projected file into the configuration file.

The following `config` section sets the controller's log level, server options, and Session lifetime, and the log level of the agent runtimes.

```yaml
config:
  logging:
    level: info
  server:
    grpcReflection: false
    auth:
      mode: insecure
  sessions:
    idleTtl: 604800s
  runtimeDefaults:
    logging:
      level: info
```

The controller enforces the following rules when it reads the settings at start time.
* Durations are in seconds. A duration takes protobuf JSON notation. The value is a number with an `s` suffix, as in `604800s` or `0.5s`. A Go duration string such as `168h` fails validation.
* The document is strict. The controller rejects an unknown field, a duplicate key, a quoted boolean such as `"true"`, and a field that is set under both its camelCase and its snake_case name.
* The controller reads only the first YAML document in the file, and ignores any later document without an error.
* The controller converts the YAML to JSON before it validates the file, and the conversion follows YAML 1.1 rules. Unquoted `yes`, `no`, `on`, and `off` become booleans. To keep one of these values as a string, quote it. Numeric forms such as `0x10` become numbers. The conversion expands anchors, aliases, and merge keys first, so a key that overrides a merged key counts as a duplicate.
* Setting a field to `null` is the same as omitting it, so `null` does not turn a setting off. The controller rejects a `null` element in a list.
* Settings load once. The controller validates the whole file at startup, passes the result to its owners, and reads nothing from the environment afterward. A change therefore needs a restart. The chart triggers that restart by checksumming the ConfigMap into the pod.

To check your settings before you apply them, render the document that the chart builds from your Helm values.

```bash
helm template kagent \
  {{< reuse "kagent-docs/snippets/helm-path.md" >}}/{{< reuse "kagent-docs/snippets/helm-kagent.md" >}} \
  --version {{< reuse "kagent-docs/versions/kagent.md" >}} \
  --namespace kagent \
  --values kagent.yaml \
  --show-only templates/controller-configmap.yaml \
  | yq '.data."controller.yaml"' > controller.yaml
```

Then run `kagent config validate` against the rendered document.

```bash
kagent config validate --component controller --config controller.yaml
```

An invalid field stops the controller from starting. After you apply a change, check the controller's logs to confirm that the controller started.

```bash
kubectl logs -n kagent deployment/kagent-controller
```

{{% version exclude-if="1.0.x" %}}
### Service IP families {#service-ip-families}

When cluster networking requires IPv6 or dual-stack addresses, set the IP-family Helm values for the UI Service, the controller API Service, and the controller metrics Service. Each Service has its own values. The following example makes all three Services dual-stack.

```yaml
ipv6:
  enabled: true
ui:
  service:
    ipFamilyPolicy: PreferDualStack
    ipFamilies: [IPv4, IPv6]
controller:
  service:
    ipFamilyPolicy: PreferDualStack
    ipFamilies: [IPv4, IPv6]
  metrics:
    enabled: true
    service:
      ipFamilyPolicy: PreferDualStack
      ipFamilies: [IPv4, IPv6]
```

{{< reuse "kagent-docs/snippets/review-table.md" >}}

| Setting | Description |
| ------- | ----------- |
| `ipv6.enabled` | Adds an IPv6 listener to the nginx server of the UI. When the UI Service includes IPv6, set this field to `true`. The default is `false`. |
| `ui.service.ipFamilyPolicy`, `controller.service.ipFamilyPolicy`, and `controller.metrics.service.ipFamilyPolicy` | The Kubernetes Service IP-family policy. Accepted values are `SingleStack`, `PreferDualStack`, and `RequireDualStack`. If you omit this field, Kubernetes uses the cluster default. |
| `ui.service.ipFamilies`, `controller.service.ipFamilies`, and `controller.metrics.service.ipFamilies` | The ordered Service IP families. For a single-stack Service, use `[IPv4]` or `[IPv6]`. For a dual-stack Service, use `[IPv4, IPv6]` or `[IPv6, IPv4]`. The first family is the primary family. If you omit this field, Kubernetes chooses the families. |
| `controller.metrics.enabled` | The chart creates the metrics Service only when this field is `true` and the port in `config.metrics.bindAddress` is not `0`. Otherwise, the `controller.metrics.service` settings have no effect. The default is `false`. |

These values change only the Service address families. The cluster must support the requested families. The controller metrics listener still binds the address in `config.metrics.bindAddress`. Kubernetes does not allow a change to the primary family of an existing Service. To add a secondary family to an existing Service, keep the current primary family first in `ipFamilies`. To move an IPv4-primary Service to IPv6-only, you must re-create the Service.
{{% /version %}}

### Agent Substrate actor ingress {#agent-substrate-actor-ingress}

The kagent controller sends A2A calls and Sandbox guest calls through the Agent Substrate router. `kagent install` sets the router values on both charts, and an [exported installation]({{< link path="operations/run-and-maintain/export-to-helm" >}}) carries them. When you write the Helm values yourself, set both charts as follows.

1. In the kagent chart values, mount the controller's client certificate. The chart's default `config.substrate.routerUrl` already uses the router's HTTPS endpoint, and the controller presents this certificate on that endpoint.
   ```yaml
   controller:
     substrateClientCertificate:
       enabled: true
   ```

2. In the Agent Substrate chart values, admit the controller's SPIFFE identity. The identity is built from the trust domain, the kagent namespace, and the `kagent-controller` ServiceAccount. An empty list denies every call from the controller.
   ```yaml
   atenetRouter:
     ingressAllowedSPIFFEIDs:
       - spiffe://cluster.local/ns/kagent/sa/kagent-controller
   ```

{{% version exclude-if="1.0.x" %}}
### Encrypt runtime calls to the controller {#encrypt-runtime-calls}

By default, agent runtimes call the controller API on the plaintext port, `8083`. To encrypt the connection to the controller and verify the controller's identity, move the runtimes to the Transport Layer Security (TLS) port. The TLS port is set by `controller.tls.port` and defaults to `8444`. The controller serves both ports, so runtimes on the plaintext port keep working during the move. The TLS port must differ from the plaintext port and the metrics port. When `controller.service.type` is set to `LoadBalancer`, the Service exposes both ports.

The TLS port presents a rotating ServiceDNS certificate that the Agent Substrate Pod Certificate controller issues. The certificate covers only the `<fullname>-controller.<namespace>.svc` name, without the cluster domain. The Agent Substrate chart installs the Pod Certificate controller and its ServiceDNS signer. Without them, the kagent controller pod waits for its certificate volume and does not start.

A runtime reaches the TLS port through the Agent Substrate egress gateway. The gateway verifies the controller's certificate only when the controller's host matches the `atenetEgress.serviceDNSHostname` value in the Agent Substrate chart. That value defaults to `*.kagent.svc`, and `kagent install` sets it to match the install namespace.

To move agent runtimes to the TLS port, complete the following steps.

1. When kagent runs in a namespace other than `kagent` and you installed with Helm, upgrade the Agent Substrate release with the hostname pattern for that namespace.
   ```bash
   helm upgrade substrate \
     {{< reuse "kagent-docs/snippets/helm-substrate.md" >}} \
     --version {{< reuse "kagent-docs/versions/agent-substrate-chart.md" >}} \
     --namespace ate-system \
     --reuse-values \
     --set atenetEgress.serviceDNSHostname="*.<namespace>.svc"
   ```

2. Upgrade the kagent release to point the runtimes at the TLS port. The following command is for a release named `kagent` in the `kagent` namespace. For another release, use the URL `https://<fullname>-controller.<namespace>.svc:8444`, where `<fullname>` is the full name of the release. Leave out the cluster domain.
   ```bash
   helm upgrade kagent \
     {{< reuse "kagent-docs/snippets/helm-path.md" >}}/{{< reuse "kagent-docs/snippets/helm-kagent.md" >}} \
     --version {{< reuse "kagent-docs/versions/kagent.md" >}} \
     --namespace kagent \
     --reuse-values \
     --set config.runtimeDefaults.controlPlaneUrl=https://kagent-controller.kagent.svc:8444
   ```

3. Check that each Agent's new revision is ready by verifying that the `LATEST` column matches the `DESIRED` column. The URL change produces a new revision for every Agent. A Session that starts before the new revision is ready gets the previous revision, with the plaintext URL.
   ```bash
   kubectl get agents -A -o custom-columns=NAMESPACE:.metadata.namespace,NAME:.metadata.name,DESIRED:.status.desiredRevision,LATEST:.status.latestSuccessfulRevision
   ```

4. Upgrade each existing Session to move it to the new URL. Until you upgrade it, a Session keeps the plaintext URL of its pinned revision. For more information, see [Upgrade a Session to a newer revision](#upgrade-a-session).
   ```bash
   kagent agent session upgrade <session-id>
   ```

To move the runtimes back to the plaintext port, set `config.runtimeDefaults.controlPlaneUrl` to its previous value. The controller serves both ports throughout. New Sessions get the plaintext URL, and existing Sessions keep the TLS URL until you upgrade them.
{{% /version %}}

### Runtime defaults

The only section of settings that the controller does not apply to itself is `config.runtimeDefaults`. The controller compiles those settings into each agent runtime that it starts. For a setting to apply to both the controller and the agents, such as the log level, the telemetry endpoints, or the content capture decision, configure that setting in both `config` and `config.runtimeDefaults`.

Each `config.runtimeDefaults` setting is the installation's default. A Harness can replace most of these settings for the agents that run on it by naming the equivalent variable in its `spec.env` field. Some names are reserved, such as the certificate trust variables that let a runtime reach the egress gateway. For the reserved names and the per-harness differences, see [Environment variables on an Actor]({{< link path="features/agents/agent-harness#environment-variables-on-an-actor" >}}).

{{% version exclude-if="1.0.x" %}}
To change how long a Session runtime stays awake after it wakes without receiving work, set `config.runtimeDefaults.idleTimeout`. The default is `300s`. A nonzero value must be at least `1s`, and `0s` turns off idle suspension after a wakeup. Existing Sessions keep the value of their pinned revision.

To change how long a Session runtime has to finish its in-flight turn after `SIGTERM`, set `config.runtimeDefaults.drainTimeout`, as described in [Graceful pod deletion](#graceful-pod-deletion).

A Harness cannot replace either timeout. The controller rejects a Harness that sets either timeout in its `spec.env` field.
{{% /version %}}

## Choose a database

kagent stores {{< gloss "Session" >}}Sessions{{< /gloss >}} and compiled {{< gloss "Revision" >}}revisions{{< /gloss >}} in PostgreSQL. The kagent chart does not deploy a database of its own. kagent connects to the database with two logins, and reads the connection string for each login from a Kubernetes Secret.

* The **owner** login creates the schema and applies migrations at startup. `database.postgres.ownerConnectionStringSecretRef` references the Secret and key that hold its connection string.
* The **read/write** login serves every runtime query. It can read and write rows, but it cannot change the schema. `database.postgres.readWriteConnectionStringSecretRef` references the Secret and key that hold its connection string.

```yaml
database:
  postgres:
    ownerConnectionStringSecretRef:
      name: kagent-postgres-owner
      key: ownerConnectionString
    readWriteConnectionStringSecretRef:
      name: kagent-postgres-readwrite
      key: readWriteConnectionString
```

`kagent install` creates a development database in the cluster, so an installation does not need an external database to start. Run your own PostgreSQL instance for production, so that the data outlives the cluster that kagent runs on.

### The development database

`kagent install` creates a development database unless you pass `--skip-database-setup`. It deploys a single-replica `kagent-postgresql` Deployment backed by a 500Mi PersistentVolumeClaim, creates the roles that kagent and Agent Substrate connect as, and writes the connection Secrets for both: `kagent-postgres-owner` and `kagent-postgres-readwrite` in the kagent namespace, and `substrate-postgres-owner` and `substrate-postgres-readwrite` in `ate-system`.

Connections to this database do not use a password. `kagent install` sets `database.postgres.clientCertificate.enabled` to `true`, so each client authenticates with a Pod Certificate that is projected into its pod under `/run/postgres.podcert.ate.dev`. The connection string points its `sslcert` and `sslkey` parameters at those files.

> [!IMPORTANT]
> Losing the development database's volume loses every Session and every compiled revision, so move a production installation to a PostgreSQL instance that you manage.

### Use an external PostgreSQL instance

For production, run PostgreSQL outside the cluster's lifecycle so that a kagent uninstall cannot delete the data. kagent requires a new, empty database, and the roles and the schema must exist before the controller starts. kagent ships a `psql` script that creates them.

Agent Substrate connects to the same database with its own owner and read/write logins. The Agent Substrate setup script creates these logins. The Agent Substrate chart reads the connection strings for those logins from the Secrets that its `postgres.ownerConnectionStringSecretRef` and `postgres.readWriteConnectionStringSecretRef` values reference. For a procedure that prepares the database for both, see [Install kagent 1.0]({{< link path="operations/run-and-maintain/upgrade-from-0x#install" >}}).

1. Download the setup script for your kagent version.

   ```bash
   curl -sSLo setup.sql https://raw.githubusercontent.com/kagent-dev/kagent/refs/tags/v{{< reuse "kagent-docs/versions/kagent.md" >}}/go/core/pkg/postgressetup/setup.sql
   ```

2. Run the script as a database administrator, with `psql` version 15 or later. The script reads the passwords from environment variables. Earlier `psql` versions cannot read environment variables. The script creates a `NOLOGIN` owner role that owns the schema, a `NOLOGIN` read/write role, a login user for each role, and the schema. It also revokes `CREATE` on the `public` schema from `PUBLIC`. Every variable is required. The script must run in one transaction.

   ```bash
   export KAGENT_OWNER_PASSWORD=<owner-password> KAGENT_READWRITE_PASSWORD=<readwrite-password>
   psql "$ADMIN_CONNECTION_STRING" --no-psqlrc --set=ON_ERROR_STOP=1 --single-transaction \
     --set=kagent_schema=kagent \
     --set=kagent_owner_role=kagent_owner \
     --set=kagent_owner_user=kagent_owner_user \
     --set=kagent_readwrite_role=kagent_readwrite \
     --set=kagent_readwrite_user=kagent_readwrite_user \
     --command='\getenv kagent_owner_password KAGENT_OWNER_PASSWORD' \
     --command='\getenv kagent_readwrite_password KAGENT_READWRITE_PASSWORD' \
     --file=setup.sql
   ```

   The script is safe to run again. Each run sets each login's password to the value of its variable, and an empty value removes the password. To keep the existing passwords, pass them again on every run. The passwords reach the server as statement text. A server that logs every statement therefore records them. To keep a plain password out of the server log, pass a SCRAM-SHA-256 verifier. PostgreSQL stores the verifier as given.

3. Create a Secret for each login. Leave role settings out of the connection strings, because kagent assumes each role after it connects. These names do not collide with the `kagent-postgres-owner` and `kagent-postgres-readwrite` Secrets that `kagent install` creates for the development database.

   ```bash
   kubectl create secret generic my-postgres-owner \
     --namespace kagent \
     --from-literal=ownerConnectionString="postgresql://kagent_owner_user:<owner-password>@postgres.example.com:5432/kagent?sslmode=verify-full"
   kubectl create secret generic my-postgres-readwrite \
     --namespace kagent \
     --from-literal=readWriteConnectionString="postgresql://kagent_readwrite_user:<readwrite-password>@postgres.example.com:5432/kagent?sslmode=verify-full"
   ```

4. In your Helm values file, configure the chart to reference your Secrets and roles.

   {{% version include-if="1.0.x" %}}
   ```yaml
   database:
     postgres:
       ownerConnectionStringSecretRef:
         name: my-postgres-owner
         key: ownerConnectionString
       readWriteConnectionStringSecretRef:
         name: my-postgres-readwrite
         key: readWriteConnectionString
       clientCertificate:
         enabled: false
   config:
     database:
       owner:
         role: kagent_owner
       readWrite:
         role: kagent_readwrite
       schema: kagent
       vectorEnabled: true
       skipMigrations: false
       pool:
         maxConns: 20
         minConns: 2
   controller:
     replicas: 3
   ```
   {{% /version %}}
   {{% version exclude-if="1.0.x" %}}
   ```yaml
   database:
     postgres:
       ownerConnectionStringSecretRef:
         name: my-postgres-owner
         key: ownerConnectionString
       readWriteConnectionStringSecretRef:
         name: my-postgres-readwrite
         key: readWriteConnectionString
       clientCertificate:
         enabled: false
   config:
     database:
       owner:
         role: kagent_owner
       readWrite:
         role: kagent_readwrite
       schema: kagent
       vectorEnabled: true
       skipMigrations: false
       pool:
         maxConns: 20
         minConns: 2
         connectRetryTimeout: 90s
   controller:
     replicas: 3
   ```
   {{% /version %}}

   `database.postgres` configures the Kubernetes packaging, including the Secret references and the client certificate. `config.database` sets what the controller reads from its configuration file. For more information about these settings, see [Controller configuration](#controller-configuration).

   | Setting | Description |
   | ------- | ----------- |
   | `database.postgres.ownerConnectionStringSecretRef` | The Secret and key that hold the owner login's connection string. When `config.database.skipMigrations` is set to `true`, the controller does not read this Secret. |
   | `database.postgres.readWriteConnectionStringSecretRef` | The Secret and key that hold the read/write login's connection string. Required. The controller reads both Secrets only at startup. After a Secret changes, restart the controller. |
   | `database.postgres.clientCertificate` | Set `enabled` to `true` only for a database that authenticates clients with Pod Certificates, such as the one that `kagent install` creates. Both connection strings must then point their `sslcert` and `sslkey` parameters at the files under `/run/postgres.podcert.ate.dev`. An external instance that authenticates with a password, such as the one in this procedure, leaves `enabled` at `false`. |
   | `config.database.owner.role` and `config.database.readWrite.role` | The roles that the two logins assume after they connect. Match the role names that you passed to the setup script. Give each installation that shares one database distinct roles. |
   | `config.database.schema` | The schema that holds kagent's tables. Match the `kagent_schema` value that you passed to the setup script. `config.database.vectorSchema` names the schema that holds the shared `pgvector` extension, and both kagent roles need `USAGE` on it. |
   | `config.database.vectorEnabled` | Set to `true` only when the instance has the `pgvector` extension installed in `config.database.vectorSchema`. The setting enables the vector migration, and features that depend on it, such as [long-term memory]({{< link path="features/agents/agent-memory" >}}), fail without the extension. The development database does not include `pgvector`. |{{% version include-if="1.0.x" %}}
   | `config.database.pool` | Connection pool sizing, through `maxConns`, `minConns`, `maxConnIdleTime`, and `maxConnLifetime`. The two durations take protobuf seconds notation, as in `1800s`. If you omit `minConns` or set it to `0`, the pool keeps no minimum number of connections open. Each of `maxConns`, `maxConnIdleTime`, and `maxConnLifetime` that you omit keeps its pgx library default. |{{% /version %}}{{% version exclude-if="1.0.x" %}}
   | `config.database.pool` | Connection pool sizing and failed-login retry behavior, through `maxConns`, `minConns`, `maxConnIdleTime`, `maxConnLifetime`, and `connectRetryTimeout`. The three durations take protobuf seconds notation, as in `90s` or `1800s`. If you omit `minConns` or set it to `0`, the pool keeps no minimum number of connections open. Each of `maxConns`, `maxConnIdleTime`, and `maxConnLifetime` that you omit keeps its pgx library default. </br></br>`config.database.pool.connectRetryTimeout` sets the retry window for a failed PostgreSQL login, such as while a serverless database resumes from a pause or a database restarts. The default is `90s`. Set the value to `0s` to make each call try one login. The controller rejects negative values and values greater than `600s`. </br> </br> The retry starts only when the login fails before PostgreSQL runs any SQL statement. The retry does not repeat database work. PostgreSQL logins rejected because of credentials, a missing database, or missing connect permission are not retried. A query that fails after login is not retried. </br></br> The retry window controls when a new login attempt can start. A running login attempt can finish after the retry window. As a result, a call can take up to the retry window plus one login attempt. To shorten a login attempt that waits on an unreachable host, set the PostgreSQL `connect_timeout` connection-string parameter to a number of seconds. Clients with shorter request timeouts, such as the web UI, might still fail the first request. Those clients must retry the request. </br></br>When the retry window ends and the login still fails, the controller API returns the gRPC `Unavailable` code with the message `database unavailable`, and the controller logs the cause. |{{% /version %}}
   | `config.database.skipMigrations` | Set to `true` to stop the controller from running migrations at startup. The controller then verifies through the read/write login that the database is already migrated, and fails if it is not. Apply the migrations from a pipeline before you install or upgrade. The controller then does not need the owner Secret or role. |

   {{% version exclude-if="1.0.x" %}}
   At startup, before migrations or migration verification, the controller waits up to two minutes for PostgreSQL to accept the login. Authentication, schema, and migration errors fail immediately.
   {{% /version %}}

5. Apply the values to the kagent Helm release. The `--reuse-values` flag keeps the values that an existing release was installed with, such as the provider key and the Agent Substrate settings that `kagent install` sets. On a first installation, the flag has no effect.

   ```bash
   helm upgrade --install kagent \
     {{< reuse "kagent-docs/snippets/helm-path.md" >}}/{{< reuse "kagent-docs/snippets/helm-kagent.md" >}} \
     --version {{< reuse "kagent-docs/versions/kagent.md" >}} \
     --namespace kagent \
     --reuse-values \
     --values kagent.yaml
   ```

{{% version exclude-if="1.0.x" %}}
### Save streamed artifact updates incrementally {#incremental-artifact-saves}

To reduce the network and PostgreSQL load of long streamed answers, set `config.sessions.incrementalArtifactSaves` to `true`. By default, an agent runtime saves the whole task with each chunk of a streamed answer, so each save grows as the answer gets longer. When the setting is enabled, the runtime sends only the new chunk, and the controller stores only that update.

```yaml
config:
  sessions:
    incrementalArtifactSaves: true
```

Incremental saves are supported only in kagent 1.1 and later. Upgrade every controller replica before you enable the setting. If you later need to roll kagent back to a version earlier than 1.1, first disable this setting and let any running turns finish. Running Sessions pick up a change to the setting at their next save, without a new revision.
{{% /version %}}

## Run multiple controller replicas

To ensure that a controller failure does not stop reconciliation, increase the number of controller replicas by setting the `controller.replicas` Helm value to a number higher than `1`.

```yaml
controller:
  replicas: 3
```

Leader election keeps the replicas from conflicting. One replica takes a Kubernetes lease and performs reconciliation, garbage collection, and scheduled runs. The other replicas stay ready and take over when the leader's lease expires.

> [!IMPORTANT]
> If an installation runs on the development database, extra controller replicas do not make the installation highly available. That database is a single pod backed by one PersistentVolumeClaim, so losing it stops every replica at once. Run an external PostgreSQL instance before counting controller replicas toward availability.

Configure a [PodDisruptionBudget](https://kubernetes.io/docs/tasks/run-application/configure-pdb/) to ensure that a minimum number of control plane instances are up and running at any given time during voluntary disruptions, such as cluster upgrades or node drains. The controller's budget is off by default. 

The following example keeps two of three controller replicas available. Note that the two budget values are mutually exclusive, and the chart fails the install when both are set. Because `maxUnavailable` defaults to `1`, setting `minAvailable` also requires setting `maxUnavailable` to `null`, as shown in the example.

```yaml
controller:
  replicas: 3
  pdb:
    enabled: true
    minAvailable: 2
    maxUnavailable: null
```

| Value | Description |
| ----- | ----------- |
| `controller.pdb.enabled` | Set to `true` to create the budget. Defaults to `false`. |
| `controller.pdb.maxUnavailable` | The number of pods, or a percentage such as `"50%"`, that can be unavailable. Defaults to `1`. |
| `controller.pdb.minAvailable` | The number of pods, or a percentage, that must stay available. Unset by default. |


## Sign push notification callbacks

Agent2Agent (A2A) push notifications are unsigned by default. A callback carries no `Authorization` header unless you supply an Ed25519 signing key, and the JSON Web Key Set (JWKS) endpoint returns `404`. Push notifications still work without a key, so sign them only where a receiver must verify that a callback came from your installation.

To sign callbacks, generate one unencrypted PKCS#8 Ed25519 key and store it in a Secret in the kagent namespace.

1. Generate the signing key.
   ```bash
   openssl genpkey -algorithm ED25519 -out private-key.pem
   ```

2. Store the key in a Secret. The Secret must hold the key under the `private-key.pem` key.
   ```bash
   kubectl create secret generic kagent-push-signing -n kagent \
     --from-file=private-key.pem
   ```

3. Name the Secret in your {{< reuse "kagent-docs/snippets/name-product.md" >}} Helm values, and apply the values to the kagent release.
   {{% version include-if="1.0.x" %}}
   ```yaml
   controller:
     push:
       signing:
         secretName: kagent-push-signing
   config:
     push:
       issuer: https://kagent.example.com
   ```
   {{% /version %}}
   {{% version exclude-if="1.0.x" %}}
   ```yaml
   controller:
     push:
       signing:
         secretName: kagent-push-signing
   config:
     push:
       issuer: https://kagent.example.com
       signingKeyActivationDelay: 300s
   ```
   {{% /version %}}

   `controller.push.signing` configures the Kubernetes packaging of the key, and `config.push` configures the controller.

   | Setting | Description |
   | ------- | ----------- |
   | `controller.push.signing.secretName` | The Secret that holds `private-key.pem`. Leave it empty to send push notifications without JSON Web Token (JWT) authentication. Helm references a Secret that you create, and neither generates nor rotates signing keys. If you set this field, the chart mounts the key and sets `config.push.signingPrivateKeyFile` to `/etc/kagent/secrets/push-private-key.pem`. |{{% version exclude-if="1.0.x" %}}
   | `controller.push.signing.previousSecretName` | Optional. The Secret that holds the previous `private-key.pem` during a signing-key handoff. If you set this field, the chart mounts the key and sets `config.push.previousSigningPrivateKeyFile` to `/etc/kagent/secrets/push-previous-private-key.pem`. The chart fails to render when this field is set without `controller.push.signing.secretName` or `config.push.signingPrivateKeyFile`. |{{% /version %}}{{% version include-if="1.0.x" %}}
   | `config.push.issuer` | The stable URL that webhook receivers trust as the JWT issuer. If you omit the key, the chart derives the issuer from `ui.externalUrl`, and then from the in-cluster A2A gateway URL. An empty string is rejected, because the controller requires an absolute `http://` or `https://` URL. |{{% /version %}}{{% version exclude-if="1.0.x" %}}
   | `config.push.issuer` | The stable URL that webhook receivers trust as the JWT issuer. If you omit the key, the chart derives the issuer from `ui.externalUrl` when the UI is enabled and `ui.externalUrl` is set. Otherwise, the chart uses `config.gateway.publicUrl`, which defaults to the in-cluster A2A gateway URL. An empty string is rejected, because the controller requires an absolute `http://` or `https://` URL. |{{% /version %}}{{% version exclude-if="1.0.x" %}}
   | `config.push.signingKeyActivationDelay` | How long the controller publishes a replacement public key before it signs callbacks with the replacement key. The default is `300s`, and the maximum is `86400s`. Add enough time for receivers to refresh their JWKS cache. The controller also adds a fixed 30-second buffer before signing with the replacement key. |{{% /version %}}

   ```bash
   helm upgrade kagent \
     {{< reuse "kagent-docs/snippets/helm-path.md" >}}/{{< reuse "kagent-docs/snippets/helm-kagent.md" >}} \
     --version {{< reuse "kagent-docs/versions/kagent.md" >}} \
     --namespace kagent \
     --reuse-values \
     --values kagent.yaml
   ```

When a signing key is configured, each callback attempt carries a newly issued five-minute Ed25519 JWT in an `Authorization: Bearer` header, and the `/.well-known/jwks.json` endpoint publishes the matching public key.

{{% version include-if="1.0.x" %}}
Every controller replica must load the same key. After you rotate the key, restart all controller pods together, because replicas that run on different keys publish different JSON Web Key Sets.
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
Every controller replica must load the same key. The controller reopens the mounted key file every 12 to 18 seconds, so a Secret or Container Storage Interface (CSI) rotation does not need a controller restart. The JWKS endpoint publishes the replacement public key as soon as a replica reloads the key, but the replica keeps signing with the previous key until `config.push.signingKeyActivationDelay` plus the 30-second buffer passes. After activation, the previous public key stays in the JWKS until the five-minute tokens that it signed expire, plus 30 seconds of clock skew.

Without a previous key, a controller restart loses the key history. After the restart, the controller immediately signs with the key that is mounted in the pod, and publishes only that key. To keep the activation delay across restarts, rotate with a previous key, as described in [Rotate the push signing key](#rotate-the-push-signing-key).

### Rotate the push signing key {#rotate-the-push-signing-key}

To rotate the signing key, mount the new key as the current key and the old key as the previous key. This handoff keeps the activation delay across controller restarts. The controller reads the previous key only at startup.

1. Generate a new signing key.
   ```bash
   openssl genpkey -algorithm ED25519 -out next-private-key.pem
   ```

2. Store the key in a new Secret. The Secret must hold the key under the `private-key.pem` key.
   ```bash
   kubectl create secret generic kagent-push-signing-next -n kagent \
     --from-file=private-key.pem=next-private-key.pem
   ```

3. In `kagent.yaml`, name both Secrets.
   ```yaml
   controller:
     push:
       signing:
         secretName: kagent-push-signing-next
         previousSecretName: kagent-push-signing
   config:
     push:
       signingKeyActivationDelay: 300s
   ```

   | Setting | Description |
   | ------- | ----------- |
   | `controller.push.signing.secretName` | The Secret that contains the new key. |
   | `controller.push.signing.previousSecretName` | The Secret that contains the key that is active before the rotation starts. |
   | `config.push.signingKeyActivationDelay` | How long the new public key stays in the JWKS before the controller signs callbacks with the new private key. |

4. Apply the values to the kagent release.
   ```bash
   helm upgrade kagent \
     {{< reuse "kagent-docs/snippets/helm-path.md" >}}/{{< reuse "kagent-docs/snippets/helm-kagent.md" >}} \
     --version {{< reuse "kagent-docs/versions/kagent.md" >}} \
     --namespace kagent \
     --reuse-values \
     --values kagent.yaml
   ```

During the handoff, each controller replica keeps signing with the previous key until its own activation delay finishes. The JWKS endpoint continues to publish keys that any replica still needs to verify outstanding callbacks. After the current key is recorded as active, a restarted controller can start with the current key even if the previous key file is no longer mounted.

For CSI or custom mounts that do not use Helm-managed Secrets, set `config.push.previousSigningPrivateKeyFile` to the old key path before you replace the current file. This field requires `config.push.signingPrivateKeyFile`, and a relative path resolves from the controller configuration file directory. If the previous file is missing before the current key is active, the controller fails to start.
{{% /version %}}

## Tune push notification delivery

Each controller replica delivers A2A push notification callbacks concurrently, so one slow receiver does not delay the callbacks to other receivers. When many receivers respond slowly, raise the concurrency limit or shorten the timeout in your {{< reuse "kagent-docs/snippets/name-product.md" >}} Helm values.

```yaml
config:
  push:
    maxConcurrency: 25
    sendTimeout: 3s
    recoveryInterval: 60s
```

Each value applies per controller replica, so installation-wide delivery capacity grows with the replica count.

| Setting | Default | Description |
| ------- | ------- | ----------- |
| `config.push.maxConcurrency` | `10` | The maximum number of callbacks that one controller replica delivers at the same time. |
| `config.push.sendTimeout` | `5s` | How long each callback attempt waits for the receiver before the attempt fails. Specify seconds, such as `5s`. A Go duration such as `5000ms` is not accepted. |
| `config.push.recoveryInterval` | `60s` | How often each replica scans for callbacks that it missed and cleans up callback registrations that are no longer bound to a task. Specify seconds, such as `60s`. |

{{% version exclude-if="1.0.x" %}}
## Customize the controller startup probe {#customize-controller-startup-probe}

The controller answers its startup probe only after the PostgreSQL connection check and the migrations finish. The default window depends on the chart that you install. For the default thresholds, see `controller.startupProbe` in the [Helm reference]({{< link path="reference/helm" >}}). When migrations need more time, set `controller.startupProbe`. An override replaces the default probe entirely, so include the `httpGet` handler.
{{% /version %}}

## Disable the UI {#disable-the-ui}

{{% version include-if="1.0.x" %}}The `ui.enabled` value is available in kagent 1.0.2 and later. {{% /version %}}When an installation uses only the controller API, the CLI, and the Model Context Protocol (MCP) and A2A endpoints, set `ui.enabled` to `false`. The chart then omits every UI resource, including the PodDisruptionBudget, HTTPRoute, and OpenShift Route that `ui.pdb.enabled`, `ui.httpRoute.enabled`, and `ui.route.enabled` would create.

```yaml
ui:
  enabled: false
```

The chart fails to render when `oauth2-proxy.enabled` is `true` and the UI is disabled, because oauth2-proxy fronts the UI Service. The `kagent dashboard` command also requires the UI Service. Without the UI, use the [kagent CLI]({{< link path="reference/cli" >}}) or [call agents over A2A]({{< link path="tutorials/connect-agents/a2a-agents" >}}).

## UI ServiceAccount token {#ui-serviceaccount-token}

The UI Deployment runs as the `<fullname>-ui` ServiceAccount, where `<fullname>` is the full name of the release. The chart sets `automountServiceAccountToken: false` on the UI pod template, so the static UI and API proxy receive no Kubernetes API token. No Helm value re-enables token automounting.

{{% version exclude-if="1.1.x,1.0.x" %}}
## Increase UI request header buffers {#increase-ui-request-header-buffers}

When the UI signs users in through OpenID Connect (OIDC), the browser can send a `Cookie` header that is larger than one nginx header buffer, even when the session is split across several cookies. The UI server then returns `400 Request Header Or Cookie Too Large`. To allow a larger header, set `ui.nginx.largeClientHeaderBuffers` to an nginx buffer count and size.

```yaml
ui:
  nginx:
    largeClientHeaderBuffers: "4 16k"
```

When the value is empty, nginx uses its default of `4 8k`. The chart fails to render when the value is not a count and size, such as `16k` alone.
{{% /version %}}

## Customize UI probes {#customize-ui-probes}

The UI image runs on a distroless base that has no shell and no `curl`, so an `exec` probe cannot run in the UI container. When you override `ui.startupProbe` or `ui.readinessProbe`, use an `httpGet` or `tcpSocket` probe. An override replaces the chart's default probe entirely. The defaults call `/health` on the `http` port.

```yaml
ui:
  startupProbe:
    httpGet:
      path: /health
      port: http
    initialDelaySeconds: 1
    periodSeconds: 5
    failureThreshold: 20
  readinessProbe:
    httpGet:
      path: /health
      port: http
    periodSeconds: 30
```

## Deploy extra resources with the release {#extra-objects}

The chart can create resources of your own as part of the kagent release. Helm then installs, upgrades, and removes them together with kagent, so you do not maintain a separate chart for them. List each manifest under `extraObjects`. Typical uses are an ExternalSecret that fills the model provider Secret, an HTTPRoute, or a NetworkPolicy.

Helm renders every entry with `tpl`, so a value can reference the release, such as `{{ include "kagent.fullname" . }}` or `{{ .Release.Namespace }}`. An entry can be a map or a multi-line string.

The following example creates the `kagent-openai` Secret from an external secret store. Install the External Secrets Operator first, because the install fails when the cluster does not have the custom resource definition for a kind that you list.

```yaml
extraObjects:
  - apiVersion: external-secrets.io/v1
    kind: ExternalSecret
    metadata:
      name: '{{ include "kagent.fullname" . }}-openai'
      namespace: '{{ .Release.Namespace }}'
    spec:
      secretStoreRef:
        name: aws-secretsmanager
        kind: ClusterSecretStore
      target:
        name: kagent-openai
      data:
        - secretKey: OPENAI_API_KEY
          remoteRef:
            key: prod/kagent/openai
            property: api_key
```

## Node operations

A {{< gloss "Worker" >}}Worker{{< /gloss >}} is an ordinary Kubernetes pod, so every node event reaches the {{< gloss "Actor" >}}Actors{{< /gloss >}} that this Worker hosts. What the event costs depends on what each Actor was doing when the node went away.

* A suspended Actor costs nothing. Its state is already written to snapshot storage, and it occupies no Worker while it waits, so the next message resumes it onto whichever Worker in the pool has availability.
* An Actor that is still running a turn is lost. The Session's in-flight execution state lives in the Actor's sandbox memory on the Worker, and Agent Substrate writes nothing new to snapshot storage until this Actor suspends.

{{% version include-if="1.0.x" %}}
A lost Actor moves to `ACTOR_STATE_CRASHED`, and Agent Substrate refuses the `resume` and `suspend` operation on an Actor in this state. kagent does not recover the Actor on its own, so the {{< gloss "Session" >}}Session{{< /gloss >}} stays crashed until a client asks for recovery.
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
A lost Actor moves to `ACTOR_STATE_CRASHED`, and Agent Substrate refuses the `resume` and `suspend` operation on an Actor in this state. By default, the {{< gloss "Session" >}}Session{{< /gloss >}} stays crashed until a client asks for recovery. To recover without a separate call, see [Recover crashed Sessions automatically](#recover-crashed-sessions-automatically).
{{% /version %}}

{{% version include-if="1.0.x" %}}
A client with update access to the Session can recover a crashed agent by calling `RevertSession` on the `SessionService` gRPC API. The call restores the Actor to its last durable snapshot and marks the turn that was running as failed. If the Actor is missing or was replaced, the call fails with `FAILED_PRECONDITION`, and starting a new Session is the only option. Neither the `kagent` CLI nor the UI offers a way to revert a Session.
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
A client with update access to the Session can recover a crashed agent by calling `RevertSession` on the `SessionService` gRPC API. The call restores the Actor to its last durable snapshot and marks the turn that was running as failed. The UI offers a **Recover** action when a recovery is pending, when a send is refused for an open turn, or after a send retry window runs out. If the Actor is missing or was replaced, the Session is recorded as `FAILED` with operation `NONE` and failure reason `RuntimeLost`. Start a new Session, or fork one from a checkpoint.
{{% /version %}}

Many Actors on a node are suspended at any moment, so losing the node crashes only the ones that are mid-turn. Those Actors lose everything since their last snapshot, and a node pool that runs Workers therefore needs stricter rules than the rest of the cluster. A Worker pod that Kubernetes deletes gives its Actors time to suspend. Node auto-upgrade, a spot reclaim, and a pool scale-down do not.
{{% version exclude-if="1.0.x" %}}
### Place chart workloads on nodes {#place-chart-workloads-on-nodes}

To run kagent system components on reserved node pools, set a node selector on each component. If a node pool has a taint, also set a toleration for the taint. Agent Substrate creates the Worker pods of the default WorkerPool. Set the placement of these pods in the WorkerPool template. The Agent Substrate chart creates the pods in the `ate-system` namespace. Set the placement of these pods in the values of that chart.

For a Helm installation, apply the following values with `helm upgrade`. For a CLI installation, set the values in the `install.kagent.values` field of the [CLI configuration file]({{< link path="setup/installation#cli-helm-values" >}}).

```yaml
controller:
  nodeSelector:
    pool: system
  tolerations:
    - key: pool
      value: system
      effect: NoSchedule
ui:
  nodeSelector:
    pool: system
  tolerations:
    - key: pool
      value: system
      effect: NoSchedule
kagent-tools:
  nodeSelector:
    pool: system
  tolerations:
    - key: pool
      value: system
      effect: NoSchedule
oauth2-proxy:
  nodeSelector:
    pool: system
  tolerations:
    - key: pool
      value: system
      effect: NoSchedule
substrateWorkerPool:
  template:
    nodeSelector:
      pool: agents
    tolerations:
      - key: pool
        value: agents
        effect: NoSchedule
```

{{< reuse "kagent-docs/snippets/review-table.md" >}} Each pair of fields sets the nodes and tolerations for one component.

| Field | Component |
| ----- | --------- |
| `controller.nodeSelector` and `controller.tolerations` | The kagent controller. |
| `ui.nodeSelector` and `ui.tolerations` | The UI. |
| `kagent-tools.nodeSelector` and `kagent-tools.tolerations` | The built-in tool server. |
| `oauth2-proxy.nodeSelector` and `oauth2-proxy.tolerations` | The OAuth2 proxy, when the proxy is enabled. |
| `substrateWorkerPool.template.nodeSelector` and `substrateWorkerPool.template.tolerations` | The Workers of the default WorkerPool that the chart creates. For `priorityClassName`, `nodeAffinity`, and the other Worker settings, see [Tune Agent Substrate]({{< link path="operations/run-and-maintain/tune-agent-substrate#set-resource-requests-on-workers" >}}). |
{{% /version %}}

{{% version exclude-if="1.0.x" %}}

### Recover crashed Sessions automatically {#recover-crashed-sessions-automatically}

By default, kagent recovers a crashed Session only when a client calls `RevertSession` or someone selects **Recover** in the UI. [Deleting the Session](#delete-a-session) also settles the crashed turn, and the deletion does not need to be forced. A send that the runtime accepted but did not answer fails with an internal error. The reason `KAGENT_RUNTIME_CRASHED` means that the turn does not finish. The reason `KAGENT_RUNTIME_UNAVAILABLE` means that the crash is not confirmed, and the turn might still finish. In either case, do not resend the message. Read the task or wait for its push notification.

With automatic recovery turned on, the client does not need to send a separate request to recover the crashed session. Instead, the client sends the next message as usual, and kagent recovers the Session as part of handling that message. The sender still needs update access to the Session, because the recovery restores the Session to its last snapshot and fails the interrupted turn. 

Automatic recovery is started in the following cases: 
* The send reaches a crashed runtime.
* The send is refused because a crashed turn is still open.
* The send is blocked by a suspension that lost its Worker.

A send that starts a recovery waits at most 10 seconds. If the recovery is still running, the send returns `KAGENT_SEND_NOT_ACCEPTED` with `state: RECOVERING` and `retryAfterMs: 1000`. Wait for the 1000ms to pass. Then, retry the send with the same message ID to continue the recovery. A send that arrives while a recovery is already running waits for that recovery.

Automatic recovery also runs in the background. At each `config.sessions.automaticRecoveryInterval`, the controller recovers each Session with an Actor in the `CRASHED` state. The recovery fails the turn and sends its push notification without waiting for a client.

To enable automatic session recovery, set the `config.sessions.automaticRecovery` field in your {{< reuse "kagent-docs/snippets/name-product.md" >}} Helm values.

```yaml
config:
  sessions:
    automaticRecovery: true
```

| Setting | Description |
| ------- | ----------- |
| `config.sessions.automaticRecovery` | Set to `true` to let a send start a recovery, and to recover crashed Sessions in the background. The default is `false`. |
| `config.sessions.automaticRecoveryInterval` | How often the background check runs. The default is `60s`. The controller rejects `0s`. |
{{% /version %}}

### Graceful pod deletion

Deleting a Worker pod is safe. Kubernetes forwards `SIGTERM` into the Actor's containers, the Worker drains for up to 30 minutes inside a pod termination grace period of 3600 seconds, and an Actor that suspends inside this window keeps its state and stays resumable. Rolling a `workerImage` change through a pool therefore finishes any in-flight turns rather than cutting them off.

{{% version exclude-if="1.0.x" %}}
When a Session runtime receives `SIGTERM`, the runtime finishes its in-flight turn. Until the runtime suspends, a new send to that Session fails with `KAGENT_SEND_NOT_ACCEPTED`. kagent never accepted the message, so the client can safely retry it. If the turn outlasts `config.runtimeDefaults.drainTimeout`, the runtime cancels the turn. The turn ends as `FAILED`, with text that asks the user to resend. The `drainTimeout` value must be between `1s` and `1500s`, so that the turn ends before the 30-minute Worker drain does. The default is `1200s`.
{{% /version %}}

### Node auto-upgrade

A reclaimed node is not a graceful deletion, and node auto-upgrade is the most likely way to hit one. Google Kubernetes Engine (GKE) enables auto-upgrade by default and runs it on Google's maintenance schedule. Turn node auto-upgrade off on every node pool that runs Workers.

```bash
gcloud container node-pools update "${NODE_POOL}" \
  --cluster "${CLUSTER_NAME}" --location "${CLUSTER_LOCATION}" \
  --no-enable-autoupgrade
```

### Spot and preemptible nodes

A provider reclaims spot and preemptible nodes on its own schedule, and each reclaim crashes every Actor that was awake on the node. A pool on reclaimable capacity therefore trades a lower bill for turns that fail without warning. Use these nodes only where a lost turn is acceptable for the agents on the pool.

### WorkerPool scale-down

When you scale a serving WorkerPool down, it removes pods without suspending the Actors on them. The scale-down strands Sessions in the same way that a reclaimed node does. For pool sizing and the rest of the Substrate runtime settings, see [Tune Agent Substrate]({{< link path="operations/run-and-maintain/tune-agent-substrate" >}}).

## Expire idle Sessions

Every {{< gloss "Session" >}}Session{{< /gloss >}} holds database records and pins a runtime revision for as long as it exists, including a Session that is never opened again. The kagent controller deletes idle Sessions on a timer. Deleting idle Sessions bounds the records that a kagent installation stores as well as the revisions that it holds open.

A leader-only worker sweeps Sessions once a minute and deletes every Session that has been idle past the limit, by using the same deletion workflow that a client delete uses. To change the sweep interval, set `config.sessions.expirationInterval`.

To choose how long a Session can be idle before the worker deletes it, set `config.sessions.idleTtl` in your {{< reuse "kagent-docs/snippets/name-product.md" >}} Helm values. The value is a duration in seconds with an `s` suffix, and it defaults to `604800s`, or seven days. Setting it to `0s` turns the worker off, retries included, and a negative value is rejected.

```yaml
config:
  sessions:
    idleTtl: 2592000s
```

This value governs every Session in the installation. kagent does not provide a per-agent override, and it does not cap the value.

Idle time runs from whichever is later: the Session's creation, or its most recently stored A2A event. Reads, renames, lifecycle calls, and retried writes do not reset it. A Session that is only ever listed still expires.

A fork is the case where the creation time decides. A fork replays its source Session's events and keeps their original timestamps, so its most recently stored event is older than the fork itself. Idle time therefore runs from the fork's own creation. The fork gets a full interval rather than an almost expired one.

Expiry never deletes active work. A Session with a submitted or running task survives past the interval. A pending lifecycle operation or a checkpoint being captured also holds a Session open. A turn that waits at `INPUT_REQUIRED` or `AUTH_REQUIRED` does not hold the Session open. When the request for input or sign-in is not answered within the interval, the Session expires like an idle one. Expiry does not resume the agent or end the waiting task with a timeout.

> [!IMPORTANT]
> **Expiry deletes the Session, not its history.** Deleting an idle Session removes the Session, its shares, its runtime row, and its creation receipt. The A2A context, its tasks, its event history, and any explicit {{< gloss "Checkpoint" >}}checkpoints{{< /gloss >}} stay in PostgreSQL, and a retained checkpoint outlives the Session it was taken on. kagent has no setting that bounds this retained history, so size a database for a long-running installation with the audit history planned separately.

After expiry, `GetSession` returns `NOT_FOUND` for the Session. An A2A message that continues the expired Session by its `contextId` or `taskId` fails with `TaskNotFound` (JSON-RPC code `-32001`, or gRPC `NOT_FOUND`). To start a new conversation, send a new message without a `contextId` or a `taskId`.

<!-- REVIEW: the creation request ID behaviour belongs with the Session API rather than on an operations page, so it is parked here until a Sessions reference page exists. The behaviour: an expired Session releases its creation request ID, unlike an explicit client deletion, which keeps a tombstone, so the same caller can reuse that request ID to start a fresh Session. -->

A Session share carries its own lifetime, separate from the Session's idle limit. A client sets `CreateSessionShareRequest.ttl` when it creates a share, and `config.sessions.shareMaxTtl` caps what a client may ask for. A positive cap rejects any request that exceeds it, and supplies the lifetime for a request that omits `ttl`. The default `0s` leaves a share unbounded unless the client sets `ttl`, and a negative value is rejected at startup.

```yaml
config:
  sessions:
    shareMaxTtl: 86400s
```

To watch the sweep, scrape `kagent_session_expired_total`. The metric counts the Sessions that the sweep removed. Each removal also logs `expired idle session` at debug level with the Session's ID and how long it had been idle.

## Delete a Session {#delete-a-session}

A client can delete a Session at any time, and kagent runs the same deletion workflow that idle expiry uses. By default, kagent refuses to delete a Session that has work in progress, so that a delete does not cut off a turn by accident. To end the work and delete the Session anyway, force the deletion.

1. Delete the Session. An idle Session is deleted, and the command prints the Session with the state `DELETED`.
   ```bash
   kagent agent session delete <session-id>
   ```
   Example output:
   ```console
   +--------------------------------------+----------------------------+---------+----------------------+
   | ID                                   | AGENT                      | STATE   | CREATED              |
   +--------------------------------------+----------------------------+---------+----------------------+
   | 01a1f56d-9848-7613-9aae-650ceda490e9 | kagent/docs-test-del-agent | DELETED | 2026-11-19T20:09:22Z |
   +--------------------------------------+----------------------------+---------+----------------------+
   ```

2. If the command fails with a conflict, wait for the work to finish, and run the command again. The conflict means that the Session has a submitted or running turn, a checkpoint being created, or another lifecycle operation in progress. The Session stays `READY`.
   ```console
   Error: delete Session: work is active or pending; stop active turns or use --force, and retry any pending lifecycle operation: rpc error: code = Aborted desc = begin Session operation: session has an active task or checkpoint: resource conflict
   ```

3. To end the work, add the `--force` flag. Forcing stops the active turns, and kagent records each submitted or running task as canceled with the message `Session deleted while the turn was active.` Completed tasks and tasks that wait at `INPUT_REQUIRED` or `AUTH_REQUIRED` keep their state. kagent deletes the Actor without suspending it first and without taking a final snapshot, and it can delete an Actor that is `RESUMING`.
   ```bash
   kagent agent session delete <session-id> --force
   ```
   Forcing does not interrupt a checkpoint that kagent is creating or an idle suspension that a worker already claimed. In those cases the request fails with the same conflict, so run it again after that work finishes. An API caller sets `force` to `true` in the `DeleteSessionRequest`, next to `sessionId`.

4. Confirm that the Session is gone. After a deletion, the Session no longer exists, so a request for it fails with `NotFound`.
   ```bash
   kagent agent session get <session-id>
   ```
   Example output:
   ```console
   Error: get Session: rpc error: code = NotFound desc = Session not found
   ```
   When a turn was active, the command in step 3 can print `rpc error: code = Unavailable desc = error reading from server: EOF` even though the deletion succeeded. Use this step to learn the result in that case.

{{% version exclude-if="1.0.x" %}}
<!-- REVIEW: with an active turn, `kagent agent session delete --force` printed `Unavailable ... error reading from server: EOF` in 3 of 3 runs on a 1.0.1 cluster, yet the Session was deleted (a following get returned NotFound). Idle Sessions print the DELETED table. Confirm with the kagent engineers whether the error is expected, and remove the last paragraph of step 4 if they fix it. -->

{{% /version %}}
## Configuration changes and running agents {#how-configuration-changes-reach-agents}

kagent watches the Secrets and ConfigMaps that a {{< gloss "Harness" >}}Harness{{< /gloss >}} and {{< gloss "AgentTemplate" >}}AgentTemplate{{< /gloss >}} reference, such as the API keys and TLS certificates in a {{< gloss "ModelConfig" >}}ModelConfig{{< /gloss >}}. An edit to one of them recompiles the pair into a new revision.

{{% version include-if="1.0.x" %}}
A new revision does not reach the Sessions that are already running. A Session is pinned to the revision that it was created from and keeps that revision for life. The Session also records the Kubernetes UID of the Agent that it was created from. Deleting the Agent does not end its Sessions, and they keep answering on their revision. A new Agent with the same namespace and name has a new UID, so the existing Sessions stay with the deleted Agent's UID and revision. To move an existing conversation onto new configuration, create a new Session.
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
A Session stays on the revision that it was created from until you upgrade it, so a new revision does not reach running Sessions. The Session also records the Kubernetes UID of the Agent that it was created from. Deleting the Agent does not end its Sessions, and they keep answering on their revision. A new Agent with the same namespace and name has a new UID, so the existing Sessions stay with the deleted Agent's UID and revision. To move an existing Session onto new configuration, [upgrade it](#upgrade-a-session) or create a new Session.
{{% /version %}}

The model provider API key is the exception. Agents do not hold the key. Instead, the Agent Substrate egress gateway reads the key from the Secret and adds it to each model request, so a rotated key reaches running Sessions after you restart the egress gateway. For the procedure, see [Rotate the model provider API key](#rotate-the-model-provider-api-key).

This behavior differs from kagent 0.x, where an agent ran as a Deployment and a secret change restarted its pods.
{{% version exclude-if="1.0.x" %}}

### Upgrade a Session to a newer revision {#upgrade-a-session}

An upgrade moves an existing Session to the latest successful revision of its Agent and keeps the Session's Actor, conversation history, and workspace. kagent upgrades a Session only when a client requests it. On the `codex` harness, the earlier instructions stay in the thread history, followed by a message that replaces them.

1. List the Sessions. When the Agent has a newer successful revision than the one that a Session runs, the `UPGRADE` column shows the first 12 characters of that revision. The column is empty for a Session that already runs the latest revision and for a Session that belongs to a deleted Agent. An API caller reads the same value from the `availableRevision` field that `GetSession` and `ListSessions` return.
   ```bash
   kagent agent session list
   ```
   Example output:
   ```console
   +--------------------------------------+-----------------------+-------+----------------------+--------------+
   | ID                                   | AGENT                 | STATE | CREATED              | UPGRADE      |
   +--------------------------------------+-----------------------+-------+----------------------+--------------+
   | 01a25bd7-26b4-7e16-9133-76f0ce666d48 | kagent/my-first-agent | READY | 2026-12-09T17:25:56Z | aa20f9c79dab |
   +--------------------------------------+-----------------------+-------+----------------------+--------------+
   ```

2. Upgrade the Session. The command prints the Session with an empty `UPGRADE` column. For a Session that already runs the latest revision, the command changes nothing. When the new revision cannot start a runtime, kagent returns the Actor to its previous revision, egress policy, and snapshot, and the command fails with `FailedPrecondition`. An API caller calls `UpgradeSession` on the `SessionService` gRPC API with the `sessionId`.
   ```bash
   kagent agent session upgrade <session-id>
   ```
   Example output:
   ```console
   +--------------------------------------+-----------------------+-------+----------------------+---------+
   | ID                                   | AGENT                 | STATE | CREATED              | UPGRADE |
   +--------------------------------------+-----------------------+-------+----------------------+---------+
   | 01a25bd7-26b4-7e16-9133-76f0ce666d48 | kagent/my-first-agent | READY | 2026-12-09T17:25:56Z |         |
   +--------------------------------------+-----------------------+-------+----------------------+---------+
   ```

3. If the command fails, act on the message. The Session must be idle, and it must stay on one harness type.

   | Message contains | Action |
   | ---------------- | ------ |
   | `session has a turn in progress` or `session has a turn waiting for input or approval` | Finish, answer, or cancel the turn, and then run the command again. |
   | `other lifecycle work is in progress` | Wait for the other operation, such as a checkpoint, to finish, and then run the command again. |
   | `the upgrade may still be pending` | Run the command again. The upgrade continues from the step where it stopped. |
   | `its state cannot move between harnesses` | Create a new Session. Only the harness that wrote an Actor's volumes can read them. |
{{% /version %}}

### Rotate the model provider API key

To rotate the model provider API key, update the Secret that holds the key. Then restart the Agent Substrate egress gateway so that running Sessions use the new value.

Manage the Secret yourself in a production installation. You then rotate the key at its source, and kagent reads the current value.

1. Update the key.
   {{< tabs >}}
   {{% tab name="You manage the Secret" %}}
   When `providers.<provider>.apiKey` is empty and `apiKeySecretRef` names a Secret that you create, such as one that an ExternalSecret syncs, the chart does not render the Secret. Update the Secret wherever you manage it.
   {{% /tab %}}
   {{% tab name="Helm manages the Secret" %}}
   When you set `providers.<provider>.apiKey` in your Helm values, the chart creates the Secret and Helm owns it. Rotate the key through Helm rather than by editing the Secret, because a direct edit does not last. With Helm 3, the next `helm upgrade --reuse-values` writes the previous key back. With Helm 4, which applies changes on the server side, the next upgrade fails with a field ownership conflict on the Secret.

   Upgrade the kagent release with the new key. The following example uses OpenAI. For another provider, replace `openAI` with the provider's key in the `providers` values.
   ```bash
   helm upgrade kagent \
     {{< reuse "kagent-docs/snippets/helm-path.md" >}}/{{< reuse "kagent-docs/snippets/helm-kagent.md" >}} \
     --version {{< reuse "kagent-docs/versions/kagent.md" >}} \
     --namespace kagent \
     --reuse-values \
     --set-string providers.openAI.apiKey="${NEW_OPENAI_API_KEY}"
   ```
   {{% /tab %}}
   {{< /tabs >}}

2. Restart the Agent Substrate egress gateway. The egress gateway can keep sending the previous key after the Secret changes, and a restart makes it use the new key right away.
   ```bash
   kubectl rollout restart deployment/atenet-egress -n ate-system
   ```

## Route agent traffic through a proxy

A proxy puts agent-to-agent and agent-to-MCP calls on the same egress path as the rest of your cluster. Your existing inspection, logging, and policy then cover them too. When agents and MCP servers are behind an API gateway or proxy, set `proxy.url` to the proxy endpoint.

```yaml
proxy:
  url: "http://proxy.kagent.svc.cluster.local:8080"
```

The controller rewrites internally built Kubernetes URLs to the proxy and sets the `x-kagent-host` header so that the proxy routes each request to the correct backend. The rewrite covers one agent invoking another as a tool, and an agent calling a RemoteMCPServer at an internal URL. An external URL, such as a RemoteMCPServer at `https://external.example.com`, is left alone.

## Scrape controller metrics

The controller serves a Prometheus `/metrics` endpoint, turned off by default. To enable the endpoint, grant Prometheus access to it, and review the metrics that the controller reports, see [Metrics]({{< link path="operations/observability/metrics" >}}).

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="operations/run-and-maintain/tune-agent-substrate" >}}` title="Tune Agent Substrate" subtitle="Size the WorkerPool and configure snapshot storage." >}}
  {{< card link=`{{< link path="operations/run-and-maintain/debug" >}}` title="Debug" subtitle="Work back from a symptom to the resource that caused it." >}}
{{< /cards >}}
