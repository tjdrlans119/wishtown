const test = require('node:test')
const assert = require('node:assert/strict')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { randomUUID } = require('node:crypto')
const { after } = require('node:test')

const directory = mkdtempSync(join(tmpdir(), 'wishlock-test-'))
process.env.WISHLOCK_COMMUNITY_FILE = join(directory, 'community.json')
const { cityStatus, openCities } = require('../community.cjs')
const { edit, read } = require('../map-editor.cjs')
const math = require('../math-game.cjs')
after(() => rmSync(directory, { recursive: true, force: true }))

test('legacy operation flags and preparing cities keep their entry rules', () => {
  const state = { releases: [], cityOperations: { KR: false, BUSAN: true, GYEONGJU: 'preparing' } }
  assert.equal(cityStatus(state, 'KR'), 'stopped')
  assert.equal(cityStatus(state, 'BUSAN'), 'open')
  assert.equal(cityStatus(state, 'GYEONGJU'), 'preparing')
  assert.deepEqual(openCities(state).sort(), ['BUSAN', 'DAEGU', 'GWANGJU', 'INCHEON', 'UIWANG'])
})

test('retrying placement saves one facility, and moving a built-in retains its identity', () => {
  const room = 'KR'
  const placement = { room, createId: randomUUID(), kind: 'lake', x: .6, y: .7 }
  assert.equal(edit(placement), 200)
  assert.equal(edit(placement), 200)
  const items = read(room).items.filter(item => item.kind === 'lake')
  assert.equal(items.length, 1)
  assert.equal(items[0].scale, 1)
  assert.equal(items[0].rotation, 0)
  const builtin = { id: 'base:park:4', name: '남산 카페' }
  assert.equal(edit({ room, builtin, x: .62, y: .73 }), 200)
  assert.deepEqual(read(room).moved[builtin.id], { x:.62, y:.73 })
  assert.equal(edit({ room, builtin, x:3, y:.7 }), 400)
  assert.deepEqual(read(room).moved[builtin.id], { x:.62, y:.73 })
})

test('math score receipts are bound to the player, city and verified score', () => {
  const player = randomUUID(), key = randomUUID()
  const q = math.question(player, 'KR', 3, key)
  assert.equal(math.verify(player, 'KR', q.ticket, key).score, 3)
  assert.equal(math.verify(player, 'BUSAN', q.ticket, key), null)
  assert.equal(math.verify(randomUUID(), 'KR', q.ticket, key), null)
  assert.equal(math.verify(player, 'KR', q.ticket.replace(/^3\./, '30.'), key), null)
})
