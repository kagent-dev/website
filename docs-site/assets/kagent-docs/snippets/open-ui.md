{{% version include-if="1.0.x" %}}
{{< tabs >}}
{{% tab name="macOS" %}}
```bash
kagent dashboard
```

The command forwards the UI to `http://localhost:8082` and opens it in your browser. Leave it running while you work.
{{% /tab %}}

{{% tab name="Linux and Windows" %}}
```bash
kubectl port-forward -n kagent svc/kagent-ui 8082:8080
```

Open `http://localhost:8082` in your browser. Leave the port-forward running while you work. On these platforms, `kagent dashboard` only prints this command.
{{% /tab %}}
{{< /tabs >}}
{{% /version %}}
{{% version exclude-if="1.0.x" %}}
```bash
kagent dashboard
```

The command forwards the UI to `http://localhost:8082` and opens it in your browser. Leave it running while you work. When the command cannot open a browser, open `http://localhost:8082` yourself.
{{% /version %}}
