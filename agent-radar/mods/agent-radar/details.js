import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { shared } from "herdr";
import { ICONS, icon } from "./kit.js";

const AGENTS_KEY = "spaces-agents.agents";
const SHIP_KEY = "change-radar.ship";
const LABEL_W = 70;
const MAX_BRANCHES = 3;
const CTX_HOT = 85;

export function detailOf(address) {
  const all = shared(AGENTS_KEY);
  return all && typeof all === "object" ? all[address] ?? null : null;
}

function money(usd) {
  if (typeof usd !== "number" || !Number.isFinite(usd) || usd <= 0) return null;
  return usd < 10 ? `$${usd.toFixed(2)}` : `$${Math.round(usd)}`;
}

const span = (text, color) => div().flex_none().text_color(color).child(text);
const dot = (t) => span("·", t.dim);

function field(t, label, labelColor, ...lines) {
  return h_flex().gap(12).items_start().min_w(0)
    .child(div().w(LABEL_W).flex_none().text_size(12).text_color(labelColor ?? t.dim).child(label))
    .child(v_flex().flex_1().min_w(0).gap(4).children(lines));
}

function plain(text) {
  return String(text)
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|`)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function sentence(text, color) {
  return div().min_w(0).truncate().text_size(13).text_color(color).child(plain(text));
}

function nowField(t, item, d) {
  if (item.status === "blocked") return field(t, "Waiting", t.blocked, sentence(d.waiting || "for you", t.blocked));
  if (item.status === "working" && d.activity) return field(t, "Doing", t.working, sentence(d.activity, t.foreground));
  return d.reply ? field(t, item.status === "working" ? "Latest" : "Replied", null, sentence(d.reply, t.foreground)) : null;
}

function diffParts(t, g) {
  const parts = [
    g.added || g.removed ? [span(`+${g.added}`, t.ansi2), span(`−${g.removed}`, t.ansi1)] : [],
    g.untracked ? [span(`?${g.untracked}`, t.dim)] : [],
    g.unpushed ? [span(`↑${g.unpushed} unpushed`, t.ansi2)] : [],
    g.behind ? [span(`↓${g.behind}`, t.ansi1)] : [],
  ].flat();
  return parts.length ? parts : [span("clean", t.dim)];
}

function gitField(t, g) {
  if (!g?.branch) return null;
  const head = h_flex().gap(8).items_center().text_size(12.5)
    .child(icon(ICONS.tab, 13, t.muted))
    .child(span(g.branch, t.foreground))
    .children(diffParts(t, g));
  const made = g.branches.filter((b) => b !== g.branch);
  const madeLine = made.length
    ? h_flex().gap(6).items_center().text_size(12).min_w(0)
      .child(span("made", t.dim))
      .child(div().min_w(0).truncate().text_color(t.ansi5).child(made.slice(0, MAX_BRANCHES).join(", ")))
      .when(made.length > MAX_BRANCHES, (e) => e.child(span(`+${made.length - MAX_BRANCHES}`, t.dim)))
    : null;
  const trees = g.worktrees.map((w) => h_flex().gap(8).items_center().text_size(12)
    .child(icon(ICONS.space, 13, w.dirty ? t.working : t.muted))
    .child(span(w.name, t.foreground))
    .child(span(w.branch ?? "detached", t.dim))
    .when(w.dirty > 0, (e) => e.child(span(`${w.dirty} changed`, t.working))));
  return field(t, "Git", null, head, ...[madeLine, ...trees].filter(Boolean));
}

function ciPart(t, sessionId) {
  const ship = sessionId ? shared(SHIP_KEY)?.[sessionId] : null;
  if (!ship) return null;
  return ship.state === "failed" ? span("CI failed", t.ansi1) : span("CI running", t.working);
}

function sessionField(t, d) {
  const parts = [
    d.model ? span(d.model, t.foreground) : null,
    money(d.cost) ? span(money(d.cost), t.foreground) : null,
    typeof d.ctx === "number" ? span(`ctx ${d.ctx}%`, d.ctx >= CTX_HOT ? t.working : t.foreground) : null,
    d.wrote && (d.wrote.added || d.wrote.removed) ? span(`wrote +${d.wrote.added} −${d.wrote.removed}`, t.muted) : null,
    ciPart(t, d.sessionId),
  ].filter(Boolean);
  if (!parts.length) return null;
  const row = parts.flatMap((p, i) => (i ? [dot(t), p] : [p]));
  return field(t, "Session", null, h_flex().gap(8).items_center().text_size(12.5).flex_wrap().children(row));
}

export function detailBlock(t, item) {
  const d = detailOf(item.address);
  if (!d) return null;
  const talk = [d.prompt ? field(t, "Asked", null, sentence(d.prompt, t.muted)) : null, nowField(t, item, d)].filter(Boolean);
  const facts = [gitField(t, d.git), sessionField(t, d)].filter(Boolean);
  if (!talk.length && !facts.length) return null;
  return v_flex().pl(52).gap(10).min_w(0)
    .when(talk.length > 0, (e) => e.child(v_flex().gap(6).children(talk)))
    .when(talk.length > 0 && facts.length > 0, (e) => e.child(div().h(1).bg(t.border)))
    .when(facts.length > 0, (e) => e.child(v_flex().gap(6).children(facts)));
}
