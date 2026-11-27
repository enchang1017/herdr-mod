const VERBS = {
  Edit: "Editing", MultiEdit: "Editing", Write: "Writing", NotebookEdit: "Editing", Read: "Reading",
  Grep: "Searching", Glob: "Finding", WebFetch: "Fetching", WebSearch: "Searching web", Agent: "Agent", Task: "Agent",
};
const FILE_TOOLS = new Set(["Edit", "MultiEdit", "Write", "NotebookEdit", "Read"]);

const base = (path) => String(path).replace(/\/+$/, "").split("/").pop();

export function describe(activity) {
  const tool = typeof activity?.tool === "string" ? activity.tool : null;
  if (!tool) return null;
  const target = typeof activity.target === "string" ? activity.target.split("\n")[0].trim() : "";
  if (tool === "Bash" || tool === "BashOutput" || tool === "KillShell") return null;
  const mcp = tool.match(/^mcp__(.+?)__(.+)$/);
  if (mcp) return `${mcp[1].replace(/^plugin_[^_]+_/, "")} · ${mcp[2]}`;
  const verb = VERBS[tool] ?? tool;
  if (!target) return verb;
  return `${verb} ${FILE_TOOLS.has(tool) ? base(target) : target}`;
}

export function shortModel(name) {
  if (typeof name !== "string" || !name.trim()) return null;
  return name.trim().split(/\s+/)[0].toLowerCase();
}

export function money(usd) {
  if (typeof usd !== "number" || !Number.isFinite(usd) || usd <= 0) return null;
  return usd < 10 ? `$${usd.toFixed(2)}` : `$${Math.round(usd)}`;
}

export function thirdLine(e) {
  if (e.status === "blocked") return typeof e.hint === "string" && e.hint ? `waiting: ${e.hint}` : "waiting for you";
  if (e.status === "working") return describe(e.detail?.activity);
  return null;
}
