const { payload, readBody, statusOf } = require('./http-errors.cjs')
function fail(res, status) {
  return res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(payload(status)))
}
const http = require('node:http')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { buildSync } = require('esbuild')
const { load, save, cityStatus } = require('./community.cjs')
const { adminAuth } = require('./admin-auth.cjs')
const map = require('./map-editor.cjs')
const cities = require('../src/cities.json')
const states = ['접수', '검토 중', '채택', '보류', '반려', '반영 완료']
const port = Number(process.env.WISHLOCK_ADMIN_PORT)
const host = '127.0.0.1:' + port
const api = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
async function rpc(name, args) {
  const res = await fetch(new URL('/rest/v1/rpc/' + name, api), {
    method: 'POST',
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  })
  if (!res.ok) throw Error('신고 서버 연결 또는 마이그레이션을 확인하세요.')
  return res.status === 204 ? null : res.json()
}
function start({ online, ban, kick }) {
  const authorized = adminAuth()
  const previewScript = buildSync({
    entryPoints: [join(__dirname, 'map-preview.ts')],
    bundle: true,
    write: false,
    minify: true,
  }).outputFiles[0].text
  http
    .createServer(async (req, res) => {
      res.setHeader('Cache-Control', 'no-store')
      res.setHeader('X-Frame-Options', 'DENY')
      res.setHeader('X-Content-Type-Options', 'nosniff')
      if (req.headers.host !== host || (req.method === 'POST' && req.headers.origin !== 'http://' + host))
        return fail(res, 403)
      if (!authorized(req.headers.authorization)) {
        return res
          .writeHead(401, { 'WWW-Authenticate': 'Basic realm="WishLock Admin", charset="UTF-8"' })
          .end('Administrator login required')
      }
      try {
        const url = new URL(req.url, 'http://' + host)
        if (req.method === 'GET' && url.pathname === '/map') {
          const room = url.searchParams.get('room')
          const state = load()
          if (!Object.hasOwn(cities, room)) return fail(res, 400)
          return res.writeHead(200, { 'Content-Type': 'application/json' }).end(
            JSON.stringify({
              places: require('../locales/places.json'),
              cities: Object.entries(cities)
                .map(([id, v]) => ({ id, name: v.name, landmark: v.landmark, status: cityStatus(state, id) }))
                .sort(
                  (a, b) =>
                    ['open', 'preparing', 'stopped'].indexOf(a.status) -
                      ['open', 'preparing', 'stopped'].indexOf(b.status) ||
                    a.name.localeCompare(b.name, 'ko'),
                ),
              kinds: map.kinds,
              ...map.read(room),
            }),
          )
        }
        if (req.url === '/' && req.method === 'GET') {
          res.setHeader(
            'Content-Security-Policy',
            "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'",
          )
          return res
            .writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
            .end(readFileSync(join(__dirname, 'admin.html')))
        }
        if (req.url === '/map-preview.js' && req.method === 'GET')
          return res.writeHead(200, { 'Content-Type': 'application/javascript' }).end(previewScript)
        if (req.url === '/admin-languages.json' && req.method === 'GET')
          return res
            .writeHead(200, { 'Content-Type': 'application/json' })
            .end(readFileSync(join(__dirname, 'admin-languages.json')))
        if (req.url === '/admin.js' && req.method === 'GET')
          return res
            .writeHead(200, { 'Content-Type': 'application/javascript' })
            .end(readFileSync(join(__dirname, 'admin.js')))
        res.setHeader('Content-Type', 'application/json')
        if (req.method === 'GET' && req.url === '/state') {
          const s = load()
          return res.end(
            JSON.stringify({
              states,
              votes: Object.entries(s.votes)
                .map(([c, v]) => [cities[c].name, v.length])
                .sort((a, b) => b[1] - a[1]),
              releases: s.releases.map((r) => [r.month, cities[r.code].name, r.count]),
              ideas: s.suggestions.map((v, id) => ({
                id,
                city: cities[v.code].name,
                idea: v.idea,
                status: v.status || states[0],
                reason: v.reason,
              })),
            }),
          )
        }
        if (req.method === 'GET' && req.url === '/players') {
          const live = api && key ? await rpc('operator_players', {}) : []
          return res.end(JSON.stringify([...online(), ...live.map((p) => ({ ...p, source: 'live' }))]))
        }
        if (req.method === 'GET' && req.url === '/reports')
          return res.end(JSON.stringify(api && key ? await rpc('operator_queue', {}) : null))
        if (req.method !== 'POST') return fail(res, 404)
        const data = await readBody(req, 2048)
        if (!data || typeof data !== 'object' || Array.isArray(data)) return fail(res, 400)
        if (req.url === '/operation') {
          if (!Object.hasOwn(cities, data.room) || !['open', 'preparing', 'stopped'].includes(data.status))
            return fail(res, 400)
          const state = load()
          ;(state.cityOperations ??= {})[data.room] = data.status
          if (data.status === 'open') delete state.votes[data.room]
          save(state)
          return res.end('{}')
        }
        if (req.url === '/map') {
          const status = map.edit(data)
          return status === 200 ? res.end('{}') : fail(res, status)
        }
        if (req.url === '/ban' || req.url === '/kick') {
          const removing = req.url === '/kick'
          if (
            typeof data.player !== 'string' ||
            !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.player)
          )
            return fail(res, 400)
          if (data.source === 'live' && api && key)
            await rpc(removing ? 'operator_kick' : 'operator_ban', { target: data.player })
          else if (data.source !== 'demo' || !(removing ? kick(data.player) : ban(data.player)))
            return fail(res, 404)
        } else if (req.url === '/idea') {
          const s = load()
          if (!Number.isInteger(data.id) || !s.suggestions[data.id] || !states.includes(data.status))
            return fail(res, 400)
          const reason = typeof data.reason === 'string' ? data.reason.trim() : ''
          if (data.status === '반려' && (!reason || reason.length > 300)) return fail(res, 400)
          const entry = s.suggestions[data.id]
          entry.status = data.status
          if (data.status === '반려') entry.reason = reason
          else delete entry.reason
          save(s)
        } else if (req.url === '/review' && api && key) await rpc('operator_review', data)
        else return fail(res, 404)
        res.end('{}')
      } catch (error) {
        fail(res, statusOf(error))
      }
    })
    .listen(port, '127.0.0.1')
}
module.exports = { start }
