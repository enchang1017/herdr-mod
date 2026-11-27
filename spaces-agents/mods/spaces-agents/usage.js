import * as fs from "fs/promises";
import { home, readTextFile, watchFolder } from "herdr";

const usageDir = () => `${home()}/.claude/herdr-usage`;

function parse(text) {
  if (!text) return null;
  try {
    const data = JSON.parse(text);
    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
}

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);

const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);

function detailOf(f, prev) {
  if (!f) return null;
  const cost = obj(f.cost);
  return {
    model: typeof f.model === "string" ? f.model : null,
    cost: cost ? { usd: num(cost.usd), added: num(cost.added), removed: num(cost.removed) } : null,
    activity: obj(f.activity),
    prompt: typeof f.prompt === "string" ? f.prompt : prev?.prompt ?? null,
    reply: typeof f.reply === "string" ? f.reply : prev?.reply ?? null,
  };
}

export class UsageTracker {
  constructor() {
    this.texts = {};
    this.latest = null;
    this.contexts = {};
    this.details = {};
    this.error = null;
    this.reading = null;
    this.again = null;
  }

  async readOne(path) {
    try {
      return await readTextFile(path);
    } catch (e) {
      this.error = `Could not read ${path}: ${e.message ?? e}`;
      return this.texts[path] ?? null;
    }
  }

  async readAll(ids) {
    const paths = [`${usageDir()}/latest.json`, ...ids.map((id) => `${usageDir()}/sessions/${id}.json`)];
    const texts = Object.fromEntries(await Promise.all(paths.map(async (p) => [p, await this.readOne(p)])));
    const changed = paths.length !== Object.keys(this.texts).length || paths.some((p) => this.texts[p] !== texts[p]);
    if (!changed) return false;
    this.texts = texts;
    this.latest = parse(texts[paths[0]]);
    const files = ids.map((id) => [id, parse(texts[`${usageDir()}/sessions/${id}.json`])]);
    this.contexts = Object.fromEntries(files.map(([id, f]) => [id, num(f?.context_window?.used_percentage)]));
    this.details = Object.fromEntries(files.map(([id, f]) => [id, detailOf(f, this.details[id])]));
    return true;
  }

  refresh(ids, cx) {
    if (this.reading) {
      this.again = ids;
      return;
    }
    this.reading = true;
    cx.spawn(async (cx) => {
      try {
        if (await this.readAll(ids)) cx.notify();
      } catch (e) {
        this.error = String(e.message ?? e);
        cx.notify();
      } finally {
        this.reading = false;
        const next = this.again;
        this.again = null;
        if (next) this.refresh(next, cx);
      }
    });
  }

  watch(ids, cx) {
    [usageDir(), `${usageDir()}/sessions`].forEach((dir) => this.watchOne(dir, ids, cx));
  }

  watchOne(dir, ids, cx) {
    cx.spawn(async (cx) => {
      try {
        for (;;) {
          if (!(await fs.exists(dir))) {
            await cx.sleep(30000);
            continue;
          }
          await watchFolder(dir);
          this.refresh(ids(), cx);
        }
      } catch (e) {
        this.error = `Watching ${dir} stopped: ${e.message ?? e}`;
        cx.notify();
      }
    });
  }

  detail(sessionId) {
    return sessionId ? this.details[sessionId] ?? null : null;
  }

  context(sessionId) {
    return sessionId ? this.contexts[sessionId] ?? null : null;
  }
}
