import test from "node:test";
import assert from "node:assert/strict";
import { isSimpleChatTurn } from "../src/agent/contextAssembler.mjs";

test("short conversational questions remain simple when project or dashboard context is attached", () => {
  assert.equal(isSimpleChatTurn({
    userText: "What does this mean?",
    selectedTools: [],
    hasProject: true,
    hasDashboardContext: true
  }), true);
});

test("tool-backed, long, coded, and explicitly complex requests remain on the agent path", () => {
  assert.equal(isSimpleChatTurn({ userText: "What is on my calendar?", selectedTools: [{ id: "calendar.read" }] }), false);
  assert.equal(isSimpleChatTurn({ userText: "x".repeat(161) }), false);
  assert.equal(isSimpleChatTurn({ userText: "Can you implement a new feature?" }), false);
  assert.equal(isSimpleChatTurn({ userText: "Read https://example.com" }), false);
});
