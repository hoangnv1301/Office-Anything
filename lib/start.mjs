// START A DESK, AND RECOVER AN OFFICE AFTER A CRASH.
//
//   node lib/start.mjs [root] <name|all|lead|everything> [--fresh] [--restart [--wait <sec>]]
//   node lib/start.mjs [root] outdated [--restart [--wait <sec>]]
//   node lib/start.mjs [root] --recover
//
// Each desk is one interactive Claude Code session in its own terminal tab,
// started in its own folder, named desk-<name>, with the office's role
// variable set. The lead is the session office.json "lead.session" names,
// started at the repo root.
//
// Native primitives: liveness and "is it up" come from the CLI's own session
// registry (~/.claude/sessions/<pid>.json: name, sessionId, cwd, status), never
// from the screen; resuming is `claude --resume <id>`; the terminal is the
// adapter office.json "launch.terminal" names (orca, the only one today).
//
// ⛔ "UP" IS THE REGISTRY SAYING SO, NOT A PROMPT ON SCREEN. The first launcher
// waited for "? for shortcuts" or a trailing ❯; in bypass mode the footer says
// something else and the terminal tail is wrapped, so every desk was reported
// failed while all of them came up within a minute.
// ⛔ NEVER --continue (see lib/conversation.mjs): a desk resumes its OWN last
// conversation by id, or starts fresh and says why.
// ⛔ A START NEVER OPENS A SECOND SESSION UNDER ONE NAME. Two live sessions
// named desk-<x> is reported and nothing is opened; one running elsewhere
// (restored at the repo root) or running another session's conversation is
// reported, not killed by a plain start; --restart stops one only once it is idle.
import { wakeModeOf, wrapWake, WAIT_TIMEOUT_MS } from './bell-wait.mjs'
import { markOfficeTyped } from './typed-mark.mjs'
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { homedir } from 'node:os'
import { execFileSync, spawnSync } from 'node:child_process'
import { readOfficeConfig, findOffice } from './office.mjs'
import { rosterSafe, ownNames, officeRoster, deskDir, desksFolderOf } from './desk.mjs'
import { machineLeads, allLeads, departmentsOf, leadBellOn } from './departments.mjs'
import { liveSessions, processTable } from './procs.mjs'
import { planStart, checkStarted, liveForeign, UUID, claudeDir, carryOver, newerElsewhere, projectDirOf } from './conversation.mjs'
import { isMain } from './is-main.mjs'
import { writeSandbox } from './sandbox.mjs'
import { switchOrThrow, deskOn, idledState, wholeName } from './desks.mjs'
import { idleSince } from './idle.mjs'
import { installedClaudeVersion, outdatedOf } from './cli-version.mjs'
import { contextCap } from './context.mjs'
import { ensureWatchdog } from './watchdog.mjs'
import { wakeCommand } from './wall.mjs'

const SAFE_MODEL = /^[A-Za-z0-9][A-Za-z0-9._\-[\]\/]*$/
const SAFE_FLAG = /^--?[A-Za-z][\w-]*(=[\w.:/@-]+)?$/
const SAFE_ENV = /^[A-Za-z_]\w*$/
const q = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`

// office.json "launch" (all optional):
//   { "terminal": "orca", "flags": ["--dangerously-skip-permissions"], "model": "sonnet",
//     "lead": { "flags": ["--remote-control"], "resume": false }, "waitSec": 120 }
// desk.json: "autostart": false keeps a desk out of all/everything; "model" overrides.
// .office/local.json (lib/desks.mjs): a desk that is off on this machine is
// never started, not by all/everything and not by name.
export function launchConfig(cfg) {
  const L = cfg?.launch && typeof cfg.launch === 'object' ? cfg.launch : {}
  const flags = (a) => (Array.isArray(a) ? a : []).map(String)
  for (const f of [...flags(L.flags), ...flags(L.lead?.flags)]) if (!SAFE_FLAG.test(f)) throw new Error(`office.json launch flag ${JSON.stringify(f)} is not a plain --flag`)
  // ⛔ A LEAD OR DESK IS A TAB, NEVER A BACKGROUND JOB (0.32.0): a --bg session has
  // no terminal tab, so nobody sees it and heal, compact and limits cannot reach it
  for (const f of [...flags(L.flags), ...flags(L.lead?.flags)]) if (/^--(bg|background)(=|$)/.test(f)) throw new Error(`office.json launch flag ${f} would start a background job: a lead or desk runs in a terminal tab`)
  if (L.model != null && !SAFE_MODEL.test(String(L.model))) throw new Error(`office.json launch.model ${JSON.stringify(L.model)} is not a model name`)
  if (L.lead?.model != null && !SAFE_MODEL.test(String(L.lead.model))) throw new Error(`office.json launch.lead.model ${JSON.stringify(L.lead.model)} is not a model name`)
  return {
    terminal: typeof L.terminal === 'string' ? L.terminal : 'orca',
    flags: flags(L.flags),
    model: L.model != null ? String(L.model) : null,
    // ⛔ A LEAD'S OWN MODEL (0.20.0): the owner runs the leads on Opus and the
    // desks on Sonnet; launch.model is the desks', so a lead restarted by the
    // watchdog came back on Sonnet. departments.<id>.model, else this
    lead: { flags: flags(L.lead?.flags), resume: L.lead?.resume === true, model: L.lead?.model != null ? String(L.lead.model) : null },
    waitSec: Number.isFinite(L.waitSec) ? L.waitSec : 120,
  }
}

const PROVIDERS = {
  openrouter: { url: 'https://openrouter.ai/api', keyName: 'OPENROUTER_API_KEY' },
  minimax: { url: 'https://api.minimax.io/anthropic', keyName: 'MINIMAX_API_KEY' },
}
export const PROVIDER_KEY_FILE = '.lco-worker.env'
export const PROVIDER_KEY_NAME = PROVIDERS.openrouter.keyName
export const PROVIDER_HAIKU_MODEL = 'deepseek/deepseek-v4.1-flash'

export function providerKeyState({ home = homedir(), read = readFileSync, file = PROVIDER_KEY_FILE, keyName = PROVIDER_KEY_NAME } = {}) {
  let text = null
  try { text = read(join(home, file), 'utf8') } catch { return { present: false, why: `~/${file} is missing` } }
  const hit = String(text).split('\n').map((l) => l.trim()).find((l) => l.startsWith(keyName + '='))
  const value = hit ? hit.slice(keyName.length + 1).replace(/^['"]|['"]$/g, '').trim() : ''
  return { present: !!value, why: value ? null : `~/${file} has no ${keyName} line` }
}

export function providerEnv(target, { home = homedir(), read = readFileSync } = {}) {
  const provider = target?.provider ?? null
  if (provider == null) return { env: [], warn: null }
  if (!Object.prototype.hasOwnProperty.call(PROVIDERS, String(provider))) throw new Error(`desk ${target.name} names provider ${JSON.stringify(provider)}, which the launcher does not know (${Object.keys(PROVIDERS).join(', ')})`)
  if (target.model == null) throw new Error(`desk ${target.name} names provider ${String(provider)} but no model`)
  const model = String(target.model)
  if (!SAFE_MODEL.test(model)) throw new Error(`desk ${target.name} model ${JSON.stringify(model)} is not a model name`)
  const P = PROVIDERS[String(provider)]
  const key = providerKeyState({ home, read, keyName: P.keyName })
  if (!key.present) return { env: [], warn: `its provider ${String(provider)} is not applied: ${key.why}, so it launches on the Claude subscription` }
  return {
    env: [
      `ANTHROPIC_BASE_URL=${P.url}`,
      `ANTHROPIC_AUTH_TOKEN="$(sed -n 's/^${P.keyName}=//p' "$HOME"/${PROVIDER_KEY_FILE} | tail -1)"`,
      'ANTHROPIC_API_KEY=',
      `ANTHROPIC_MODEL=${model}`,
      `ANTHROPIC_DEFAULT_SONNET_MODEL=${model}`,
      `ANTHROPIC_DEFAULT_OPUS_MODEL=${model}`,
      `CLAUDE_CODE_SUBAGENT_MODEL=${model}`,
      `ANTHROPIC_DEFAULT_HAIKU_MODEL=${String(provider) === 'minimax' ? model : PROVIDER_HAIKU_MODEL}`,
    ],
    warn: null,
  }
}

// the shell command a terminal tab runs for one target. Pure.
export function launchCommand({ cfg, target, resume = null, prompt = null, home = homedir(), read = readFileSync }) {
  const L = launchConfig(cfg)
  const roleEnv = typeof cfg?.roleEnv === 'string' && SAFE_ENV.test(cfg.roleEnv) ? cfg.roleEnv : null
  if (resume != null && !UUID.test(String(resume))) throw new Error(`bad session id: ${resume}`)
  const model = target.model != null ? String(target.model) : L.model
  if (model != null && !SAFE_MODEL.test(model)) throw new Error(`desk ${target.name} model ${JSON.stringify(model)} is not a model name`)
  const provider = providerEnv(target, { home, read })
  const parts = []
  // an absolute cd: the terminal opens wherever its workspace starts, which
  // need not be the office root (the office can sit inside a bigger repo)
  parts.push(`cd ${q(target.dir)} &&`)
  // a case session runs under its PARENT's role: same token, same wall
  if (roleEnv) parts.push(`${roleEnv}=${q(target.roleTag ?? target.tag)}`)
  // the context cap: Claude Code compacts at this window, not the model's 1M (lib/context.mjs)
  const cap = contextCap(cfg, { desk: target.isLead ? null : target.name, isLead: !!target.isLead, teammate: !!target.teammate })
  if (cap) parts.push(`CLAUDE_CODE_AUTO_COMPACT_WINDOW=${cap}`)
  // wait mode (lib/bell-wait.mjs): the doorbell is a background Bash that may wait a day; the Bash ceiling is 2 h without this
  // (it also raises the foreground ceiling to a day; a command still runs only as long as its own timeout asks)
  if (wakeModeOf(cfg, { lead: !!target.isLead }) === 'wait') parts.push(`BASH_MAX_TIMEOUT_MS=${WAIT_TIMEOUT_MS}`)
  parts.push(...provider.env)
  parts.push('claude', '--name', q(target.tag))
  if (model) parts.push('--model', model)
  const base = target.isLead ? [...L.flags, ...L.lead.flags] : L.flags
  parts.push(...base)
  // a role's own flags (lib/role.mjs profiles.<role>.flags, 0.32.0): plain --flags only, never a background job, not repeated
  for (const f of Array.isArray(target.flags) ? target.flags : []) {
    if (!SAFE_FLAG.test(String(f)) || /^--(bg|background)(=|$)/.test(String(f))) throw new Error(`role flag ${JSON.stringify(f)} is not a plain --flag a tab may run`)
    if (!base.includes(f) && !parts.includes(f)) parts.push(String(f))
  }
  // a sandboxed desk: the generated settings, passed on the command line so
  // its own .claude/settings.json can not loosen them (lib/sandbox.mjs)
  if (target.sandboxFile) parts.push('--settings', q(target.sandboxFile))
  if (resume) parts.push('--resume', resume)
  // the first message, one line: the terminal types the command, and a
  // newline would end it early
  // ⛔ AFTER "--" (0.18.8). --remote-control takes an optional [name], so ERP's
  // kickoff became its Remote Control name and the session sat deaf: any flag
  // with an optional value eats the word after it. "--" ends the options.
  if (prompt != null) { if (/[\r\n]/.test(prompt)) throw new Error('a launch prompt is one line'); parts.push('--', q(prompt)) }
  return parts.join(' ')
}

// the desks and/or lead a target word means. -> [{ name, tag, isLead, dir, model }]
// where a desk's conversation may sit if not under its folder now: desks/<id>
// (before its department's folder), and each "formerly" id, in its department's
// folder and in desks/ (lib/conversation.mjs ownOrMoved asks them in order)
const beforeOf = (root, d) => {
  const here = d.dir ?? deskDir(root, d.name)
  const parent = dirname(here)
  const out = [...new Set([desksFolderOf(root, d.name), ...(Array.isArray(d.formerly) ? d.formerly : []).flatMap((f) => [join(parent, f), desksFolderOf(root, f)])])].filter((p) => p !== here)
  return out.length ? out : null
}

export function targetsOf(root, cfg, word) {
  const { desks } = officeRoster(root)
  // the lead answers to lead.session and every lead.aliases name: a live session
  // under any of them IS the lead, and a second one is never opened (10-18)
  // with departments (lib/departments.mjs), the leads THIS machine runs, each
  // by its own name; a lead of a department this machine does not run is
  // never started here, even by name
  const LM = launchConfig(cfg).lead.model
  const asLead = (l) => ({ name: l.department ? l.session : 'lead', tag: l.session, names: l.names, isLead: true, dir: root, model: l.model ?? LM, ...(l.department ? { department: l.department } : {}) })
  const leads = machineLeads(root, cfg).map(asLead)
  if (word === 'lead') {
    if (!leads.length) throw new Error(departmentsOf(cfg).on ? 'this machine names no department, so it starts no department lead (node lib/desks.mjs departments set <id> …)' : 'office.json names no lead.session')
    return leads
  }
  const byName = allLeads(cfg).find((l) => l.department && l.names.includes(word))
  if (byName) {
    const here = leads.find((l) => l.tag === byName.session)
    if (!here) throw new Error(`${word} leads department ${byName.department}, which this machine does not run: it is not started here`)
    return [{ ...here, named: true }]
  }
  const sw = switchOrThrow(root)
  // tag: the desk's name now. names: also its id, so a session started before
  // a rename is this desk's (already running), never a reason to open a second
  // ⛔ A DESK'S OWN SESSION RUNS ON desk.json "mainModel" (0.28.2); "model" is
  // what its per-case sessions run on (lib/cases.mjs). The owner put the desks
  // on Opus and their case runs on Sonnet (2026-11-15) with mainModel; the
  // plugin read only "model", so every desk heal restarted or woke came back on Sonnet
  const asTarget = (d) => ({ name: d.name, tag: d.session, names: d.names ?? [d.session], own: ownNames(d), isLead: false, dir: d.dir ?? deskDir(root, d.name), before: beforeOf(root, d), model: d.mainModel ?? d.model ?? null, provider: d.provider ?? null, sandbox: d.sandbox === true, off: !deskOn(sw, d).on, outside: deskOn(sw, d).outside ? deskOn(sw, d).source : null })
  // another department's desks are not this machine's: all/everything leave them out
  const auto = desks.filter((d) => d.kind !== 'lead' && d.autostart !== false && !deskOn(sw, d).outside).map(asTarget)
  if (word === 'all') return auto
  if (word === 'everything') return [...leads, ...auto]
  // by id or by name: either one is the desk
  const d = desks.find((x) => x.name === word) ?? desks.find((x) => x.title === word || x.session === word)
  if (!d) throw new Error(`no desk called ${word} (have: ${desks.map((x) => x.title === x.name ? x.name : `${x.title} (id ${x.name})`).join(' ')})`)
  return [{ ...asTarget(d), named: true }]
}

// the terminal adapter. orca is the one the office already runs.
// ⛔ ORCA OPENS TABS ONLY IN A WORKSPACE IT KNOWS. The office root is not
// necessarily one (an office inside a bigger repo), and `--worktree path:<root>`
// failed with selector_not_found. The workspace is the one whose path is the
// root or the deepest one containing it.
export function orcaWorkspace(root, list) {
  const paths = list.map((w) => w.path ?? String(w.id ?? '').split('::').pop()).filter(Boolean)
  const hits = paths.filter((p) => root === p || root.startsWith(p.endsWith('/') ? p : p + '/')).sort((a, b) => b.length - a.length)
  return hits[0] ?? null
}
export const ORCA_TIMEOUT_MS = 30_000
export function orcaTerminal(root, run = execFileSync) {
  const orca = (...a) => JSON.parse(run('orca', [...a, '--json'], { encoding: 'utf8', timeout: ORCA_TIMEOUT_MS }))
  let ws = null
  const workspace = () => {
    if (ws) return ws
    ws = orcaWorkspace(root, orca('worktree', 'list').result?.worktrees ?? [])
    if (!ws) throw new Error(`no Orca workspace contains ${root}: open the repo in Orca first`)
    return ws
  }
  return {
    // agent: whether orca sees an agent running in the tab (agentIdentity); a
    // tab left at a shell prompt after its claude exited has none
    // ⛔ { orphaned: true } ALSO LISTS THE TABS ORCA FLAGS "orphaned" (0.28.2). Such a
    // tab is still connected and can still be closed by its handle, but the list
    // without them is all the closers ever saw: on local-cabinets-ops
    // (2026-11-17) every desk tab left at a zsh prompt was flagged orphaned, one
    // of them desk-customer's from heal's idle-close at 2026-11-15T06:28:47Z.
    // Only the closers ask for them; typing stays with the others.
    // quietMs: how long since the tab last printed (null: Orca does not say)
    titles: ({ orphaned = false } = {}) => { const now = Date.now(); return orca('terminal', 'list', '--worktree', `path:${workspace()}`).result.terminals.filter((t) => t.connected && (orphaned || !t.orphaned)).map((t) => ({ handle: t.handle, title: String(t.title ?? '').replace(/^\S+\s+/, ''), agent: !!t.agentIdentity, orphaned: !!t.orphaned, quietMs: Number.isFinite(t.lastOutputAt) ? Math.max(0, now - t.lastOutputAt) : null })) },
    // every tab Orca runs, any workspace (lib/limits.mjs: a peer stuck outside the office)
    all: () => orca('terminal', 'list').result.terminals.filter((t) => t.connected && !t.orphaned).map((t) => ({ handle: t.handle, title: String(t.title ?? ''), agent: !!t.agentIdentity, path: t.worktreePath || null })),
    enter: (h) => run('orca', ['terminal', 'send', '--terminal', h, '--text', '', '--enter'], { encoding: 'utf8', timeout: ORCA_TIMEOUT_MS }),
    // bring a tab forward (lib/role.mjs: a role already open)
    switch: (h) => orca('terminal', 'switch', '--terminal', h),
    // { tab: true }: the whole tab (orca closes only the pane's session without --tab; a case's tab is its one pane)
    close: (h, { tab = false } = {}) => orca('terminal', 'close', '--terminal', h, ...(tab ? ['--tab'] : [])),
    // type a line and press Enter (lib/compact.mjs: /compact into an idle session)
    send: (h, text) => orca('terminal', 'send', '--terminal', h, '--text', text, '--enter'),
    create: ({ title, command }) => { if (process.env.OFFICE_NO_LAUNCH === '1' || (process.env.NODE_TEST_CONTEXT && process.env.OFFICE_NO_LAUNCH !== '0')) throw new Error('no real Orca tab is opened under a test (OFFICE_NO_LAUNCH)'); const r = orca('terminal', 'create', '--worktree', `path:${workspace()}`, '--title', title, '--command', command); return r.result?.handle ?? r.result?.terminal?.handle ?? null },
    screen: (h) => { try { return (orca('terminal', 'read', '--terminal', h, '--limit', '40').result?.terminal?.tail ?? []).join('\n') } catch { return '' } },
    // the CLI's one-time "Allow external CLAUDE.md imports?" question: Down, Enter = Yes
    answerImports: (h) => { run('orca', ['terminal', 'send', '--terminal', h, '--text', '\x1b[B'], { encoding: 'utf8', timeout: ORCA_TIMEOUT_MS }); run('orca', ['terminal', 'send', '--terminal', h, '--text', '', '--enter'], { encoding: 'utf8', timeout: ORCA_TIMEOUT_MS }) },
  }
}

// ⛔ A TAB LEFT AT A SHELL PROMPT IS CLOSED, EVERY ONE OF THEM (0.28.2). David,
// 2026-11-16: "the office desk session sometimes be closed, but the terminal
// still open". A desk's claude that exited (heal's idle-close, a rename
// restart, a case closed, a crash) left its tab at zsh: the closers never
// listed the tabs Orca flags orphaned, and swallowed every failure.
// Closes the tabs whose title isMine(title) accepts AND that the terminal says
// run no agent (agent === false; a terminal that cannot say keeps its tab).
// { evenWithAgent: true } is for a closer that has just stopped that session by
// its own pid (idle-close, rename restart, a case closed): its tab is its own,
// whatever Orca still says while the claude in it exits.
// -> { closed: [handle], failed: [{ handle, why }], running: n (so titled, an agent still in it, left), why? }
export function closeStaleTabs(term, isMine, { evenWithAgent = false, tab = false } = {}) {
  const out = { closed: [], failed: [], running: 0 }
  if (typeof term?.titles !== 'function' || typeof term?.close !== 'function') return { ...out, why: 'no terminal adapter that can close a tab' }
  let tabs = []
  try { tabs = term.titles({ orphaned: true }) ?? [] } catch (e) { return { ...out, why: `the terminal list failed (${e.message ?? e})` } }
  for (const x of tabs) {
    if (!isMine(x.title)) continue
    if (x.agent !== false && !evenWithAgent) { out.running++; continue }
    try { if (tab) term.close(x.handle, { tab: true }); else term.close(x.handle); out.closed.push(x.handle) } catch (e) { out.failed.push({ handle: x.handle, why: e.message ?? String(e) }) }
  }
  return out
}
// one line for heal.log: what became of a closed session's tab
export const tabsSaid = (c) => c.why ? `its tab: ${c.why}`
  : [c.closed.length ? `closed its tab ${c.closed.join(', ')}` : '', c.failed.length ? `could not close ${c.failed.map((f) => `${f.handle} (${f.why})`).join(', ')}` : '', c.running ? `${c.running} tab(s) under its name still show an agent` : '', !c.closed.length && !c.failed.length && !c.running ? 'no tab under its name' : ''].filter(Boolean).join('; ')

// ⛔ A SESSION WITH A DOORBELL TAKES A TURN THE MOMENT IT STARTS (0.18.5). A
// session started with no first message sits idle: the boot hook only adds
// text, nothing runs it, and its doorbell Monitor never starts. The watchdog
// started ERP (2026-10-23) and it stayed deaf until someone typed to it. So a
// lead or desk with a wake is started with this one line as its first message.
export const KICKOFF = (wake, mode = 'monitor') => mode === 'wait'
  ? `Arm your doorbell now: Bash with run_in_background true and timeout ${WAIT_TIMEOUT_MS} running \`${wrapWake(wake, 'wait')}\`. It ends at the first wake-up: read its output, act on it, and arm it again before you end your turn. If it prints BELL-FALLBACK or exits non-zero, run \`${wake}\` with Monitor (timeout_ms 1800000) instead, as before. Then carry on as your instructions say.`
  : `Start your doorbell now: Monitor (timeout_ms 1800000) running \`${wrapWake(wake, mode)}\`, and start it again every time it expires. Then carry on as your instructions say.`
export function wakeOf(root, cfg, t) {
  return t.isLead
    ? wakeCommand((() => { const L = allLeads(cfg).find((l) => l.names.includes(t.tag)); return L ? L.wake : (leadBellOn(cfg) ? cfg?.lead?.wake : null) })())
    : wakeCommand(officeRoster(root).desks.find((d) => d.name === t.name)?.wake)
}
export function kickoffFor(root, cfg, t) {
  const w = wakeOf(root, cfg, t)
  // typed as the session's first message: marked, so it is never taken for the owner's words (lib/typed-mark.mjs)
  return w ? markOfficeTyped(root, KICKOFF(w, wakeModeOf(cfg, { lead: !!t.isLead }))) : null
}

const sleepReal = (ms) => new Promise((r) => setTimeout(r, ms))

// open one tab for one target and wait for the CLI's registry to say it is
// up and idle. Shared by desks, the lead and case sessions.
// ⛔ A CONVERSATION A LIVE PROCESS HOLDS IS NEVER RESUMED A SECOND TIME (0.32.0).
// Two claude processes on one transcript are two writers; the second exits at
// once or, worse, both answer. The holder is found by the registry's sessionId
// AND by any claude process with `--resume <id>` on its command line (a holder
// whose registry entry is missing or unreadable is still a holder).
// -> null | { pid, name, how }
export function holderOf(id, sessions = [], procs = new Map()) {
  if (!id) return null
  const s = sessions.find((x) => x.sessionId === id)
  if (s) return { pid: s.pid, name: s.name ?? null, how: 'registry' }
  const re = new RegExp(`(^|/)claude\\b.*--resume '?${String(id).replace(/[^0-9a-f-]/gi, '')}'?(\\s|$)`)
  for (const p of procs?.values?.() ?? []) if (re.test(p.cmd ?? '')) return { pid: p.pid, name: null, how: 'process' }
  return null
}

// ⛔ A LAUNCH THAT EXITED AT ONCE IS WRITTEN DOWN (0.32.0). The owner,
// 2026-11-20: "why there are broken session that we don't know". A failed or
// exited launch was a line in a log nobody reads; health now reads this file
// and is red for that name until a later launch of it comes up, or a live
// session answers to it. .office/launch-failures.json: { <tag>: { at, why } }
export const LAUNCH_FAILURES = (root) => join(root, '.office', 'launch-failures.json')
export function readLaunchFailures(root) { try { const j = JSON.parse(readFileSync(LAUNCH_FAILURES(root), 'utf8')); return j && typeof j === 'object' && !Array.isArray(j) ? j : {} } catch { return {} } }
export function noteLaunch(root, tag, failure, now = Date.now()) {
  if (!root || !tag) return
  const all = readLaunchFailures(root)
  if (failure) all[tag] = { at: now, why: String(failure).slice(0, 400) }
  else if (all[tag]) delete all[tag]
  else return
  try { mkdirSync(join(root, '.office'), { recursive: true }); writeFileSync(LAUNCH_FAILURES(root), JSON.stringify(all, null, 1) + '\n') } catch {}
}
// how long after its tab opened a launch is watched for its claude exiting (polls of a second)
export const EXIT_WATCH_SEC = 30
// before its claude was seen, a tab with no agent is an exit only after this many polls
export const EXITED_FLOOR = 15
const tail3 = (screen) => String(screen ?? '').split('\n').map((l) => l.trim()).filter(Boolean).slice(-3).join(' ⏎ ').slice(0, 240)
const nameRe = (tag) => new RegExp(`(^|/)claude\\b.*--name '?${tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'?(\\s|$)`)

export async function launchAndWait({ cfg, L = launchConfig(cfg), term, t, plan, live, sleep = sleepReal, now = Date.now, procs = () => processTable(), prompt = null, root = null, command = null, home = homedir() }) {
  if (t.sandbox && !t.sandboxFile) {
    try { t = { ...t, sandboxFile: writeSandbox(t.root ?? resolve(t.dir, '..', '..'), t.name) } }
    catch (e) { return { state: 'failed', why: `the desk is marked "sandbox": true but its sandbox settings could not be written (${e.message}); not started unsandboxed` } }
  }
  if (plan.resume) {
    let p = new Map(); try { p = procs() } catch {}
    const held = holderOf(plan.resume, live(), p)
    if (held) {
      const why = `conversation ${plan.resume} is already open in pid ${held.pid}${held.name ? ` ("${held.name}")` : ''}: not opening a second session on it (close that one, or start ${t.tag} --fresh)`
      noteLaunch(root, t.tag, `start of ${t.tag} refused: ${why}`, now())
      return { state: 'clash', why }
    }
  }
  const t0 = now()
  const provider = providerEnv(t, { home })
  const handle = term.create({ title: t.tag, command: command ?? launchCommand({ cfg, target: t, resume: plan.resume, prompt, home }) })
  if (!handle) { noteLaunch(root, t.tag, `launch of ${t.tag} opened no tab`, now()); return { state: 'failed', why: 'the terminal adapter opened no tab' } }
  // a session under this name that registered before this launch is not this launch's
  const mine = () => live().filter((s) => s.name !== t.tag || s.startedAt == null || s.startedAt >= t0 - 5000)
  // its claude exited: the terminal says its tab runs no agent, and no claude carries its name.
  // ⛔ A SLOW SHELL IS NOT AN EXIT: before its claude starts (a login shell loading conda or
  // nvm on a busy machine) the tab shows no agent either. So it counts only once a claude
  // under its name was seen and is gone, or after EXITED_FLOOR polls on 3 looks in a row
  let sawClaude = false, quietLooks = 0
  const exited = () => {
    let running = false
    try { for (const p of procs().values()) if (nameRe(t.tag).test(p.cmd ?? '')) { running = true; break } } catch {}
    if (running) { sawClaude = true; quietLooks = 0; return null }
    let tab = null
    try { tab = (term.titles?.({ orphaned: true }) ?? []).find((x) => x.handle === handle) ?? null } catch {}
    if (tab?.agent !== false) { quietLooks = 0; return null }
    quietLooks++
    if (!sawClaude && (polls < EXITED_FLOOR || quietLooks < 3)) return null
    let screen = ''
    try { screen = term.screen(handle) } catch {}
    return tail3(screen) || 'no output'
  }
  let result = null, worked = false, polls = 0
  while (now() - t0 < L.waitSec * 1000) {
    await sleep(1000)
    polls++
    if (/Allow external CLAUDE\.md/i.test(term.screen(handle))) { term.answerImports(handle); continue }
    if (!mine().some((s) => s.name === t.tag)) { const gone = exited(); if (gone) { result = { state: 'exited', why: `its claude exited at once, before it registered (screen: ${gone})` }; break } }
    const c = checkStarted({ tag: t.tag, live: mine(), resume: plan.resume })
    if (c.state === 'clash' || (c.state === 'wrong' && c.session?.status === 'idle')) { result = { state: c.state === 'clash' ? 'clash' : 'foreign', why: c.why }; break }
    // started with a first message (its kickoff, a case's brief): busy is working on it, which is up
    if (c.ok && c.session.status !== 'idle') worked = true
    // ⛔ "GIVEN ITS FIRST MESSAGE" ONLY WHEN SEEN WORKING ON IT: idle with nothing done is a message that never arrived
    // (a fresh CLI may say idle a moment before its first message starts: give it 15 polls, a second each)
    if (c.ok && prompt && !worked && c.session.status === 'idle' && polls < Math.min(L.waitSec, 15)) continue
    if (c.ok && (c.session.status === 'idle' || (prompt && c.session.status === 'busy'))) { result = { state: 'up', why: `${Math.round((now() - t0) / 1000)}s, pid ${c.session.pid}, ${plan.resume ? 'resumed its own conversation' : 'new conversation'} (${plan.why})${prompt ? (worked ? '; given its first message' : '; ⚠️ its first message was not seen running: it sits idle, and its doorbell may be off') : ''}` }; break }
  }
  if (!result) {
    const s2 = live().find((s) => s.name === t.tag)
    // ⛔ STARTED IS NOT REGISTERED. A claude that sits at a dialog nobody
    // can see (a folder not trusted yet, a tab the terminal app opened in
    // the background with no screen) runs and never registers; say so
    let stuck = null
    try { for (const p of procs().values()) if (new RegExp(`(^|/)claude\\b.*--name '?${t.tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}'?(\\s|$)`).test(p.cmd)) { stuck = p; break } } catch {}
    result = s2 ? { state: 'busy', why: `registered (pid ${s2.pid}) but not idle after ${L.waitSec}s (status ${s2.status})` }
      : stuck ? { state: 'failed', why: `claude started (pid ${stuck.pid}) but never registered within ${L.waitSec}s: it is waiting at a dialog nobody can see. The folder may not be trusted yet (start it once by hand), or the terminal opened it in the background with no screen` }
      : { state: 'failed', why: `no session named ${t.tag} registered within ${L.waitSec}s, and no claude process carries that name` }
  }
  // up is not staying up: watched until EXIT_WATCH_SEC polls after its tab opened
  // only for a launch that records (root given: start, heal): a case sweep runs every minute and does not wait on it
  if (result.state === 'up' && root) {
    const pid = mine().find((s) => s.name === t.tag)?.pid ?? null
    while (pid != null && polls < EXIT_WATCH_SEC) {
      await sleep(1000)
      polls++
      if (!live().some((s) => s.pid === pid)) { let screen = ''; try { screen = term.screen(handle) } catch {} result = { state: 'exited', why: `it came up (pid ${pid}) and its claude exited within ${polls}s (screen: ${tail3(screen) || 'no output'})` }; break }
    }
  }
  if (provider.warn && result.why != null) result = { ...result, why: `${result.why}; ⚠ ${provider.warn}` }
  if (result.state === 'exited' || result.state === 'failed') {
    // the likeliest reason a resume dies at once: another process has its conversation
    let p = new Map(); try { p = procs() } catch {}
    const h = plan.resume ? holderOf(plan.resume, live().filter((s) => s.name !== t.tag || (s.startedAt != null && s.startedAt < t0 - 5000)), p) : null
    if (h) result = { ...result, why: `conversation already open in pid ${h.pid}${h.name ? ` ("${h.name}")` : ''}; ${result.why}` }
    noteLaunch(root, t.tag, `launch of ${t.tag} ${result.state === 'exited' ? 'exited at once' : 'failed'}: ${result.why}`, now())
  } else if (result.state === 'up' || result.state === 'busy') noteLaunch(root, t.tag, null, now())
  return { ...result, handle }
}

// which of several live sessions under one name to keep: the most recently active
export function duplicateAdvice(sessions) {
  const who = (s) => `pid ${s.pid} "${s.name}"`
  const [keep, ...extra] = [...sessions].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
  return `keep ${who(keep)}, the one most recently active, and close ${extra.map(who).join(' and ')} (/exit)`
}


function contextOf(root, { fresh = false, home = homedir(), cfg = readOfficeConfig(root), live = () => liveSessions(homedir(), processTable()), terminal = null, sleep = sleepReal, dir = claudeDir(), now = Date.now, procs = () => processTable() } = {}) {
  const L = launchConfig(cfg)
  const term = terminal ?? (L.terminal === 'orca' ? orcaTerminal(root) : null)
  if (!term) throw new Error(`office.json launch.terminal "${L.terminal}" has no adapter (orca is the one there is)`)
  return { root, fresh, home, cfg, L, term, live, sleep, dir, now, procs }
}

// ⛔ A LEAD STARTS WHERE ITS ROLE OPENS IT (0.32.0). start (and heal, which
// runs start) opened every lead at the office root while lib/role.mjs opened
// a department's lead in the department's folder with its profile's settings:
// two answers to one question. AICS restarted at the root ran outside its
// folder's CLAUDE.md and its conversation landed under the root's project.
// A lead with a profile now starts as that profile: its folder, its --settings
const asRole = (c, R, t) => {
  if (!t.isLead || !R) return t
  const p = R.leadProfile(c.root, c.cfg, t)
  return p ? { ...t, dir: p.cwd, profile: { ...p, model: p.model ?? t.model } } : t
}
const roleModule = (targets) => (targets.some((t) => t.isLead) ? import('./role.mjs') : Promise.resolve(null))

async function launchPlanned(c, R, t, plan, { exact = false } = {}) {
  const { root, cfg, L, term, live, sleep, now, procs, dir, fresh, home } = c
  if (!exact) {
    // a desk moved into a department's folder: its own conversation comes with it
    const carried = carryOver(plan, t.dir, dir)
    if (carried) { plan.resume = null; plan.why = `its conversation under its folder before the move could not be carried over (${carried}); a new conversation` }
    // a lead whose newest conversation sits under another folder (the root) is told so, never quietly given an older one
    if (t.isLead && !fresh && resolve(t.dir) !== resolve(root)) { const n = newerElsewhere({ tag: t.tag, cwd: t.dir, elsewhere: [root], chosen: plan.resume, liveIds: new Set(live().map((s) => s.sessionId).filter(Boolean)), dir }); if (n) plan.why = `${plan.why}; ⚠ ${n.why}` }
  }
  // a lead started as its role on a resume also gets the role's first message (its boot lines), after its doorbell kickoff
  const kick = kickoffFor(root, cfg, t)
  const rp = t.profile ? R.resumePromptOf(root, t.profile, { resume: plan.resume }) : null
  const prompt = rp ? markOfficeTyped(root, [kick, rp].filter(Boolean).join(' ')) : kick
  const command = t.profile ? R.roleCommand(root, cfg, t.profile, { home: c.home, resume: plan.resume, prompt }) : null
  return launchAndWait({ cfg, L, term, t, plan, live, sleep, now, procs, prompt, root, command, home })
}

async function startOne(c, R, t) {
  const { root, cfg, L, term, live, now, dir, fresh } = c
  if (t.outside) return { target: t.name, tag: t.tag, state: 'refused', why: `in ${t.outside}; not started here` }
  if (t.off) return { target: t.name, tag: t.tag, state: t.named ? 'refused' : 'off', why: `off on this machine (.office/local.json); not started. Turn it on: node lib/desks.mjs on ${t.name}` }
  // closed when idle with nothing waiting (lib/desks.mjs): all/everything and
  // --recover leave it closed; heal wakes it when work names it. Named, it starts
  if (!t.isLead && !t.named && idledState(root, cfg, t.name, { configDir: dir, sessions: live(), now: now() })?.state === 'idled') return { target: t.name, tag: t.tag, state: 'idled', why: 'closed when idle, nothing waiting; heal wakes it when work names it (start it by name to open it now)' }
  const names = t.names ?? [t.tag]
  const running = live().filter((s) => names.includes(s.name))
  if (running.length > 1) return { target: t.name, tag: t.tag, state: 'clash', why: `${running.length} live sessions are named ${names.join(' or ')} (${running.map((s) => `pid ${s.pid} "${s.name}"`).join(', ')}): ${t.isLead ? duplicateAdvice(running) : 'close the extra one'}; nothing was opened` }
  const sess = running[0] ?? null
  // a tab the terminal says runs no agent, with no live session: its claude
  // exited and the tab stayed (a kill, a crash). Every such tab under its
  // names is closed (orphaned ones too) and a fresh one opened
  let stale = null
  if (!sess) { const cl = closeStaleTabs(term, (title) => names.includes(title)); if (cl.closed.length) stale = cl.closed.join(', ') }
  const tab = sess ? null : term.titles().find((x) => names.includes(x.title) && x.agent !== false) ?? null
  if (sess || tab) {
    const off = sess && sess.cwd && resolve(sess.cwd) !== resolve(t.dir)
    const foreign = sess && !t.isLead ? liveForeign(sess, t.tag, { dir, also: t.own }) : null
    if (foreign) return { target: t.name, tag: t.tag, state: 'foreign', why: `running conversation ${sess.sessionId}, which ${foreign}: close it (pid ${sess.pid}) and start again to resume the desk's own` }
    if (off) return { target: t.name, tag: t.tag, state: 'degraded', why: `running at ${sess.cwd}, not ${t.dir}: its own instructions are not loaded; close it (pid ${sess.pid}) and start again to resume it in its folder` }
    return { target: t.name, tag: t.tag, state: 'already', why: sess ? `pid ${sess.pid}${sess.name !== t.tag ? ` as "${sess.name}"${!t.isLead ? `, its name before a rename: it is ${t.tag} once it restarts (heal does that when it is idle)` : ''}` : ''}` : `tab ${tab.handle}, not registered yet` }
  }
  const plan = t.isLead && !L.lead.resume && !fresh
    ? { resume: null, why: 'the lead starts a new conversation each time (launch.lead.resume is off)', skipped: [] }
    : planStart({ tag: t.tag, cwd: t.dir, before: t.before, also: t.own, fresh, live: live(), dir })
  const r = await launchPlanned(c, R, t, plan)
  return { target: t.name, tag: t.tag, ...r, ...(stale ? { why: `closed the stale tab ${stale} (its claude had exited)${r.why ? '; ' + r.why : ''}` } : {}), resume: plan.resume }
}

const threw = (t, e, what = 'start') => ({ target: t.name, tag: t.tag, state: 'failed', why: `${what} of ${t.tag} threw: ${e?.message ?? e}` })

// -> [{ target, tag, state, why, resume?, handle? }]
//   state: up | already | off | refused | degraded | foreign | clash | busy | failed | exited
export async function start(root, word, opts = {}) {
  const c = contextOf(root, opts)
  const targets = opts.targets ?? targetsOf(root, c.cfg, word)
  const R = await roleModule(targets)
  const out = []
  for (const t0 of targets) {
    let t = t0
    try { t = asRole(c, R, t0); out.push(await startOne(c, R, t)) } catch (e) { out.push(threw(t, e)) }
  }
  return out
}

// After a crash (the machine, the terminal app or a disk took every session
// down): the lead first, so it is there to hear the desks, then every
// autostart desk, each resuming its own conversation. The desks re-arm their
// doorbells from the boot text; health then says what is still not right.
export async function recover(root, opts = {}) {
  const cfg = opts.cfg ?? readOfficeConfig(root)
  const word = machineLeads(root, cfg).length ? 'everything' : 'all'
  return start(root, word, { ...opts, cfg })
}

export const RESTART_WAIT_SEC = 120
export const RESTART_QUIET_SEC = 30
export const RESTART_POLL_MS = 5000
export const STOP_WAIT_MS = 20_000

export function restartConfig(cfg) {
  const R = cfg?.restart && typeof cfg.restart === 'object' && !Array.isArray(cfg.restart) ? cfg.restart : {}
  const busy = typeof R.busy === 'string' && R.busy ? { command: R.busy } : R.busy && typeof R.busy.command === 'string' && R.busy.command ? R.busy : null
  return { busy, quietSec: Number.isFinite(R.quietSec) && R.quietSec >= 0 ? R.quietSec : RESTART_QUIET_SEC, onUpdate: R.onUpdate === true }
}

export function busyMarkers(root, cfg, run = spawnSync) {
  const B = restartConfig(cfg).busy
  if (!B) return { lines: [], error: null }
  const sec = Number.isFinite(B.timeoutSec) ? B.timeoutSec : 30
  const s = run('/bin/sh', ['-c', B.command], { cwd: root, encoding: 'utf8', timeout: sec * 1000 })
  if (s.error || s.status !== 0) return { lines: [], error: `office.json restart.busy ${s.error?.code === 'ETIMEDOUT' ? `timed out after ${sec} s` : s.error ? s.error.message : `exited ${s.status}`}` }
  return { lines: String(s.stdout ?? '').split('\n').map((l) => l.trim()).filter(Boolean), error: null }
}

export function notRestartable({ desk, names, s, procs, now, dir, root, quietSec, markers }) {
  const since = idleSince(desk, s, procs, { now: () => now, dir, root })
  if (since == null) return s.status === 'busy' || !s.status ? 'mid-turn' : `${s.status}, not provably idle`
  const quiet = s.statusUpdatedAt ? now - Number(s.statusUpdatedAt) : null
  if (quiet != null && quiet < quietSec * 1000) return `idle only ${Math.max(0, Math.round(quiet / 1000))}s of ${quietSec}s`
  if (markers?.error) return `its busy markers are UNKNOWN (${markers.error})`
  const hit = (markers?.lines ?? []).find((l) => names.some((n) => wholeName(l, n)))
  return hit ? `marked busy: ${hit.slice(0, 160)}` : null
}

export const ancestorOf = (pid, self, procs) => {
  const seen = new Set()
  for (let p = self; p && !seen.has(p); p = procs.get(p)?.ppid) { if (p === pid) return true; seen.add(p) }
  return false
}

const resumableHere = (t, s, dir) => !!s.sessionId && UUID.test(String(s.sessionId)) && existsSync(join(projectDirOf(t.dir, dir), `${s.sessionId}.jsonl`))

async function stopAndRelaunch(c, R, t, s, names) {
  const { live, procs, sleep, dir, fresh, term } = c
  let plan
  const foreign = t.isLead ? null : liveForeign(s, t.tag, { dir, also: t.own })
  const exact = !fresh && !foreign && resumableHere(t, s, dir)
  if (fresh) plan = { resume: null, why: '--fresh: a new conversation, history not resumed', skipped: [] }
  else if (exact) plan = { resume: s.sessionId, why: 'the conversation it was running', skipped: [] }
  else {
    plan = planStart({ tag: t.tag, cwd: t.dir, before: t.before, also: t.own, live: live().filter((x) => x.pid !== s.pid), dir })
    plan.why = `${foreign ? `it was running conversation ${s.sessionId}, which ${foreign}` : `its conversation ${s.sessionId} is not under ${t.dir}`}; ${plan.resume ? `resumes its own ${plan.resume}` : 'a new conversation'} (${plan.why})`
  }
  try { c.kill(s.pid) } catch (e) { return { target: t.name, tag: t.tag, state: 'failed', why: `could not stop pid ${s.pid} (${e.code ?? e.message}); nothing opened` } }
  let gone = false
  for (let i = 0; i < STOP_WAIT_MS / 250; i++) {
    let p = new Map(); try { p = procs() } catch {}
    if (!p.has(s.pid) && !live().some((x) => x.pid === s.pid)) { gone = true; break }
    await sleep(250)
  }
  if (!gone) return { target: t.name, tag: t.tag, state: 'failed', why: `pid ${s.pid} was sent SIGTERM and had not exited ${STOP_WAIT_MS / 1000}s later; nothing opened` }
  let tabs
  try { tabs = closeStaleTabs(term, (title) => names.includes(title), { evenWithAgent: true }) } catch (e) { tabs = { closed: [], failed: [], running: 0, why: e.message ?? String(e) } }
  const r = await launchPlanned(c, R, t, plan, { exact })
  return { target: t.name, tag: t.tag, ...r, state: r.state === 'up' ? 'restarted' : r.state, why: `stopped pid ${s.pid}${s.version ? ` (Claude Code ${s.version})` : ''}, ${tabsSaid(tabs)}; ${r.why}`, resume: plan.resume }
}

export async function restart(root, word, opts = {}) {
  const c = contextOf(root, opts)
  c.kill = opts.kill ?? ((pid) => process.kill(pid, 'SIGTERM'))
  const self = opts.self ?? process.pid
  const waitSec = Number.isFinite(opts.waitSec) ? opts.waitSec : RESTART_WAIT_SEC
  const RC = restartConfig(c.cfg)
  const markersOf = opts.markers ?? (() => busyMarkers(root, c.cfg))
  const targets = opts.targets ?? targetsOf(root, c.cfg, word)
  const R = await roleModule(targets)
  const desks = new Map(officeRoster(root).desks.map((d) => [d.name, d]))
  const rows = new Map()
  const pending = []
  for (const t0 of targets) {
    let t = t0
    try {
      t = asRole(c, R, t0)
      const names = t.names ?? [t.tag]
      const running = c.live().filter((s) => names.includes(s.name))
      if (t.outside || t.off || running.length !== 1) { rows.set(t0, await startOne(c, R, t)); continue }
      let p = new Map(); try { p = c.procs() } catch {}
      if (ancestorOf(running[0].pid, self, p)) { rows.set(t0, { target: t.name, tag: t.tag, state: 'refused', why: `pid ${running[0].pid} is the session running this restart: it is never stopped from inside itself` }); continue }
      pending.push({ t0, t, names, desk: t.isLead ? { name: t.tag, wake: wakeOf(root, c.cfg, t) } : (desks.get(t.name) ?? { name: t.name }), why: null })
    } catch (e) { rows.set(t0, threw(t, e, 'restart')) }
  }
  const began = c.now()
  for (let first = true; pending.length; first = false) {
    if (!first) { if (c.now() - began >= waitSec * 1000) break; await c.sleep(RESTART_POLL_MS) }
    const markers = RC.busy ? markersOf() : { lines: [], error: null }
    for (const x of [...pending]) {
      try {
        const look = () => { let p = new Map(); try { p = c.procs() } catch {} return { p, s: c.live().filter((y) => x.names.includes(y.name)) } }
        const a = look()
        if (a.s.length !== 1) { pending.splice(pending.indexOf(x), 1); rows.set(x.t0, await startOne(c, R, x.t)); continue }
        x.why = notRestartable({ desk: x.desk, names: x.names, s: a.s[0], procs: a.p, now: c.now(), dir: c.dir, root, quietSec: RC.quietSec, markers })
        if (x.why) continue
        const b = look()
        const same = b.s.length === 1 && b.s[0].pid === a.s[0].pid && b.s[0].status === a.s[0].status && (b.s[0].statusUpdatedAt ?? null) === (a.s[0].statusUpdatedAt ?? null)
        if (!same) { x.why = 'it moved while being looked at'; continue }
        pending.splice(pending.indexOf(x), 1)
        rows.set(x.t0, await stopAndRelaunch(c, R, x.t, b.s[0], x.names))
      } catch (e) { pending.splice(pending.indexOf(x), 1); rows.set(x.t0, threw(x.t, e, 'restart')) }
    }
  }
  for (const x of pending) rows.set(x.t0, { target: x.t.name, tag: x.t.tag, state: 'deferred', why: `busy: ${x.why}; not restarted${waitSec ? ` after ${waitSec}s` : ''} (run it again, or --wait <sec>)` })
  return targets.map((t) => rows.get(t))
}

function liveTargets(root, cfg, live) {
  const sw = switchOrThrow(root)
  const all = [...targetsOf(root, cfg, 'everything')]
  for (const d of officeRoster(root).desks) if (d.kind !== 'lead' && d.autostart === false && !deskOn(sw, d).outside) all.push(...targetsOf(root, cfg, d.name).map((t) => ({ ...t, named: false })))
  const sessions = live()
  return all.map((t) => { const s = sessions.filter((x) => (t.names ?? [t.tag]).includes(x.name)); return { t, session: s.length === 1 ? s[0] : null } })
}

export async function outdated(root, opts = {}) {
  const cfg = opts.cfg ?? readOfficeConfig(root)
  const live = opts.live ?? (() => liveSessions(homedir(), processTable()))
  const installed = opts.installed !== undefined ? opts.installed : installedClaudeVersion()
  if (!installed) throw new Error('the installed Claude Code version could not be read (claude --version)')
  const old = outdatedOf(liveTargets(root, cfg, live), installed, opts.exes ? { exes: opts.exes } : {})
  if (!old.length) return [{ target: 'outdated', tag: '', state: 'none', why: `every live desk and lead runs Claude Code ${installed} or newer` }]
  if (!opts.restart) return old.map(({ t, session, version }) => ({ target: t.name, tag: t.tag, state: 'outdated', why: `pid ${session.pid} runs Claude Code ${version} < ${installed}` }))
  const rows = []
  for (const { t } of old) rows.push(...await restart(root, null, { ...opts, cfg, live, targets: [t] }))
  return rows
}

export const exitCodeOf = (rows) => (rows.every((r) => ['up', 'already', 'off', 'idled', 'restarted', 'deferred', 'outdated', 'none'].includes(r.state)) ? 0 : 4)

export function parseArgs(args) {
  const flags = new Set(), words = []
  let waitSec = null
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '--wait') { waitSec = Number(args[++i]); continue }
    if (a.startsWith('--wait=')) { waitSec = Number(a.slice(7)); continue }
    if (a.startsWith('--')) flags.add(a); else words.push(a)
  }
  if (waitSec != null && !(Number.isFinite(waitSec) && waitSec >= 0)) throw new Error('--wait takes a number of seconds')
  return { fresh: flags.has('--fresh'), recover: flags.has('--recover'), restart: flags.has('--restart'), waitSec, words }
}

const USAGE = 'usage: node lib/start.mjs [root] <name|all|lead|everything> [--fresh] [--restart [--wait <sec>]]  |  node lib/start.mjs [root] outdated [--restart [--wait <sec>]]  |  node lib/start.mjs [root] --recover'

if (isMain(import.meta.url)) {
  let a
  try { a = parseArgs(process.argv.slice(2)) } catch (e) { console.error(`start: ${e.message}`); process.exit(1) }
  const words = a.words
  const root = (words.length > (a.recover ? 0 : 1) ? findOffice(words.shift()) : findOffice(process.cwd())) ?? null
  if (!root || (!a.recover && words.length !== 1)) { console.error(USAGE); process.exit(1) }
  const word = words[0] ?? 'recover'
  let settled = false
  process.on('beforeExit', () => {
    if (settled) return
    console.log(`${word}\tfailed\tthe start never settled: a step waited on something that can no longer answer; nothing more was done`)
    process.exit(4)
  })
  const opts = { fresh: a.fresh, ...(a.waitSec != null ? { waitSec: a.waitSec } : {}) }
  const run = a.recover ? recover(root)
    : word === 'outdated' ? outdated(root, { ...opts, restart: a.restart })
    : a.restart ? restart(root, word, opts)
    : start(root, word, opts)
  run.then((rows) => {
    settled = true
    for (const r of rows) console.log(`${r.target}\t${r.state}\t${r.why}`)
    // the lead's start and --recover also make sure the unattended watchdog is there, when office.json asks.
    // ⛔ NOT A DESKS-ONLY START (0.28.2 looked and kept it so): a watchdog restarts every desk that reads
    // dead on its machine, and with no .office/local.json every desk is on, so a coworker's first
    // `start <desk>` would bring up the whole roster there. A coworker sets local.json, then installs it
    // (README "Self-healing, unattended")
    if (a.recover || /^(lead|everything)$/.test(word) || allLeads(readOfficeConfig(root)).some((l) => l.department && l.names.includes(word))) {
      const wd = ensureWatchdog(root)
      if (wd.action !== 'not wanted') console.log(`watchdog\t${wd.action}\t${wd.label ?? wd.why ?? ''}`)
    }
    process.exit(exitCodeOf(rows))
  }, (e) => { settled = true; console.error(`start: ${e?.message ?? e}`); process.exit(1) })
}
