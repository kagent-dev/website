Download the latest kagent CLI.

```bash
curl -sL https://kagent.dev/install | bash
```

To install a particular version instead, run `curl -sL https://kagent.dev/install | bash -s -- --version v{{< reuse "kagent-docs/versions/kagent.md" >}}`.
{{% version exclude-if="1.0.x" %}}

On Windows, run `irm https://raw.githubusercontent.com/kagent-dev/kagent/main/scripts/get-kagent.ps1 | iex` in PowerShell instead. For details, see [Install a specific release]({{< link path="setup/installation#install-a-specific-release" >}}).
{{% /version %}}
