# ContextDebt — Handoff Radar for Jira

**Knowledge walks out. Context stays.**

Built for **Atlassian Codegeist 2026** · Category: *Apps for Business Teams* ·
Bonus entered: *Best Agents (Rovo)* (MCP tools included via `rovo:mcp`).

Half of Jira is memory living in one person's head. When that person rotates,
goes on leave, or leaves, the work stalls — not because the code is missing,
but because the *why* is. ContextDebt scores how much team context every issue
actually carries, names exactly what is missing, and writes the handoff brief
before knowledge walks out the door.

## One engine, three surfaces
- **Jira issue panel + global page** (UI Kit): 0–100 context score, grade
  (HANDOFF-READY / RISKY / CONTEXT DEBT), checklist, one-click handoff brief.
- **Rovo agent** (`rovo:agent`): "Can this issue change hands today?" —
  answers with the score and the specific missing items, never invented context.
- **MCP tools** (`rovo:mcp`): `score-issue`, `make-handoff-brief`,
  `scan-project-debt` for Rovo Studio and third-party agents.

## The score (deterministic, no LLM cost)
Owner 15 · Why it matters 15 · Definition of done 15 · Decision on record 15 ·
Linked context 10 · Due date 10 · Freshness ≤14d 10 · Labels 10.
Decisions and risks are mined from comments; every missing item ships with a
concrete fix. The engine is pure and unit-tested (`npm test`, 4/4).

## Run it
```bash
npm test          # engine tests
npm run demo      # scored briefs for a rich vs bare issue
forge register    # writes the real app id into manifest.yml
forge deploy && forge install
```
Scopes: `read:jira-work`, `storage:app`. No external egress, no Forge LLM calls.
