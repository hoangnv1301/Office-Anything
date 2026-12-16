// A DESK ON ANOTHER PROVIDER (#141). office.json kept every desk on the
// Claude subscription; a desk that names a provider in its desk.json now
// launches through it. The key is only ever read by the launched shell, so
// no command, row, log or file this plugin writes can carry it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { start, restart, launchCommand, providerEnv, providerKeyState } from '../lib/start.mjs'
import { officeHealth } from '../lib/health.mjs'
import { gatherOffice } from '../board/read.mjs'
import { projectDirOf } from '../lib/conversation.mjs'

const ID = (n) => `${String(n).padStart(8, '0')}-0000-4000-8000-000000000000`
const L = (o) => JSON.stringify(o) + '\n'
const KEY = 'oa-test-key-plain-value'

function world({ desks = { quotes: {}, ledger: {} } } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'oa-provider-'))
  for (const [n, extra] of Object.entries(desks)) {
    mkdirSync(join(root, 'desks', n), { recursive: true })
    writeFileSync(join(root, 'desks', n, 'desk.json'), JSON.stringify({ name: n, kind: 'knowledge', port: 9600 + n.length, ...extra }))
  }
  writeFileSync(join(root, 'office.json'), JSON.stringify({ roleEnv: 'OFFICE_ROLE', lead: { session: 'Office Lead' } }))
  const dir = mkdtempSync(join(tmpdir(), 'oa-claude-'))
  const home = mkdtempSync(join(tmpdir(), 'oa-home-'))
  return { root, dir, home, desk: (n) => join(root, 'desks', n) }
}

function keyHome(home, text = `OTHER=1\nOPENROUTER_API_KEY=${KEY}\n`) {
  writeFileSync(join(home, '.lco-worker.env'), text)
  return home
}

function fakeTerm(live) {
  const made = []
  return {
    made,
    titles: () => [],
    create: ({ title, command }) => { made.push({ title, command }); live.push({ pid: 5000 + made.length, name: title, status: 'idle', sessionId: (command.match(/--resume (\S+)/) ?? [])[1] ?? ID(99), cwd: null }); return 'term_' + made.length },
    screen: () => '',
    answerImports: () => {},
  }
}
const opts = (w, live, term, extra = {}) => ({ live: () => live, terminal: term, sleep: async () => {}, dir: w.dir, home: w.home, ...extra })

const GLM = 'z-ai/glm-5.3'
const providerCommand = (dir) =>
  `cd '${dir}' && OFFICE_ROLE='desk-quotes'`
  + ' ANTHROPIC_BASE_URL=https://openrouter.ai/api'
  + ` ANTHROPIC_AUTH_TOKEN="$(sed -n 's/^OPENROUTER_API_KEY=//p' "$HOME"/.lco-worker.env | tail -1)"`
  + ' ANTHROPIC_API_KEY='
  + ` ANTHROPIC_MODEL=${GLM} ANTHROPIC_DEFAULT_SONNET_MODEL=${GLM} ANTHROPIC_DEFAULT_OPUS_MODEL=${GLM} CLAUDE_CODE_SUBAGENT_MODEL=${GLM}`
  + ' ANTHROPIC_DEFAULT_HAIKU_MODEL=deepseek/deepseek-v4.1-flash'
  + ` claude --name 'desk-quotes' --model ${GLM}`

test('a desk that names provider openrouter launches with its env, its model on the flag, and never the key itself', async () => {
  const w = world({ desks: { quotes: { provider: 'openrouter', model: GLM } } })
  keyHome(w.home)
  const live = [], term = fakeTerm(live)
  const rows = await start(w.root, 'quotes', opts(w, live, term))
  assert.equal(rows[0].state, 'up', JSON.stringify(rows))
  assert.equal(term.made[0].command, providerCommand(w.desk('quotes')))
  assert.doesNotMatch(term.made[0].command, new RegExp(KEY), 'the key is read by the shell at launch, never written into the command')
  assert.doesNotMatch(JSON.stringify(rows), new RegExp(KEY))
})

test('a desk without a provider launches exactly as before', async () => {
  const w = world()
  keyHome(w.home)
  const live = [], term = fakeTerm(live)
  const rows = await start(w.root, 'quotes', opts(w, live, term))
  assert.equal(rows[0].state, 'up', JSON.stringify(rows))
  assert.equal(term.made[0].command, `cd '${w.desk('quotes')}' && OFFICE_ROLE='desk-quotes' claude --name 'desk-quotes'`)
})

test('without the key file the desk launches normally and the row says so', async () => {
  const w = world({ desks: { quotes: { provider: 'openrouter', model: GLM } } })
  const live = [], term = fakeTerm(live)
  const rows = await start(w.root, 'quotes', opts(w, live, term))
  assert.equal(rows[0].state, 'up', JSON.stringify(rows))
  assert.equal(term.made[0].command, `cd '${w.desk('quotes')}' && OFFICE_ROLE='desk-quotes' claude --name 'desk-quotes' --model ${GLM}`)
  assert.match(rows[0].why, /provider openrouter is not applied: ~\/\.lco-worker\.env is missing/)
  keyHome(w.home, `OPENROUTER_API_KEY=\n`)
  const live2 = [], term2 = fakeTerm(live2)
  const rows2 = await start(w.root, 'quotes', opts(w, live2, term2))
  assert.match(rows2[0].why, /has no OPENROUTER_API_KEY line/)
})

test('a restart of a live provider desk launches with the same env', async () => {
  const w = world({ desks: { quotes: { provider: 'openrouter', model: GLM } } })
  keyHome(w.home)
  const p = projectDirOf(w.desk('quotes'), w.dir)
  mkdirSync(p, { recursive: true })
  writeFileSync(join(p, ID(1) + '.jsonl'), L({ type: 'custom-title', customTitle: 'desk-quotes' }) + L({ type: 'user', message: { content: 'hi' } }))
  const live = [{ pid: 300, name: 'desk-quotes', status: 'idle', statusUpdatedAt: Date.now() - 120_000, sessionId: ID(1), cwd: w.desk('quotes') }]
  const term = fakeTerm(live)
  term.titles = () => []
  const rows = await restart(w.root, 'quotes', opts(w, live, term, { kill: () => { live.splice(0, 1) }, procs: () => new Map(), self: 1, waitSec: 0 }))
  assert.equal(rows[0].state, 'restarted', JSON.stringify(rows))
  assert.equal(term.made[0].command, `${providerCommand(w.desk('quotes'))} --resume ${ID(1)}`)
  assert.doesNotMatch(term.made[0].command, new RegExp(KEY))
})

test('a provider the launcher does not know, or one without a model, refuses the launch', () => {
  const t = { name: 'quotes', tag: 'desk-quotes', dir: '/tmp/x' }
  assert.throws(() => launchCommand({ cfg: {}, target: { ...t, provider: 'wepay', model: GLM }, home: '/tmp' }), /which the launcher does not know/)
  assert.throws(() => launchCommand({ cfg: {}, target: { ...t, provider: 'openrouter' }, home: '/tmp' }), /names provider openrouter but no model/)
  assert.throws(() => launchCommand({ cfg: {}, target: { ...t, provider: 'openrouter', model: 'glm && curl x' }, home: '/tmp' }), /is not a model name/)
  assert.equal(providerEnv({ name: 'quotes', provider: 'openrouter', model: GLM }, { home: '/tmp', read: () => { throw new Error('no') } }).env.length, 0)
})

test('a desk on provider zai launches on the Z.ai endpoint with its own key line, and without that line it stays on Claude', () => {
  const t = { name: 'quotes', tag: 'desk-quotes', dir: '/tmp/x', provider: 'zai', model: 'glm-5.4' }
  const home = mkdtempSync(join(tmpdir(), 'oa-zai-'))
  keyHome(home)
  const none = providerEnv(t, { home })
  assert.equal(none.env.length, 0)
  assert.match(none.warn, /provider zai is not applied: ~\/\.lco-worker\.env has no ZAI_API_KEY line/)
  keyHome(home, `OPENROUTER_API_KEY=${KEY}\nZAI_API_KEY=${KEY}\n`)
  const cmd = launchCommand({ cfg: {}, target: t, home })
  assert.ok(cmd.includes(' ANTHROPIC_BASE_URL=https://api.z.ai/api/anthropic '), cmd)
  assert.ok(cmd.includes(`ANTHROPIC_AUTH_TOKEN="$(sed -n 's/^ZAI_API_KEY=//p' "$HOME"/.lco-worker.env | tail -1)"`), cmd)
  assert.ok(cmd.includes(' ANTHROPIC_DEFAULT_HAIKU_MODEL=glm-5.4 '), cmd)
  assert.ok(cmd.includes(' --model glm-5.4'), cmd)
  assert.ok(!cmd.includes(KEY))
})

test('providerKeyState answers whether the line is there, never with the value', () => {
  const home = mkdtempSync(join(tmpdir(), 'oa-key-'))
  assert.equal(providerKeyState({ home }).present, false)
  keyHome(home, 'SOMETHING_ELSE=1\n')
  assert.equal(providerKeyState({ home }).present, false)
  keyHome(home, `OPENROUTER_API_KEY="${KEY}"\n`)
  const st = providerKeyState({ home })
  assert.equal(st.present, true)
  assert.equal(st.why, null)
  assert.deepEqual(Object.keys(st).sort(), ['present', 'why'])
})

test('desk-health shows the provider and model, warns while the key file cannot supply the key, and is red on a broken provider', () => {
  const w = world({ desks: { quotes: { provider: 'openrouter', model: GLM }, ledger: {} } })
  const none = officeHealth(w.root, { home: w.home, procs: new Map() })
  const row = none.desks.find((d) => d.name === 'quotes')
  assert.equal(row.provider, 'openrouter')
  assert.equal(row.model, GLM)
  assert.ok(none.warnings.some((x) => x.desk === 'quotes' && /provider openrouter is not applied/.test(x.say)), JSON.stringify(none.warnings))
  keyHome(w.home)
  const withKey = officeHealth(w.root, { home: w.home, procs: new Map() })
  assert.ok(!withKey.warnings.some((x) => x.desk === 'quotes'), JSON.stringify(withKey.warnings))
  const w2 = world({ desks: { quotes: { provider: 'wepay', model: GLM }, ledger: {} } })
  const broken = officeHealth(w2.root, { home: w2.home, procs: new Map() })
  assert.ok(broken.findings.some((x) => x.desk === 'quotes' && /launcher does not know/.test(x.say)), JSON.stringify(broken.findings))
})

test('the board rows carry the provider and model beside the transcript stats', () => {
  const w = world({ desks: { quotes: { provider: 'openrouter', model: GLM }, ledger: {} } })
  const rows = gatherOffice(w.root, { home: w.home })
  const r = rows.desks.find((d) => d.name === 'quotes')
  assert.equal(r.provider, 'openrouter')
  assert.equal(r.model, GLM)
  const plain = rows.desks.find((d) => d.name === 'ledger')
  assert.equal(plain.provider, null)
  assert.equal(plain.model, null)
})
