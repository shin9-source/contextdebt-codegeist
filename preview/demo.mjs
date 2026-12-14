import { analyzeIssue, handoffBrief, portfolioReport } from "../src/lib/engine.js";
const adf = (t) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: t }] }] });
const issues = [
  { key: "OPS-42", fields: { summary: "Migrate billing retries", status: { name: "In Progress" },
    assignee: { displayName: "Sari" },
    description: adf("Retries fail silently and finance reconciles by hand every Friday. Acceptance: done when failed retries alert within 5 minutes."),
    comment: { comments: [{ author: { displayName: "Bima" }, body: adf("Decided: we will use queue-based retry, approved by finance.") }] },
    issuelinks: [{ id: "1" }], labels: ["billing"], duedate: "2026-12-20", updated: new Date().toISOString() } },
  { key: "OPS-7", fields: { summary: "Fix thing", status: { name: "To Do" }, updated: "2026-10-01T00:00:00Z" } },
];
for (const i of issues) { const a = analyzeIssue(i); console.log(handoffBrief(a), "\n---"); }
console.log(JSON.stringify(portfolioReport(issues.map((i) => analyzeIssue(i))), null, 2));
