import { exec } from "herdr";

const SCRIPT = `cd "$1" 2>/dev/null || exit 0
g() { git --no-optional-locks -c core.fsmonitor=false "$@"; }
top=$(g rev-parse --show-toplevel 2>/dev/null) || exit 0
echo "@top $top"
echo "@stash $(g rev-list --walk-reflogs --count refs/stash 2>/dev/null)"
echo "@status"; g status --porcelain=v2 --branch
echo "@diff"; g diff HEAD --numstat 2>/dev/null`;

const STALE_MS = 3000;
const cache = new Map();

function sections(stdout) {
  return stdout.split("\n").reduce((acc, line) => {
    const head = line.match(/^@(\w+)(?: (.*))?$/);
    if (head) return { ...acc, current: head[1], [head[1]]: head[2] !== undefined ? [head[2]] : [] };
    if (!acc.current || !line) return acc;
    return { ...acc, [acc.current]: [...acc[acc.current], line] };
  }, { current: null });
}

function entryFlags(acc, line) {
  if (line.startsWith("? ")) return { ...acc, untracked: true };
  if (line.startsWith("u ")) return { ...acc, conflicted: true };
  if (!/^[12] /.test(line)) return acc;
  const [x, y] = line.slice(2, 4);
  return {
    ...acc,
    staged: acc.staged || (x !== "." && x !== "D"),
    modified: acc.modified || y === "M",
    deleted: acc.deleted || x === "D" || y === "D",
    renamed: acc.renamed || line.startsWith("2 "),
  };
}

function parseStatus(lines) {
  return lines.reduce((acc, line) => {
    if (line.startsWith("# branch.head ")) return { ...acc, branch: line.slice(14) };
    if (line.startsWith("# branch.ab ")) {
      const [ahead, behind] = line.slice(12).split(" ").map((n) => Math.abs(parseInt(n, 10)) || 0);
      return { ...acc, ahead, behind };
    }
    return entryFlags(acc, line);
  }, { branch: null, ahead: 0, behind: 0 });
}

function parseDiff(lines) {
  return lines.reduce((acc, line) => {
    const [a, r] = line.split("\t");
    return { added: acc.added + (parseInt(a, 10) || 0), removed: acc.removed + (parseInt(r, 10) || 0) };
  }, { added: 0, removed: 0 });
}

function parse(stdout) {
  const s = sections(stdout);
  if (!s.top) return null;
  return {
    top: s.top[0],
    stashed: (parseInt(s.stash?.[0], 10) || 0) > 0,
    ...parseStatus(s.status ?? []),
    ...parseDiff(s.diff ?? []),
  };
}

export function repoOf(cwd) {
  return cwd ? cache.get(cwd)?.data ?? null : null;
}

export function refreshRepo(cwd, cx) {
  const entry = cache.get(cwd);
  if (!cwd || entry?.busy || (entry && Date.now() - entry.at < STALE_MS)) return;
  cache.set(cwd, { ...entry, busy: true });
  cx.spawn(async (cx) => {
    try {
      const r = await exec("sh", ["-c", SCRIPT, "sh", cwd]);
      if (r.code !== 0) throw new Error((r.stderr || r.stdout).trim());
      cache.set(cwd, { data: parse(r.stdout), at: Date.now(), busy: false, error: null });
    } catch (err) {
      cache.set(cwd, { data: entry?.data ?? null, at: Date.now(), busy: false, error: `git status in ${cwd} failed: ${err?.message ?? err}` });
    }
    cx.notify();
  });
}

export function repoError(cwd) {
  return cwd ? cache.get(cwd)?.error ?? null : null;
}
