---
title: Schedule an agent
description: Create a schedule in the kagent UI that runs your agent automatically with a prompt that you choose.
weight: 40
author: kagent.dev
# Each step has a kagent UI tab and an API tab. Picking a tab in one step
# picks it in every step.
tabs:
  sync: true
aliases:
  - /kagent/latest/get-started/schedule-an-agent/
---

{{< tutorial-banner >}}

## About this tutorial

A schedule runs an agent automatically, at times that you choose, with a prompt that you write. Each run starts a new conversation with the agent. In this tutorial, you schedule the personal assistant to write a plan for your day every morning. A schedule is not a Kubernetes resource. kagent keeps it in its database. For how schedules work, see [Scheduled runs]({{< link path="features/schedules" >}}).

**Time:** about 5 minutes.

## Before you begin

1. Complete [Build an agent]({{< link path="tutorials/build-and-configure/build-an-agent" >}}), so that the `personal-assistant` agent exists.

{{% steps %}}

## Create the schedule

Create and manage the schedule in the kagent UI, or with the kagent API. The tab that you pick applies to every step on the page.

{{< tabs >}}
{{% tab name="kagent UI" %}}
Open the kagent UI.

{{< reuse "kagent-docs/snippets/open-ui.md" >}}

Then create the schedule.

{{< reuse-image src="img/kagent-ui-schedule.gif" alt="The kagent UI creating a daily schedule named morning-brief for the personal-assistant agent" caption="Figure: Creating a daily schedule for the agent, sped up" >}}

1. In the sidebar, click **Schedules**, and then click **New Schedule**.

2. From the **Agent** list, choose `kagent/personal-assistant`.

3. In the **Name** field, enter `morning-brief`.

4. Set when the schedule runs.

   | Field | Value |
   | --- | --- |
   | **Time zone** | `UTC`, or your own time zone. The schedule follows daylight-saving changes in the time zone that you choose. |
   | **Repeat** | **Daily**. The other choices are every few minutes, hourly, weekly, monthly, and a custom schedule. |
   | **At time** | `09:00` |

5. In the **Prompt** field, enter the message that each run sends to the agent, such as `Give me a short plan for today: three priorities and one reminder to take a break.`

6. Leave **Enable Schedule** on, and click **Create schedule**.

The page of the schedule shows its status, the next execution in your local time, and an **Execution history** table that fills in as the schedule runs.
{{% /tab %}}

{{% tab name="API" %}}
A schedule is not a Kubernetes resource, so it has no YAML. To create one without the UI, use the API, as described in [Scheduled runs]({{< link path="features/schedules#manage-schedules-with-the-api" >}}).
{{% /tab %}}
{{< /tabs >}}

## Run, pause, or change the schedule

{{< tabs >}}
{{% tab name="kagent UI" %}}
Use the buttons at the top of the page of the schedule.

| Button | Action |
| --- | --- |
| **Run** | Start a run now, without waiting for the next scheduled time. |
| **Pause** | Stop future runs until you resume the schedule. |
| **Edit** | Change the agent, the times, or the prompt. |

Each row of the **Execution history** table links to the conversation of that run.
{{% /tab %}}

{{% tab name="API" %}}
The API has a call for each action: `TriggerScheduledRun` starts a run now, and `UpdateScheduledRun` pauses, resumes, or changes the schedule. `GetScheduledRunExecution` returns the Session that a run created. For examples, see [Manage schedules with the API]({{< link path="features/schedules#manage-schedules-with-the-api" >}}).
{{% /tab %}}
{{< /tabs >}}

## Verify the schedule

1. In the kagent UI, click **Schedules**, and open `morning-brief`. The page shows the schedule as enabled, with its next execution in your local time.

2. Click **Run** to start a run now.

3. Check that the **Execution history** table lists the run, and click its link to read the plan that the agent wrote.

{{% /steps %}}

## What you built

A schedule that starts a conversation with the personal assistant every morning. Along the way, you used these features:

| Feature | What you did | Read more |
| --- | --- | --- |
| Scheduled runs | Created a daily schedule with a time zone and a prompt, and ran it on demand | [Scheduled runs]({{< link path="features/schedules" >}}) |

## Clean up

1. Delete the schedule. In the kagent UI, click **Schedules**, and delete `morning-brief`. With the API, call `DeleteScheduledRun`, as described in [Scheduled runs]({{< link path="features/schedules#manage-schedules-with-the-api" >}}).

   To keep the schedule but stop its runs, click **Pause** on its page instead.

## Next steps

{{< cards >}}
  {{< card link=`{{< link path="features/schedules" >}}` title="Scheduled runs" subtitle="Read how schedules work and how to manage one with the API." >}}
  {{< card link=`{{< link path="tutorials/build-and-configure/your-first-agent" >}}` title="Your first agent" subtitle="Build an agent from YAML and the CLI." >}}
{{< /cards >}}
