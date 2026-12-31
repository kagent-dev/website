When the exact source matters, use a full commit SHA for `ref`. kagent resolves a branch or tag once, when it prepares the revision, so new Sessions and Sandboxes keep receiving that commit after the branch moves. To select a new commit, update `ref`.

The `credentialRef` Secret key holds the complete `Authorization` header value, `Basic` followed by the base64 encoding of `<user>:<token>`. During preparation, the Agent Substrate egress gateway replaces a placeholder header with the Secret value. The real value never reaches the runtime, the Git remote, or the snapshot, and the credential does not apply after preparation. To fetch or push from a running Session or Sandbox, [grant access to the Git host]({{< link path="features/policies#grant-access-to-a-destination" >}}) by using an EgressPolicy.

{{% version exclude-if="1.1.x,1.0.x" %}}
To run Git commands that need earlier commits, such as `git log` or `git diff HEAD~1 HEAD`, set `depth`. kagent fetches only the history of `ref`, not other branches or tags. The fetch must finish within the three-minute checkout timeout, so set a bounded depth for a large repository instead of `0`.

Before you set `depth`, upgrade the CRDs, the controller, the Agent runtime images, and the Sandbox guest image. Include any runtime image that a Harness pins. An Agent runtime that predates the field ignores `depth` and fetches only the selected commit. An older Sandbox guest fails the preparation. Remove `depth` before you roll back to a release that does not have the field.
{{% /version %}}
