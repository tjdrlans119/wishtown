const { isPlayerId, readBody, statusOf } = require('./http-errors.cjs')
const fs = require('node:fs')
const { dirname, join } = require('node:path')
const { homedir } = require('node:os')
const math = require('./math-game.cjs')
const { randomInt, randomBytes } = require('node:crypto')
const cities = require('../src/cities.json')
const initial = require('../src/initialCities.json')
const file = process.env.WISHLOCK_COMMUNITY_FILE || join(homedir(), '.wishlock', 'community.json')
const monthKey = (date) => new Date(date.getTime() + 9 * 3600000).toISOString().slice(0, 7)
const nextMonth = (month) =>
  new Date(Date.parse(month + '-01T00:00:00Z') + 32 * 86400000).toISOString().slice(0, 7)
function load() {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return { month: monthKey(new Date()), releases: [], votes: {}, suggestions: [] }
  }
}
function save(state) {
  fs.mkdirSync(dirname(file), { recursive: true, mode: 0o700 })
  fs.writeFileSync(file + '.next', JSON.stringify(state), { mode: 0o600 })
  fs.renameSync(file + '.next', file)
}
function cityStatus(state, code) {
  const value = state.cityOperations?.[code]
  if (['open', 'preparing', 'stopped'].includes(value)) return value
  if (typeof value === 'boolean') return value ? 'open' : 'stopped'
  return initial.includes(code) || state.releases.some((r) => r.code === code) ? 'open' : 'stopped'
}
function openCities(state) {
  return Object.keys(cities).filter((code) => cityStatus(state, code) === 'open')
}
function advance(state, today) {
  while (state.month < today) {
    state.month = nextMonth(state.month)
    const remaining = Object.keys(cities).filter(
      (c) =>
        !Object.hasOwn(state.cityOperations ?? {}, c) &&
        !initial.includes(c) &&
        !state.releases.some((r) => r.code === c),
    )
    if (!remaining.length) continue
    const recommended = remaining.filter((c) => state.votes[c]?.length)
    const pool = recommended.length ? recommended : remaining
    const code = pool[randomInt(pool.length)]
    state.releases.push({ code, month: state.month, count: state.votes[code]?.length || 0 })
    delete state.votes[code]
  }
}
async function handle(req, res, json, trustedMiniAppOrigin = false) {
  try {
    let data
    if (req.method === 'POST') {
      if (req.headers['sec-fetch-site'] === 'cross-site' && !trustedMiniAppOrigin) return json(res, 403, {})
      data = await readBody(req, 1024)
      if (!data || (data.kind !== 'mine' && !Object.hasOwn(cities, data.code)) || !isPlayerId(data.player))
        return json(res, 400, {})
    } else if (req.method !== 'GET') return json(res, 405, {})
    const state = load()
    if(data?.round!==undefined && !isPlayerId(data.round))return json(res,400,{})
    const mathPlayer=data?.round ? data.player+'/'+data.round : data?.player
    if (data?.kind === 'math') {
      if (cityStatus(state, data.code) !== 'open') return json(res, 403, { code: 'city_closed' })
      if (!state.mathKey) {
        state.mathKey = randomBytes(32).toString('hex')
        save(state)
      }
      let score = 0
      if (data.ticket !== undefined) {
        const previous = math.verify(mathPlayer, data.code, data.ticket, state.mathKey)
        if (!previous || !Number.isSafeInteger(data.answer)) return json(res, 400, {})
        if (previous.answer !== data.answer) return json(res, 200, { correct: false })
        score = previous.score + 1
      }
      return json(res, 200, math.question(mathPlayer, data.code, score, state.mathKey))
    }
    if (data?.kind === 'scores') {
      const { code, game, score, name, player } = data
      const limit =
        game === 'maple' ? 30 : game === 'exercise' ? 240 : game === 'math' ? Number.MAX_SAFE_INTEGER : 0
      if (cityStatus(state, code) !== 'open') return json(res, 403, { code: 'city_closed' })
      if (!limit) return json(res, 400, {})
      const records = (state.gameScores ??= {})
      const bucket = (records[code + '/' + game] ??= {})
      if (score !== undefined) {
        if (game === 'math' && math.verify(mathPlayer, code, data.ticket, state.mathKey)?.score !== score)
          return json(res, 400, {})
        if (
          !Number.isInteger(score) ||
          score < 0 ||
          score > limit ||
          typeof name !== 'string' ||
          !/^[\p{L}\p{N}]{1,6}$/u.test(name)
        )
          return json(res, 400, {})
        if (!bucket[player] || bucket[player].score < score) {
          bucket[player] = { name, score, date: Date.now() }
          save(state)
        }
      }
      const best = bucket[player]?.score ?? null
      const top = Object.entries(bucket)
        .sort(([a, x], [b, y]) => y.score - x.score || x.date - y.date || a.localeCompare(b))
        .slice(0, 10)
        .map(([id, { name, score }]) => ({ name, score, mine: id === player }))
      return json(res, 200, { best, top })
    }
    if (data?.kind === 'mine')
      return json(
        res,
        200,
        state.suggestions
          .flatMap((entry, id) =>
            entry.player === data.player
              ? [
                  {
                    id,
                    code: entry.code,
                    idea: entry.idea,
                    status: entry.status ?? '접수',
                    reason: entry.status === '반려' ? entry.reason : undefined,
                  },
                ]
              : [],
          )
          .reverse(),
      )
    const month = monthKey(new Date())
    const previous = state.month
    advance(state, month)
    if (previous !== state.month || !fs.existsSync(file)) save(state)
    const open = openCities(state)
    const paused = Object.keys(state.cityOperations ?? {}).filter((c) => cityStatus(state, c) !== 'open')
    const preparing = paused.filter((c) => cityStatus(state, c) === 'preparing')
    if (data) {
      if (data.kind === 'vote' && !open.includes(data.code) && !paused.includes(data.code)) {
        const voters = (state.votes[data.code] ||= [])
        if (!voters.includes(data.player)) voters.push(data.player)
      } else if (
        data.kind === 'build' &&
        open.includes(data.code) &&
        typeof data.idea === 'string' &&
        data.idea.trim().length >= 2 &&
        data.idea.length <= 80
      ) {
        const idea = data.idea.trim()
        if (
          !state.suggestions.some((s) => s.player === data.player && s.code === data.code && s.idea === idea)
        )
          state.suggestions.push({
            player: data.player,
            code: data.code,
            idea,
            date: new Date().toISOString(),
          })
      } else return json(res, 400, {})
      save(state)
    }
    json(res, 200, {
      open,
      paused,
      preparing,
      releases: state.releases,
      next: nextMonth(state.month),
      counts: Object.fromEntries(Object.entries(state.votes).map(([c, v]) => [c, v.length])),
    })
  } catch (error) {
    json(res, statusOf(error), {})
  }
}
module.exports = { handle, load, save, openCities, cityStatus }
