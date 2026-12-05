1. [Install kagent]({{< link path="install" >}}).
2. {{< reuse "kagent-docs/snippets/install-cli.md" >}}

3. Install [`jq`](https://jqlang.org/download/), to read the Session ID out of the CLI's JSON output.

> [!NOTE]
> The CLI reaches the kagent controller at `localhost:8083`. When nothing serves that port, the CLI runs `kubectl port-forward` against the `kagent-controller` service, and closes the forward when the command exits. Keep `kubectl` on your path, and keep your kubeconfig pointed at the cluster that runs kagent. To reach a controller at another address, pass the `--api-url` flag. The CLI then needs a kubeconfig only for `kagent install`, `kagent uninstall`, `kagent dashboard`, and `kagent bug-report`.
