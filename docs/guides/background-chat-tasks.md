# Background chat tasks

## When to use it

Every ordinary chat turn is submitted as a persisted background task. Generation is owned by Alfie Core, not by the browser tab, chat HTTP request, or streaming connection. The interface watches task status while open; leaving, refreshing, switching conversations, or closing the app does not cancel generation.

## Start and follow a task

1. Open the conversation you want the result saved into.
2. Send a normal message. Alfie saves the user turn and returns a task ID immediately.
3. The chat shows progress while the page is open. You can leave the page, switch conversations, refresh, or close the browser; the Core worker continues independently. When you reopen the conversation, Alfie restores the active task and shows its latest saved checkpoint while it continues.
4. Reopen the same conversation to see whether the task is queued, running, waiting for approval, completed, failed, or interrupted.
5. The assistant result is saved into the original conversation when execution completes.

## Approval and cancellation

- If a task proposes a write or external action, it pauses for the existing explicit approval flow. Alfie cannot approve its own action.
- Review pending actions under **Tools & access**.
- While viewing an active chat response, use its **Stop** control to cancel that specific task. The same task can also be cancelled from the job list under **Tools & access**.
- When a streamed response is stopped, Alfie saves the text produced so far in the original conversation and marks it as stopped. There is no **Continue** action; edit or resend the prompt to try again.
- Cancelling a task that is waiting for approval rejects the pending action.

## Limits and recovery

- Agent execution and provider requests have a 30-minute ceiling. The chat client transport allows 35 minutes; background task submission itself returns immediately.
- New provider endpoints default to 8,192 output tokens and can be configured up to 16,384. Individual models may impose a lower context or output limit; a provider-reported output-limit finish is marked incomplete rather than presented as a complete answer.
- Closing the browser does not cancel a running task.
- If Alfie Core restarts while a task is running, the task is marked **interrupted** rather than automatically replayed. This avoids repeating a tool side effect. Queued tasks are picked up when you next open a conversation or the jobs list.
- The worker currently runs in one Core process. It does not yet resume an in-flight model turn from a checkpoint after a Core restart.

## Privacy

Task inputs are stored in the same per-user protected storage boundary as Alfie conversations. Job-list API responses omit the private task payload; only the owning user can retrieve that user’s job records.