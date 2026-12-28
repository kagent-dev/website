{{% version include-if="1.0.x" %}}A share lets the owner of a {{< gloss "Session" >}}Session{{< /gloss >}} give another account access to that one conversation. Creating a share produces a token; a caller presenting that token reaches the shared Session without becoming its creator. kagent exposes three RPCs for this: `CreateSessionShare`, `ListSessionShares`, and `RevokeSessionShare`. There is no `kagent` CLI verb for sharing. Sharing is a gRPC and UI procedure, not something you script from the command line.{{% /version %}}{{% version exclude-if="1.0.x" %}}A share lets the owner of a {{< gloss "Session" >}}Session{{< /gloss >}} give another account a link to one conversation as it stood when it was shared. The owner can update the same link to the latest finished turn, stop sharing it, and allow the link holder to continue from that shared point in a forked Session of their own. kagent exposes `CreateSessionShare`, `UpdateSessionShare`, `ListSessionShares`, and `RevokeSessionShare` for this workflow. There is no `kagent` CLI verb for sharing. Sharing is a gRPC and UI procedure, not something you script from the command line.{{% /version %}}

## A share is a capability, not a grant to a user

{{% version include-if="1.0.x" %}}
Every share is read-only. The holder can A2A `get`, `list`, and `subscribe` on the shared Session. The holder cannot send a message, cancel a task, or create a Session.
{{% /version %}}{{% version exclude-if="1.0.x" %}}
By default, every share is read-only. The holder can A2A `get` and `list` on the shared copy of the Session. The holder cannot send a message, cancel a task, subscribe to new events, or push notification configuration through the link.

When the owner allows forks, the link also lets the holder call `ForkSession` without a checkpoint ID. kagent forks from the hidden checkpoint that belongs to the share, and the new Session belongs to the link holder. Stopping the share prevents new reads and new forks, but Sessions that holders already forked stay in their accounts.
{{% /version %}}

The share does not act with the owner's access. When a caller presents a share token, the controller checks the caller's own identity against policy and uses the share only to locate the record's owner in storage. Checking the owner instead would lend the owner's grants to visitors. A holder needs their own read permission on the Session for a share to be useful: the share supplies the lookup, the holder's own credentials supply the authority. The share does not name a person, and it does not create a second principal.

{{% upstream %}}
> [!WARNING]
> **`insecure` mode is not a security boundary in a default install.** `config.server.auth.mode` defaults to `insecure`, where a caller supplies its own identity in `X-User-Id` and the authorizer it installs permits every check. A caller can claim any identity and reach the Session without any share token at all. The boundary holds only under `trusted-proxy`, with a credential-validating proxy in front of the controller. For the modes themselves, see [Controller authentication modes]({{< link path="operations/runtime/identity#controller-authentication-modes" >}}).
{{% /upstream %}}

{{% version exclude-if="1.0.x" %}}
## Share a point in the conversation {#share-a-point-in-the-conversation}

A share captures the conversation through its latest finished turn. Messages that the owner sends after that point do not appear through the link until the owner updates the share. `ListSessionShares` reports this state as `outOfDate`, and the UI shows **The shared chat is out of date** with an **Update** action. Updating refreshes the captured conversation under the same link.

To let a link holder continue the conversation, select **Allow continuing conversation as a fork** before you copy the link. You can also turn on this option later for an existing share. In the API, set `CreateSessionShareRequest.allowFork` when you create the share or `UpdateSessionShareRequest.allowFork` when you change it. This option saves the agent's state at the same point that the share shows. If the share is out of date, update it before you allow forks so that the shared copy and the fork point match.

> [!WARNING]
> A fork copies the agent's files and full history from the shared point, including files that tools wrote in the agent workspace. Before you allow forks, rebuild any custom agent image that uses a kagent Python runtime older than v1.0.2. Older runtime versions could store callers' credentials in the conversation.
{{% /version %}}

## Bound the lifetime with `ttl`

{{% version include-if="1.0.x" %}}When you create a share you can set `CreateSessionShareRequest.ttl` to a positive lifetime, counted from creation. The returned `SessionShare.expiresAt` records when the token stops granting access; once that time passes, the token lookup returns not found, and the owner still sees the expired share in `ListSessionShares` and can revoke it.{{% /version %}}{{% version exclude-if="1.0.x" %}}When you create a share you can set `CreateSessionShareRequest.ttl` to a positive lifetime, counted from creation. The returned `SessionShare.expiresAt` records when the token stops granting access. Once that time passes, the token lookup returns not found, `ListSessionShares` no longer lists the share, and creating a share for the Session again produces a new link.{{% /version %}}

An operator caps share lifetimes with `config.sessions.shareMaxTtl`:

```yaml
config:
  sessions:
    shareMaxTtl: 86400s
```

A positive cap rejects a `ttl` that exceeds it and supplies the lifetime for a request that omits `ttl`. When no cap is set, an omitted `ttl` leaves `expiresAt` unset, and the share then grants access until it is revoked or the Session is deleted. The default `0s` leaves a share unbounded unless the client sets `ttl`, and a negative value is rejected at controller startup. Durations in the `config` block are protobuf seconds, so `86400s` rather than `24h`. For the idle-Session limit that separately governs the conversation itself, see [Expire idle Sessions]({{< link path="operations/run-and-maintain/operational-considerations#expire-idle-sessions" >}}).

## Spending and revoking a share

A caller spends the share by presenting the token in the `X-Share-Token` header. The controller resolves the token to the Session's owner and scopes the call to that Session.

The owner revokes a share with `RevokeSessionShare`, keyed by the `SessionShare.id`. Revoking deletes the share: the record does not remain, and it no longer appears in `ListSessionShares`. Deleting the Session removes its shares with it.

{{% version exclude-if="1.1.x,1.0.x,0.x" %}}
A revoked, expired, or deleted share link does not open a Session.
{{% /version %}}

## Next steps

{{< cards >}}
  {{< upstream >}}{{< card link=`{{< link path="operations/runtime/identity" >}}` title="Controller identity" subtitle="How authentication modes and shares scope who can reach a Session." >}}{{< /upstream >}}
  {{< card link=`{{< link path="operations/run-and-maintain/operational-considerations" >}}` title="Operational considerations" subtitle="Idle Session expiry and the share lifetime cap." >}}
{{< /cards >}}
