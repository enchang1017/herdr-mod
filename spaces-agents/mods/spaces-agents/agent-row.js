import { div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { run } from "herdr";
import { duration } from "./util.js";
import { shortModel } from "./activity.js";
import { branchTail, gitChip, gitTip } from "./agent-git-view.js";

const SPIN = ["\u{25d0}", "\u{25d3}", "\u{25d1}", "\u{25d2}"];
const PULSE = ["\u{25cf}", "\u{25cb}"];
const TILE = 26;
const INDENT = TILE + 10;
const tint = (color, alpha) => `${String(color).slice(0, 7)}${alpha}`;

function programIcon(e, t) {
  const path = e.program?.icon || "icons/agent.svg";
  const tinted = e.program?.icon ? e.program.tint : true;
  return tinted ? svg(path).size(15).flex_none().text_color(t.foreground) : image(path).w(15).h(15).flex_none();
}

const STATUS_COLOR = { working: "working", blocked: "blocked", done: "done" };

function badge(e, t) {
  const key = STATUS_COLOR[e.status];
  if (!key) return null;
  const color = t[key] ?? t.accent;
  const mark = div().text_size(9).text_color(color);
  const inner = e.status === "working" ? mark.frames(SPIN, 140) : e.status === "blocked" ? mark.frames(PULSE, 650) : mark.child("\u{25cf}");
  return h_flex().absolute().right(-3).bottom(-3).size(13).rounded(7).bg(t.chrome).items_center().justify_center().child(inner);
}

function iconTile(e, t) {
  const key = STATUS_COLOR[e.status];
  const fill = key ? tint(t[key] ?? t.accent, "24") : (t.hover ?? t.border);
  const b = badge(e, t);
  return h_flex().relative().size(TILE).flex_none().rounded(8).bg(fill).items_center().justify_center()
    .child(programIcon(e, t))
    .when(Boolean(b), (el) => el.child(b));
}

function modelTag(e, t) {
  const model = shortModel(e.detail?.model);
  return model ? div().flex_none().text_size(11.5).text_color(t.dim).child(model) : null;
}

function age(e, now, t) {
  return e.since ? div().flex_none().text_size(11.5).text_color(t.dim).child(duration(now - e.since)) : null;
}

function nameLine(e, ctx) {
  const { t, now } = ctx;
  const idle = e.status === "idle" || !e.status;
  const model = modelTag(e, t);
  const when = age(e, now, t);
  return h_flex().h(TILE).gap(10).items_center()
    .child(iconTile(e, t))
    .child(div().flex_1().min_w(0).truncate().text_size(13.5).when(!idle, (el) => el.font_medium()).text_color(idle ? t.muted : t.foreground).child(e.label))
    .when(Boolean(model), (el) => el.child(model))
    .when(Boolean(when), (el) => el.child(when));
}

function metaLine(e, ctx) {
  const { t, spaceTop } = ctx;
  const shared = Boolean(e.git?.top) && e.git.top === spaceTop;
  const chips = [branchTail(e.git, t), shared ? null : gitChip(e.git, t)].filter(Boolean);
  if (!chips.length) return null;
  return h_flex().h(18).pl(INDENT).gap(10).items_center().text_size(11.5).children(chips);
}

function tipOf(e) {
  return [e.tip ?? e.label, ...gitTip(e)].filter(Boolean).join("\n");
}

export function agentRow(e, ctx) {
  const { t, focusedPane } = ctx;
  const on = e.pane === focusedPane;
  const meta = metaLine(e, ctx);
  return v_flex().id(`term-${e.pane}`).h(meta ? 54 : 38).flex_none().mt(2).ml(10).pl(8).pr(10).gap(2).justify_center().rounded(10)
    .when(on, (el) => el.bg(t.selected))
    .when(!on, (el) => el.hover((s) => s.bg(t.hover)))
    .cursor_pointer()
    .on_click(() => run("pane.focus", { pane: e.pane }))
    .when(Boolean(e.sessionId), (el) => el.on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); ctx.onAgentMenu(e); }))
    .tooltip(tipOf(e))
    .child(nameLine(e, ctx))
    .when(Boolean(meta), (el) => el.child(meta));
}
