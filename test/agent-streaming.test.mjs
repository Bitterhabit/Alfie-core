import test from "node:test";
import assert from "node:assert/strict";
import { readStreamedProviderText } from "../src/agent/loop.mjs";

test("OpenAI-compatible provider stream requires its explicit completion marker", async () => {
  const complete = new Response(
    'data: {"choices":[{"delta":{"content":"A complete answer."}}]}\n\n' +
    "data: [DONE]\n\n",
    { headers: { "content-type": "text/event-stream" } }
  );
  const result = await readStreamedProviderText({ provider: "openai-compatible" }, complete);
  assert.equal(result.content, "A complete answer.");
  await assert.rejects(
    () => readStreamedProviderText(
      { provider: "openai-compatible" },
      new Response('data: {"choices":[{"delta":{"content":"A partial answer"}}]}\n\n', {
        headers: { "content-type": "text/event-stream" }
      })
    ),
    (error) => error.code === "PROVIDER_STREAM_INCOMPLETE"
  );
});

test("Ollama provider stream requires done=true and rejects output-limit completion", async () => {
  const complete = new Response(
    '{"message":{"content":"A complete answer."},"done":false}\n{"done":true}\n',
    { headers: { "content-type": "application/x-ndjson" } }
  );
  const result = await readStreamedProviderText({ provider: "ollama" }, complete);
  assert.equal(result.content, "A complete answer.");
  await assert.rejects(
    () => readStreamedProviderText(
      { provider: "ollama" },
      new Response('{"message":{"content":"A partial answer"},"done":false}\n', {
        headers: { "content-type": "application/x-ndjson" }
      })
    ),
    (error) => error.code === "PROVIDER_STREAM_INCOMPLETE"
  );
  await assert.rejects(
    () => readStreamedProviderText(
      { provider: "openai-compatible" },
      new Response('data: {"choices":[{"delta":{"content":"Cut off"},"finish_reason":"length"}]}\n\n', {
        headers: { "content-type": "text/event-stream" }
      })
    ),
    (error) => error.code === "PROVIDER_OUTPUT_LIMIT"
  );
});
