import Resolver from "@forge/resolver";
import api, { route } from "@forge/api";
import { analyzeIssue, handoffBrief, portfolioReport } from "./lib/engine.js";

const FIELDS = "summary,status,assignee,description,comment,issuelinks,labels,duedate,updated";

async function fetchIssue(issueKey) {
  const res = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=${FIELDS}`);
  if (!res.ok) throw new Error(`Jira returned ${res.status} for ${issueKey}`);
  return res.json();
}

async function fetchProjectIssues(projectKey) {
  const jql = encodeURIComponent(`project = ${projectKey} AND statusCategory != Done ORDER BY updated ASC`);
  const res = await api.asUser().requestJira(
    route`/rest/api/3/search/jql?jql=${jql}&maxResults=50&fields=${FIELDS}`);
  if (!res.ok) throw new Error(`Jira returned ${res.status} for project ${projectKey}`);
  const data = await res.json();
  return data.issues || [];
}

// --- UI Kit resolver (issue panel + global page) ---
const resolver = new Resolver();
resolver.define("getAnalysis", async (req) => {
  const issueKey = req.payload?.issueKey || req.context?.extension?.issue?.key;
  if (!issueKey) return { error: "Open an issue to see its context score." };
  const issue = await fetchIssue(issueKey);
  const analysis = analyzeIssue(issue);
  return { analysis, brief: handoffBrief(analysis) };
});
resolver.define("getPortfolio", async (req) => {
  const projectKey = req.payload?.projectKey;
  if (!projectKey) return { error: "Enter a project key, e.g. OPS." };
  const issues = await fetchProjectIssues(projectKey);
  return portfolioReport(issues.map((i) => analyzeIssue(i)));
});
export const handler = resolver.getDefinitions();

// --- Rovo agent + MCP actions (same engine, three surfaces) ---
export async function scoreIssue(payload) {
  const issue = await fetchIssue(payload.issueKey);
  const a = analyzeIssue(issue);
  return `${a.key} context score ${a.score}/100 (${a.grade}). ` +
    `Owner: ${a.owner || "unassigned"}. Missing: ` +
    (a.missing.map((m) => m.label).join(", ") || "nothing — handoff-ready") + ".";
}

export async function makeHandoffBrief(payload) {
  const issue = await fetchIssue(payload.issueKey);
  return handoffBrief(analyzeIssue(issue));
}

export async function scanProjectDebt(payload) {
  const issues = await fetchProjectIssues(payload.projectKey);
  const r = portfolioReport(issues.map((i) => analyzeIssue(i)));
  return `Project ${payload.projectKey}: ${r.count} open issues, average context ` +
    `${r.averageScore}/100, ${r.debtCount} in context debt, ${r.readyCount} handoff-ready. ` +
    `Worst: ` + r.worst.map((w) => `${w.key} (${w.score})`).join(", ") + ".";
}
