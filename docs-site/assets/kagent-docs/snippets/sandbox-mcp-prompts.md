| Prompt | Arguments | What it does |
| ------ | --------- | ------------ |
| `sandbox-task` | `task`, which is required, and `namespace` and `template`, which are optional. `template` requires `namespace`. | Asks the model to complete the task in a temporary Sandbox. The model selects a template, stages the inputs, runs the work, checks the exit code and the result, retrieves the deliverables, and deletes the Sandbox. |
| `sandbox-recovery` | `sandbox_id`, which is required | Asks the model to inspect a Sandbox whose task was interrupted, and to decide how to continue without repeating work that already finished. |
