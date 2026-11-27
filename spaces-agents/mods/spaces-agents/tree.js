import { div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { run } from "herdr";
import { chevron, statusDot } from "./rows.js";
import { givenTabName, liveTitle, setOpen, shortName, showShells, urgent } from "./util.js";
import { agentRow } from "./agent-row.js";

function programOf(p, native, claude) {
  const own = native?.program ?? p.program ?? null;
  if (claude && own?.key !== "claude") return { key: "claude", name: "Claude Code", icon: "icons/claude.svg", tint: false, agent: true };
  return own;
}

function staleReport(native, claude) {
  return Boolean(native && claude) && !/^claude/.test(native.app ?? native.program?.key ?? "");
}

function agentEntry(p, tab, native, claude, deps) {
  const program = programOf(p, native, claude);
  const title = program?.name ?? "Agent";
  const own = deps.terminalName(p.terminal);
  const fallback = claude ? claude.name : own || native.title || native.tab_name || "agent";
  const name = givenTabName(tab, program) || liveTitle(p.title, program, p.terminal) || fallback;
  const reported = native?.status ?? claude?.status ?? null;
  const status = reported === "idle" && deps.unread.has(p.terminal) ? "done" : reported;
  return { kind: "agent", program, pane: p.pane, tab: p.tab, terminal: p.terminal, label: shortName(name, tab.name), tip: `${title} · ${name}`, status, since: claude?.since ?? null, hint: claude?.waitingFor ?? null,
    sessionId: claude?.sessionId ?? null, cwd: claude?.cwd ?? null, ctx: deps.usage.context(claude?.sessionId), detail: deps.usage.detail(claude?.sessionId), git: deps.agentGit.get(claude?.sessionId, claude?.cwd), talk: deps.agentGit.talk(claude?.sessionId) };
}

export function entriesOf(tab, ps, native, deps) {
  return ps.filter((p) => p.tab === tab.id && p.terminal).map((p) => {
    const c = deps.claude.info(p.terminal);
    const reported = native.get(p.terminal);
    const n = staleReport(reported, c) ? null : reported;
    if (n || c) return agentEntry(p, tab, n, c, deps);
    const kind = p.program?.shell ? "shell" : "program";
    return { kind, program: p.program ?? null, pane: p.pane, terminal: p.terminal, label: p.program?.name || p.title || p.terminal, status: null, since: null, hint: null, ctx: null };
  });
}

export function visible(entries) {
  return showShells() ? entries : entries.filter((e) => e.kind !== "shell");
}

function icon(e, t) {
  const fallback = e.kind === "agent" ? "icons/agent.svg" : e.kind === "shell" ? "icons/shell.svg" : "icons/program.svg";
  const path = e.program?.icon || fallback;
  const tinted = e.program?.icon ? e.program.tint : true;
  return tinted ? svg(path).size(14).flex_none().text_color(e.kind === "agent" ? t.foreground : t.muted) : image(path).w(14).h(14).flex_none();
}

function terminalRow(e, ctx) {
  if (e.kind === "agent") return [agentRow(e, ctx)];
  const { t, focusedPane } = ctx;
  const on = e.pane === focusedPane;
  const row = h_flex().id(`term-${e.pane}`).h(30).flex_none().mt(2).ml(10).pl(8).pr(10).gap(10).items_center().rounded(10).text_size(13)
    .when(on, (el) => el.bg(t.selected))
    .when(!on, (el) => el.hover((s) => s.bg(t.hover)))
    .cursor_pointer()
    .on_click(() => run("pane.focus", { pane: e.pane }))
    .tooltip(e.tip ?? e.label)
    .child(h_flex().w(26).flex_none().justify_center().child(icon(e, t)))
    .child(div().flex_1().min_w(0).truncate().text_color(t.muted).child(e.label));
  return [row];
}

function tabSummary(entries, t) {
  const agents = entries.filter((e) => e.kind === "agent");
  const top = urgent(agents.map((e) => e.status));
  return h_flex().flex_none().gap(5).items_center()
    .when(agents.length > 0, (el) => el.child(div().text_size(11).text_color(t.dim).child(String(agents.length))))
    .when(Boolean(top), (el) => el.child(statusDot(top, t)));
}

function tabRow(space, tab, shown, open, t) {
  const label = /^\d+$/.test(tab.name) ? `Tab ${tab.name}` : tab.name;
  return h_flex().id(`tab-${tab.id}`).h(24).flex_none().pl(22).pr(8).gap(4).items_center().rounded(7).text_size(12)
    .hover((s) => s.bg(t.hover))
    .cursor_pointer()
    .on_click(() => {
      if (!space.active) run("space.select", { id: space.id });
      run("tab.select", { id: tab.id });
    })
    .child(shown.length ? chevron(`tab-fold-${tab.id}`, open, t, () => setOpen(tab.id, !open)) : div().w(17).flex_none())
    .child(div().flex_1().min_w(0).truncate().text_color(space.active && tab.active ? t.foreground : t.muted).child(label))
    .when(!open, (el) => el.child(tabSummary(shown, t)));
}

export function tabTree(space, tabs, ctx) {
  return tabs.flatMap(({ tab, entries }) => {
    const shown = visible(entries);
    if (!shown.length) return [tabRow(space, tab, shown, true, ctx.t)];
    return shown.flatMap((e) => terminalRow(e, ctx));
  });
}
