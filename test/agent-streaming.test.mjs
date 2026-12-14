import test from "node:test";
import assert from "node:assert/strict";
import { AgentLoop, readStreamedProviderText } from "../src/agent/loop.mjs";
import { ContextAssembler } from "../src/agent/contextAssembler.mjs";
import { ToolRegistry } from "../src/tools/registry.mjs";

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
    (error) => error.code === "PROVIDER_OUTPUT_LIMIT" && error.partialContent === "Cut off"
  );
});


test("Ollama reports done_reason length as an output-limit interruption", async () => {
  await assert.rejects(
    () => readStreamedProviderText(
      { provider: "ollama" },
      new Response('{"message":{"content":"Partial"},"done":true,"done_reason":"length"}\n', {
        headers: { "content-type": "application/x-ndjson" }
      })
    ),
    (error) => error.code === "PROVIDER_OUTPUT_LIMIT" && error.partialContent === "Partial"
  );
});

test("AgentLoop returns an interrupted turn when a provider stream drops after emitting partial text", async () => {
  const registry = new ToolRegistry();
  const partialChunks = [];
  const dispatcher = {
    permissionStore: { list: async () => [] },
    resetTurn() {},
    dispatch: async () => ({ status: "completed", result: {} })
  };
  const loop = new AgentLoop({
    providerRegistry: {
      openStream: async () => ({
        endpoint: { provider: "openai-compatible", model: "test-model" },
        response: new Response('data: {"choices":[{"delta":{"content":"Partial answer"}}]}\n\n', {
          headers: { "content-type": "text/event-stream" }
        })
      })
    },
    providerConfig: { mode: "auto", endpoints: [] },
    toolRegistry: registry,
    dispatcher,
    contextAssembler: new ContextAssembler()
  });
  const result = await loop.run({
    userId: "stream-test-user",
    messages: [{ role: "user", content: "Hello" }],
    onDelta: (chunk) => partialChunks.push(chunk)
  });
  assert.equal(partialChunks.join(""), "Partial answer");
  assert.equal(result.status, "stream_interrupted");
  assert.equal(result.code, "PROVIDER_STREAM_INCOMPLETE");
});


test("AgentLoop treats a provider socket reset after partial output as an interrupted turn", async () => {
  const partialChunks = [];
  const dispatcher = {
    permissionStore: { list: async () => [] },
    resetTurn() {},
    dispatch: async () => ({ status: "completed", result: {} })
  };
  let sentChunk = false;
  const body = new ReadableStream({
    pull(controller) {
      if (!sentChunk) {
        sentChunk = true;
        controller.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"Partial before socket reset"}}]}\n\n'));
        return;
      }
      controller.error(new TypeError("socket reset"));
    }
  });
  const loop = new AgentLoop({
    providerRegistry: {
      openStream: async () => ({
        endpoint: { provider: "openai-compatible", model: "test-model" },
        response: new Response(body, { headers: { "content-type": "text/event-stream" } })
      })
    },
    providerConfig: { mode: "auto", endpoints: [] },
    toolRegistry: new ToolRegistry(),
    dispatcher,
    contextAssembler: new ContextAssembler()
  });
  const result = await loop.run({
    userId: "stream-reset-user",
    messages: [{ role: "user", content: "Hello" }],
    onDelta: (chunk) => partialChunks.push(chunk)
  });
  assert.equal(partialChunks.join(""), "Partial before socket reset");
  assert.equal(result.status, "stream_interrupted");
  assert.equal(result.code, "PROVIDER_STREAM_INTERRUPTED");
  assert.match(result.message, /Partial before socket reset/);
});
