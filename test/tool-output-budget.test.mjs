import test from "node:test";
import assert from "node:assert/strict";
import { ToolRegistry } from "../src/tools/registry.mjs";
import { ToolDispatcher } from "../src/agent/toolDispatcher.mjs";

test("tool-specific evidence output budget remains bounded but exceeds the default 2,000 characters", async () => {
  const registry = new ToolRegistry();
  registry.register({
    id: "web.research",
    name: "Research",
    description: "Return bounded source evidence",
    scope: "web:read",
    risk: "read",
    trust: "external",
    network: true,
    externalAction: false,
    maxOutputChars: 12000,
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    handler: async () => ({ evidence: "e".repeat(5000) })
  });
  const dispatcher = new ToolDispatcher({
    registry,
    permissionStore: { list: async () => ["web:read"] },
    pendingActionStore: {},
    interceptAssets: false
  });
  const result = await dispatcher.dispatch({
    userId: "test-user",
    toolId: "web.research",
    args: {},
    turnId: "turn-1"
  });
  assert.equal(result.status, "completed");
  assert.ok(JSON.stringify(result.result).length > 2000);
  assert.doesNotMatch(JSON.stringify(result.result), /truncated/);
});
