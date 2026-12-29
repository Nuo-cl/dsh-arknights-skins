import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Script } from 'node:vm'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const model = read('skins/rhine-lab/features/finder-model.js')

function fixture() {
  const timers = new Map()
  const window = {
    AbortController,
    setTimeout(fn, ms) {
      timers.set(fn, ms)
      return fn
    },
    clearTimeout(fn) {
      timers.delete(fn)
    },
  }
  const api = new Script(
    model + '\n;({finderCatalog, finderResults, finderStream, finderQuery, finderGesture})',
  ).runInNewContext({ window, fileNo: () => 'X-142' })
  const tick = async () => {
    const [fn] = timers.keys()
    assert.ok(fn)
    timers.delete(fn)
    fn()
    await new Promise(resolve => setImmediate(resolve))
  }
  return { ...api, timers, tick }
}

const rows = [
  { id: 'one', title: '同名会话', updatedAt: 4 },
  { id: 'two', title: '同名会话', updatedAt: 5 },
  { id: 'three', title: '历史记录', updatedAt: 2 },
  { id: 'archived', title: '历史记录' },
  { id: 'blank', blank: true, title: '有名字的草稿' },
  { id: 'child', origin: 'subagent', title: '子代理' },
  { id: 'side', origin: 'side', title: '侧栏会话' },
]
const list = { ids: rows.map(x => x.id), byId: Object.fromEntries(rows.map(x => [x.id, x])) }
const spaces = { items: [{ title: 'Café', sessionIds: ['one', 'two'] }], archivedSessionIds: ['archived'] }

test('the live catalog controls visibility, even when the host index still contains an old hit', () => {
  const { finderCatalog, finderResults } = fixture()
  const catalog = finderCatalog(list, spaces, 'Untitled', 'Default', 'Other')
  assert.equal(catalog.map(x => x.id).join(), 'two,one,three')
  const hits = new Map([...rows, { id: 'removed' }].map(x => [x.id, { field: 'response', snippet: 'only in history' }]))
  assert.equal(finderResults(catalog, 'outside', hits).length, 3)
  assert.equal(finderResults(catalog, '同名', new Map()).length, 2)
  assert.equal(finderResults(catalog, 'ＣＡＦＥ 同名', new Map()).length, 2)
  assert.equal(finderResults(catalog, 'X-142', new Map()).length, 3)
  assert.equal(finderResults(catalog, 'three', new Map())[0].id, 'three')
})

test('title snippets do not duplicate headings, body snippets preserve host highlight offsets', () => {
  const { finderCatalog, finderResults } = fixture()
  const catalog = finderCatalog(list, spaces, 'Untitled', 'Default', 'Other')
  const spans = [{ start: 0, end: 2 }]
  const hits = new Map([
    ['one', { field: 'title', snippet: '同名会话' }],
    ['three', { field: 'prompt', snippet: '同名 <test>', highlights: spans }],
  ])
  const matches = finderResults(catalog, '同名', hits)
  assert.equal(matches.map(x => x.id).join(), 'two,one,three')
  assert.equal(matches[1].excerpt, '')
  assert.equal(matches[2].excerpt, '同名 <test>')
  assert.equal(matches[2].spans, spans)
})

test('queries fit the wire limit without a dangling high surrogate', () => {
  const { finderQuery } = fixture()
  assert.equal(finderQuery(' a\0b '), 'ab')
  assert.equal(finderQuery('a'.repeat(499) + '🍐'), 'a'.repeat(499))
})

test('honor the effective binding, not pre-consumed, modal, composing or terminal input', () => {
  const { finderGesture } = fixture()
  const row = { binding: { code: 'KeyG', modifiers: ['control', 'shift'] } }
  const input = {
    type: 'keydown',
    context: { region: 'editable' },
    gesture: { code: 'KeyG', control: true, shift: true },
  }
  assert.ok(finderGesture(input, row))
  for (const extra of [
    { alt: true },
    { composing: true },
    { defaultPrevented: true },
    { code: 'KeyK' },
    { repeat: true },
  ]) {
    assert.ok(!finderGesture({ ...input, gesture: { ...input.gesture, ...extra } }, row))
  }
  for (const context of [{ modal: 'other', region: 'page' }, { region: 'terminal' }]) {
    assert.ok(!finderGesture({ ...input, context }, row))
  }
  assert.ok(!finderGesture(input, { binding: null }))
})

test('closing aborts the active stream and discards late frames', async () => {
  const { finderStream, timers, tick } = fixture()
  const log = []
  let send, request
  const sessions = {
    async *searchStream(options, signal) {
      request = signal
      await new Promise(resolve => {
        send = resolve
      })
      yield { type: 'matches', items: [{ sessionId: 'late' }] }
    },
  }
  const create = () => finderStream({ sessions, query: 'test', render: x => log.push(x.state) })
  create().dispose()
  assert.equal(timers.size, 0)
  const job = create()
  await tick()
  job.dispose()
  assert.ok(request.aborted)
  send()
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(log, ['loading'])
})

test('pagination sends seen IDs, suppresses duplicates and stops on an empty continuation', async () => {
  const { finderStream, tick } = fixture()
  let last
  const requests = []
  const sessions = {
    async *searchStream(req) {
      requests.push(req)
      yield { type: 'matches', items: [{ sessionId: 'one' }, { sessionId: 'one' }] }
      yield { type: 'done', complete: true, available: true, hasMore: true }
    },
  }
  const job = finderStream({
    sessions,
    query: 'x',
    render: x => {
      last = x
    },
  })
  await tick()
  assert.equal(requests[0].archived, 'exclude')
  assert.equal(last.hits.size, 1)
  assert.ok(last.more)
  job.next()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(requests[1].seen.join(), 'one')
  assert.equal(requests[1].continuation, true)
  assert.equal(last.more, false)
  job.dispose()
})

test('an incomplete index retries with a bounded backoff, then releases its timer', async () => {
  const { finderStream, timers, tick } = fixture()
  const states = []
  const sessions = {
    async *searchStream() {
      yield { type: 'done', available: true, complete: false, progress: { state: 'indexing' } }
    },
  }
  const job = finderStream({ sessions, query: 'x', retryMs: 500, retryMax: 800, render: x => states.push(x.state) })
  for (const expected of [150, 500, 800, 800]) {
    assert.equal([...timers.values()][0], expected)
    await tick()
    assert.equal(states.at(-1), 'indexing')
  }
  job.dispose()
  assert.equal(timers.size, 0)
})

test('only external shadows on raised dark glass, light highlights and keyboard outlines remain', () => {
  const base = read('skins/rhine-lab/css/00-base.css')
  const dark = base.split('$D {')[1].split('}')[0]
  assert.doesNotMatch(dark, /--rl-(?:glass|tile)-rim:.*inset/)
  assert.match(base.split('$D {')[0], /--rl-glass-rim:.*inset/)
  const finder = read('skins/rhine-lab/css/14-finder.css')
  assert.match(finder, /--rf-tile:0 2px 5px #0005/)
  assert.match(finder, /:focus-visible\s*\{\s*outline:2px/)
})
