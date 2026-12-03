# 🏢 Office-Anything

<div align="center">

**Turn Claude Code into a whole office.** Hire and fire AI agents. Each one gets a desk, a
browser, a live board, and limits that are enforced, not suggested.

<a href="https://github.com/hoangnv1301/Office-Anything/actions/workflows/test.yml"><img alt="ci" src="https://github.com/hoangnv1301/Office-Anything/actions/workflows/test.yml/badge.svg"></a>
<img alt="tests" src="https://img.shields.io/badge/tests-814%20passing-3fb950">
<img alt="dependencies" src="https://img.shields.io/badge/dependencies-0-3fb950">
<a href="https://github.com/hoangnv1301/Office-Anything/releases"><img alt="version" src="https://img.shields.io/github/package-json/v/hoangnv1301/Office-Anything?filename=.claude-plugin%2Fplugin.json&label=version&color=8957e5"></a>
<a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-blue"></a>
<img alt="claude code" src="https://img.shields.io/badge/Claude%20Code-plugin-8957e5">

[Quickstart](#quickstart) · [Commands](#commands) · [The wall](#the-wall) ·
[The checks](#the-checks) · [The board](#the-board) · [Docs](#documentation) ·
[Contributing](#contributing)

<img src="assets/board-hero.svg" width="100%"
     alt="The office board: a sidebar of desks each with its own colored shape, the lead's live chat in the middle with a message routed to pricing and its reply, and the desk's own browser mirrored on the right. Built entirely on what Claude Code already writes.">

<sub>Every desk is a real Claude Code session. The board only reads what Claude Code already writes — transcripts, scratchpads, the desk's browser — and makes it one screen you can watch and message from, on your phone too.</sub>

<br><br>
<b><a href="https://hoangnv1301.github.io/Office-Anything/">See it work &rarr;</a></b><br>
<sub>Pick a desk, try to give it a job that isn't its own, and watch it refuse.</sub>

</div>

## What it is

Office-Anything is a [Claude Code](https://claude.com/claude-code) plugin for running
**several AI agents as one team** without trusting any of them to behave.

- **A desk per agent.** One folder, one `desk.json`, one browser profile, one Claude Code
  session. Nothing about a desk lives anywhere else, so firing it actually removes it.
- **Walls, not prompts.** A desk that holds your prices has *no way to send* a message to a
  customer. Hooks block the forbidden tool call before it runs; they do not ask nicely.
- **Checks with one exit code.** `node checks/run.mjs` audits any office, including one you
  did not write, and an audit that examined nothing reports UNKNOWN, never green.
- **A board you can watch.** Every desk's live chat, browser and state on one read-only
  local page, phone included.
- **Zero dependencies.** Plain Node.js, no database, no login, no cloud, no telemetry.

## Why Office-Anything?

If you run more than one AI agent, you have met these:

- 💸 **One agent does everything** — so the same context that holds your margins is the one
  chatting with a customer, and nothing but its mood keeps the two apart.
- 🔥 **Removing an agent breaks three others** — a name in a config here, a hardcoded port
  there, and the first evidence is a customer nobody answered.
- 🧪 **"Let me just try this library"** — and a week later its files are in your dotfiles,
  your PATH, and two configs you did not know you had.
- 📗 **The docs describe the setup you wished you had** — while what actually runs drifted
  months ago, and no command exists that would tell you.
- 🤝 **A new agent gets pasted rules** — "never quote prices" — that last exactly until the
  conversation gets interesting.

Office-Anything's answer is a **desk**: one folder, one `desk.json` contract, one browser
profile, one agent — with the dangerous capability *absent*, not switched off, and a set of
checks that audit the whole office with one exit code.

## Requirements

| need | for |
|---|---|
| [Claude Code](https://claude.com/claude-code) | everything; each desk is a Claude Code session |
| Node.js 22+ | the checks, hooks and helpers (no `npm install`; the plugin has no dependencies) |
| Google Chrome | desks that browse; each gets its own profile, started only when a tool needs it |
| macOS + the Orca terminal | optional: `/desk-start`, `/desk-recover` and the unattended watchdog open terminal tabs and use launchd. `/role` falls back to tmux or Terminal |

Hiring, firing, the walls, the checks and the board are plain Node.js and work wherever
Claude Code does.

## Quickstart

**1. Add the marketplace and install** (inside Claude Code):

```bash
/plugin marketplace add hoangnv1301/Office-Anything
/plugin install office-anything@office-anything
```

**2. Restart Claude Code once.** ⚠️ Hooks arm only when a session starts. A session that
was already running when you installed has no wall yet, and a test write will go through.

**3. Hire your first desk, teach it, check the office:**

```bash
/desk-hire "someone who answers our Instagram DMs"
# write desks/<name>/facts.md: everything the desk knows, it learns from you
node checks/run.mjs        # one exit code for the whole office
```

The plugin stays quiet until your repo has a `desks/` directory: hire your first desk and
everything switches on together. In non-interactive `claude -p` runs slash commands may not
resolve, so ask for the skill by name instead: "use your office-anything desk-hire skill".

## Updating

This is a community marketplace, so updates are not automatic. To pull a new
version:

```bash
/plugin marketplace update office-anything
/plugin update office-anything@office-anything
```

Then `/reload-plugins` (or restart Claude Code) to run the new version in the
current session. Only official Anthropic marketplaces auto-update in the
background; everything else, including this one, updates on demand. `/desk-status`
tells you which version this machine actually loaded.

## Commands

The filename in [`commands/`](commands/) is the slash command.

| command | what it does |
|---|---|
| `/desk-hire "<role>"` | hire a desk from a one-line description; two readers must agree on its kind |
| `/desk-try "<thing>"` | hire a throwaway desk to try a tool, so firing it removes everything it brought |
| `/desk-fire <name> --reason "…"` | fire a desk with the checklist that stops it breaking the rest; archives, never deletes |
| `/desk-start <name\|all\|lead>` | start a desk resuming its own conversation, never another's |
| `/desk-recover` | after a crash: the lead first, then every desk, each resuming its own conversation |
| `/desk-health` | is every desk running and listening; optionally heal |
| `/desk-onoff` | which desks run on this machine; switch one on or off here only |
| `/desk-case` | one session per case under its parent desk: open, list, close, route, sweep |
| `/desk-board` | open the office board: desks, usage, live chat, every check |
| `/desk-status` | which plugin version this machine loaded and whether the office approved it |
| `/office-job` | list, run or cancel the office's prepared jobs |
| `/role <name>` | open a new session as a role from `office.json` profiles |

## Documentation

This README is also the reference manual; every claim in it is pinned by a test. Start with
the first five sections, then dip into the rest as your office grows.

| start here | as the office grows | running it every day |
|---|---|---|
| [Hire someone](#hire-someone) | [The desk wall, and a desk that remembers](#the-desk-wall-and-a-desk-that-remembers) | [Start and recover](#start-and-recover-each-desk-resumes-its-own-conversation) |
| [Try something](#try-something-without-letting-it-in) | [Rename a desk](#rename-a-desk-edit-one-field) | [The lead's task list](#the-leads-task-list) |
| [Fire someone](#fire-someone) | [Session names carry their department](#session-names-carry-their-department) | [One session per case](#one-session-per-case) |
| [The wall](#the-wall) | [Run only some desks on this machine](#run-only-some-desks-on-this-machine) | [Saving tokens](#saving-tokens-with-no-model-in-the-loop) · [Smart compact](#smart-compact-a-model-decides-when-and-what-to-keep) |
| [The checks](#the-checks) | [Departments](#departments-a-lead-per-department) | [Are the desks working?](#are-the-desks-working-and-not-troublesome) |
| [The board](#the-board) | [Roles](#roles-open-a-session-as-who-you-mean-to-be) | [Health and self-healing](#health-is-every-desk-actually-listening) |
| [Design philosophy](#design-philosophy) | [Hold a version](#hold-a-version-approve-what-your-office-runs) · [The sandbox](#the-sandbox-a-guarantee-under-the-wall) | [Scheduled jobs](#scheduled-jobs-they-run-even-when-the-session-that-scheduled-them-is-gone) |

Also: [CHANGELOG](CHANGELOG.md) (one entry per fault found in production) ·
[CONTRIBUTING](CONTRIBUTING.md) · [SECURITY](SECURITY.md) ·
[live demo](https://hoangnv1301.github.io/Office-Anything/)

## Hire someone

```
/desk-hire "someone who answers our Instagram DMs"
```

```
  reads it   →  kind: channel
  issues     →  a folder, its own Chrome, a reader, a voice standard
  withholds  →  a sender. It starts dark.

  ⛔ chat: facts.md is still the stub. This desk knows nothing.
```

A new desk starts as a clean slate and tells you exactly what to teach it
first — write its `facts.md` and it is ready to work. You always know what a
desk knows, because you gave it every fact it has.

<details>
<summary><b>Why hiring needs two readers to agree</b></summary>

The model decides the desk's kind, because reading intent from a sentence is a model's job.
A second, independent reading then forms its own view, and `hire` **refuses** if they
differ or the description is ambiguous. `"quotes prices to customers"` mentions both
customers and internal figures, so it stops and asks rather than picking one. That call
decides who may talk to a customer, which makes it the one place a second opinion earns
its cost.

</details>

## Try something without letting it in

You have a list of repos you want to try and no appetite for what they do to your setup.

```
/desk-try "that scraping library everyone keeps posting about"
```

It hires a desk for the trial, installs everything **inside that desk**, and writes down
what it brought. You talk to the desk about it, not to your main session. When you are
done, `/desk-fire` it — and a check confirms it left nothing behind:

```
⛔ 1 file(s) a desk brought in are living outside it
   some-scraper installed "cool-lib", which is at config/cool-lib.rc

   Firing that desk will not remove these.
```

> 💡 A desk isolates a folder, a browser profile and an agent's context, and makes
> removal verifiable. For genuinely untrusted code, pair it with a container.

## Fire someone

```
/desk-fire chat --reason "the channel is being retired this quarter"
```

Clean offboarding, built in: it checks nothing still depends on the desk,
archives rather than deletes, and walks you through the handover — close its
session, rehome its knowledge, reassign its open work. The reason you give is
recorded, so six months later you still know why.

## The wall

Some agents should never be able to talk to a customer, no matter how the conversation
goes. A **knowledge** desk holds prices, margins and contracts. A **channel** desk talks
to people. The wall between them is that a knowledge desk has **no way to send** — the
capability is absent, not switched off.

| gets | channel | knowledge | lead |
|---|---|---|---|
| its own browser, started when it first browses | ✅ | — | ✅ |
| a reader for its channel | ✅ | — | — |
| a voice standard it has to pass | ✅ | — | — |
| **a way to send** | only once you make it live | **never** | never |
| the codebase-graph tool | — | — | ✅ |

The wall is enforced by a hook, so it blocks the write instead of reporting it afterwards:

```
⛔ BLOCKED. pricing is a KNOWLEDGE desk and you are giving it a way to send.

If this desk genuinely needs to talk to people, it is the wrong kind. Change its
kind in desks/pricing/desk.json deliberately, where somebody reviews it.
```

It is checked both ways: a live channel desk with **no** way to send fails just as loudly,
because that means someone is being ignored.

## The desk wall, and a desk that remembers

Two more pieces every office ends up writing, now in the plugin. Both are
**off until your `office.json` turns them on**, so installing the plugin
changes nothing in a project that does not ask.

**The desk wall** (`"wall"`) is a PreToolUse gate on Bash, Read, Grep, Glob, the
writing tools, SendMessage and the delegation tools. A desk writes only inside its own folder, never its `.claude/`
or `runtime/` (its door and its keys); reads no secret file and no other
desk's `runtime/` (Grep and Glob are reads too: a desk searches its own folder or outside `desks/`); does not `cd` into another desk or make git writes. The
role and token variables (`roleEnv`, `wall.lockedEnv`) are **read-only in
every spelling**: `$NAME` and `${NAME}` pass; `=`, `+=`, `export`, `unset`,
`env -u`, `${NAME:=…}`, quote splicing, `eval` and `${!…}` are refused. The
lead writes no file, and when you list its commands, runs exactly one of them
per call. Your own refusals go in `wall.deny`, each with the reason the desk is
shown.

Once an office has a `wall`, these are **on unless it says `false`**; the rest are optional:

| field | what it adds |
|---|---|
| `wall.messages` (default on) | a desk or the lead may SendMessage only the lead (`lead.session` or a `lead.aliases` name), a real desk (`desk-<name>`), or a real case session of one (`desk-<name>--<key>`). Work for a developer goes through the owner |
| `wall.noDelegation` (default on) | a desk or the lead starts no Agent, Task, Workflow, RemoteTrigger or worktree: those hands would work outside the wall |
| `wall.module: "<path>"` | your office's own rules: an ES module inside the office exporting `judge(payload, who, { root, cfg, session })` → reason or null, and/or `alias(name, { root })` → a canonical session name for a name only your office understands. It runs after the plugin's rules, so it can refuse more and never allow more |
| `wall.failClosed` (default on) | when the wall cannot judge (office.json broken, payload unreadable, office module missing, throwing or slower than 2 s), a desk session is refused. the wall keeps its own deadline rather than relying on what Claude Code does when a hook times out |
| `wall.mcp: { allow \| deny }` | regexes over MCP tool names, for desks. With `allow`, only those run; with `deny`, all but those; with neither, only a tool whose name leads with a reading verb (search, list, get, read, query, fetch, find, view, …) and names no sending word after it |
| `lead.aliases: ["…"]` | other names the lead session goes by. A live session under any of them is the lead: `/desk-start lead` and `/desk-recover` never open a second one |
| `wall.lead.devSessions: ["…"]` | developer sessions **the lead** may SendMessage, by exact name or glob (`dev-*`). Desks gain nothing from it |
| `wall.lead.open: true` | lifts the wall of the lead named in `lead.session` / `lead.aliases` (never a desk folder whose desk.json says `kind: "lead"`; a desk cannot rewrite its own desk.json) entirely: no Bash list, no chaining limits, Write, Edit, Monitor and Agent allowed, and the office's wall module is not asked. Every lead tool call is written to `.office/lead-audit.log` (one JSON line: time, tool, command or path, with credential-shaped values redacted). Desks keep their walls. Only the literal `true` opens it. The send wall and the credential scan on writes still apply, because they guard the repo, not the lead |
| `wall.lead.bash: ["^…"]` | the only commands the lead's Bash runs. It may chain them with `&&`, `;` and `|`, and add `2>&1`, when every part is itself listed; `>` and `>>` (writes), backticks, `$(`, `<(`, `<<`, a lone `&`, `||` and newlines are refused. Every entry must start with `^` (and so must each top-level `|` alternative): an unanchored entry also matches inside a longer command (`rm -rf x node scripts/…`), so it is dropped, named in the lead's refusal, and reported by `checks/desk-wall.mjs`. An entry that names a script (`^node scripts/dev/x\.mjs …`) writes the whole path relative to the office root, no `..`, a real file inside the root, or it is dropped the same way. End an entry with `$` so no further arguments are accepted. Quoted text is an argument, so a decision logged as `add "a > b; c & d"` runs. `$(…)` and backticks in double quotes, a backslash or an unclosed quote still do not |
| `wall.moduleTimeoutMs` (default 5000) | how long the office module may take per tool call before the wall treats it as failed (at most 8000) |
| `wall.messageTo: ["…"]` | names a desk may message that grant no identity (e.g. `lead`, a developer session at the root), unlike `lead.aliases` |
| `wall.aliasNames: ["^cs-"]` | the names your module's `alias()` maps to desks. Only those reach the module, and while the module is broken they are refused like `desk-` names. The lead and developers can still repair it |
| desk.json `perCase.key` | a regex. `desk-<name>--<key>` is then a case session of that desk: same folder, same wall. Only a key that matches in full, with no `--`, slash or whitespace, counts. Anything else claiming the suffix is refused |

**Desk boot** (`"boot"`) is a SessionStart hook. A desk that restarts (or is
resumed at the repo root, which drops its folder) is told who it is, which of
its files are its memory, newest first, and the doorbell command its
`desk.json` names under `"wake"`.

A session is identified by its declared role variable (`roleEnv`), then by
its session name (which survives `--resume`), then by its folder. A session
that claims a desk you do not have is refused, never waved through as a
developer.

```json
{
  "roleEnv": "OFFICE_ROLE",
  "lead": { "session": "Office Lead", "aliases": ["lead"] },
  "wall": {
    "failClosed": true,
    "messages": true,
    "noDelegation": true,
    "module": "desks/hooks/wall-extra.mjs",
    "secrets": "\\.env\\b",
    "lockedEnv": ["OPS_TOKEN"],
    "deny": [{ "pattern": "\\bsqlite3\\b", "why": "desks do not touch the database directly" }],
    "lead": { "bash": ["^\\s*node \\S*scripts/ops\\.mjs\\s+\\S"] },
    "audit": ["\\bsqlite3\\b"],
    "deskHook": "office/hooks/write-wall.mjs",
    "footer": { "desk": "Write only through scripts/ops.mjs propose." }
  },
  "boot": {
    "memory": ["^facts\\.md$", "^(REPORT|BRIEF)-.*\\.md$"],
    "lead": ["Read desks/LEAD.md before anything else."]
  }
}
```

⛔ **A gate that crashes fails open, unless you say otherwise.** That is this
plugin's rule for every hook. An office whose wall is its only door can set
`wall.failClosed`: then a desk session whose payload or rules cannot be read
is refused. The `desk-wall` check reports a rule that does not compile, and
any desk record showing a command listed in `wall.audit`. An office that keeps
a wall hook of its own names it in `wall.deskHook`. Health is then red for each
desk whose `.claude/settings.json` has no PreToolUse hook that resolves to that
file (or to this plugin's `hooks/desk-wall.mjs`), covers every tool that writes
(Bash, Write, Edit, MultiEdit, NotebookEdit) and keeps its refusal (nothing after
the call but `|| exit 2`), and for any desk whose settings set `disableAllHooks`.

**Moving an existing office onto these**: keep your own hooks in place, add
the `office.json` sections, install the plugin version that carries them and
restart the desks (hooks arm only on a restart). With both running, the two
walls agree and the desks hear the boot text twice; then remove your copies
from each desk's `.claude/settings.json` and retire the scripts.

## Rename a desk: edit one field

A desk has an **id** and a **name**. The id is its folder, `desks/<id>/`, and never changes:
everything the plugin keeps about a desk is keyed by it (`office.json` `closeWhenIdle`, this
machine's `.office/local.json` switch, case claims, idle and heal state), and so is the desk's own
conversation. The name is `"name"` in its `desk.json`: the session is `desk-<name>`, and that is
what other desks message.

**To rename a desk, edit `"name"` in `desks/<id>/desk.json`. Nothing else.**

- The running desk keeps its old session name until it restarts. Health reads it as alive and
  renamed, never dead, so no second desk is opened beside it. Heal closes it once it is idle (never
  mid-work) and starts it again under the new name, resuming its own conversation.
- A message to the old `desk-<id>` is refused with the name it has now.
- Every desk's boot text lists the other desks under their names now, so nobody's instructions
  need editing.
- A name that is another desk's name or id makes both desks unreadable until it is fixed:
  `desk-<x>` must name one folder. `node checks/run.mjs` says so.
- Commands take either: `/desk-start <id or name>`, `node lib/desks.mjs off <id or name>`.

## Session names carry their department

A department may give its desks a session prefix in `office.json`:

```json
"departments": {
  "customer-service": { "lead": "AICS", "prefix": "aics", "model": "opus", "desks": ["web", "web-design"] },
  "local-ops":        { "lead": "ERP",  "prefix": "erp",  "desks": ["inventory"] }
}
```

Desk `web-design` is then `aics-web-design`, its cases `aics-web-design--<key>`, and `inventory`
is `erp-inventory`. A desk in no department, or in one without a prefix, stays `desk-<name>`.
Every `aics-*` name counts as customer service for token usage and alert routing.

- **One owner.** A session name becomes a desk only by an exact match on the names that desk
  answers to (`lib/desk.mjs` `deskOfSession`), never by its shape. So `aics-web-design` is that desk,
  not a teammate of `aics-web`. A buyer teammate (`aics-alibaba-<Buyer>`) is no desk: the office's
  wall module maps it, through a `wall.aliasNames` pattern, or the wall refuses it.
- **A `<prefix>-<x>` that resolves to no desk is refused** by a fail-closed wall, like an unknown
  `desk-<x>`. A developer session must not be called `aics-…` or `erp-…`.
- **The old names still count.** A desk also answers to `desk-<name>`, so a running desk is alive and
  renamed (heal restarts it under the new name when idle), and its conversation is resumed.
- **A prefix** is lowercase letters and digits, unique, not `desk`, `cs` or `lead`, and not a lead's
  or a builder's name. Health says when one is refused, and its desks keep `desk-`.
- **A lead's model:** `departments.<id>.model`, else `launch.lead.model`. `launch.model` stays the
  desks'. Every lead launch (start, the watchdog's restart) uses it.

**A desk whose folder is renamed** (its id changes) lists its old ids in `desk.json`:
`"formerly": ["alibaba-customer-service"]`. Its old session names stay its own, and its
conversation is found under the old folder and carried over on its first start. An old id that is
another desk's makes both unreadable. `hire` refuses a new desk named another desk's name (or id, or
old id) plus `-`: desk `alibaba`'s teammates are `aics-alibaba-<who>`, so a desk `alibaba-x` would
share a name with buyer x's teammate. A desk name or folder may not contain `--`, because
`<session>--<key>` is a case session.

## Run only some desks on this machine

```
/desk-onoff
```

One office, several people: the owner runs every desk, a colleague runs design and inventory and
never customer service. The switch is per machine, in `.office/local.json`, which the office's
own `.gitignore` keeps out of every commit:

```
node lib/desks.mjs list               # this machine runs 2 of 5 desks (3 off)
node lib/desks.mjs off customer
node lib/desks.mjs default off        # an allowlist: then `on` each desk wanted
```

```json
{ "desks": { "default": true, "enabled": { "customer": false } } }
```

With no file, every desk is on, exactly as before. A desk that is off is not started (by
`all`, `everything` or by name), health reads it as off, not dead, so the watchdog never
restarts it, its boot text leaves out the doorbell, and it takes no new cases. **Off stops new
work and never drops old work:** a running desk is not closed, its case claims keep their
heartbeat, and the book keeps every waiting case. If an off desk still holds or is owed cases,
the lead gets a typed `DESK-OFF` line. What an office counts as owed beyond cases (promises,
waiting work) it names in `office.json` `"openWork": "<read-only command>"`: every output line
naming `desk-<name>` is one open item, and a command that fails is unknown, never "nothing". Only the `desks` key of the file is read; it can never
change the wall, the sandbox or the launch flags. A file that cannot be read stops starts
instead of turning every desk on. A desk cannot write it: it is outside its wall.

## Departments: a lead per department

One office, several teams: the owner leads customer service, two colleagues run design and
production on their own machines and never see a buyer. An office declares departments in
`office.json`, each with its own lead session and its own desks (by id, the folder):

```json
"departments": {
  "local-ops":        { "lead": "ERP",  "desks": ["design-quotation", "inventory"],
                        "instructions": "desks/leads/ERP.md" },
  "customer-service": { "lead": "AICS", "aliases": ["lead"], "desks": ["customer"], "open": true,
                        "services": ["onetalk-reader\\.mjs"], "sweepsLease": "node scripts/lease.mjs" }
}
```

Each machine says which it runs, in its own `.office/local.json`:

```
node lib/desks.mjs departments                               # what this machine runs, and what that means
node lib/desks.mjs departments set local-ops customer-service
node lib/desks.mjs department customer-service               # exit 0 only when this machine names it
node lib/desks.mjs departments sweeps on                     # this machine runs the office-wide sweeps
```

- **No `departments` block: nothing changes.** One lead (`lead.session`), every desk everywhere.
- A desk of a department this machine does not run is **outside**, not off: it is not started,
  watched, swept, listed on the board or messaged here. A desk in no department is everyone's.
- This machine starts and heals only its own departments' leads, each on its own restart budget.
  **A block and no machine setting starts no department lead**, and health says so in red.
- A desk reports to its own department's lead; leads reach each other. Desks of two departments
  that run on one machine still message each other.
- `wall.lead.open` lifts only a department that says `"open": true`. A department may give its
  lead its own `bash` list, `wake` and `start`.
- `services`: that department's background machinery, as regexes on a process's command line.
  One running on a machine that does not name the department is red in health, by pid.
- `sweepsLease`: a read-only command on a machine with `"sweeps": true`. Exit 0 this machine holds
  the lease, 3 another does (its first line names it), anything else UNKNOWN.
- **Each lead hears its own.** An alert belongs to the department of its subject (a desk, a
  desk's case session, a lead's name, a department's `sessions`, or `<subject>@<department>` said
  outright); each department lead's bell rings for its own department's alerts and the office's,
  never another department's. Health's roll-call counts per department
  (`5/7 desks up (AICS 3/3, ERP 2/4)`), and the board labels each desk with its department.
- A block where no entry names a `"lead"` (another tool's data under the same key) is read as
  no block, and health says so. Keys starting with `_` are notes.

### A department's own folder

A department's desks may live in its own folder, `departments/<dept>/<desk>/`, beside the files
its lead works from. Say where with `dir` (default `departments/<id>`):

```json
"departments": {
  "customer-service": { "label": "AICS", "dir": "departments/aics", "lead": "AICS", "aliases": ["lead"],
                        "desks": ["customer", "selene"], "open": true, "sessions": ["^cs-"] },
  "local-ops":        { "label": "ERP", "dir": "departments/local-ops", "lead": "ERP", "desks": ["inventory"] }
},
"construction": [{ "name": "construction", "root": ".", "model": "opus", "label": "CODING" }],
"usage": { "order": ["customer-service", "local-ops", "construction"], "default": "construction" }
```

- **Nothing moved, nothing changes**: the roster is exactly what `desks/` alone gave. Desks may move
  one at a time. Inside a department's folder only a folder with a `desk.json` is a desk.
- **One id, one folder.** A desk in both `desks/x` and `departments/aics/x` (half a move) breaks
  both until one is gone. A desk in one department's folder that `office.json` lists under
  another is red in the `departments` check.
- **The walls follow it.** A desk in one department reads, searches and walks no other desk's
  `runtime/`, wherever it lives; the send-wall gate judges a sender by the folder holding
  `runtime/send`, not by a `desks/` prefix. With `office.json` unreadable, a session standing in a
  department's desk is still refused.
- **A move's symlink is not a second desk**: `desks/x -> departments/aics/x` is the department's
  desk. The lead's Bash list is matched by what a command runs from wherever the lead stands
  (`node ../../scripts/x` in `departments/aics` is `scripts/x`). Boot text may say `{up}` (the path
  to the office root) and `{lead}` (the session's own lead) instead of a fixed `../../` or name.
- **Its conversation comes with it.** A transcript lives under its folder's path, so `start` looks
  under the old `desks/<id>` too, copies that transcript beside the new folder's (never moving or
  overwriting one) and resumes it.
- `label` and `sessions` group sessions for a token page: `usageGroupOf(cfg, { name, cwd })` in
  `lib/departments.mjs` answers by name (lead, alias, a desk's session, `sessions`, a builder or its
  `<name>-N` workers) in `usage.order`, then by folder, then `usage.default`.
- `construction` lists the builders, one per codebase. A builder is **not a lead**: the lead's wall
  writes no file, and a builder writes code.

## Roles: open a session as who you mean to be

A session's `CLAUDE.md`, its settings deny list, `claudeMdExcludes` and its name are fixed when it
starts. So a role is never switched in place: it is a **new** session, started with that role's
folder, `--name` and `--settings`. The roles are `office.json` `"profiles"`:

```json
"profiles": {
  "construction": { "cwd": ".", "deny": ["Read(./departments/**/*)"], "note": "Do not search departments/." },
  "full":         { "cwd": "." },
  "aics":         { "department": "customer-service", "claudeMdExcludes": ["**/local-cabinets-ops/CLAUDE.md"] },
  "erp":          { "department": "local-ops" }
}
```

```
office              # this machine's default role (.office/local.json "role"), else the office's (office.json "defaultRole"), else a menu
office aics         # that role, in this terminal
/role               # inside any session: pick one, and it opens in a NEW tab
node lib/role.mjs install   # put `office` on this machine's PATH (never sudo: ~/.local/bin when
                            # the system bin folder is not yours to write, plus the PATH line)
```

- A department's role takes the department's folder and its lead's name (`aics` is `AICS` in
  `departments/aics`), and shows only on a machine whose `.office/local.json` names it.
- A builder's role (named like an `office.json` `"construction"` entry, or `"builder": "<name>"`)
  takes the builder's name, model and root, which may be another codebase's root.
- **The settings file is generated, never in the repo**: `~/.office/profiles/<office>/<role>.json`,
  rewritten from `office.json` on every launch. **Globs, not machine paths**: a rule's `/x` is
  relative to that generated file, so `/x`, `//x` and `~/x` are refused; write `./x` or `**/x`.
- **Never two sessions under one name.** A role already running (the CLI's registry: its name and
  folder) is brought forward ("AICS is already open: Orca tab …") instead of opened again.
- **A role's own flags and its first message on a resume (0.32.0).** `"flags": ["--remote-control"]` is added to
  its launch (plain `--flag`s only; `--bg` / `--background` makes the profile a problem, never a launch).
  `"resumePrompt": "<one line>"`, or `"resumePromptCommand": "<read-only command printing it>"` (run at the office
  root), is typed as the first message when the role RESUMES its conversation, marked as the office's own text:
  the SessionStart boot text reaches a new session, not a `--resume`. `start` and heal open a department lead
  that has a role exactly as `/role` does, with these.
- New sessions open as Orca tabs titled with the session name, else a tmux window, else a
  Terminal window. A desk may not open a role.
- A session at the root with no role is told so at start: `dev/construction session; /role to
  switch`. One opened as a role is told which, and its `note`.
- **A role below the root keeps the root's walls.** A session in `departments/aics` does not load
  the root `.claude/settings.json`, so its generated settings carry the root's hooks (with
  `CLAUDE_PROJECT_DIR` set to the root), its permissions and `enabledPlugins`
  (`"rootSettings": false` leaves them out).


### The office's default role, and the look before it opens (0.22.0)

```json
"defaultRole": "full",
"sync": { "pull": "ff-only-when-clean", "after": "node scripts/dev/post-merge-restart.mjs ORIG_HEAD HEAD --apply" }
```

- `defaultRole`: what `office` opens on any machine whose `.office/local.json` names no `role`. A machine's own `role` still wins. A name that isn't in `profiles` is reported and the menu stays. A root session with no role is told the default and the one step to open it.
- Before it opens a session, `office` prints one look at the tree: branch, behind and ahead of its upstream after a fetch, uncommitted files, worktrees, and the plugin version against `"plugin": { "approved": [...] }`. It warns; it changes nothing.
- `sync.pull: "ff-only-when-clean"` (opt-in) also fast-forwards the tree when it is behind, has no commits of its own, and has no uncommitted files. Never a merge, a rebase or a stash. `sync.after` then runs once (for example, a restart of what the pull changed).
- `office --no-sync` skips the look.

## The checks

One command audits any repo that carries desks, from anywhere:

```bash
node checks/run.mjs ~/code/some-repo    # every check, one exit code
```

| check | answers |
|---|---|
| `desk-readable` | can every desk be read, and does any port get claimed twice |
| `send-wall` | can a desk that should not reach a customer, reach one |
| `unfinished` | is a desk still wearing the stubs it was hired with |
| `stray-writes` | did a desk leave anything outside its own folder |
| `stated-numbers` | does every number this project states about itself match reality |
| `desk-literals` | can a desk be added or removed without editing a root test |
| `commit-convention` | does every commit since adoption say what kind of change it is |
| `browser-on-demand` | does anything open a browser just because a session started |
| `desk-wall` | do the office's wall rules compile, and has any desk run what they forbid |
| `departments` | does the office's departments block say one thing: each desk in one department, each lead name in one |
| `compact-instructions` | does every session the office compacts say, in its CLAUDE.md, what compaction must keep |

Exit 0 clean, 4 finding, 7 UNKNOWN — and **an empty walk is UNKNOWN, never clean**.

The last two are opt-in ratchets, one committed file each, and they start at the adopting
commit: history before it is somebody else's style and is left alone. Pin your counts in
`tests/desk-literals.json`; adopt typed commits (`feat:`, `fix:`, `chore:`, …) by
committing `conventions.json` with `{"commits": "conventional"}`.

## Start and recover: each desk resumes its own conversation

```
/desk-start all
/desk-recover
```

`/desk-start <name|all|lead|everything>` opens each desk in its own terminal tab, in its own
folder, named `desk-<name>`, with the office's role variable set, and waits until the CLI's own
session registry says it is up and idle. It does not watch the screen for a prompt. It
**resumes the desk's own last conversation by id**, never `--continue`. A desk's case sessions
write in the same folder, and `--continue` once woke a parent desk up as one of its cases. A
start never opens a second session under a live name. A desk that is alive but restored outside
its folder, or running another session's conversation, is reported for the owner to close. It is
never killed. `/desk-recover` is the order after a crash: the lead first, then every desk with
`autostart` on.

**Restarting a live desk (0.33.0).** `node lib/start.mjs <name|all|lead|everything> --restart [--wait <sec>]`
restarts desks that are running. It stops a desk only once it is provably idle: registry `idle` (or
parked in its own doorbell) for `restart.quietSec` (30 s by default), with the same pid and status
stamp on a second look right before the stop, and no line of the office's own `restart.busy` command
naming it. It sends SIGTERM to that pid and waits up to 20 s for the process to exit, then closes the
desk's own tab and resumes **the conversation it was running, by id**. If that conversation is
another desk's, or not under its folder, it resumes the desk's own instead and says why. A desk
that stays busy for `--wait` seconds (120 by default) is `deferred`. It is never stopped mid-turn,
and the session running the restart never stops itself. `node lib/start.mjs outdated [--restart]`
lists every live desk and lead whose Claude Code is older than the installed `claude --version`. It
reads the version from the registry, or else from the process's executable path, and restarts them
one by one. Health shows them as one amber line. With `office.json` `"restart": { "onUpdate": true }`,
the watchdog restarts one outdated, idle desk per pass, and never twice for the same installed version.
`"restart": { "busy": "<read-only command>" }` (or `{ "command", "timeoutSec" }`) is the office's
busy marker, for example a page lock or a send lock. A non-zero exit counts as busy.

`office.json` `launch` sets how sessions start: `{ "terminal": "orca", "flags":
["--dangerously-skip-permissions"], "model": "sonnet", "lead": { "flags": ["--remote-control"],
"resume": false }, "waitSec": 120 }`. A desk's own session runs on its `desk.json` `"mainModel"`, else its
`"model"`, else `launch.model`; `"model"` is also what its per-case sessions run on, so a desk can run
on Opus while its case runs stay on Sonnet (`"mainModel": "opus", "model": "sonnet"`, 0.28.2). Flags and
models are checked to be plain words, never shell. Native primitives: the session registry
(`~/.claude/sessions`), `claude --resume <id>` and `--name`.

A desk can also run on another provider: `"provider": "openrouter"` in its `desk.json`, with the
OpenRouter model id in `"model"` or `"mainModel"` (e.g. `"model": "z-ai/glm-5.3"`). Its launches and
restarts then carry the provider's base URL and model environment and pass `--model <id>`, and the
key is read by the launched shell from the `OPENROUTER_API_KEY` line of `~/.lco-worker.env` — never
written into any command, log or file this plugin produces. Without that line the desk launches
normally on the Claude subscription and its start row and health say so. Desk-board and desk-health
show each desk's provider and model.

`"provider": "minimax"` runs a desk on the MiniMax plan instead: its `"model"` or `"mainModel"` is a
MiniMax model, and the key is read by the launched shell from the `MINIMAX_API_KEY` line of the same
`~/.lco-worker.env` — never written into a command, log or file. Its small-model setting is the desk's
own model, since MiniMax has no DeepSeek. Without that line the desk launches on the Claude subscription
and its start row and health say so.

### The lead's permission mode, and "Held peer message"

A session in one permission mode **holds a message from a session in another mode** until its own
user (the person at that terminal) approves it. A hold nobody approves expires
(`Cross-session message expired without approval`): it is not delivered and not retried. In the lead's terminal that reads `Held peer message … crossSessionInbound`; the
sender sees a delivery that succeeded and an answer that never comes. With both sessions in bypass
the same messages arrive at once. The desks run with
`--dangerously-skip-permissions`; a lead in the default mode is a different mode, so what a desk sends
the lead, and what the lead sends a bypass desk, can sit waiting for a human.

The rule the plugin follows: **the lead is launched with every flag the desks get.** `lib/start.mjs`
(`/desk-start lead`, `everything`, `/desk-recover`) builds the lead's command from `launch.flags`
(shared with the desks) and then `launch.lead.flags`, so with
`"launch": { "flags": ["--dangerously-skip-permissions"] }` the lead is bypass too. Put a flag that
should reach only the lead (say `--remote-control`) in `launch.lead.flags`, and a mode flag in
`launch.flags`, never in the lead's alone. A test pins that command.

What the plugin cannot do: change the mode of a running session. A lead opened by hand, or started
before `launch.flags` held the flag, keeps its mode until it is closed and started again with
`/desk-start lead`. `/desk-health` shows each desk's permission mode (`--json`: `desks[].session.mode`),
so a lead that does not match is visible. The lead's wall (`wall.lead`) is what limits a bypass lead:
it writes no file, and runs only the `wall.lead.bash` commands listed.

## The lead's task list

What the owner asks for must not live only in a chat. `.office/tasks.jsonl` is a list the lead
puts things down in: **append-only events**, one JSON line each (`add`, `update`, `verify`,
`drop`), folded on read, so the file cannot disagree with itself. A task is
`{ id T-YYMMDD-n, said (the owner's words, verbatim), source chat|discord|desk|alert|other, title,
assigned (any session or desk), state, due?, evidence[], notes[], created, updated }`, with the state
`open → working | waiting → done → verified`, or `dropped`. Offline, no server.

```bash
node lib/tasks.mjs add --said "reply to the two buyers today" --title "Answer buyers" [--assigned ops-construction] [--due 2026-10-20]
node lib/tasks.mjs update T-261018-1 --state working --note "drafting"        # open | working | waiting | done
node lib/tasks.mjs verify T-261018-1 --evidence "sent-2026-10-18.txt" --proof "both buyers have a reply"
node lib/tasks.mjs drop T-261018-1 --reason "the owner cancelled it in chat"   # 10+ characters
node lib/tasks.mjs list [--all] [--json]
```

- **Done is not verified.** `verify` needs an evidence entry and a one-line proof; `drop` needs a reason.
  `verified` and `dropped` are final: a reopened task is one nobody can trust, so add a new one.
- **Who you are comes from the session, not a flag.** The lead does everything. A desk can `add` (for the
  lead unless it names someone) and work the tasks assigned to it, never `verify` or `drop`.
- **A context reset can not lose it.** A SessionStart hook (`hooks/tasks-boot.mjs`: start, resume, clear
  and compact) prints the open tasks into the lead's context: id, age, state, assigned, the first 60
  characters of the title, `OVERDUE` past a due date, and the command shapes. `/desk-recover` shows the same.
- **Owner words are recorded too (0.28.0).** `hooks/owner-words.mjs` keeps what the owner types, verbatim, in
  `.office/owner-words.jsonl`; `hooks/owner-words-boot.mjs` shows a session its own still-open words at start and
  after a compact (an ALARM line past 24 h); `node lib/owner-words.mjs done|task|no-action W-…` closes them,
  only in the session that heard them. Credentials, system traffic and approval phrases are never recorded.
- **The lead writes no file itself.** The script does. Put one entry in `wall.lead.bash`:
  `"^node {plugin}/lib/tasks\\.mjs (add|update|verify|drop|list)( ARG)*$"` (ARG as in the lead.bash
  example above). `{plugin}` is the one placeholder the wall knows: it expands to the running
  plugin's own folder, so the entry survives an update. It must appear once, right after `node`, and
  name one real file in that folder; any other use is dropped like an unanchored entry. A session
  keeps the wall it started with, so `{plugin}` (and a session's own `wake`) also matches a NEWER
  version that Claude Code recorded installing (`installed_plugins.json`), beside it in the plugin
  cache and really this plugin: an update does not strand a running lead. Never an older version, a
  folder that merely appeared in the cache, another plugin, or a link. office.json cannot set it.
- **Every session works from it.** `list --assigned <name>` (`desk-x` matches `x`), `--overdue` and
  `--owner` filter the list. At start, resume, clear and compact a desk or a dev session (any session
  with a registry name: `ops-construction`, `alibaba-98`…) is shown only the open tasks assigned to
  its name, with `update … --state working|done --note` (or `--state waiting --blocked-by "<who>: <what>"`); it prints nothing when it has none.
  A dev session or desk can update its own tasks and add one for the lead, never `verify` or `drop`
  (its identity is the session, not a flag). A case session reads its parent desk's tasks.
- **A daily digest.** `health --heal` (the watchdog) writes `.office/digest.md` on its first run after
  08:00 local, once a day: counts by assignee, the overdue list, what was done in 24 h. Its first
  section is plain text under 1,800 characters (each list shows eight and says how many more), so
  it fits one team post; the rest is the full open list. `node lib/tasks.mjs digest` writes it by hand.
- **On the board.** A **Tasks panel** in the board's left list (read-only, from the same fold): open, working, waiting and done by assignee, with age, due, `OVERDUE` and `quiet 24h+` marks; click a task for the owner's words, notes and evidence, and click an evidence entry to see a file inside the office (never a secret, `runtime/` or anything outside it), a link, or the note.
- **Staleness is said, and the quiet one is nudged.** An open task its assignee has not touched
  for 24 h also leaves `NUDGE <assignee> <id> "<title>" has not been updated in 30h: …` in
  `.office/alerts.log`, at most once a day, ready for the lead's sweep to send, and only on a pass that
  already rings (below). The lead's own tasks are not nudged.
- **Staleness is said once (0.28.1), in amber (0.32.0).** A task is not a session, so it never makes health red.
  Open tasks with no update for 24 h are ONE amber line, `tasks N tasks stale, oldest T-… (785h)`, and a `done`
  task is never stale in health (heal's daily line below still asks for it to be verified after 6 h). `health --heal` (the watchdog) writes a task to `.office/alerts.log` for the lead once, on the pass it
  goes stale (remembered in `.office/heal-state.json`, forgotten when it stops being stale), and the still-stale
  list as one line a day: `stale tasks: N still stale; oldest: …` with the five oldest. An unchanged list rings
  nothing between those lines; the first pass after an upgrade writes the daily line, not a line per task.
- **An ask between sessions is a case with a due time (0.23.0).** With `office.json` `"asks": { "track": true }` (off by default), a question sent with `SendMessage` to a
  known lead, desk, case session or registered session is recorded by a hook (`hooks/ask-track.mjs`; no model has to remember): a task of kind `ask`, from the
  sender, assigned to the recipient, due in 30 minutes. A question is a `?` in the sender's own words (not in a URL, quoted text or code). The recipient's answer back to the asker, or
  `node lib/tasks.mjs answer T-… --text "…"` (the asker may close it too), closes it for good; "on it" is noted and leaves it open. `node lib/tasks.mjs ask --to <session> --question "…" [--minutes N]`
  is the manual road. A late ask is not left waiting: heal (`lib/follow.mjs`) writes `ASK-DUE` (a `NUDGE`
  line for the lead to send to the asked session; again every 15 minutes, twice more), then `ASK-LATE`
  (raised to the lead), then one plain `ASK-OWNER` line 90 minutes past due. Each step is an event in
  `tasks.jsonl`, so a restart never rings twice. `office.json` `"followThrough": { "reringMinutes": 15,
  "reringTimes": 2, "ownerAfterMinutes": 90 }` tunes it; the bell hears the three types whatever `lead.bell.types` lists.
  The plugin cannot type into another session, so the re-ring is a line the lead sends, like a stale-task nudge.
- **A release is a job with steps (0.24.0).** `node lib/release-job.mjs start <version>` puts down one case per step, each
  with an owner and a due time: `note` (post the release note), `notify:<name>` for each person `release.notify` names, and
  `install:<machine>` for each machine in `release.machines`. A step past due is rung, raised to the lead, then said once to the
  owner (the same sweep as an ask); it is closed with `release-job.mjs done <version> <step> --evidence … --proof …`, and
  `scripts/release-post.mjs` closes `note` itself after a post it saw succeed. `status` lists the steps and whether the owner's yes
  (`notify-release`, see the approval ledger) exists for each person when the plugin has the ledger; without it the notify step is closed by hand. `release-job.mjs install [<version>] [--apply]` is this machine's
  own pass: dry unless `--apply`; it refuses a version `plugin.approved` does not name, waits while a session is working, runs
  `claude plugin marketplace update` and `claude plugin update`, reads the installed version back before closing the step, and names the idle
  sessions that still run the old code (it restarts none). `"release": { "owner": "lead", "notify": ["David"], "machines": [{ "name": "mac",
  "host": "<hostname>", "session": "full" }], "minutes": { "note": 60, "notify": 120, "install": 720 } }`. A lead whose Bash list is
  closed lists `node {plugin}/lib/release-job.mjs` and `approvals.mjs` like `tasks.mjs`.
- **A block names who can unblock it (0.25.0).** `update T-… --state waiting` is refused without
  `--blocked-by "<who can unblock it>: <what they must do>"`, one plain line such as `owner: create the #dev channel, it has no id`.
  The open table shows `WAITING ON <who>: <what>`, and heal says the block once per task and line: to the owner as one plain `ASK-OWNER`
  line when the owner is the one, else as `BLOCKED` for the named one (the lead sends it). The same line never rings twice; a different
  blocker is a new block; going back to `working` clears it.
- **The owner's approval travels, and sessions approve each other by ledger, never by chat (0.27.0).** The owner types, as the first line of a prompt in his
  session, `approve <action> target:<where> [hours:1-168] [once]` (for example `approve post-release-note target:#releases hours:12`).
  The UserPromptSubmit hook (`hooks/typed-prompt.mjs`) writes the grant to `.office/approvals.jsonl`: his words, session, time,
  scope (the action AND the target; no "approve everything"), expiry and use limit. **No session writes a grant** (there is no
  record command), a grant is dated within minutes of the transcript turn it cites, and each prompt makes one grant ever (no replay of an old
  prompt by running the hook by hand, which the wall also refuses). `gates-change` and `repair-ledger` approvals are single-use. **Every ledger line is signed and chained**: an HMAC under a key in `~/.config/office-anything/` (0600, outside the
  office, created by the hook, named by no tool call: the wall refuses any call that names it), each line carrying the previous line's MAC,
  the newest MAC also kept beside the key. A line that is echoed, edited, inserted or deleted, or a tail that is cut off, poisons the
  ledger and every check refuses until the owner types `approve repair-ledger target:ledger`, which sets the damaged file aside and starts a
  new, empty ledger (every earlier approval is gone, so a revoked or spent grant cannot come back). The wall also refuses tool calls that
  write `.office/approvals*` or `projects/*.jsonl` (a second layer: a regex over command text is not a boundary).
  Any session runs `node lib/approvals.mjs check --action … --target …` (exit 4 when not approved; `--use` spends a `once`). Every check
  re-verifies the grant against the transcript turn it cites: a file under `<CLAUDE_CONFIG_DIR or ~/.claude>/projects/<this office's project>/`
  by real path (office.json cannot widen that), that session's own, the turn marked `turnOrigin: "human"` with `promptSource: "typed"` or
  `"queued"`, saying exactly what the grant says. A peer message, a task notification or a scheduled prompt fails. Text the office itself
  types into a pane (a scheduled job line, the usage-limit resume text, the doorbell kickoff, a compact, what the board sends) also looks
  typed, so the office records it (`.office/office-typed.jsonl`) and it is refused as an approval source; the board refuses an approval
  phrase outright, and a tool call that types into a terminal (orca send, a terminal's send-keys, osascript, `/api/send`) is refused whatever the text.
  **Sessions approve each other** with `node lib/approvals.mjs grant --to <session|*> --action <a> --target <t> [--hours N] [--once] --why "…"`:
  the plugin signs the line with the office key and records who granted it; `check` prints "approved by the owner" or "approved by <session>".
  A session cannot grant to itself (a `*` grant skips its granter), a desk grants only if `approvals.desksMayGrant` is true, and a peer grant
  never satisfies an **owner-only** gate (`"owner": true`, plus `gates-change` and `repair-ledger`, always). This office's owner-only list:
  `"approvals": { "gates": [{ "match": "send-price\\.mjs\\s+(?<target>\\S+)", "action": "send-price", "owner": true }, { "match": "pay\\.mjs\\s+(?<target>\\S+)", "action": "payment", "owner": true }, { "match": "\\brm\\s+-rf?\\s+(?<target>\\S+)", "action": "permanent-delete", "owner": true }] }`
  (a price or money figure sent to a buyer, payments, permanent deletes; changes to gates and approvals are owner-only by themselves).
  `office.json` `"approvals": { "gates": [{ "match": "discord-post\\.mjs\\s+(?<target>#[a-z-]+)", "action": "post-discord" }] }` makes the
  wall hook refuse any matching call, for every session, until EVERY target the call names is approved (a gate with no `(?<target>)` group is approved with `target:*`); a `once` grant is spent at the
  gate. The gates are the owner's: the accepted list is kept beside the signing key, office.json can add gates, and removing or loosening one changes nothing until the owner types `approve gates-change target:office`. It fails closed: a damaged ledger, a gate that will not compile, or a gate that throws denies (and alerts), and a broken
  office.json keeps the accepted gates. **Limit:** a process of this user that reads the signing key, a session that can write the
  transcript, or one that types into a terminal outside the tool hooks can still forge a typed turn; an office closes those roads with its own wall.
- **Backup.** `.office/` is gitignored, so the first write or inject of each day copies the file to
  `.office/tasks-snapshots/tasks-YYYYMMDD.jsonl` (the state before that day's first change), keeping 14.
  Back up `.office/` itself if the list matters to you.

## One session per case

```
/desk-case open design SC-261009-137
```

One desk carrying five jobs in one conversation mixed two of them up. A desk that declares
`perCase` in its `desk.json` gets **one session per case**, named `desk-<desk>--<key>`:

```json
"perCase": { "kind": "design-job", "key": "^SC-\\d{6}-\\d{3,}$", "max": 3, "idleCloseMinutes": 60, "adapter": "node ../../scripts/desk/design-cases.mjs" }
```

- **Same desk, its own case.** A case session starts in the parent desk's folder, under the
  parent's role: same wall, same token, same CLAUDE.md. Its boot text names its case and its
  brief, and anything else goes back to the parent. The parent keeps everything that is not one
  case.
- **The project's book decides who holds a case.** Core asks your adapter (contract:
  `docs/specs/2026-10-10-per-case-sessions.md`) to claim, heartbeat, release and force-release.
  A 409 names the holder; an adapter that fails is UNKNOWN, never a grant.
- **The guards hold either way.** There is one session per case (the duplicate guard), at most
  `max` per desk (over the cap, a case waits with the parent), and an idle session is closed
  after `idleCloseMinutes`.
- **Routing.** `route` sends a message that names a case to that case's session.
- **Your own launcher?** Leave out `adapter`: the key then only names the sessions and walls
  them, and core never opens or closes them.

Native primitives: the session registry, `claude --name` / `--resume <id>`, SendMessage, and the
SessionStart hook.

## Hold a version: approve what your office runs

```
/desk-status
```

Claude Code can update a plugin in the background, and an update changes the wall in every new
session. An office lists the versions it has approved:

```json
"plugin": { "approved": ["0.9.0"], "enforce": false }
```

A session that loads any other version is told so at start, and the lead gets one typed line in
the office's alert log (`office.json` `"alerts": { "file": "…" }`, default `.office/alerts.log`):

```
2026-10-10T01:52:30.000Z VERSION - office-anything loaded 0.9.1, approved 0.9.0
```

`enforce: true` also refuses desk sessions on an unapproved version. It is opt-in, because with
background updates a fail-closed default would stop every desk silently. `/desk-status` prints
the loaded, approved and latest versions. Turn off background updates for this marketplace in
your settings if you want updates to wait for a person.

## The sandbox: a guarantee under the wall

The desk wall reads commands, and no reading of a command line sees what a script opens by
itself. A desk with `"sandbox": true` in its `desk.json` is started inside Claude Code's own
Bash sandbox (Seatbelt on macOS). It writes only in its folder and `/tmp`, reads no other desk's
`runtime/` and none of Claude Code's own folder but its own project tree, and reaches only
`localhost` and the hosts the office lists (`office.json` `sandbox.hosts`, `desk.json`
`hosts`). The escape hatch (`allowUnsandboxedCommands`) is off and the network allowlist is
strict. The settings are passed on the command line, so the desk's own settings cannot loosen
them.

```
node lib/sandbox.mjs show <desk>   # what it would get
node lib/sandbox.mjs off <desk>    # roll back one desk; then close its tab and /desk-start <desk>
```

⛔ Keep the office out of the session's temp folder: a sandboxed session may always write
there, and the plugin refuses to sandbox an office that lives in it.

## Saving tokens, with no model in the loop

**Where the tokens went.** `node lib/usage.mjs [root] [--days N | --hours N]` (7 days by default)
reads Claude Code's own transcripts and counts each API call once. It reports, by session
folder (lead, desk, subagent), by model and by day: calls, cache-write, cache-read, output and
the average context per call. That last number is what a long session costs on every turn.

It prints a plain warning when:
- a session still working averages over 300K context per call (restart it);
- Opus subagents make over 20% of the calls.

Both limits are set in `office.json` `usage: { maxContextPerCall, maxOpusSubagentPct }`.

**What kind of work spent them.** Every API call also gets a TRIGGER (what started its turn) and an
ACTION (what the call did), so tokens can be benchmarked by kind of work:

```
node lib/usage.mjs [root] --hours 24 --by trigger,action     # table, biggest share first
node lib/usage.mjs [root] --hours 24 --json                  # rows for a page to read
```

- Triggers: `heartbeat` (loop, cron, scheduled-job wakeups), `peer` (cross-session message),
  `task-notice`, `compact`, `hook` (system-reminder only), `subagent-brief`, `person`; `unknown` when
  the transcript starts after the turn did.
- Actions: `find` (Read, Grep, Glob, LS, and Bash cat/head/tail/sed -n/grep/rg/find/ls/wc), `edit`,
  `shell`, `browser`, `message`, `agent`, `web`, `skill`, `other-tool`, and `reply` (no tool, text only).
  A call with several tools takes the first of that order: edit, message, agent, browser, web, skill, shell, find.
- Each row is `{trigger, action, group, session, model, calls, input, output, cacheWrite, cacheRead,
  effective}`; `effective` = input + output + cacheWrite. The table shows each category's share of
  effective tokens and of cache-read.
- ⛔ Prompt and command text is used in memory to pick a label and is never stored, printed or put in the JSON.

The office adds its own labels in `office.json`, checked BEFORE the built-ins. `match` is a regex string; a bad one is skipped:

```json
"usage": {
  "triggers": [ { "label": "reply customer", "match": "询盘回复" } ],
  "actions":  [ { "label": "reply customer", "tool": "Bash", "match": "ops\\.mjs propose (询盘回复|发邮件|发WhatsApp)" } ]
}
```

A trigger `match` is tested on the first 300 characters of the user line. An action `match` is tested
on a Bash command's first 200 characters or a Skill name; `tool` (optional) limits it to that tool.

**The lead's periodic check.** `node lib/sweep.mjs [root] once` runs the checks in `office.json`:

```json
"sweep": { "repeatHours": 3, "checks": [
  { "name": "server", "command": "lsof -tiTCP:3000 -sTCP:LISTEN >/dev/null || echo ':3000 is down'", "parse": "lines" },
  { "name": "drafts", "command": ["node", "scripts/stuck-drafts.mjs"], "parse": "json" } ] }
```

`parse` is one of:
- `lines`: every line printed is an item;
- `json`: the command prints `[{key, line}]`;
- `exit`: a non-zero exit is an item.

A check that cannot run is an item too, so a quiet sweep means the checks ran and found
nothing. An item prints once, then again only if it is still there after `repeatHours`. When
nothing is new it prints nothing. So run it from a background shell, and a model wakes only
when there is work:

```bash
until out=$(node lib/sweep.mjs once); [ -n "$out" ]; do sleep 1800; done; echo "$out"
```

## Idle compact: a fat session is compacted before its next request

Every turn re-reads the whole context, so a session that sat idle at 500K pays for 500K on the
next message. With `"compact"` in `office.json`, heal types `/compact <focus>` into a desk or lead
session that is **idle at its prompt for `idleMin` with a context above `aboveK`**:

```json
"compact": { "idleMin": 30, "aboveK": 150, "everyMin": 120, "lead": true,
             "focus": "Keep: open buyers and promises, owner decisions of the last 7 days, the current job." }
```

A desk may set `compactIdleMin`, `compactAboveK`, `compactFocus`, or `"compact": false` in its
`desk.json`; `"lead": false` leaves the lead out. A lead compacts at a task boundary with its own
numbers: `"lead": { "aboveK": 200, "idleMin": 10, "everyMin": 60, "focus": "Open PRs, the owner's
owed list, running jobs." }`. **Off unless `office.json` says `"compact"`.** It works alongside
`context.lead` (lib/context.mjs), the window Claude Code itself compacts at: every launch of a lead
(start, the watchdog's restart, `/role`) carries it.

- Never mid-turn and never into a dialog: idle in the registry, no tool call waiting for an answer,
  and heal looks again right before it types (same pid, same status stamp). One tab of that name,
  or nothing is typed. At most once per `everyMin`.
- Never over somebody's typing: the tab's input line must be seen empty (`❯` alone) on screen, so
  a half-written message is never typed into, and an unreadable screen counts as not empty.
- The focus is short (300 characters) and is pointers, not content: the office's line, the desk's
  line, the open task ids. Anything durable belongs in the book or memory already.
- Health shows every office session at or above `aboveK`, fattest first:
  `fat contexts: lead 845K, cs-… 686K, desk-customer 296K`.

**What compaction keeps, manual or automatic.** Two halves, each on a documented path:

- **Rules**: a `## Compact Instructions` section in the desk's `CLAUDE.md` (the root one for the
  lead), which Claude Code documents as controlling what compaction preserves. Generate it, then
  paste it: `node lib/compact.mjs instructions <desk-id|lead>`. It is built from `compact.keep` /
  `compact.drop` (or the defaults), the desk's `compactKeep` and, for the lead, `compact.leadKeep`.
  The `compact-instructions` check names every compacted session whose `CLAUDE.md` has none.
- **What is open right now**: `"after": { "lead": "<read-only command>", "desk": "<command, {desk} = id>" }`
  under `compact`. Its output (at most 40 lines, 20 s) is printed into the session only when it
  restarts from a compaction (SessionStart `compact`, documented to add its output to the
  compacted context). A command that fails says so; nothing is invented.

## Smart compact: a model decides when, and what to keep

The fixed idle compact above types one focus line at one size. `compact.smart` replaces it with a
judgement per session, at a task boundary:

```json
"compact": { "smart": { "enable": true, "dry_run": true, "model": "claude-haiku-5-5",
  "everyMin": 12, "everyHours": 4, "askEveryMin": 60,
  "desk": { "ratio": 0.25, "minK": 120, "idleMin": 20 },
  "lead": { "ratio": 0.35, "minK": 150, "idleMin": 30 },
  "doneMatch": "<regex over the last turn's tool calls: a unit of work finished>", "doneIdleMin": 5 } }
```

1. **The watcher, no model.** Every `everyMin` the watchdog pass runs `lib/smart-compact.mjs`. A desk or
   lead (never a teammate or case session) is a candidate when its context (input + cache read +
   cache write of its last turn, or the size after a later compaction) is at least
   `max(minK, ratio × its own window)`; the window is its `context` cap (lib/context.mjs). It must be
   idle for `idleMin` (or `doneIdleMin` after a turn matching `doneMatch`), with no tool call open and
   no message queued, not compacted within `everyHours`, and its input line seen empty on screen.
   A judge's "no" is not asked again within `askEveryMin` unless the context grew by 15%.
2. **The judge.** `claude -p --model <model>`, run from a temp folder with no tools, no settings
   sources and no MCP, with `lib/prompts/smart-compact.md` as its system prompt and a JSON schema:
   `{ compact_now, reason, keep }`. It reads the condensed tail after the last compaction (about
   15K tokens; tool output cut short). It must say no mid-task; the lead is held stricter. A timeout,
   an error or an answer outside the schema is a no.
3. **The send.** After a fresh look (same pid, same status stamp, nothing new in the transcript,
   input line still empty), `/compact <keep>` is typed into the tab titled with the session's name,
   the road heal and the board already type on. The keep line is one line, at most 900 characters.

**`dry_run` is the default**: it decides and logs and types nothing. With `"dry_run": false` the
fixed-focus compact in heal steps aside, so one session never has two compactors. Every decision
is a line in `.office/smart-compact.jsonl` (session, time, context and window, reason, keep text,
the judge's cost); a sent one gets an `after` line with the compaction's size before and after. The
board shows them as its built-in **Smart compact** panel. By hand:
`node lib/smart-compact.mjs <root> pass [--now] [--reask] [--dry-run] [--only a,b] [--enable]`.

⚠️ Claude Code 2.1.302+ compacts idle sessions over 200K by itself about 54 minutes after the last
turn, before the prompt cache expires, with no keep instruction ("idleCompaction" in settings.json).
The defaults are set under that line: with a 500K window a desk is a candidate from 125K after 20
minutes and a lead from 175K after 30, so the smart compact gets there first with its own keep line.
A session the judge declines, or one it never reaches (its screen not seen empty), still gets the CLI's
generic summary at 200K; set `"idleCompaction": false` only if the office wants the smart compact alone.
A lead parked on its own doorbell (registry "shell") counts as idle only while that bell is proven armed,
and its idle clock is the transcript's last work that is not the bell.

⚠️ Claude Code's prompt suggestions put grey text on the input line of an idle session, and a screen
read cannot tell it from somebody typing, so such a session is skipped (never typed over).

## Usage limit: a stuck session is resumed when the limit lifts

When the Claude usage limit stops a session, it sits at "You've hit your weekly limit · resets
…" and its queue waits: messages arrive and are never delivered. With `"limits"` in `office.json`,
heal resumes it once the limit has lifted:

```json
"limits": { "office": true, "sessions": ["alibaba-98", { "name": "peer", "tab": "Orca tab title" }],
            "skip": ["cs-*"], "jitterSec": [60, 240], "retryMin": 10, "fallback": "sonnet" }
```

**Off unless `office.json` says `"limits"`.** `office` watches every session working inside the
office folder (lead, desks, `cs-*`, case sessions); `sessions` adds others by name, wherever they
run; `skip` leaves some out (a trailing `*` matches a prefix).

- **Stuck is read from the transcript**: its last entry is the CLI's own rate-limit banner. The
  registry still says "busy" then, so it is not asked. A later answer, or the CLI's own "usage
  limit has reset, continue" line, means it is moving and nothing is typed.
- **Lifted = the reset passed, or another session of the account answered for real after the
  banner.** That second rule is the one that matters: on 2026-10-21 a weekly limit said "resets
  Oct 27" and the account worked again two hours later. Resume is that moment plus a stable
  per-session jitter, so a fleet does not spend fresh quota at once.
- **One try and one retry per limit** (`retryMin` apart), keyed by the banner, not the session.
  The lead is rung once (`USAGE-LIMIT` in the alert log): who, since when, until when, how many
  messages are queued, what it was on, its open tasks. After two tries that did not take, it is
  rung again ("needs a person") and health is red.
- **Its own tab, never a guess**: a tab titled with its name, else the title `sessions` pins,
  else the only agent tab in its folder. A registry `tmux` pane is used only when tmux answers
  and that pane holds the session's own claude (Orca writes the same pane for every session).
- **Not into a question**: the limit's own menu is answered only when its cursor is on "Stop and
  wait for limit to reset"; any other open menu is refused and rung. Nothing is typed unless the
  screen reads and shows an empty input prompt: an unreadable screen is not "no menu".
- **A model's own limit** ("You've hit your Opus limit") on a desk: the desk switches to
  `fallback` at once, carries on, and goes back to its own model after the reset, at its prompt.
  A session or weekly limit stops every session on the account, so nothing moves work elsewhere.
- Health says it: `usage-limited: alibaba-98 (seven_day since …, resets …, lifted: lead answered …,
  resume due …, 17 queued)`.

## The context cap: compact before a session gets expensive

A long session sends its whole context on every call. `office.json` `context` sets the point
at which Claude Code compacts it on its own:

```json
"context": { "capTokens": 700000, "lead": 700000, "teammates": 400000, "perDesk": { "billing": 500000 } }
```

Every session the office starts (desks, the lead, case teammates) is launched with
`CLAUDE_CODE_AUTO_COMPACT_WINDOW=<cap>`. On a 1M-context model, `/context` then reads
`/ 700k`, and compaction comes at about the cap minus Claude Code's 33k buffer. The variable
takes precedence over the `autoCompactWindow` setting, so a desk's own settings cannot raise
it. To roll back, remove the key and restart that desk (`/desk-start <desk>`). A desk-watch
`DESK-CONTEXT` warning follows the cap: 75% of it, unless `deskWatch.maxContextPerCall` is set.

## Are the desks working, and not troublesome?

`node lib/desk-watch.mjs [root]` looks at every desk and teammate session in the office. It
uses local facts only: Claude Code's session registry, each session's transcript, `desk.json`
and the alert log. No model is involved. It prints one line per problem, and nothing when all is
well. `--table` shows one row per session: alive or dead, state, minutes since its last
transcript line, context per call, and model.

| flag | means |
|---|---|
| `DESK-DEAD` | a desk expected to run has no live session |
| `DESK-STUCK` | a dialog left open, busy with a silent transcript, or a message nobody answered |
| `DESK-LOOP` | the same call (or message) over and over, or errors and wall refusals in a row |
| `DESK-NOISY` | too many messages in an hour |
| `DESK-CONTEXT` | its context per call is too large; compact or restart it when idle |
| `DESK-TROUBLE` | a line from the office's own checks (claims nobody renews, a thread it does not own) |

Limits live in `office.json` `deskWatch` (`windowMinutes`, `staleMinutes`, `waitingMinutes`,
`unansweredMinutes`, `loopRepeats`, `errorStreak`, `noisyPerHour`, `maxContextPerCall`,
`leadNames`, `checks`). With `--alert` it writes typed lines to the alert log: once per cause,
again every 30 minutes while the cause stands, and a `DESK-RESOLVED` line when it clears.

It never kills, restarts or sends anything. A problem that a message can fix carries a nudge:
the exact text for the lead to send to that session. To run it from the sweep:

```json
{ "name": "desks", "command": ["node", "<plugin>/lib/desk-watch.mjs", ".", "--json", "--alert"], "parse": "json" }
```

## Health: is every desk actually listening

```
/desk-health
```

"The session is idle" is not "the desk is listening". After a restart, a resumed
desk keeps its conversation but not its background Monitors, so a desk whose
doorbell (`wake` in its `desk.json`) is not running hears nothing while every
status reads green. `/desk-health` asks the process tree: a desk is armed only
when its doorbell runs **under its own session**. Per desk it reports session,
permission mode, status and doorbell (armed / arming / unarmed), plus the
office's own checks from `office.json` `health`, and lists orphan doorbells whose
session is gone. A desk with `autostart: false` reads "off" unless its `desk.json`
says `"watch": true`. Exit 0 green, 4 red, 7 unknown. It is also the `desk-health`
check, so it sits on the board with every other check.

**Red means a desk or a session is not right; amber is everything else (0.32.0).** The line starts
`office: RED`, `office: amber` or `office: green`, and the JSON says `level`. Amber exits 0 and is listed in
`warnings`, never `findings`: stale tasks (one line) and an old tab left at a shell prompt beside a desk that runs
in another tab (heal closes it). Red, besides a dead desk or an unarmed doorbell:

- **a launch that exited at once.** `start` (and so heal) records every launch whose claude was gone before
  it registered or within 30 s of its tab opening, with the screen's last lines and, when one holds it,
  `conversation already open in pid N`, in `.office/launch-failures.json`. A tab with no agent before its
  claude was ever seen is a slow shell, not an exit, until 15 polls and three looks in a row. Health is red for
  that name while it is expected to run and nothing answers to any of its names; once a session does (any
  launcher), heal drops the record. A start never opens a second session on a conversation a live
  process holds: the registry's sessionId and any `claude … --resume <id>` command line are both asked first.
- **a lead or desk running outside its folder.** A department lead's folder is where its role opens it
  (`profiles.<role>.department`); a desk's is its `desk.json` folder. Its CLAUDE.md, settings and wall are then
  not its own, and its conversation lands under another project, which the line says, because reopening it in its
  folder starts from older context. `start` and heal open a lead with a profile exactly as `/role` does (its
  folder, its generated `--settings`), and say so when the lead's newest own conversation is under the root
  instead of quietly resuming an older one.
- **a lead or desk running as a background job** (no terminal tab). Health asks the CLI (`claude agents --json`,
  read only: a job has no pid in the registry) and the registry (kind `bg`). The plugin never starts one
  (`--bg` / `--background` in `launch.flags` is refused). If Claude Code made it one, bring it back to a tab: in a
  terminal at its folder run `claude attach <job id>`, or `claude stop <job id>` and open it again with
  `/role <role>` (a lead) or `start <desk>`, which resumes its own conversation. A job beside a live tab under
  the same name is a second holder: keep the tab, `claude stop` the job (its conversation is kept).

`--heal` acts only within what the office grants: kill proven orphans, restart a
dead desk through `office.json` `start` (3 per hour per desk at most), run a
check's own `heal`, and leave alerts for the lead in `.office/alerts.log`. It
never types into a desk. `--install-watchdog` runs `--heal` every two minutes
from a LaunchAgent; nothing is installed until you run it.

### Self-healing, unattended

`office.json` `"watchdog": true` (or `"watchdog": { "install": true }`) says this office wants the
watchdog. `/desk-start lead`, `everything`, `/desk-recover` and `health --heal` then install it, or
verify it is loaded, and leave it alone when it is (idempotent; a LaunchAgent every 120 s, macOS
only).

⛔ **The watchdog is per machine, and a desks-only start does not install it.** A coworker's Mac
that starts only desks (by name or `all`) has none until someone installs it there, so nothing
restarts a desk whose claude exited on that Mac, and nothing closes the tab it left. It restarts
every desk that reads dead on its machine, and with no `.office/local.json` every desk is on: so on
a coworker's Mac, first say which desks run there (`node <plugin>/lib/desks.mjs default off`, then
`node <plugin>/lib/desks.mjs on <desk>` for each one it runs, and `lib/desks.mjs departments set <id>`
if the office has departments), check with `/desk-health`, then run `node <plugin>/lib/health.mjs <office root> --install-watchdog`. Plain `health` only reads: with the watchdog asked for and missing it reports
`watchdog not installed` as a finding, red, with the one command to run. The older object form
(`{ "maxHealsPerHour": 3, "notify": "lead" }`) only tunes a watchdog and installs nothing.

Each run of the watchdog:

- restarts a dead desk through `office.json` `start` (`"office:start"` is the plugin's own, which
  resumes the desk's own conversation), at most 3 an hour per desk;
- restarts **the lead** when no session answers to `lead.session` or any `lead.aliases` name, through
  `lead.start` if the office gives one and the plugin's own start otherwise, at most 3 an hour, never
  while a start is still registering. It does nothing when the lead runs under another name, its
  registry entry is unreadable, or two leads are alive: those are `LEAD-UNREACHABLE` /
  `LEAD-DUPLICATE` for a person, because starting another would make a second lead.
  `"watchdog": { "restartLead": false }` turns it off;
- starts every lead or desk that has a doorbell (`wake`) with a one-line first message telling it to
  arm the doorbell, so a session it restarts is never left deaf; and types that same line into a lead
  found with its doorbell unarmed (idle at an empty prompt only, at most every 30 minutes). The line
  goes after `--`, because a flag with an optional value (`--remote-control [name]`) takes the word
  after it, and start says "given its first message" only once it saw the session work on it;
- runs the `heal` of every failing `health` check;
- closes a desk's tab left at a shell prompt (0.28.2): no session and no launching `claude` under its
  names, the terminal says no agent runs in it, and it has printed nothing for 2 minutes; looked at
  again before the close, and never within 5 minutes of a start. Orca's "orphaned" tabs count: they
  still show, and the closers used to skip them. A dead desk is then restarted in a fresh tab as
  above; an idled one stays closed. Health says it (`is not running · its tab … is at a shell prompt`);
- writes every act to `.office/heal.log` and what needs a person to `.office/alerts.log`, where the lead reads it.

A desk that stays down is red in health with how long (`is not running · down 7m`), and once it has
been down 5 minutes the lead is told whatever the restart did (`desk-x has been down 7 min`),
once per 15 minutes.

### Scheduled jobs: they run even when the session that scheduled them is gone

A session's own cron lives in that session's memory: close it, and the job is gone without a word.
A job the office schedules is on disk (`.office/schedule.json`, its brief in `.office/schedule/<id>.md`).
The watchdog runs it as the role you name (`office.json` "profiles"):

```bash
node lib/schedule.mjs . add --id aics-desk-move --at 2026-10-23T05:07:00Z --role construction --file brief.md
node lib/schedule.mjs . list
node lib/schedule.mjs . cancel aics-desk-move --why "the lead postponed the move one day"
node lib/schedule.mjs . done aics-desk-move --note "moved, checked, reported"
```

At its time the role gets one line pointing at the brief:
- **The role is running, idle at an empty prompt:** the line is typed into its own tab.
- **It is busy or asking:** the next pass tries again.
- **It is not running:** the office opens it, with the line as its first message.
- **Its window passes** (`--until`, four hours by default): the job is marked missed, the lead is told, and health says so.

A job is handed once. Remove any session cron for the same work, or two sessions do it. A desk cannot schedule a role. Nothing runs without the watchdog, and `add` warns when none is installed.

**Prepared work: a parked job.** Some work is ready before anybody knows when to start it. Park it
with no time, and whoever opens a session later starts it with one command:

```bash
node lib/schedule.mjs . add --id rename-and-tidy --parked --role full --file brief.md --needs-plugin ">=0.20.0"
/office-job                  # in any session: the parked and pending jobs
/office-job run rename-and-tidy
```

- Every session that may run it is told at its start: `1 prepared job waiting: - rename-and-tidy
  (role full): /office-job run rename-and-tidy`. A role sees its own jobs, the lead and a session at
  the root see every one, and a desk sees none.
- `run` makes it due now and the watchdog hands it on its next pass, the way it hands any job, so
  it is never handed twice.
- `needs` holds it back: `--needs-plugin ">=0.20.0"` until that version runs, and `--needs-file
  <path>` until that file exists inside the office (a link out of it does not count). Both are
  checked at `run` and again at hand-over. A gate never runs anything, and a held job says why.

### Close a standing desk when idle, wake it on work

A desk that sits idle still holds a session, and on a busy machine that costs memory and money.
List the desks that may be closed in `office.json`:

```json
"openWork": { "command": "node scripts/desk/desk-work.mjs --all --dry", "timeoutSec": 60 },
"closeWhenIdle": { "inventory": 30, "manufacturing": 30, "discord": 60 }
```

Each value is minutes, or `true` for 30. A desk that is not listed is never closed. Health judges
each listed desk and the watchdog acts on that judgement:

- **Closed** when the desk is idle (or parked in its own doorbell) past its minutes, has made no tool
  call in the last 5 minutes, and nothing is waiting for it. Waiting work is an `openWork` line
  naming `desk-<name>`, or an open task in the lead's task list assigned to it. The watchdog checks
  again on a fresh look, stops that pid only, closes its tab (an Orca "orphaned" tab too), and records
  the close in `.office/idled.json`; its `heal.log` line says what became of the tab (`tab`). Health then shows the desk as `idled`, not dead: the office is not red,
  nothing restarts it, desk-watch does not call it DESK-DEAD, and `/desk-start all` and
  `/desk-recover` leave it closed. Start it by name to open it now.
- **Woken** as soon as an `openWork` line names it. The watchdog's own restart brings it back,
  resuming its own conversation. A wake has its own budget: it spends no heal, starts no
  "down" clock, and sends no down alert.
- **Taken off the list while closed:** a desk removed from `closeWhenIdle` while it is idled is
  woken on the next watchdog run, so nobody has to start it by hand.

⛔ **A closed desk hears only what `openWork` prints.** Its socket is gone, so a message sent to it
reaches nobody. That is why there is no closing without `openWork`, why an `openWork` that
fails (UNKNOWN) closes nothing and wakes any desk already closed, and why anything worth
delivering must also show up as a line in `openWork`.

⛔ **The mark never hides a crash.** Once the desk's own conversation has written anything after the
mark (it was started by hand, worked, and then died), a dead desk is dead again, and the
watchdog restarts it as a crash. A case session working in the same folder does not count.

A `closeWhenIdle` key that names no desk is a red finding: it closes nothing, and a typo should not
look like a setting.

### Can the desks reach the lead?

SendMessage finds a session by its name in Claude Code's session registry. Two things break that
while the lead is alive and its own messages still go out: the lead runs under a name `office.json`
`lead.session` / `lead.aliases` does not give it, its registry entry stops updating, or the entry is not
valid JSON (seen: a stray `}` after the object). In each case other sessions stop listing it. Desk-watch and `/desk-health` flag both as `LEAD-UNREACHABLE`, with the
one line to run (close the lead, then this, which resumes its own conversation under its office
name). The registry is never edited.

Two live sessions under the lead's names (say `lead` and the name in `lead.session`) are not a spare: desks message one name and the other session hears nothing. Health and desk-watch flag it as `LEAD-DUPLICATE`, naming both pids, the one to keep (the most recently active) and the one to close. `/desk-start lead` and `/desk-recover` open nothing and report the same as `clash`.

The same holds for every other name the office owns: a desk (`desk-<name>`), a case session (`desk-<name>--<key>`), and any name matching `wall.aliasNames` (for example the `cs-` buyer sessions an office's own launcher starts). If two live sessions carry one of these names, health flags `SESSION-DUPLICATE` as "duplicate session" and the office goes red. The finding names the pid to keep (the most recently active) and the pid to close. Health closes nothing itself. For a case session, the `/desk-case` sweep closes the extra one by its pid. For a name the office's own launcher runs, closing it is that launcher's job.

- **Did it see my message?** `node lib/desk-watch.mjs seen <desk> "<text from the message>"` reads
  the desk's own transcript: not seen, delivered, read (it worked since) or answered.
- **The lead's doorbell:** `office.json` `lead.wake` gives the lead a doorbell like a desk's. Its
  boot text says to arm it and re-arm it on every expiry, and health says when it is unarmed. The
  plugin ships one: `"wake": "node {plugin}/lib/lead-bell.mjs"`. It prints one line per new thing:
  - a new line in the alert log of a listed type (`lead.bell.types`; default HELD-LEAD, HELD-RELEASED,
    UNREAD-STUCK, USAGE-LIMIT, DESK-DEAD, DESK-OFF, DESK-STUCK, LEAD-UNREACHABLE, LEAD-DUPLICATE, VERSION);
  - a new matching line in a log the office names (`lead.bell.files`: `{name, path, match}`). The
    path's real location must be a `.log` under `desks/`, through no hidden name, so a symlink cannot
    point it elsewhere. A `match` that repeats a group that itself repeats, like `(a+)+`, is refused
    at load, because it can hang on one line. Only a line's first 2,000 characters are tested. A
    refused entry is said once;
  - a new open item from a read-only command the office names (`lead.bell.asks`: `{name, command}`,
    one item per line, `<key>\t<text>`). An open item rings again every `repeatMinutes` (30), one
    that closes and comes back rings again, and a failing ask is said once, never read as "nothing open".

  At most `maxPerMinute` (6) lines; the rest are counted in one "+N more" line. Its state is
  `.office/lead-bell-state.json`, so a restart resumes and never replays. Files and asks are the
  office's, in `office.json`: a lead that writes no file cannot add one.

  With departments, each lead hears only its own department's lines and the office's. A file is
  the department of the desk whose folder holds it; a file or ask may also say `"department": "<id>"`.
  A department that is not declared is no department: the line is the office's, heard by every lead.
- **Case sessions close cleanly and come back (0.30.0):** a closed case takes its whole tab with it, and every
  sweep closes a case tab left with no claude in it. The next wake resumes the case's own conversation (kept in
  `.office/cases.json`); one over `office.json` `cases.freshOverKB` (4096) starts fresh with a digest of the old one
  in its brief. `node lib/cases.mjs tidy [--apply]` lists and closes the leftovers, never a session mid-turn;
  `cases.maxLive` caps the case sessions one machine runs.
- **A doorbell that costs nothing while idle (0.29.0):** `office.json` `boot.wakeMode` `"wait"` arms each
  doorbell as a one-shot background Bash (`node {plugin}/lib/bell-wait.mjs wait -- <wake>`, timeout a day;
  `start` sets `BASH_MAX_TIMEOUT_MS`). It ends at the first line, the session acts and arms it again, so a
  session with nothing to do takes no turns (under Monitor: one every 30 minutes). `"tee"` keeps the Monitor
  and runs a logging shadow beside it; `node lib/bell-wait.mjs compare` must show zero missed lines before an
  office switches. `bell-wait.mjs nudge <session> --from <process> <source> <id>` lets the office's own processes (never a session: the wall refuses it) wake an idle wait-mode session with a pointer the session checks at its source.
  A failing doorbell prints `BELL-FALLBACK` and the session goes back to the Monitor form.
  `lead.bell.repeat` (`[120, 360, 1440]`) and `lead.bell.quiet` put the lead's re-rings on a ladder and out of the night.
- **Monitor is walled.** The Monitor tool runs a shell command, and it was outside the wall: a desk
  or the lead could run anything through it. A session's own doorbell (desk.json `wake`,
  `lead.wake`) always runs. Any other Monitor command is judged as the Bash it is, and for the lead
  `wall.lead.monitor` lists more anchored commands the office allows.
- **A refused message names the way out:** `office.json` `wall.messageFallback` (e.g. the office's
  tell-lead command) is printed with every refused SendMessage. A socket address is refused with
  the lead's name to use instead. A Bash write outside the desk names the desk's folder and the path.

## The board

```
/desk-board
```

The office on one page (the shot up top is it), served read-only on
localhost. The front page IS the conversation view, built on real
[shadcn/ui](https://ui.shadcn.com) + [AI Elements](https://elements.ai-sdk.dev)
components, nothing hand-rolled:

- **Every desk in a sidebar**, each with its own colored shape, its name
  grayed when offline and shimmering while it works. Busy, idle and *waiting
  on a human* come from Claude Code's own live session state, never from
  self-report; an amber badge lights the moment a desk needs you.
- **Its live transcript as chat**: markdown, tool calls with their diffs and
  results, images, a message *from* another desk in that desk's own color,
  the working line showing elapsed and tokens like the CLI status bar, and
  the exact permission mode and context-window fill from the record.
  What the CLI never renders, the board never renders.
- **A composer that reaches the desk the way SendMessage does** — the
  session's own messaging inbox first (it never claims a permission mode it
  does not have), keystrokes into the desk's terminal as the fallback, and a
  question's option answered with the one keystroke the CLI's dialog takes.
  Plus `/` commands with descriptions and Tab-complete, image drop with visible chips,
  Shift-Tab for mode, an instant echo while the terminal catches up. Sends
  land in about a second; replies arrive by push the moment Claude writes.
- **The Computer pane mirrors the desk's whole browser**, every tab, display
  only, through a zero-dependency CDP client. A rail reads the desk's
  `.claude`: its workspace tree, its agents, its skills and commands, the
  plugins installed, and every hook that can fire, in lifecycle order.
- **Every live state the CLI writes** — working, running a command, waiting
  (and on what), idle — straight from Claude Code's session registry, plus
  the desk's **Remote Control link** when it has one, so a desk opens in the
  Claude app in one tap. Messages that reach a desk mid-turn (yours, and other
  desks') show up where they landed, not only the ones typed at an idle prompt.
- **Between desks**: one office-wide timeline of every desk-to-desk message,
  read from both ends' records, with the asks nobody has answered marked.
- **Open in the Claude app**: a desk running Remote Control has a button that
  opens that very session in the app, so a reply or an approval the board
  does not drive is one tap away.
- **`office.json`, optional, at the repo root** — the one file where an
  office adapts the board to itself, and the board works the same without it:

  ```json
  {
    "lead": { "session": "<the lead session's name>" },
    "panels": [{ "id": "approvals", "title": "Pending approvals", "command": "node scripts/approvals.mjs" }]
  }
  ```

  The lead is followed by that name instead of whichever root session moved
  last. Each panel's command runs at the root, read-only by contract, and
  prints JSON `{"items": [{"title", "detail?", "url?", "at?"}], "note?"}` or
  plain lines; the board lists exactly that beside the desks.
- **The office's own pulse**: a root `desk.json` may declare a `heartbeat`
  command; the board runs it and shows the answer (`13/13 loops up`), red
  when it is not. Wiring it found eight dead keeper loops nobody had noticed.

**Browsers start on demand.** Opening the board opens nothing: `/desk-board`
hands you the link, and a desk's Chrome starts when one of its tools needs
it, never because the session started. `browser-on-demand` holds that for
every start-up hook in the office; a launchd job or keeper loop outside the
repo is the other place to look if windows still appear on their own.

Loopback only, stateless, re-gathered per request. Mount it behind an
existing app's login (nginx `auth_request`, one location block) and it is
the same office from a phone. It cannot know something `node checks/run.mjs`
does not, which is the rule that let it exist at all.

Every fault the board ever showed a human is now a rig check: `board/ui/e2e.mjs`
walks 21 functions against the live page with hit-tested input — real clicks,
real clipboard reads, a real phone viewport — and names the one that broke.

## Design philosophy

**A check reports after the fact, if somebody runs it. A hook blocks the action.** They
are different jobs and this repo refuses to merge them: the check exists so you can audit
a repo you did not write, the hook exists because the audit is too late.

| rule | why it is a rule |
|---|---|
| a check that only reports is not a gate | if it matters, it exits non-zero |
| an empty walk is UNKNOWN, never clean | a checker that examined nothing has not passed |
| every override costs a recorded reason | `--reason` under 20 characters is refused |
| ports are declared, never derived | deriving them renumbered every desk after an insert — four incidents |
| one question, one owner | two copies of a fact means one is stale and you cannot tell which |
| a test that has never failed has never been checked | break the guarantee, watch red, restore |

Every fault in the [CHANGELOG](CHANGELOG.md) was found by **using** the plugin — hiring,
firing, deliberately breaking desks — not by reading it. Four of the first five needed a
desk to exist and a second action taken against it.

## Security

No network. No telemetry. Checks read the audited repo and write nothing. Credentials are
never read, and a finding about a leak names the location, never the value. The full
statement, including what `hire`/`fire` may write and where: [SECURITY.md](SECURITY.md).

## In production

The contract runs a real customer-service office: seven desks across five channels
(web chat, email, three marketplaces) in front of a 2,500-test suite, with the board
served as a kept loop and reached from a phone behind the company app's own login.
Every release since the first exists because that deployment found faults that reading
never would; the [changelog](CHANGELOG.md) is that list, one entry per fault.

## Roadmap

- **`state-shape`** — state files sorted by lifetime (the FHS names: `run/ lib/ log/
  cache/ spool/`), so "can I delete this" has an answer by construction.
- **Each desk's own TaskList** — the CLI's per-session todo list on the board, beside the
  lead's task queue the Tasks panel already shows.
- **Session picker** — a desk's older sessions, not only its newest.
- **Restart on latest, resumed** — one button that updates Claude Code and reopens every
  desk exactly where it was, with `--resume`.
- **Other harnesses** — the contract is one JSON file per desk on purpose. Nothing in
  `desk.json` is Claude-specific; adapters for other agent CLIs are a matter of hooks,
  not of contract.

## Contributing

Typed commits, one grammar enforced in two places, and every claim the README makes is
pinned by a test — including this one. Start at [CONTRIBUTING.md](CONTRIBUTING.md).

## Community

- 🐛 **Found a bug?** [Open an issue](https://github.com/hoangnv1301/Office-Anything/issues/new/choose)
  with the output of `node checks/run.mjs` and `/desk-status`.
- 💡 **Have an idea?** Feature requests use the same link; say which fault it prevents.
- 🔒 **Security issue?** Do not open a public issue. See [SECURITY.md](SECURITY.md).

Everyone taking part is expected to follow the [Code of Conduct](.github/CODE_OF_CONDUCT.md).

## Acknowledgments

- Repo structure and release style informed by
  [Agent-Reach](https://github.com/Panniantong/Agent-Reach).
- Built on what [Claude Code](https://claude.com/claude-code) already provides — hooks,
  slash commands, plugins, subagents. Nothing here reimplements any of it.

## License

Released under the [MIT License](LICENSE).

## Star history

<a href="https://star-history.com/#hoangnv1301/Office-Anything&Date">
  <img src="https://api.star-history.com/svg?repos=hoangnv1301/Office-Anything&type=Date" alt="Star history" width="600">
</a>

---

<div align="center">
<sub>MIT · <a href="CHANGELOG.md">changelog</a> · <a href="CONTRIBUTING.md">contributing</a> ·
<a href="SECURITY.md">security</a> · <a href="https://hoangnv1301.github.io/Office-Anything/">live demo</a></sub>
</div>
