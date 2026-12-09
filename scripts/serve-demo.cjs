const { payload: responseBody, isPlayerId, readBody, statusOf } = require('./http-errors.cjs')
const { createHash } = require('node:crypto')
const { createServer } = require('node:http')
const { createReadStream, statSync } = require('node:fs')
const { extname, resolve, sep } = require('node:path')
const root = resolve(process.argv[2])
const port = Number(process.argv[3] ?? process.env.PORT ?? 8112)
const host = process.env.WISHLOCK_BIND_HOST ?? '127.0.0.1'
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
}
const { load, save, cityStatus } = require('./community.cjs')
const players = new Map()
const banned = new Set(load().bannedPlayers ?? [])
function online() {
  const cutoff = Date.now() - 8000
  for (const [id, cursor] of players) if (cursor.seen < cutoff) players.delete(id)
  return [...players.values()].map(({ player, name, room }) => ({ player, name, room, source: 'demo' }))
}
const kicked = new Map()
function kick(player) {
  if (!players.delete(player)) return false
  kicked.set(player, Date.now() + 10000)
  for (const [id, expires] of kicked) if (expires <= Date.now()) kicked.delete(id)
  return true
}
function ban(player) {
  if (!players.has(player) && !banned.has(player)) return false
  const state = load()
  state.bannedPlayers = [...new Set([...banned, player])]
  save(state)
  banned.add(player)
  players.delete(player)
  return true
}
const rooms = new Set(Object.keys(require('../src/cities.json')))
const looks = require('../src/wishLooks.json')
const animals = new Set([...looks.animals, 'fox'])
const accessories = new Set(looks.accessories)

function json(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
  res.end(JSON.stringify(responseBody(status, payload)))
}
async function presence(req, res) {
  if (req.method !== 'POST') return json(res, 405, {})
  if (
    req.headers['sec-fetch-site'] &&
    req.headers['sec-fetch-site'] !== 'same-origin' &&
    !isMiniAppOrigin(req)
  )
    return json(res, 403, {})
  try {
    const { player, room, name, animal, accessory, ear, eye, blush, held, x, y, moment } = await readBody(
      req,
      1024,
    )
    if (
      !isPlayerId(player) ||
      !rooms.has(room) ||
      typeof name !== 'string' ||
      !/^[\p{L}\p{N}]{1,6}$/u.test(name) ||
      !animals.has(animal) ||
      !accessories.has(accessory) ||
      (ear !== undefined && !looks.ears.includes(ear)) ||
      (eye !== undefined && !looks.eyes.includes(eye)) ||
      (blush !== undefined && !looks.blushes.includes(blush)) ||
      (held !== undefined && !looks.heldItems.includes(held)) ||
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      x < 0 ||
      x > 1 ||
      y < 0 ||
      y > 1
    )
      return json(res, 400, {})
    if (cityStatus(load(), room) !== 'open') return json(res, 403, { code: 'city_closed' })
    if (banned.has(player)) return json(res, 403, { code: 'world_banned' })
    const now = Date.now()
    if ((kicked.get(player) ?? 0) > now) return json(res, 403, { code: 'world_kicked' })
    kicked.delete(player)
    for (const [id, cursor] of players) if (now - cursor.seen > 20000) players.delete(id)
    if (players.size >= 500 && !players.has(player)) return json(res, 503, {})
    const safeMoment =
      moment &&
      isPlayerId(moment.id) &&
      ['heart', 'wish'].includes(moment.kind) &&
      Number.isInteger(moment.phrase) &&
      moment.phrase >= 0 &&
      moment.phrase < 100
        ? { id: moment.id, kind: moment.kind, phrase: moment.phrase }
        : undefined
    players.set(player, {
      player,
      room,
      name,
      animal,
      accessory,
      ear,
      eye,
      blush,
      held,
      x,
      y,
      seen: now,
      moment: safeMoment,
    })
    const neighbors = []
    for (const cursor of players.values()) {
      if (cursor.player === player || cursor.room !== room) continue
      const { room: ignoredRoom, seen, ...actor } = cursor
      const hex = createHash('sha256').update(actor.player).digest('hex')
      neighbors.push({
        ...actor,
        player: [
          hex.slice(0, 8),
          hex.slice(8, 12),
          hex.slice(12, 16),
          hex.slice(16, 20),
          hex.slice(20, 32),
        ].join('-'),
      })
      if (neighbors.length === 30) break
    }
    json(res, 200, neighbors)
  } catch (error) {
    json(res, statusOf(error), {})
  }
}

const miniAppOrigins = new Set(
  (process.env.WISHLOCK_MINIAPP_ORIGINS ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
)
const miniAppRoutes = new Set(['/_wishlock/map', '/_wishlock/community', '/_wishlock/presence'])
function isMiniAppOrigin(req) {
  return miniAppOrigins.has(req.headers.origin)
}

createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'same-origin')
  let path
  try {
    path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
  } catch {
    res.writeHead(400).end()
    return
  }
  if (miniAppRoutes.has(path)) {
    res.setHeader('Vary', 'Origin')
    if (isMiniAppOrigin(req)) {
      res.setHeader('Access-Control-Allow-Origin', req.headers.origin)
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
      if (req.method === 'OPTIONS') return res.writeHead(204).end()
    } else if (req.method === 'OPTIONS') {
      return res.writeHead(403).end()
    }
  }
  if (path === '/_wishlock/map') {
    if (req.method !== 'GET') return json(res, 405, {})
    const room = new URL(req.url, 'http://localhost').searchParams.get('room')
    if (!rooms.has(room)) return json(res, 404, {})
    try {
      if (cityStatus(load(), room) !== 'open') return json(res, 403, { code: 'city_closed' })
      return json(res, 200, require('./map-editor.cjs').read(room))
    } catch {
      return json(res, 503, {})
    }
  }
  if (path === '/_wishlock/community') {
    void require('./community.cjs').handle(req, res, json, isMiniAppOrigin(req))
    return
  }
  if (path === '/_wishlock/presence') {
    void presence(req, res)
    return
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405).end()
    return
  }
  const asset = path.startsWith('/assets/') || path.startsWith('/_expo/static/js/web/')
  const file = resolve(root, asset ? '.' + path : './index.html')
  if (!file.startsWith(root + sep)) {
    res.writeHead(404).end()
    return
  }
  let size
  try {
    const info = statSync(file)
    if (!info.isFile()) throw Error()
    size = info.size
  } catch {
    res.writeHead(404).end()
    return
  }
  const headers = {
    'Content-Type': types[extname(file)] ?? 'application/octet-stream',
    'Cache-Control': asset ? 'public, max-age=300' : 'no-cache',
    'Accept-Ranges': 'bytes',
  }
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '')
  const start = range ? Number(range[1]) : 0
  const end = range && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1
  if (start > end || start < 0) {
    res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end()
    return
  }
  headers['Content-Length'] = end - start + 1
  if (range) headers['Content-Range'] = `bytes ${start}-${end}/${size}`
  res.writeHead(range ? 206 : 200, headers)
  if (req.method === 'HEAD') {
    res.end()
    return
  }
  createReadStream(file, { start, end })
    .on('error', () => res.destroy())
    .pipe(res)
}).listen(port, host)

if (process.env.WISHLOCK_ADMIN_PORT) require('./admin.cjs').start({ online, ban, kick })
