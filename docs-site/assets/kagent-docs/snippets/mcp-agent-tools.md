| Tool | Required arguments | What it does |
| ---- | ------------------ | ------------ |
| `list_agents` | None | Lists the Agents that the caller can see. Takes `namespace` to filter, and `page_size` and `page_token`. |
| `list_sessions` | None | Lists the ready Sessions that the caller created. Takes `agent` to filter by Agent, `all_states` to include failed and suspended Sessions, and `page_size` and `page_token`. |
| `create_session` | `agent` | Starts a Session with the Agent. Takes `message` to send a first message, `name` for a display name, and `request_id` for idempotency. With `message`, the call returns once the agent accepts the turn. To read the reply, call `get_session`. |
| `invoke_agent` | `message`, and exactly one of `agent` or `session_id` | Starts a new Session with `agent`, or continues one with `session_id`, and returns the agent's reply with the Session and task IDs. Takes `message_id` for idempotency. |
| `get_session` | `session_id` | Returns the Session's state, its failure if it has one, and its turns, oldest first. Each turn summarizes the user message, the reply, and the tool calls. Takes `last_turns` to return only the most recent turns, and `max_bytes` to cap the answer, which drops the oldest turns first. To poll a running turn, pass `last_turns` set to `1`. |
| `list_tasks` | `session_id` | Pages through the Session's tasks, oldest first, each as the same summary that `get_session` returns. Takes `page_token` and `max_bytes`, and `page_size`, which accepts 1 to 100 and defaults to 50. |
| `get_task` | `session_id`, `task_id` | Returns one task's A2A messages and artifacts in timeline order. Takes `tool_call`, an index or an ID, to return only the A2A parts of one tool call, `from_item` to continue a paged answer, and `max_bytes`. |
| `rename_session` | `session_id`, `name` | Sets the Session's display name. An empty `name` clears it. |
| `delete_session` | `session_id` | Deletes the Session and its runtime state when no turn or other operation on the Session is in progress. |
| `create_session_checkpoint` | `session_id`, `expected_head_task_id` | Pins the Session at a turn boundary. The call fails if the Session has advanced past that task. Takes `request_id` for idempotency. |
| `list_session_checkpoints` | `session_id` | Lists that Session's checkpoints. Takes `page_size` and `page_token`. |
| `get_session_checkpoint` | `checkpoint_id` | Returns one checkpoint's state, and its failure if it has one. |
| `delete_session_checkpoint` | `checkpoint_id` | Deletes the checkpoint. |
| `fork_session` | `checkpoint_id` | Starts a second Session from a checkpoint, replaying the Session's transcript through the pinned turn. Takes `request_id` for idempotency. |
