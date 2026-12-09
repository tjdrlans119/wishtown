const { isPlayerId } = require('./http-errors.cjs')
const { randomUUID } = require('node:crypto')
const { load, save } = require('./community.cjs')
const cities = require('../src/cities.json')
const kinds = {
  lake: '낚시 호수',
  maple: '단풍나무',
  cafe: '카페',
  gym: '운동기구',
  bench: '벤치',
  school: '소원학교',
}
function defaults(room) {
  return room === 'KR'
    ? [{ id: 'seoul-school', kind: 'school', name: '소원학교', x: 0.72, y: 0.74, scale: 1, rotation: 0 }]
    : []
}
function roomItems(state, room) {
  const existing = state.mapProps?.[room] ?? []
  return room === 'KR' && !state.schoolSeeded && !existing.some((item) => item.id === 'seoul-school')
    ? [...existing, ...defaults(room)]
    : existing
}
function read(room) {
  const state = load()
  return {
    moved: state.movedMapObjects?.[room] ?? {},
    items: roomItems(state, room),
    hidden: state.hiddenMapObjects?.[room] ?? [],
  }
}
function validPoint({ x, y }) {
  return Number.isFinite(x) && x >= 0.035 && x <= 0.965 && Number.isFinite(y) && y >= 0.23 && y <= 0.94
}
function edit(data) {
  if (!data || !Object.hasOwn(cities, data.room)) return 400
  const state = load()
  if (data.builtin !== undefined) {
    const { id, name } = data.builtin ?? {}
    if (
      typeof id !== 'string' ||
      !/^base:[a-z0-9:.,-]{1,70}$/.test(id) ||
      typeof name !== 'string' ||
      !name.trim() ||
      name.length > 40
    )
      return 400
    if (data.remove === undefined) {
      if (!validPoint(data)) return 400
      const moved = ((state.movedMapObjects ??= {})[data.room] ??= {})
      if (!Object.hasOwn(moved, id) && Object.keys(moved).length >= 250) return 409
      moved[id] = { x: data.x, y: data.y }
      save(state)
      return 200
    }
    if (typeof data.remove !== 'boolean') return 400
    if (id === 'base:altar' && data.remove) return 400
    const maps = (state.hiddenMapObjects ??= {})
    const existing = (maps[data.room] ?? []).filter((item) => item.id !== id)
    if (data.remove && existing.length >= 250) return 409
    if (data.remove) existing.push({ id, name })
    maps[data.room] = existing
    save(state)
    return 200
  }
  const maps = (state.mapProps ??= {})
  const list = (maps[data.room] = roomItems(state, data.room))
  if (data.room === 'KR') state.schoolSeeded = true
  if (data.createId !== undefined) {
    if (!isPlayerId(data.createId) || data.id !== undefined || data.remove !== undefined) return 400
    const existing = list.find((item) => item.id === data.createId)
    if (existing)
      return existing.kind === data.kind && existing.x === data.x && existing.y === data.y ? 200 : 409
  }
  const index = list.findIndex((item) => item.id === data.id)
  if (data.id !== undefined && index < 0) return 404
  if (data.remove === true) {
    if (index < 0) return 400
    list.splice(index, 1)
  } else {
    const previous = list[index]
    const { x, y } = data
    const kind = previous?.kind ?? data.kind
    if (!validPoint(data) || (!previous && !Object.hasOwn(kinds, kind))) return 400
    const scale = previous?.scale ?? 1,
      rotation = previous?.rotation ?? 0
    if (index < 0 && list.length >= 100) return 409
    if (data.name !== undefined && (typeof data.name !== 'string' || data.name.length > 32)) return 400
    const object = {
      name: data.name?.trim() || previous?.name || kinds[kind],
      id: index < 0 ? (data.createId ?? randomUUID()) : list[index].id,
      kind,
      x,
      y,
      scale,
      rotation,
    }
    if (index < 0) list.push(object)
    else list[index] = object
  }
  save(state)
  return 200
}
module.exports = { read, edit, kinds }
