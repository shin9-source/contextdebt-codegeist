import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeIssue, handoffBrief, portfolioReport } from "../src/lib/engine.js";

const NOW = new Date("2026-12-14T00:00:00Z").getTime();
const adf = (t) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: t }] }] });

const rich = {
  key: "OPS-42",
  fields: {
    summary: "Migrate billing retries",
    status: { name: "In Progress" },
    assignee: { displayName: "Sari" },
    description: adf("Retries fail silently and finance reconciles by hand every Friday. " +
      "Acceptance: done when failed retries alert in Slack within 5 minutes."),
    comment: { comments: [
      { author: { displayName: "Bima" }, created: "2026-12-10T00:00:00Z",
        body: adf("Decided: we will use the queue-based retry, approved by finance.") },
    ]},
    issuelinks: [{ id: "1" }], labels: ["billing"],
    duedate: "2026-12-20", updated: "2026-12-12T00:00:00Z",
  },
};

const bare = {
  key: "OPS-7",
  fields: { summary: "Fix thing", status: { name: "To Do" }, updated: "2026-10-01T00:00:00Z" },
};

test("rich issue is handoff-ready", () => {
  const a = analyzeIssue(rich, NOW);
  assert.equal(a.score, 100);
  assert.equal(a.grade, "HANDOFF-READY");
  assert.equal(a.decisions.length, 1);
  assert.equal(a.missing.length, 0);
});

test("bare issue is context debt with named fixes", () => {
  const a = analyzeIssue(bare, NOW);
  assert.equal(a.score, 0);
  assert.equal(a.grade, "CONTEXT DEBT");
  assert.ok(a.missing.some((m) => m.key === "owner"));
  assert.ok(a.missing.some((m) => m.key === "decision"));
});

test("brief cites score, decision, checklist", () => {
  const b = handoffBrief(analyzeIssue(rich, NOW));
  assert.match(b, /100\/100/);
  assert.match(b, /queue-based retry/);
  assert.match(b, /can change hands today/);
});

test("portfolio ranks worst first", () => {
  const r = portfolioReport([analyzeIssue(rich, NOW), analyzeIssue(bare, NOW)]);
  assert.equal(r.averageScore, 50);
  assert.equal(r.debtCount, 1);
  assert.equal(r.worst[0].key, "OPS-7");
});
