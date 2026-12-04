A schedule is not a Kubernetes resource, so it has no YAML. Create it through the kagent API with [grpcurl](https://github.com/fullstorydev/grpcurl). `kagent install` turns on the gRPC reflection that grpcurl relies on.

1. Port-forward the controller's gRPC port, and leave the command running in a second terminal.
   ```bash
   kubectl port-forward -n kagent svc/kagent-controller 8083:8083
   ```

2. Create the schedule, and save its ID. The `schedule` field takes cron syntax, so `{{< param "tutorial.schedule.cron" >}}` runs every day at {{< param "tutorial.schedule.at" >}} in the `time_zone` that you set.
   ```bash
   export SCHEDULE_ID=$(grpcurl -plaintext -d @ localhost:8083 kagent.api.v1.ScheduledRunService/CreateScheduledRun <<EOF | jq -r '.scheduledRun.id'
   {
     "agent": {"namespace": "kagent", "name": "{{< param "tutorial.agent" >}}"},
     "request_id": "{{< param "tutorial.schedule.name" >}}-1",
     "config": {
       "name": "{{< param "tutorial.schedule.name" >}}",
       "schedule": "{{< param "tutorial.schedule.cron" >}}",
       "time_zone": "America/Toronto",
       "prompt": "{{< param "tutorial.schedule.prompt" >}}",
       "execution_timeout": "900s"
     }
   }
   EOF
   )
   echo $SCHEDULE_ID
   ```

3. Run the schedule once now instead of waiting for the first run.
   ```bash
   grpcurl -plaintext -d @ localhost:8083 kagent.api.v1.ScheduledRunService/TriggerScheduledRun <<EOF
   {
     "scheduled_run_id": "$SCHEDULE_ID",
     "request_id": "{{< param "tutorial.schedule.name" >}}-first-run"
   }
   EOF
   ```

   Each run starts a new Session with the agent, which holds the agent's reply. The **Schedules** page of the kagent UI lists the schedule, with each run in its **Execution history**.
