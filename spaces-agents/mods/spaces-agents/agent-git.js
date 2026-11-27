import { appHome, exec } from "herdr";

const STATUS = `cd "$1" 2>/dev/null || exit 0
g() { git --no-optional-locks -c core.fsmonitor=false "$@"; }
g rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0
echo "@top $(g rev-parse --show-toplevel)"
echo "@status"; g status --porcelain=v2 --branch
echo "@diff"; g diff HEAD --numstat
if ! g rev-parse -q --verify '@{u}' >/dev/null 2>&1; then
  base=$(g symbolic-ref -q --short refs/remotes/origin/HEAD 2>/dev/null)
  [ -n "$base" ] && echo "@unpushed $(g rev-list --count "$base..HEAD" 2>/dev/null)"
fi
echo "@heads"; g for-each-ref --format='%(refname:short)' refs/heads
echo "@worktrees"
g worktree list --porcelain | awk '/^worktree /{if(p!="")print p "\\t" b; p=substr($0,10); b=""} /^branch /{b=substr($0,19)} END{if(p!="")print p "\\t" b}'
echo "@dirty"
g worktree list --porcelain | sed -n 's/^worktree //p' | tail -n +2 | while IFS= read -r p; do
  printf '%s\\t%s\\n' "$(git -C "$p" --no-optional-locks status --porcelain 2>/dev/null | wc -l | tr -d ' ')" "$p"
done`;

const SCAN = `f=""
for c in "$HOME"/.claude/projects/*/"$1".jsonl; do [ -f "$c" ] && { f=$c; break; }; done
[ -n "$f" ] || exit 0
size=$(wc -c < "$f" | tr -d ' ')
off=$2
[ "$size" -lt "$off" ] && off=0
echo "@size $size"
echo "@from $off"
[ "$size" -gt "$off" ] || exit 0
tail -c +$((off + 1)) "$f" | LC_ALL=C grep -oE '(checkout -b|switch -c|worktree add [^"\\\\]* -b) +[A-Za-z0-9._/-]+|(worktree add( +-[a-zA-Z]+)* +|cd +|-C +)[^ "\\\\;&|)]+' | sort -u
echo "@talk"
J=$(command -v jq || echo /usr/bin/jq)
tail -c +$((off + 1)) "$f" | "$J" -Rnc -f "$3" 2>/dev/null`;

const SID = /^[\w-]+$/;
const TALK_FILTER = () => `${appHome()}/mods/spaces-agents/talk.jq`;

function parseTalk(line) {
  try {
    const v = JSON.parse(line ?? "null");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

const text = (v) => (typeof v === "string" && v ? v : null);
const TRUNK = /^(main|master)$/;
const base = (path) => String(path ?? "").replace(/\/+$/, "").split("/").pop();

function sections(stdout) {
  return stdout.split("\n").reduce((acc, line) => {
    const head = line.match(/^@(\w+)(?: (.*))?$/);
    if (head) return { ...acc, current: head[1], [head[1]]: head[2] !== undefined ? [head[2]] : [] };
    if (!acc.current || !line) return acc;
    return { ...acc, [acc.current]: [...acc[acc.current], line] };
  }, { current: null });
}

function parseStatus(lines) {
  return lines.reduce((acc, line) => {
    if (line.startsWith("# branch.head ")) return { ...acc, branch: line.slice(14) };
    if (line.startsWith("# branch.ab ")) {
      const [a, b] = line.slice(12).split(" ").map((n) => Math.abs(parseInt(n, 10)) || 0);
      return { ...acc, upstream: true, ahead: a, behind: b };
    }
    if (line.startsWith("? ")) return { ...acc, untracked: acc.untracked + 1 };
    if (/^[12u] /.test(line)) return { ...acc, changed: acc.changed + 1 };
    return acc;
  }, { branch: null, upstream: false, ahead: 0, behind: 0, untracked: 0, changed: 0 });
}

function parseDiff(lines) {
  return lines.reduce((acc, line) => {
    const [a, r] = line.split("\t");
    return { added: acc.added + (parseInt(a, 10) || 0), removed: acc.removed + (parseInt(r, 10) || 0) };
  }, { added: 0, removed: 0 });
}

function parseRepo(stdout) {
  const s = sections(stdout);
  if (!s.status) return null;
  const dirty = Object.fromEntries((s.dirty ?? []).map((l) => l.split("\t")).map(([n, p]) => [p, parseInt(n, 10) || 0]));
  const worktrees = (s.worktrees ?? []).map((l) => l.split("\t")).map(([path, branch], i) => ({ path, branch: branch || null, main: i === 0, dirty: dirty[path] ?? 0 }));
  return {
    top: s.top?.[0] ?? null,
    ...parseStatus(s.status),
    ...parseDiff(s.diff ?? []),
    unpushed: parseInt(s.unpushed?.[0], 10) || 0,
    heads: new Set(s.heads ?? []),
    worktrees,
  };
}

function parseScan(stdout, prior) {
  const s = sections(stdout);
  if (!s.size) return prior;
  const fresh = Number(s.from?.[0]) === 0;
  const found = (s.from ?? []).slice(1).map((l) => l.trim().split(/\s+/)).filter((w) => w.length > 1);
  const made = found.filter((w) => w.includes("-b") || (w[0] === "switch" && w[1] === "-c")).map((w) => w[w.length - 1]);
  const went = found.filter((w) => !w.includes("-b") && !(w[0] === "switch" && w[1] === "-c")).map((w) => base(w[w.length - 1]));
  const keep = fresh ? { made: [], went: [] } : prior ?? { made: [], went: [] };
  const talk = parseTalk(s.talk?.[0]);
  return {
    size: Number(s.size[0]) || 0,
    made: [...new Set([...keep.made, ...made])],
    went: [...new Set([...keep.went, ...went])],
    prompt: text(talk.prompt) ?? (fresh ? null : prior?.prompt ?? null),
    reply: text(talk.reply) ?? (fresh ? null : prior?.reply ?? null),
  };
}

function attribute(repo, scan, cwd) {
  if (!repo) return null;
  const made = new Set(scan?.made ?? []);
  const went = new Set(scan?.went ?? []);
  const home = base(cwd);
  const worktrees = repo.worktrees.filter((w) => !w.main && base(w.path) !== home && (went.has(base(w.path)) || (w.branch && made.has(w.branch))));
  const branches = [...new Set([...[...made].filter((b) => repo.heads.has(b)), ...worktrees.map((w) => w.branch).filter(Boolean)])]
    .filter((b) => !TRUNK.test(b));
  const { heads: _heads, worktrees: _all, ...status } = repo;
  return { ...status, branches, worktrees };
}

export class AgentGit {
  constructor() {
    this.repos = {};
    this.scans = {};
    this.busy = false;
    this.error = null;
  }

  repo(dir) {
    if (!dir) return null;
    const inside = (top) => dir === top || dir.startsWith(`${top}/`);
    const r = this.repos[dir] ?? Object.values(this.repos).filter((v) => v?.top && inside(v.top))
      .reduce((best, v) => (!best || v.top.length > best.top.length ? v : best), null);
    if (!r) return null;
    const { heads: _heads, worktrees: _worktrees, ...status } = r;
    return status;
  }

  talk(sessionId) {
    const scan = sessionId ? this.scans[sessionId] : null;
    return scan ? { prompt: scan.prompt ?? null, reply: scan.reply ?? null } : null;
  }

  get(sessionId, cwd) {
    if (!sessionId || !cwd) return null;
    return attribute(this.repos[cwd], this.scans[sessionId], cwd);
  }

  async readRepo(cwd) {
    const r = await exec("sh", ["-c", STATUS, "sh", cwd]);
    if (r.code !== 0) throw new Error(`git status in ${cwd} failed: ${(r.stderr || r.stdout).trim()}`);
    return parseRepo(r.stdout);
  }

  async readScan(sessionId) {
    const prior = this.scans[sessionId];
    const r = await exec("sh", ["-c", SCAN, "sh", sessionId, String(prior?.size ?? 0), TALK_FILTER()]);
    if (r.code !== 0 && r.code !== 1) throw new Error(`transcript scan for ${sessionId} failed: ${(r.stderr || r.stdout).trim()}`);
    return parseScan(r.stdout, prior);
  }

  refresh(agents, cx) {
    if (this.busy) return;
    const wanted = agents.filter((a) => a.cwd && SID.test(a.sessionId ?? ""));
    if (!wanted.length) return;
    this.busy = true;
    cx.spawn(async (cx) => {
      try {
        const dirs = [...new Set(wanted.map((a) => a.cwd))];
        const repos = await Promise.allSettled(dirs.map((d) => this.readRepo(d)));
        const scans = await Promise.allSettled(wanted.map((a) => this.readScan(a.sessionId)));
        const failed = [...repos, ...scans].find((r) => r.status === "rejected");
        this.repos = { ...this.repos, ...Object.fromEntries(dirs.map((d, i) => [d, repos[i].status === "fulfilled" ? repos[i].value : this.repos[d] ?? null])) };
        this.scans = { ...this.scans, ...Object.fromEntries(wanted.map((a, i) => [a.sessionId, scans[i].status === "fulfilled" ? scans[i].value : this.scans[a.sessionId] ?? null])) };
        this.error = failed ? String(failed.reason?.message ?? failed.reason) : null;
        cx.notify();
      } finally {
        this.busy = false;
      }
    });
  }
}
