// ContextDebt engine — pure, deterministic, unit-tested.
// Scores how much team context an issue carries, so a handoff never
// depends on one person's memory.

const DECISION_WORDS = ["decided", "decision", "agreed", "approved", "chosen", "will use", "go with"];
const RISK_WORDS = ["blocked", "waiting", "risk", "unknown", "tbd", "unclear", "depends"];

function textOf(adf) {
  if (!adf) return "";
  if (typeof adf === "string") return adf;
  let out = "";
  const walk = (n) => {
    if (!n || typeof n !== "object") return;
    if (n.type === "text" && n.text) out += n.text + " ";
    (n.content || []).forEach(walk);
  };
  walk(adf);
  return out.trim();
}

function daysSince(iso, now) {
  if (!iso) return null;
  const d = (now - new Date(iso).getTime()) / 86400000;
  return Number.isFinite(d) ? Math.max(0, Math.floor(d)) : null;
}

export function analyzeIssue(issue, now = Date.now()) {
  const f = issue.fields || {};
  const desc = textOf(f.description);
  const comments = (f.comment?.comments || []).map((c) => ({
    author: c.author?.displayName || "unknown",
    body: textOf(c.body),
    created: c.created,
  }));
  const allText = (desc + " " + comments.map((c) => c.body).join(" ")).toLowerCase();
  const links = f.issuelinks || [];
  const labels = f.labels || [];
  const staleDays = daysSince(f.updated, now);

  const checks = [
    { key: "owner", label: "Named owner", ok: !!f.assignee, weight: 15,
      fix: "Assign an owner so the next person knows who holds the context." },
    { key: "why", label: "Why it matters (description)", ok: desc.length >= 80, weight: 15,
      fix: "Add two sentences: the problem and who it hurts." },
    { key: "done", label: "Definition of done", ok: /acceptance|done when|success criteria/i.test(allText), weight: 15,
      fix: "Write an explicit 'Done when…' line." },
    { key: "decision", label: "Decision on record", ok: DECISION_WORDS.some((w) => allText.includes(w)), weight: 15,
      fix: "Record the decision and who agreed, in a comment." },
    { key: "links", label: "Linked context", ok: links.length > 0, weight: 10,
      fix: "Link the epic, design doc, or related issues." },
    { key: "due", label: "Due date", ok: !!f.duedate, weight: 10,
      fix: "Set a due date so staleness is visible." },
    { key: "fresh", label: "Touched in last 14 days", ok: staleDays !== null && staleDays <= 14, weight: 10,
      fix: "Post a status comment — silence reads as abandonment." },
    { key: "labels", label: "Labels for routing", ok: labels.length > 0, weight: 10,
      fix: "Add labels so agents and teammates can route it." },
  ];

  const score = checks.reduce((s, c) => s + (c.ok ? c.weight : 0), 0);
  const grade = score >= 85 ? "HANDOFF-READY" : score >= 60 ? "RISKY" : "CONTEXT DEBT";
  const risks = RISK_WORDS.filter((w) => allText.includes(w));
  const decisions = comments
    .filter((c) => DECISION_WORDS.some((w) => c.body.toLowerCase().includes(w)))
    .map((c) => ({ author: c.author, excerpt: c.body.slice(0, 180) }));

  return {
    key: issue.key,
    summary: f.summary || "(no summary)",
    status: f.status?.name || "unknown",
    owner: f.assignee?.displayName || null,
    score, grade, staleDays, risks, decisions,
    missing: checks.filter((c) => !c.ok).map(({ key, label, fix }) => ({ key, label, fix })),
    checks: checks.map(({ key, label, ok, weight }) => ({ key, label, ok, weight })),
  };
}

export function handoffBrief(a) {
  const lines = [
    `# Handoff brief — ${a.key}: ${a.summary}`,
    ``,
    `Context score: **${a.score}/100 (${a.grade})** · Status: ${a.status} · Owner: ${a.owner || "UNASSIGNED"}` +
      (a.staleDays !== null ? ` · Last touched ${a.staleDays}d ago` : ""),
    ``,
    `## Decisions on record`,
    ...(a.decisions.length
      ? a.decisions.map((d) => `- ${d.author}: “${d.excerpt}”`)
      : ["- None found. This is the debt: the why lives in someone's head."]),
    ``,
    `## Open risks mentioned`,
    a.risks.length ? a.risks.map((r) => `- ${r}`).join("\n") : "- None mentioned.",
    ``,
    `## Fix before handoff`,
    ...(a.missing.length
      ? a.missing.map((m) => `- [ ] ${m.label} — ${m.fix}`)
      : ["- Nothing. This issue can change hands today."]),
  ];
  return lines.join("\n");
}

export function portfolioReport(analyses) {
  const sorted = [...analyses].sort((x, y) => x.score - y.score);
  const avg = analyses.length
    ? Math.round(analyses.reduce((s, a) => s + a.score, 0) / analyses.length) : 0;
  return {
    count: analyses.length,
    averageScore: avg,
    debtCount: analyses.filter((a) => a.grade === "CONTEXT DEBT").length,
    readyCount: analyses.filter((a) => a.grade === "HANDOFF-READY").length,
    worst: sorted.slice(0, 5).map(({ key, summary, score, grade, owner }) =>
      ({ key, summary, score, grade, owner })),
  };
}

export { textOf };
