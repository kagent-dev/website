---
name: agent-substrate-troubleshoot
description: >
  Troubleshoot the Agent Substrate runtime under a kagent installation. Use when an operator reports
  a Substrate problem, such as an Actor that is stuck or CRASHED, a kagent Session that fails while its
  Agent is ready, failing requests, or a failed install or upgrade of the ate-system components.
  Collects the facts, picks the area to check, looks for a known issue, and writes a report with the
  root cause and evidence. Read-only.
---

# Agent Substrate troubleshooting

Find the area that the problem is in, follow that area's steps, and report the
root cause with evidence.

Rules:

1. **Read-only.** For cluster and cloud commands, run only read-only queries
   (`kubectl` `get`/`describe`/`logs`/`top`, `kubectl ate` `get`/`logs`, and
   `gcloud` `describe`/`list`). Ask before anything that changes cluster or
   actor state, including restarts and `kubectl ate` lifecycle commands
   (`resume`, `suspend`, `revert`, `delete`).
2. **No `kubectl ate` access.** `ate-api-server` enforces the installation's
   access policy on every call. If `kubectl ate` fails with `permission denied`,
   give the user the commands to hand to someone with access, and keep going
   with what `kubectl` can read. If the plugin is missing, the **Install kagent**
   page in the kagent docs (<https://kagent.dev/docs/kagent/latest/llms.txt>)
   shows how to install `kubectl-ate`.
3. **Cite evidence.** Back each conclusion with the user's error, a log line,
   or an object field. Say when you are guessing.
4. **Protect customer data.** The Agent Substrate repositories are public.
   Replace atespace and actor names, IPs, and hostnames before you draft an issue.

## From kagent to an Actor

kagent runs each Session on an Actor named `session-<session-id>`, in an
atespace named after the Kubernetes namespace of the Session's Agent. A Session
on an Agent in the `kagent` namespace runs in the `kagent` atespace. Standalone
kagent Sandboxes also run on Actors. Get the Session or Sandbox ID from the user,
or from `kagent agent session list` or `kagent sandbox list`.

If the Agent itself is not ready (`kubectl get agent <agent> -o yaml` shows a
condition other than `Ready` that is not `True`), the problem is in kagent rather
than in Substrate. Use the `kagent` skill or the **Debug** page in the kagent docs.

## 1. Collect facts

Ask the user for what is missing:

- The exact error text, or the state that looks wrong.
- The atespace and Actor, if one is involved, and the time window.
- Scope: one Actor, one WorkerPool, or every Actor.
- What changed right before it started (install, upgrade, node pool change, or
  new policy).

Then check the cluster:

```bash
# Substrate version, from the image tags. A from-source install has
# digest-only images and no tag.
kubectl -n ate-system get deploy,ds \
  -o 'custom-columns=NAME:.metadata.name,IMAGE:.spec.template.spec.containers[*].image'
kubectl version
kubectl get nodes -o wide
kubectl -n ate-system get pods -o wide
kubectl -n podcertificate-controller-system get pods
kubectl get workerpool -A
kubectl ate get workers
```

## 2. Pick the area

| What the user sees | Follow |
|---|---|
| An Actor is stuck in a state, CRASHED, refuses a lifecycle call, or is RUNNING but not answering | [Actor lifecycle](references/actor-lifecycle.md) |

There are no dedicated steps yet for other areas (install, upgrade, networking,
auth, storage, runtimes, or observability). For those, check that the pods in
`ate-system` are Running and Ready, read their logs for the time window, and
continue to step 3. The **Substrate runtime** and **Tune Agent Substrate** pages
in the kagent docs describe how those components fit together.

## 3. Check known issues

kagent installs Agent Substrate from the `kagent-dev/substrate` repository, which
is a fork of the upstream `agent-substrate/substrate`. Search both, first with the
exact error text or log line, then with the symptom in plain words. With the
GitHub CLI:

```bash
gh issue list --repo agent-substrate/substrate --state all --search '"<error text>"'
gh issue list --repo kagent-dev/substrate --state all --search '"<error text>"'
gh pr list --repo agent-substrate/substrate --state merged --search '"<error text>"' \
  --json number,title,mergeCommit
gh issue view <number> --repo agent-substrate/substrate --comments
```

Without the GitHub CLI, search the issues of both repositories on github.com.

Classify what you find:

- **Match:** same symptom and root cause. If a merged PR fixes it, check whether
  the installed release contains the fix. Compare the installed tag with the
  merge commit, in the repository that the installed images come from:

  ```bash
  gh api repos/kagent-dev/substrate/compare/<installed-tag>...<merge-sha> --jq .status
  ```

  `behind` or `identical` means that the installed release contains the fix.
  `ahead` or `diverged` means that it does not. `gh release list --repo
  kagent-dev/substrate` lists the releases to upgrade to.
- **Similar:** same symptom, but a different trigger, version, or root cause.
  Note what differs.
- **None:** if nothing matches, list the searches that you ran.

Do not comment on or open issues without the user's approval.

## 4. Report

```
Area:        <the area you followed, or none>
Root cause:  <one sentence>
User saw:    <error text, or the state that looked wrong>
Cluster:     <platform and Kubernetes version, nodes, WorkerPools>, Substrate <tag>
Evidence:    log lines and object fields, with their source
Ruled out:   what you checked and cleared
Known issue: #<number> match | similar | none found; fixed in <tag>, installed <tag>
Confidence:  high | medium | low
Next steps:  commands or a workaround, and who has to run them
```
