{{% version include-if="1.1.x,1.0.x" %}}A share lets the owner of a {{< gloss "Session" >}}Session{{< /gloss >}} give another account access to that one conversation. Creating a share produces a token; a caller presenting that token reaches the shared Session without becoming its creator. kagent exposes three RPCs for this: `CreateSessionShare`, `ListSessionShares`, and `RevokeSessionShare`. There is no `kagent` CLI verb for sharing. Sharing is a gRPC and UI procedure, not something you script from the command line.{{% /version %}}{{% version exclude-if="1.1.x,1.0.x" %}}A share gives another account a read-only link to a {{< gloss "Session" >}}Session{{< /gloss >}} as the Session stood at a finished turn. A Session has at most one share. The owner manages the share in the UI or with the `CreateSessionShare`, `UpdateSessionShare`, `ListSessionShares`, and `RevokeSessionShare` RPCs. No `kagent` CLI command manages shares.{{% /version %}}

## A share is a capability, not a grant to a user

{{% version include-if="1.1.x,1.0.x" %}}
Every share is read-only. The holder can A2A `get`, `list`, and `subscribe` on the shared Session. The holder cannot send a message, cancel a task, or create a Session.
{{% /version %}}{{% version exclude-if="1.1.x,1.0.x" %}}
Through the link, the holder can A2A `get` and `list` the share's copy of the Session, and sees only the Session's ID, name, Agent, and creation time. The controller refuses a message, a cancel, a subscription, or a push notification configuration read that presents the link.

When the owner allows forks, the holder can also call `ForkSession` with the link and no checkpoint ID. kagent forks from the share's hidden checkpoint, and the holder owns the new Session. Revoking the share stops new reads and new forks. Sessions that holders already forked stay in their accounts.
{{% /version %}}

The share does not act with the owner's access. When a caller presents a share token, the controller checks the caller's own identity against policy and uses the share only to locate the record's owner in storage. Checking the owner instead would lend the owner's grants to visitors. A holder needs their own read permission on the Session for a share to be useful: the share supplies the lookup, the holder's own credentials supply the authority. The share does not name a person, and it does not create a second principal.

{{% upstream %}}
> [!WARNING]
> **`insecure` mode is not a security boundary in a default install.** `config.server.auth.mode` defaults to `insecure`, where a caller supplies its own identity in `X-User-Id` and the authorizer it installs permits every check. A caller can claim any identity and reach the Session without any share token at all. The boundary holds only under `trusted-proxy`, with a credential-validating proxy in front of the controller. For the modes themselves, see [Controller authentication modes]({{< link path="operations/runtime/identity#controller-authentication-modes" >}}).
{{% /upstream %}}

{{% version exclude-if="1.1.x,1.0.x" %}}
## Share a point in the conversation {#share-a-point-in-the-conversation}

A share captures the Session through its latest finished turn, so the controller refuses to share a Session that has no finished turn or whose agent is replying. Turns that the owner adds later do not appear through the link. `ListSessionShares` then reports the share as `outOfDate`, and the UI shows **The shared chat is out of date**. To capture the latest finished turn under the same link, select **Update**, or set `UpdateSessionShareRequest.refresh`.

To let the holder continue in a Session of their own, select **Allow continuing conversation as a fork** in the share dialog, or set `allowFork` in `CreateSessionShareRequest` or `UpdateSessionShareRequest`. kagent saves the agent's state at the turn that the share shows. The controller rejects `allowFork` on an out-of-date share unless the same request sets `refresh`.

> [!WARNING]
> A fork copies the agent's files and full history from the shared turn, including files that tools wrote in the agent workspace. A kagent Python runtime older than v1.0.2 can store callers' credentials in that history. Before you allow forks, rebuild any custom agent image that uses such a runtime.
{{% /version %}}

## Bound the lifetime with `ttl`

{{% version include-if="1.1.x,1.0.x" %}}When you create a share you can set `CreateSessionShareRequest.ttl` to a positive lifetime, counted from creation. The returned `SessionShare.expiresAt` records when the token stops granting access; once that time passes, the token lookup returns not found, and the owner still sees the expired share in `ListSessionShares` and can revoke it.{{% /version %}}{{% version exclude-if="1.1.x,1.0.x" %}}When you create a share you can set `CreateSessionShareRequest.ttl` to a positive lifetime, counted from creation. The returned `SessionShare.expiresAt` records when the link stops granting access. After that time, the link opens nothing, `ListSessionShares` no longer lists the share, and a new share for the Session gets a new link.{{% /version %}}

An operator caps share lifetimes with `config.sessions.shareMaxTtl`:

```yaml
config:
  sessions:
    shareMaxTtl: 86400s
```

A positive cap rejects a `ttl` that exceeds it and supplies the lifetime for a request that omits `ttl`. When no cap is set, an omitted `ttl` leaves `expiresAt` unset, and the share then grants access until it is revoked or the Session is deleted. The default `0s` leaves a share unbounded unless the client sets `ttl`, and a negative value is rejected at controller startup. Durations in the `config` block are protobuf seconds, so `86400s` rather than `24h`. For the idle-Session limit that separately governs the conversation itself, see [Expire idle Sessions]({{< link path="operations/run-and-maintain/operational-considerations#expire-idle-sessions" >}}).

## Spending and revoking a share

A caller spends the share by presenting the token in the `X-Share-Token` header. The controller resolves the token to the Session's owner and scopes the call to that Session.

The owner revokes a share with `RevokeSessionShare`, keyed by the `SessionShare.id`. Revoking deletes the share: the record does not remain, and it no longer appears in `ListSessionShares`. Deleting the Session also deletes any share of it.

{{% version exclude-if="1.1.x,1.0.x" %}}
The upgrade from 1.1 deletes every existing share, because those shares followed the live Session. Links created before the upgrade stop opening. To give access again, the owner creates a new share.
{{% /version %}}

## Next steps

{{< cards >}}
  {{< upstream >}}{{< card link=`{{< link path="operations/runtime/identity" >}}` title="Controller identity" subtitle="How authentication modes and shares scope who can reach a Session." >}}{{< /upstream >}}
  {{< card link=`{{< link path="operations/run-and-maintain/operational-considerations" >}}` title="Operational considerations" subtitle="Idle Session expiry and the share lifetime cap." >}}
{{< /cards >}}
