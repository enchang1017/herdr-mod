import { View, div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, props, run, theme, window } from "herdr";
import { refreshRepo, repoError, repoOf } from "./git.js";
import { promptLine } from "./prompt.js";

const POLL_MS = 3000;
const AWAY_EVERY = 10;
const awake = () => window()?.active !== false;

function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

function programInk(base, background) {
  const rgb = [1, 3, 5].map((i) => parseInt(background.slice(i, i + 2), 16));
  const linear = (c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
  const light = 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2]);
  const ink = (light + 0.05) / 0.05 >= 1.05 / (light + 0.05) ? 0 : 255;
  const mix = (w) => `#${rgb.map((c) => Math.round(c + (ink - c) * w).toString(16).padStart(2, "0")).join("")}`;
  const foreground = mix(1);
  return { ...base, foreground, muted: foreground, dim: mix(0.78), hover: mix(0.12), accent: foreground, working: foreground, blocked: foreground, done: foreground };
}

function nameOf(p) {
  const title = p.title && p.title !== p.terminal && !/^t\d+$/.test(p.title) ? p.title : null;
  return p.name || ((p.program?.agent || p.program?.shell) && p.program.name) || title || p.program?.name || "terminal";
}

function statusMark(t, st) {
  if (st === "working") return svg("mods/workspace-chrome/spinner.svg").size(12).flex_none().text_color(t.working).spin(900);
  if (st === "blocked") return div().flex_none().px(6).h(18).flex().items_center().rounded(5).bg(`${t.blocked}26`).text_size(10.5).font_semibold().text_color(t.blocked).child("Needs you");
  if (st === "done") return div().size(7).flex_none().rounded(4).bg(t.done);
  return null;
}

function zoomChip(t, p, all) {
  return h_flex().id(`pp-zoomed-${p.pane}`).flex_none().h(20).px(7).gap(5).items_center().rounded(6)
    .bg(`${t.accent}24`).text_size(11).font_medium().text_color(t.accent).cursor_pointer()
    .hover((s) => s.bg(`${t.accent}38`)).tooltip("Show all panes")
    .on_click((_e, cx) => { cx.stop_propagation(); run("pane.zoom", { pane: p.pane }); })
    .child(svg("mods/pane/unzoom.svg").size(12))
    .child(`Zoomed · ${all.filter((o) => o.tab === p.tab).length} panes`);
}

export default class PromptPane extends View {
  init(_props, cx) {
    this.hovered = false;
    this.ticks = 0;
    cx.timer.after(50, (cx) => this.refresh(cx));
    cx.timer.every(POLL_MS, (cx) => {
      this.ticks += 1;
      if (awake() || this.ticks % AWAY_EVERY === 0) this.refresh(cx);
    });
  }

  refresh(cx) {
    const p = this.pane();
    if (p?.cwd) refreshRepo(p.cwd, cx);
  }

  pane() {
    const id = props()?.pane;
    return panes().find((p) => p.pane === id) ?? null;
  }

  button(t, id, name, command, args) {
    return div().id(id).p(3).rounded(4).text_color(t.dim)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_click((_e, cx) => { cx.stop_propagation(); run(command, args); })
      .child(svg(`mods/pane/${name}.svg`).size(14));
  }

  hoverButtons(t, p) {
    const pane = p.pane;
    return [
      this.button(t, `pp-r-${pane}`, "split-right", "pane.split", { direction: "right", pane }),
      this.button(t, `pp-d-${pane}`, "split-down", "pane.split", { direction: "down", pane }),
      this.button(t, `pp-z-${pane}`, p.zoomed ? "unzoom" : "zoom", "pane.zoom", { pane }),
      this.button(t, `pp-x-${pane}`, "close", "pane.close", { pane }),
    ];
  }

  render() {
    const p = this.pane();
    if (!p) return div();
    const background = p.program_background;
    const t = background ? programInk(theme(), background) : theme();
    const pic = icon(p.program, 14, p.focused ? t.foreground : t.dim);
    const mark = statusMark(t, p.status);
    const error = repoError(p.cwd);
    return h_flex().id(`prompt-pane-${p.pane}`).size_full().px(14).gap(10).items_center()
      .when(!background, (el) => el.bg(t.background))
      .text_size(12.5)
      .on_hover((hovered, cx) => { this.hovered = hovered; cx.notify(); })
      .on_click(() => run("pane.focus", { pane: p.pane }))
      .when(Boolean(error), (el) => el.tooltip(error))
      .when(Boolean(pic), (el) => el.child(div().flex_none().opacity(p.focused || background ? 1 : 0.6).child(pic)))
      .child(div().flex_none().truncate().max_w(220).font_medium().text_color(p.focused ? t.foreground : t.muted).child(nameOf(p)))
      .when(p.zoomed, (el) => el.child(zoomChip(t, p, panes())))
      .child(promptLine(t, p.cwd, repoOf(p.cwd), p.branch))
      .when(Boolean(mark), (el) => el.child(mark))
      .when(this.hovered, (el) => el.children(this.hoverButtons(t, p)));
  }
}
