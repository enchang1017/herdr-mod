# spaces-agents

One sidebar instead of Herdr's separate Spaces and Agents lists: each machine,
its spaces, and the agents in them with their status, model, cost, git
state, the branches and worktrees each one made, context use, CI state, age
and what they are doing now, then your Claude, Codex, Antigravity and Grok
quota at the bottom. Claude
sessions whose tab was closed stay listed under "Lost agents" so you can
revive them, a whole team at a time, or reopen the last closed tab with
`cmd-alt-t`. It also turns JSON files dropped into the inbox folder into
toasts, folds teammate panes like an accordion, and warns when the built-in
mod it was cloned from changes. Ships with the `spaces-agents` layout.

![spaces-agents](preview.png)

## What you see

- Left sidebar, 308px on the `chrome` background: the shipped
  `workspace-chrome` header (46px), this mod, the `workspace-chrome` footer
  (69px). To the right, the 0.1.19 sheet look: `sheet-tabs` (46px), a rounded
  sheet holding the active tab's panes (each with a 32px `prompt-pane` header
  that reads like the starship prompt and takes the running program's solid
  background when it has one) and a hidden 368px bare `files` /
  `changes` panel, 8px margins around it, no status row. The `agent-radar`
  float peeks from the right edge.
- Header (31px): `Spaces & Agents`, a `!` in `blocked` color when something
  failed (hover shows every error), then three 26px icon buttons: show or hide
  plain shells (`terminal` / `square` icon), the teammate accordion (`layers`,
  tooltip says on or off), `+` new space.
- One section per machine when remote machines exist: `This computer` and each
  machine from `hc machine ls` (temporary ones left out). Each header has a
  monitor or server icon, the state (`asleep`, `unreachable`...) when not
  connected, `+` (new space there), a 6px dot (`ansi2` connected, `dim`
  otherwise) and a fold chevron. A machine that was replaced shows
  `rebuilt · Connect`. An empty machine shows `New space there`; one still
  loading shows `Loading…`. A machine whose agents stop when you log out shows
  a `⚠` in `blocked` color; clicking it opens the `machine-add` dialog.
- Space rows (38px, 8px above each): a 24px badge (radius 7) in the space's color holding the name's
  first letter, or its leading emoji, then the name in 14px semibold (from shared
  `space.colors`, the same one the Picker uses; palette `#22a99a`, `#e3814f`,
  `#5b8def`, `#8b7cf6`, `#3fae6a`, `#d9649a`), the name, then
  `<repo> · <branch>` (repo hidden when it equals the name, branch hidden for
  `main` / `master` or when it equals the name, with or without the leading
  emoji), `↑n` in `ansi2`, `↓n` in
  `ansi1`, the uncommitted state of the repo when an agent in the sidebar
  works in it (`+a −r`, `?n`, and `↑n` for unpushed commits when the branch
  has no upstream), and a fold chevron. The repo and branch label truncates
  first so the counts and chevron stay visible. A git worktree of a repo that already has a
  space sits under it (32px, `├─` / `└─`, branch icon instead of the badge).
  Folded, a 7px dot shows the most urgent agent status.
- Terminals sit directly under their space, tab after tab, with no tab rows.
  A tab with nothing to show (an empty tab, or only shells while shells are
  hidden) keeps a 24px tab row: the tab name (`Tab 2` for numeric names).
- Agent rows (radius 10, 10px indent, 2px apart): 38px with one line, 54px
  when the second has something. First line: a 26px icon tile (radius 8;
  `hover` fill when idle, a 14% tint of the status color otherwise) holding
  the 15px program icon and, at its bottom-right corner, a 13px status badge
  on `chrome`; the agent's name in 13.5px (`muted` when idle, `foreground`
  and medium weight otherwise); the model's first word (`opus`) and the time
  since the status last changed (`<1m`, `12m`, `3h`, `2d`), both `dim`.
  Status badge: working is a turning `◐◓◑◒` in `working` color (140ms
  frames), waiting a `●` / `○` blink in `blocked` color (650ms), done a `●`
  in `done` color, idle none. Second line (11.5px, indented to the name),
  git only: a branch icon with the number of branches the session made that
  still exist, a `folder-git-2` icon with the number of worktrees it made or
  worked in (both in `working` color when one of those worktrees has
  uncommitted changes, `dim` otherwise), and the git state of the agent's
  repo when it is not the space's repo (uncommitted lines against `HEAD`,
  `+24` in `ansi2`, `−13` in `ansi1`, `?<n>` untracked files in `dim`,
  `↑<n>` unpushed commits in `ansi2` against the upstream or
  `origin/HEAD`). The tooltip adds `on <branch> — +a −r uncommitted, n
  untracked, n unpushed` (or `, clean`), `branches it made: …`,
  `worktree <name> (<branch>, n changed)` and `session wrote +a −r`. Cost,
  context, activity, the last prompt and reply, waiting reasons and CI live
  in agent-radar's panel (`cmd-shift-a`), fed by shared
  `spaces-agents.agents`. The focused pane's row has the `selected`
  background. Plain programs and shells are 30px rows, their icon centered
  in a 26px column.
- `Lost agents · <n>` (folded by default): `Revive all` and a chevron; open,
  one group per tab (`<space> · <tab>`, `Revive tab`), and per agent: Claude
  icon, name, how long ago it was seen, `lead` / `teammate` / machine / folder,
  and `Revive`, `Fork`, `Dismiss` buttons.
- Footer: `Quota` with one row per provider (Claude, Codex, Antigravity,
  Grok), its icon, then `5h` and `week` bars (3px, `accent`, `working` from
  80%, `blocked` from 95%) and percent; `–` where a provider has no such
  window. The tooltip holds plan, reset times (`14:00`, `Fri 09:00`) and
  `updated <n>m ago`; a row fades to 55% after 30 min. Antigravity has a
  chevron: collapsed it shows the highest of its groups, open it lists
  Gemini, Cl/GPT and Argon (open state in `localStorage`). Providers with
  neither data nor an error are hidden; Claude always shows.
- Narrower than 160px it draws a compact rail: each space's number and a `·`
  or `●` in its status color.

## How it behaves

- Status, shown by the agent row's icon tile, badge and tooltip:
  - working: turning badge.
  - blocked: blinking badge; the second line says what it waits for.
  - done: solid badge. A Claude session that finished its turn while its pane was
    not focused (or the window was in the background) shows `done` instead
    of `idle` until you focus that pane.
  - idle: nothing, name dimmed.
  - Status comes from Herdr's agent list first; for Claude it falls back to
    `~/.claude/sessions/<pid>.json` (`busy` -> working, `idle`, `waiting` ->
    blocked). Folded rows show the most urgent one: blocked over done over
    working over idle.
- When a Claude session that Herdr does not track goes from working to idle in
  a tab you are not looking at (or the window is in the background), it plays
  the `done` sound (when sounds are on) and shows `Claude · <name>` /
  `Finished its turn` for 5s; clicking it focuses that pane.
- Click a space row to select it, a tab to select it, an agent or program to
  focus its pane. Drag a space onto another of the same machine to reorder; a
  2px `accent` line shows where it lands. Right-click a space for Herdr's space
  menu. Chevrons fold spaces; clicking a machine header folds it. The active
  space is scrolled into view when it changes and when the list resizes. New
  spaces appear once their git info is in, or after 1.5s.
- Right-click an agent that has a Claude session: a 220px popup with
  `Session changes` (Enter or click, Esc closes) opens change-radar's session
  tab for it, in the open change-radar window or a new one.
- CI chip: a spinner and `CI` (`CI 2` for two branches) in `working` color
  while CI runs, `✕ CI` in `ansi1` when it failed; click opens change-radar's
  Ship tab for that session.
- Agent names: a tab you named (unless it is just the program's name) wins,
  then the terminal's live title (leading symbols and `[ ! ]` / `[ . ]`
  stripped; ignored when it is a path, contains `@`, or repeats the terminal
  or program name). Otherwise a team lead shows as `lead` (or
  `lead · <name>`), a teammate by its `team` label, then the terminal name, a
  renamed Claude session name, or the folder name. A trailing `-<key>-<n>` matching a ticket key in the tab
  name is cut off.
- Lost agents: every Claude session seen in a local pane is recorded. One
  whose process is gone and whose transcript still exists is lost. `Revive`
  runs `claude --resume <id>` in a new terminal in the same folder, space and
  tab (recreated and renamed when gone); `Fork` adds `--fork-session` and a
  `-fork` name. `Revive tab` and `Revive all` ask `Revive <n> agents?` first
  (Confirm, Cancel, Esc, or it cancels itself after 10s); a lead comes back
  with its teammates stacked in a column to its right. Agents on offline
  machines are greyed out. `Dismiss` forgets an entry.
- `cmd-alt-t` (`spaces-agents.reopen-tab`) revives the most recently lost tab
  with no confirm, with a toast saying how many agents; a toast explains when
  there is nothing to reopen, a revive is running, or the machine is offline.
- Inbox: watches `<app home>/inbox/` (and checks every 10s). Each
  `<unix-ms>-<name>.json` with `{title, body, level, focus}` becomes a toast
  (clicking focuses the `focus` terminal when it is live) and the file is
  removed; more than 5 at once fold into one `<n> more notifications` toast. A
  `success` note plays the `done` sound. An invalid file becomes a warning
  toast.
- Accordion (on by default; layers button or `spaces-agents.accordion`): in a
  tab with a lead pane and one column of teammates beside it, the column is 30%
  wide while the lead is focused; focusing a teammate makes it 50% and folds
  the other teammates to 30px. Turning it off splits evenly.
- Health check at start: runs `herdr-app check` on itself and, when it is
  installed, `picker-plus`, and compares the built-in `spaces` (and `picker`
  when `picker-plus` is there) with a snapshot. A
  failure is an error toast, a changed built-in a warning toast `Update
  available for <clone>`; clicking either opens a tab `fix with claude` that
  starts Claude with a prompt to fix or three-way-merge the clone. It
  rechecks every 60s while a problem remains.

## Built from

- Layout `layouts/spaces-agents.json` (cloned from `main` 0.1.20): `root` row
  (background `chrome`, terminal padding 6/18, no titlebar, traffic lights at
  12,16). `options` keeps `pane_gaps` (off/4/8/12, same `set` as `main`) and
  `sidebar_button` (default `hide`, since this sidebar has no rail form):
  - `sidebar` column, 308px (min 44, max 480, not resizable, `chrome`):
    `brand` block `workspace-chrome` 46px (window drag), `sidebar-lists`
    column with `spaces` block `spaces-agents` (weight 1, min 90),
    `sidebar-footer` block `workspace-chrome` with `props: {footer: true}`
    69px.
  - `work` column: `tabs` block `sheet-tabs` 46px (window drag), `work-body`
    row with `sheet-left-margin` (8px, hidden while the sidebar shows),
    `sheet` row (`background`, corners 11 outside `chrome`, 1px `border`
    divider) holding `main` (active tab; pane gap 1, `veil` 0.15, `lone`,
    1px `accent` focus, header `prompt-pane` 32px with `program_background`)
    and `panel` column 368px (min 280, max 900, hidden, padding 1/0) with a
    `stack` of `files` and `changes` (`props: {bare: true}`), then
    `sheet-right-margin` 8px; `floating` `agent-radar` (`props: {float:
    true}`, right edge, start, peek 42). `work-bottom` 8px row.
- `mods/prompt-pane` (pane header, `place: none`), a copy of the shipped
  `sheet-pane` (icon, name, zoom chip, status mark, hover split/zoom/close
  buttons, `programInk` under a solid program background) with the folder and
  branch text replaced by the starship segments of `~/.config/starship.toml`:
  - directory in bold `ansi6`, `truncate_to_repo` (repo name plus the path
    inside it, last 4 parts; outside a repo, home-relative, `~` at home);
  - `on`, `branch.svg` and the branch in bold `ansi5` (`HEAD` when detached);
  - status flags in bold `ansi1` inside `[ ]`, starship order
    `= $ ✘ » ! + ?` then `⇡` / `⇣` / `⇕`;
  - `+added` bold `ansi2`, `-removed` bold `ansi1` (`git diff HEAD --numstat`);
  - `folder.svg` and the home-relative path in `ansi6` at 0.7 opacity
    (`custom.path`). No time segment.
  - `git.js` runs one `sh` per folder (`rev-parse --show-toplevel`,
    `rev-list --walk-reflogs --count refs/stash`, `status --porcelain=v2
    --branch`, `diff HEAD --numstat`, no optional locks), cached per folder
    for 3s and shared by every header. Each header polls every 3s while the
    window is active, every 30s while not, and once 50ms after it loads. A
    failed read keeps the last data and shows the error as the header tooltip.
- `keys.json`: `global` `cmd-alt-t` -> `spaces-agents.reopen-tab`.
- `mods/spaces-agents/icons/folder-git-2.svg` (Lucide, ISC, `LICENSE` next to
  it).
- `mods/spaces-agents/` (`mod.json`: `place: none`, title `Spaces & Agents`,
  cloned from `spaces` 0.1.18). No props in the sidebar; `props.agentMenu`
  (with `sessionId`, `label`) makes the same mod render the agent popup.
  - `main.js`: timers 250ms new spaces and git, 3s tick (foreground query every
    tick while the window is active, every 15s otherwise), 15s machines, 30s
    quota and age repaint, 2 min Codex and Grok quota, 5 min Antigravity
    (overdue ones refresh as soon as the window is active again);
    commands `accordion` and `reopen-tab`. Keeps the unread-`done` set
    (terminal addresses) in memory and keeps the active space in view with a
    `ScrollHandle`.
  - `tree.js`, `rows.js`: terminal list, agent rows, chips, space rows, drag,
    compact rail. `agent-row.js`: agent rows (icon tile, status badge,
    tooltip). `activity.js`: model and activity text. `talk.jq`: the prompt and reply
    filter. `publish.js`: writes
    shared `spaces-agents.agents` (`{[terminal]: {sessionId, model, cost,
    wrote, ctx, activity, prompt, reply, waiting, git: {branch, added,
    removed, untracked, unpushed, behind, branches, worktrees: [{name,
    branch, dirty}]}}}`) whenever it changes, for agent-radar.
  - `agent-git.js`, `agent-git-view.js`: every 10s while the window is
    active (every 60s otherwise), per agent folder one `sh` run of `git
    rev-parse --show-toplevel`, `git status --porcelain=v2
    --branch`, `git diff HEAD --numstat`, `git rev-list --count
    origin/HEAD..HEAD` (no upstream only), `git for-each-ref refs/heads`,
    `git worktree list --porcelain` and `git -C <worktree> status
    --porcelain` per extra worktree. Per session, finds
    `~/.claude/projects/*/<id>.jsonl` and greps the bytes added since the
    last scan (the whole file once, about 1s for 15 MB) for `checkout -b`,
    `switch -c`, `worktree add … -b <branch>` (branches it made) and `cd`,
    `-C`, `worktree add` targets (folders it went to). A worktree counts
    for a session when its folder name is one of those targets or its
    branch is one the session made; the main worktree and the agent's own
    folder never count, nor do `main` / `master`. The same scan pipes the new bytes
    through `jq -Rnc -f talk.jq` for the last prompt (user text that is not
    a command, reminder or interruption) and the first line of the last
    reply; a scan that finds none keeps the previous ones. These win over
    the statusline tee's `prompt` / `reply`, so every session has them
    without waiting for its next message. A space matches the repo
    whose top level contains the space's folder. `ship-chip.js`: CI chip from shared `change-radar.ship`
    (`{[sessionId]: {state, count}}`). `agent-menu.js`: the popup.
  - `claude.js`: `hc get <terminal> --json` (cached 60s) to find a `claude*`
    foreground process, then `~/.claude/sessions/<pid>.json`, watched.
  - `registry.js`, `tombstones.js`, `transcript.js`: lost-agent registry
    `<app home>/data/spaces-agents/sessions.json` (version 1, `sessions` and
    `removed`); merges with the file on write conflicts; liveness every 15s
    with `kill -0` and a transcript check; entries go after 7 days or 2 min
    without a transcript; dismissals are kept 30 days.
  - `lost-view.js`, `revive.js`, `team.js`: the section and reviving
    (`hc run --bg --json --no-parent|--parent <lead> --name <free name>
    --cwd <dir> [--on <machine>] --label herdr.space=… --label herdr.tab=…
    [--label team=… --label team.template=…] -- claude --resume <id>
    [--fork-session]`), then `herdr-app do terminal.keep` (right, then down),
    `pane.focus` and `layout.resize` to stack teammates.
  - `health.js`: `herdr-app check`, a sha256 of each built-in mod folder
    (`find`, `shasum`), `rsync` snapshot under
    `<app home>/data/spaces-agents/upstream/`, `upstream.json`.
  - `machines.js` (`hc machine ls|rm|add`, fold and reconnect state in
    `localStorage`), `git.js` (`git status --porcelain=v2 --branch`,
    `rev-parse`, up to 6 repos at once, watches local repos and stops
    watching ones no space uses), `usage.js` (Claude quota and per-session
    context, model, cost and activity; watches `herdr-usage/` and
    `herdr-usage/sessions/`, and rereads once more when a change lands
    mid-read), `quota.js`
    (`quota-rpc.py codex|grok` JSON-RPC over stdio: `codex app-server`
    `account/rateLimits/read`, `grok agent stdio` `_x.ai/account/usage`; `agy -p
    /usage`), `quota-view.js`, `inbox.js`, `accordion.js`
    (`hc connect` `doc.get`, then `layout.resize`), `util.js`.
- Shipped mods used: `workspace-chrome` (also its `terminal`, `square`,
  `layers`, `plus`, `chevron-*`, `branch`, `server`, `monitor` icons), `sheet-tabs`,
  `files`, `changes`, `menu` (space menu), `agent-radar`. Optional:
  `change-radar` (session changes, Ship, CI chip).
- Herdr functions: `agents`, `spaces`, `panes`, `terminals`, `machines`,
  `focused`, `layout`, `window`, `theme`, `props`, `settings`, `shared` /
  `setShared`, `setAgentOrder`, `nextCommand`, `notify`, `playSound`,
  `openOverlay` / `closeOverlay`, `watchFolder`, `readTextFile` /
  `writeTextFile`, `home`, `appHome`, `exec`, `hc`; `fs/promises`.
- Commands: `space.select`, `space.new`, `space.move`, `space.rename`,
  `tab.select`, `tab.rename`, `tab.new`, `pane.focus`, `layout.resize`,
  `terminal.keep`, `change-radar.session-<id>`, `change-radar.ship-open-<id>`.
- Programs: `hc`, `git`, `sh`, `herdr-app` (`status`, `check`, `do`),
  `claude`, `find`, `shasum`, `rsync`, `kill`; the statusline tee uses `jq`.
- `statusline/statusline-herdr-tee.sh` (optional, see `INSTALL.md`): Claude
  Code's statusline command; writes `~/.claude/herdr-usage/latest.json`
  (`rate_limits`, merged so an idle session cannot overwrite newer numbers:
  the later reset wins, then the higher use) and `sessions/<id>.json` (`context_window`, `model`,
  `cost` `{usd, added, removed}` from the payload's `cost`, and `activity`
  `{tool, target}`: the last content block of the last 80 transcript lines
  when it is a `tool_use`, its file path, command, pattern, description,
  URL or query cut to 120 characters, else `null`; `prompt`: the last user
  text in the last 200 transcript lines that is not a command, reminder or
  interruption, spaces collapsed, cut to 200; `reply`: the first non-empty
  line of the last assistant text there, markdown marks stripped, cut to
  200), then runs the command in `next-statusline` if present. `usage.js`
  keeps the previous prompt and reply while a session's newest ones fall
  outside those 200 lines.

## Watch out

- Reads outside its folder: `~/.claude/sessions/`, `~/.claude/herdr-usage/`,
  and checks transcripts exist under `~/.claude/projects/`; it greps live
  agents' transcripts for git commands, and the statusline tee reads the
  last 80 lines of the current one. Writes `<app home>/data/spaces-agents/` and deletes the files in
  `<app home>/inbox/` it showed.
- Runs programs: every `claude` revive resumes a full session (cost and
  quota); the health toast's fix starts Claude with edit instructions in the
  app home. `herdr-app do` drives panes during a team revive.
- The health check covers a `picker-plus` clone only when `mods/picker-plus`
  exists; without it that pair is skipped silently (optional companion, the
  `picker-plus` folder in this repo). It snapshots the
  built-in mods on first run, so the first run never reports an update.
- Status for Claude comes from `~/.claude/sessions/<pid>.json`, so only local
  terminals get it; Claude on a remote machine shows only what Herdr reports.
  Only Claude sessions are tracked as lost; plain terminals are not restored.
- The session-changes popup and CI chip need a `change-radar` mod that writes
  shared `change-radar.ship` and answers `change-radar.session-<id>` /
  `ship-open-<id>`; without it the chip never shows and the popup opens an
  empty window.
- Team handling expects Herdr-core teams: teammates carry a `team` label (and
  `team.template`) and a `parent` terminal. Name trimming expects ticket keys
  like `ABC-123` in tab names.
- The accordion resizes panes in the focused tab whenever focus moves; turn it
  off when arranging panes by hand. It skips zoomed tabs and remote tabs.
- Git state is per folder: agents sharing a folder show the same `+/−`,
  `?n` and `↑n`, since git cannot tell who changed what. Only the branch
  and worktree counts are per agent, and they come from commands found in
  the transcript, so a branch made another way (an IDE, a script the agent
  ran) is missed, and one named in a prompt the agent was given counts.
  Agents on remote machines get no git state.
- Quota, `ctx %`, model, cost and the activity line need the
  statusline tee (and `jq`) installed in Claude Code's `statusLine`. They
  only change when Claude Code reruns its statusline, which happens on new
  messages: an idle session keeps its last values, a session last written
  by an older tee has no cost or activity until its next message, and the
  activity line shows the tool call before the one that is running. Cost is
  Claude Code's own estimate, also on subscription plans.

## Done when

- A Claude agent in a tab shows under its space with `working` while it runs
  and `idle` after, and `ctx <n>%` once the statusline tee wrote its session
  file; finishing in a background tab gives a `Finished its turn` toast and
  a `done` chip until you focus that pane.
- After a few tool calls the row shows `opus` and its badge turns while it
  works. Editing a file shows `+a −r` on the space row within 10s;
  committing and pushing hides it. `cmd-shift-a` lists the same agent with
  its last prompt, cost and git chips. `git checkout -b x` in the agent
  adds one to its branch count.
- Closing a tab with a Claude agent lists it under `Lost agents` within 15s;
  `cmd-alt-t` brings it back in a tab of the same name, and `Revive tab` on a
  lead with teammates restores the stacked column.
- Writing `{"title":"t","body":"b","level":"success","focus":null}` to
  `inbox/<ms>-test.json` shows a toast and the file disappears.
- `herdr-app check mods/spaces-agents` passes and `layout.switch --name
  spaces-agents` shows it in the sidebar.
