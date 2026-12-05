import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { home } from "herdr";

const DIR_DEPTH = 4;
const FLAG_ORDER = [
  ["conflicted", "="], ["stashed", "$"], ["deleted", "✘"], ["renamed", "»"],
  ["modified", "!"], ["staged", "+"], ["untracked", "?"],
];

const seg = (text, color, bold) => div().flex_none().text_color(color).when(Boolean(bold), (e) => e.font_semibold()).child(text);

function relHome(path) {
  const h = home();
  if (!path || path === h) return "";
  return path.startsWith(`${h}/`) ? path.slice(h.length + 1) : path;
}

function lastParts(path, n) {
  return path.split("/").filter(Boolean).slice(-n).join("/");
}

export function dirLabel(cwd, repo) {
  if (!cwd) return "";
  if (repo?.top && (cwd === repo.top || cwd.startsWith(`${repo.top}/`))) {
    const name = repo.top.split("/").pop();
    return lastParts(`${name}${cwd.slice(repo.top.length)}`, DIR_DEPTH);
  }
  return relHome(cwd) ? lastParts(relHome(cwd), DIR_DEPTH) : "~";
}

function aheadBehind(r) {
  if (r.ahead && r.behind) return "⇕";
  return r.ahead ? "⇡" : r.behind ? "⇣" : "";
}

export function statusFlags(r) {
  return `${FLAG_ORDER.filter(([key]) => r[key]).map(([, mark]) => mark).join("")}${aheadBehind(r)}`;
}

function gitSegments(t, r, fallbackBranch) {
  const branch = r?.branch === "(detached)" ? "HEAD" : r?.branch ?? fallbackBranch;
  if (!branch) return [];
  const flags = r ? statusFlags(r) : "";
  return [
    seg("on", t.dim),
    h_flex().flex_none().gap(4).items_center()
      .child(svg("mods/workspace-chrome/branch.svg").size(12).text_color(t.ansi5))
      .child(seg(branch, t.ansi5, true)),
    flags ? seg(`[${flags}]`, t.ansi1, true) : null,
    r?.added ? seg(`+${r.added}`, t.ansi2, true) : null,
    r?.removed ? seg(`-${r.removed}`, t.ansi1, true) : null,
  ].filter(Boolean);
}

function pathSegment(t, cwd) {
  const rel = relHome(cwd);
  if (!rel) return null;
  return h_flex().min_w(0).gap(4).items_center().opacity(0.7)
    .child(svg("mods/files/folder.svg").size(12).flex_none().text_color(t.ansi6))
    .child(div().min_w(0).truncate().text_color(t.ansi6).child(rel));
}

export function promptLine(t, cwd, repo, fallbackBranch) {
  const dir = dirLabel(cwd, repo);
  const path = pathSegment(t, cwd);
  return h_flex().flex_1().min_w(0).gap(6).items_center().overflow_hidden()
    .when(Boolean(dir), (e) => e.child(seg(dir, t.ansi6, true)))
    .children(gitSegments(t, repo, fallbackBranch))
    .when(Boolean(path), (e) => e.child(div().w(4).flex_none()).child(path));
}
