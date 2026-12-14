# R1 persistent chat acceptance tests

Use this checklist on CT110 after the approved upgrade. These are manual acceptance tests against the real configured provider; passing CI does not replace them.

## Before upgrading

- [ ] Confirm a current backup of the Alfie Core data volume and Interface data volume.
- [ ] Record the currently deployed image/tag and current Git commit.
- [ ] Confirm the current provider endpoint and model selected for chat.
- [ ] Inspect the saved provider `maxTokens` value. Existing settings are intentionally preserved by the upgrade.
- [ ] If the saved value is still the historical low value (for example, 700), decide whether to raise it to 8,192. Confirm the model's own output and context limits first; do not assume every model supports 8,192 generated tokens.
- [ ] Confirm the upgrade is being performed in the intended maintenance window.

## Core chat lifecycle

### R1-01 — Ordinary chat completes

1. Open an existing conversation.
2. Send a simple factual prompt.
3. Confirm the interface returns promptly with a running task rather than holding the HTTP request open.
4. Confirm the final assistant answer appears in the same conversation.
5. Reopen the conversation and confirm the answer remains present.

Expected: one user turn, one completed task, one assistant answer.

### R1-02 — Refresh during generation

1. Send a prompt that takes long enough to observe.
2. Refresh the page while Alfie is working.
3. Reopen the same conversation.
4. Observe the active task and its latest saved checkpoint.
5. Wait for completion.

Expected: generation continues in Core; the task is restored in the chat; the final answer is saved once.

### R1-03 — Switch conversations

1. Start a longer response in conversation A.
2. Switch to conversation B.
3. Return to conversation A.
4. Observe progress and wait for completion.

Expected: task continues independently and its answer is attached to conversation A, not B.

### R1-04 — Close and reopen the app

1. Start a longer response.
2. Close the browser/app completely.
3. Reopen Alfie and the original conversation after a short wait.

Expected: Core continued the task; the latest checkpoint is visible after reconnect; the completed answer is available.

### R1-05 — Stop a response

1. Start a response that produces several paragraphs.
2. Select **Stop** while it is running.
3. Wait for the task to settle.
4. Confirm the partial assistant text is saved and marked as stopped.
5. Send a revised prompt.

Expected: the task is cancelled, partial text is retained when the provider streamed it, and the user can resend. There is no Continue button.

### R1-06 — Stop after reconnect

1. Start a longer response.
2. Refresh or switch away and return.
3. Select the restored **Stop** control.

Expected: the restored control cancels the same task; it does not submit a duplicate task.

### R1-07 — Duplicate submission / reconnect

1. Submit a prompt.
2. Reconnect or reload the conversation while it is running.
3. Confirm the same task remains associated with the original turn.

Expected: one task and one assistant result; no duplicate execution or conversation messages.

## Long-response reliability

### R1-08 — Deliberately long answer

1. Ask for a substantial multi-section answer with an explicit request to finish every section.
2. Confirm the answer reaches its conclusion and is not silently cut off.
3. Reopen the conversation and confirm the complete answer was persisted.

Expected: no arbitrary application-level character truncation. The actual provider/model output limit remains authoritative.

### R1-09 — Provider output limit

1. Use a controlled prompt or test model configuration that reaches the provider's output limit.
2. Inspect the conversation and task status.

Expected: any returned partial text is retained and the response is clearly marked incomplete/failed, never presented as a completed answer.

### R1-10 — Provider interruption

1. During a test response, interrupt the provider connection in a controlled way.
2. Inspect the task and conversation.

Expected: available partial text is retained and the task is marked interrupted/failed with a clear reason.

## Restart and safety boundaries

### R1-11 — Core restart while running (controlled maintenance test only)

1. Start a longer response.
2. Restart Core while the task is running.
3. Reopen the conversation.

Expected: the task is marked **interrupted** and is not automatically replayed. This is current behaviour; checkpoint-based model-turn resumption is not part of R1.

### R1-12 — Approval safety

1. Use a test action that requires explicit approval.
2. Allow the task to reach the approval state.
3. Refresh or reopen the conversation.
4. Review the pending action in **Tools & access**.

Expected: approval state remains explicit and is never silently accepted or replayed.

## Performance observation

- [ ] Record time from sending a prompt to the first visible task acknowledgement.
- [ ] Record total time to completion for the same prompt/model used before the upgrade.
- [ ] Compare with the observed pre-upgrade response baseline of approximately 20 seconds, noting that prompt size and model load affect the result.
- [ ] Record model name, provider, configured output-token limit, and whether the answer hit a provider limit.

## Sign-off

- [ ] R1-01 through R1-10 passed.
- [ ] R1-11 behaved as documented (restart recovery remains a known limitation).
- [ ] R1-12 passed.
- [ ] Provider output-token setting and model limits recorded.
- [ ] No unexpected duplicate tool actions or conversation messages.
- [ ] CT110 deployment explicitly approved before any production upgrade.
