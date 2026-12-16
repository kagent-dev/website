When the exact source matters, use a full commit SHA for `ref`. kagent resolves a branch or tag once, when it prepares the revision, so new Sessions and Sandboxes keep receiving that commit after the branch moves. To select a new commit, update `ref`.

The `credentialRef` Secret key holds the complete `Authorization` header value, `Basic` followed by the base64 encoding of `<user>:<token>`. During preparation, the Agent Substrate egress gateway replaces a placeholder header with the Secret value. The real value never reaches the runtime, the Git remote, or the snapshot, and the credential does not apply after preparation. To fetch or push from a running Session or Sandbox, [grant access to the Git host]({{< link path="features/policies#grant-access-to-a-destination" >}}) by using an EgressPolicy.

{{% version exclude-if="1.0.x,0.x" %}}
For a credential that is minted outside Kubernetes, set `credentialProvider`. The provider must return the complete `Authorization` header value.

```yaml
workspace:
  repositories:
    - url: https://github.com/<org>/<repo>.git
      ref: 0123456789abcdef0123456789abcdef01234567
      credentialProvider:
        name: github-app.example.com
        path: my-org/git-authorization
```
{{% /version %}}
