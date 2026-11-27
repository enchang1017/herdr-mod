import { setShared, shared } from "herdr";
import { describe } from "./activity.js";

export const AGENTS_KEY = "spaces-agents.agents";

const base = (path) => String(path ?? "").replace(/\/+$/, "").split("/").pop();

function gitOf(g) {
  if (!g) return null;
  return {
    branch: g.branch,
    added: g.added,
    removed: g.removed,
    untracked: g.untracked,
    unpushed: g.upstream ? g.ahead : g.unpushed,
    behind: g.behind,
    branches: g.branches,
    worktrees: g.worktrees.map((w) => ({ name: base(w.path), branch: w.branch, dirty: w.dirty })),
  };
}

function detailOf(e) {
  const d = e.detail;
  return {
    sessionId: e.sessionId,
    model: d?.model ?? null,
    cost: d?.cost?.usd ?? null,
    wrote: d?.cost ? { added: d.cost.added ?? 0, removed: d.cost.removed ?? 0 } : null,
    ctx: typeof e.ctx === "number" ? Math.round(e.ctx) : null,
    activity: describe(d?.activity),
    prompt: e.talk?.prompt ?? d?.prompt ?? null,
    reply: e.talk?.reply ?? d?.reply ?? null,
    waiting: typeof e.hint === "string" ? e.hint : null,
    git: gitOf(e.git),
  };
}

export function publishAgents(entries) {
  const next = Object.fromEntries(entries.filter((e) => e.kind === "agent" && e.terminal).map((e) => [e.terminal, detailOf(e)]));
  if (JSON.stringify(next) !== JSON.stringify(shared(AGENTS_KEY) ?? {})) setShared(AGENTS_KEY, next);
}
