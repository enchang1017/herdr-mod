import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";

const base = (path) => String(path ?? "").replace(/\/+$/, "").split("/").pop();

const unpushedOf = (g) => (g.upstream ? g.ahead : g.unpushed);

export function gitChip(g, t) {
  if (!g) return null;
  const edited = g.added > 0 || g.removed > 0;
  const ahead = unpushedOf(g);
  if (!edited && !g.untracked && !ahead) return null;
  return h_flex().flex_none().gap(4).text_size(11.5)
    .when(edited, (el) => el.child(div().text_color(t.ansi2).child(`+${g.added}`)).child(div().text_color(t.ansi1).child(`−${g.removed}`)))
    .when(g.untracked > 0, (el) => el.child(div().text_color(t.dim).child(`?${g.untracked}`)))
    .when(ahead > 0, (el) => el.child(div().text_color(t.ansi2).child(`↑${ahead}`)));
}

export function spaceDirty(g, t) {
  return g ? gitChip({ ...g, ahead: 0, unpushed: g.upstream ? 0 : g.unpushed }, t) : null;
}

export function branchTail(g, t) {
  const branches = g?.branches?.length ?? 0;
  const worktrees = g?.worktrees?.length ?? 0;
  if (!branches && !worktrees) return null;
  const busy = g.worktrees.some((w) => w.dirty > 0);
  const color = busy ? t.working : t.dim;
  return h_flex().flex_none().gap(3).items_center().text_size(11.5).text_color(color)
    .child(svg("mods/workspace-chrome/branch.svg").size(12).text_color(color))
    .child(div().child(String(branches)))
    .when(worktrees > 0, (el) => el.child(svg("mods/spaces-agents/icons/folder-git-2.svg").ml(6).size(12).text_color(color)).child(div().child(String(worktrees))));
}

function statusLine(g) {
  if (!g?.branch) return null;
  const parts = [
    g.added || g.removed ? `+${g.added} −${g.removed} uncommitted` : null,
    g.untracked ? `${g.untracked} untracked` : null,
    unpushedOf(g) ? `${unpushedOf(g)} unpushed` : null,
  ].filter(Boolean);
  return `on ${g.branch}${parts.length ? ` — ${parts.join(", ")}` : ", clean"}`;
}

export function gitTip(e) {
  const g = e.git;
  const wrote = e.detail?.cost;
  const lines = [
    statusLine(g),
    g?.branches?.length ? `branches it made: ${g.branches.join(", ")}` : null,
    ...(g?.worktrees ?? []).map((w) => `worktree ${base(w.path)} (${w.branch ?? "detached"}${w.dirty ? `, ${w.dirty} changed` : ""})`),
    wrote && (wrote.added || wrote.removed) ? `session wrote +${wrote.added ?? 0} −${wrote.removed ?? 0}` : null,
  ];
  return lines.filter(Boolean);
}
