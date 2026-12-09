let translations = {},
  placeCatalog = {}
const lang = localStorage.getItem('wishlock.admin.language') || 'ko'
function tr(value) {
  return lang === 'ko' ? value : (translations[value]?.[lang === 'ja' ? 1 : 0] ?? value)
}
function translatedCity(name) {
  const city = Object.values(placeCatalog).find((c) => c.koName === name)
  return city?.[lang]?.[0] ?? name
}
function cityTitle(city) {
  return placeCatalog[city.id]?.[lang]?.[0] ?? city.name
}
window.mapLabel = (text) => {
  const city = Object.values(placeCatalog).find((entry) => entry.koLandmark === text)
  return city?.[lang]?.[1] ?? tr(text)
}
const el = (id) => document.getElementById(id)
function node(tag, text) {
  const n = document.createElement(tag)
  n.textContent = tr(text)
  return n
}
function rows(id, list, render, empty) {
  el(id).replaceChildren(...(list.length ? list.map(render) : [node('p', empty)]))
}
async function request(path, data) {
  const res = await fetch(
    path,
    data
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }
      : {},
  )
  if (!res.ok) {
    const code = (await res.json().catch(() => ({}))).code
    throw Error(
      {
        invalid_request: '입력한 내용을 확인해 주세요.',
        map_conflict: '배치 한도에 도달했습니다.',
        not_found: '대상을 찾지 못했습니다. 새로고침해 주세요.',
        access_denied: '권한을 확인해 주세요.',
        login_required: '운영실에 다시 로그인해 주세요.',
      }[code] ?? '잠시 후 다시 시도해 주세요.',
    )
  }
  return res.json()
}
function action(label, path, data) {
  const btn = node('button', label)
  btn.onclick = async () => {
    if (label === '차단' && !confirm(tr('이 유저를 월드에서 내보내고 재입장을 차단할까요?'))) return
    if (
      label === '내보내기' &&
      !confirm(tr('이 유저를 월드에서 내보낼까요? 잠시 후 다시 입장할 수 있습니다.'))
    )
      return
    if (label === '콘텐츠 숨김' && !confirm(tr('이 콘텐츠를 숨기고 신고를 종결할까요?'))) return
    btn.disabled = true
    try {
      await request(path, data())
      btn.blur()
      await refreshPlayers()
      await refresh()
      el('notice').textContent = tr('저장했습니다.')
    } catch {
      el('notice').textContent = tr('저장하지 못했습니다. 새로고침해 주세요.')
    } finally {
      btn.disabled = false
    }
  }
  return btn
}
async function refresh() {
  el('notice').textContent = ''
  try {
    const s = await request('/state')
    rows(
      'votes',
      s.votes,
      ([city, n]) => node('p', translatedCity(city) + ' · ' + n + tr('명')),
      tr('아직 추천이 없습니다.'),
    )
    rows(
      'releases',
      s.releases,
      ([month, city, n]) => node('p', month + ' · ' + translatedCity(city) + ' · ' + n + tr('명 추천')),
      tr('첫 추첨을 기다리고 있습니다.'),
    )
    rows(
      'ideas',
      s.ideas.slice().reverse(),
      (v) => {
        const row = node('article', '')
        row.append(node('strong', translatedCity(v.city)), node('p', v.idea))
        const select = node('select', '')
        select.setAttribute('aria-label', tr('제안 처리 상태'))
        for (const state of s.states) select.add(new Option(tr(state), state, false, state === v.status))
        const reason = node('textarea', '')
        reason.placeholder = tr('반려 사유를 입력하세요')
        reason.setAttribute('aria-label', tr('반려 사유'))
        reason.maxLength = 300
        reason.value = v.reason ?? ''
        const save = action(tr('저장'), '/idea', () => ({
          id: v.id,
          status: select.value,
          reason: reason.value,
        }))
        const sync = () => {
          reason.hidden = select.value !== '반려'
          save.disabled = !reason.hidden && !reason.value.trim()
        }
        select.onchange = sync
        reason.oninput = sync
        sync()
        row.append(select, reason, save)
        return row
      },
      tr('접수된 제안이 없습니다.'),
    )
  } catch {
    el('notice').textContent = tr('참여 데이터를 불러오지 못했습니다.')
  }
  try {
    const list = await request('/reports')
    rows(
      'reports',
      list || [],
      (r) => {
        const row = node('article', '')
        row.append(
          node('strong', r.kind === 'content' ? tr('소원·응원') : tr('캐릭터 이름')),
          node('p', r.reason + ' · ' + r.content),
        )
        const payload = (hide) => ({ kind: r.kind, report_key: r.id, hide_content: hide })
        row.append(action(tr('검토 완료'), '/review', () => payload(false)))
        if (r.kind === 'content') row.append(action('콘텐츠 숨김', '/review', () => payload(true)))
        return row
      },
      list ? tr('대기 중인 신고가 없습니다.') : tr('운영 Supabase 연결이 필요합니다.'),
    )
  } catch {
    el('reports').textContent = tr('신고를 불러오지 못했습니다. 서버 설정을 확인하세요.')
  }
}
el('refresh').onclick = () => {
  void refresh()
  void refreshMap()
}

async function refreshPlayers() {
  if (document.activeElement?.closest('#players')) return
  try {
    const players = await request('/players')
    el('online-count').textContent = players.length + tr('명')
    rows(
      'players',
      players,
      (p) => {
        const row = node('article', '')
        row.append(
          node('p', p.name + ' · ' + p.room + ' · ' + p.player.slice(0, 8)),
          action('내보내기', '/kick', () => ({ source: p.source, player: p.player })),
          action('차단', '/ban', () => ({ source: p.source, player: p.player })),
        )
        return row
      },
      tr('접속 중인 유저가 없습니다.'),
    )
  } catch {
    el('online-count').textContent = '—'
    el('players').textContent = tr('접속 인원을 불러오지 못했습니다.')
  }
}

let mapRoom = 'KR',
  generation = 0,
  busy = false,
  selected,
  draft,
  kind = '',
  roomStatus
const host = el('map-preview')
const statusNames = { open: '운영중', preparing: '운영준비중', stopped: '운영중지' }
function showPreview(detail) {
  host.dispatchEvent(new CustomEvent('wishlock-map-draft', { detail }))
}
function resetTool(next = '') {
  kind = next
  selected = draft = undefined
  host.dataset.placing = String(!!kind)
  showPreview(null)
  el('map-save').disabled = true
  el('map-remove').hidden = true
  el('map-status').textContent = tr(next ? '지도에서 위치를 클릭하세요.' : '시설을 선택하거나 드래그하세요.')
  for (const button of el('tools').children)
    button.setAttribute('aria-pressed', String(button.dataset.kind === kind))
}
function position(point, commit) {
  if (!point || point.x < 0.035 || point.x > 0.965 || point.y < 0.23 || point.y > 0.94) return
  const preview = {
    ...selected,
    kind: kind || selected?.kind,
    scale: selected?.scale ?? 1,
    rotation: selected?.rotation ?? 0,
    ...point,
  }
  showPreview(preview)
  if (commit) {
    if (kind) preview.createId = draft?.createId ?? crypto.randomUUID()
    draft = preview
    el('map-save').disabled = false
    el('map-status').textContent = tr('위치를 확인한 뒤 저장하세요.')
  }
}
host.addEventListener('wishlock-map-hover', ({ detail }) => {
  if (!busy && kind && !draft) position(detail, false)
})
host.addEventListener('pointerleave', () => {
  if (kind && !draft) showPreview(null)
})
host.addEventListener('wishlock-map-pick', ({ detail }) => {
  if (busy) return
  if (!kind && (detail.item || detail.builtin)) {
    resetTool()
    selected = detail.item ?? { builtin: detail.builtin }
    el('map-remove').hidden = selected.builtin?.id === 'base:altar'
    el('map-status').textContent =
      window.mapLabel(detail.item?.name || detail.builtin?.name || '시설') + tr(' 선택됨')
  } else if (kind || selected) position(detail.point, true)
})
host.addEventListener('wishlock-map-error', () => {
  el('map-status').textContent = tr('이 브라우저에서 3D 지도를 열 수 없습니다.')
})
el('map-labels').onchange = () => {
  document.querySelector('.map-overlay').hidden = !el('map-labels').checked
}
function lockEditor(locked) {
  busy = locked
  for (const id of ['map-room', 'operation', 'tools', 'map-actions', 'map-hidden']) el(id).disabled = locked
  host.style.pointerEvents = locked ? 'none' : ''
}
async function refreshMap() {
  const ticket = ++generation
  lockEditor(true)
  try {
    const result = await request('/map?room=' + encodeURIComponent(mapRoom))
    if (ticket !== generation) return
    placeCatalog = result.places
    for (const city of result.cities)
      Object.assign(placeCatalog[city.id], { koName: city.name, koLandmark: city.landmark })
    el('map-room').replaceChildren(
      ...result.cities.map(
        (city) =>
          new Option(
            cityTitle(city) + ' - ' + tr(statusNames[city.status]),
            city.id,
            false,
            city.id === mapRoom,
          ),
      ),
    )
    roomStatus = result.cities.find((city) => city.id === mapRoom).status
    el('operation').replaceChildren(
      ...Object.entries(statusNames).map(
        ([value, label]) => new Option(tr(label), value, false, value === roomStatus),
      ),
    )
    el('tools').replaceChildren(
      ...Object.entries({ '': '선택 · 이동', ...result.kinds }).map(([id, label]) => {
        const button = node('button', tr(label))
        button.dataset.kind = id
        button.onclick = () => resetTool(id)
        return button
      }),
    )
    el('map-hidden').replaceChildren(
      ...result.hidden.map((item) => {
        const button = node('button', window.mapLabel(item.name) + tr(' 복원'))
        button.onclick = () => change('/map', { builtin: item, remove: false })
        return button
      }),
    )
    resetTool()
    host.dispatchEvent(new CustomEvent('wishlock-map-load', { detail: { ...result, room: mapRoom } }))
    lockEditor(false)
  } catch {
    el('notice').textContent = tr('맵을 불러오지 못했습니다.')
    el('map-room').disabled = false
  }
}
async function change(path, fields) {
  if (busy) return
  lockEditor(true)
  try {
    await request(path, { room: mapRoom, ...fields })
    await refreshMap()
    el('notice').textContent = tr('저장했습니다.')
  } catch (error) {
    lockEditor(false)
    el('operation').value = roomStatus
    el('notice').textContent = tr(translations[error.message] ? error.message : '잠시 후 다시 시도해 주세요.')
  }
}
el('map-room').onchange = () => {
  mapRoom = el('map-room').value
  void refreshMap()
}
el('operation').onchange = () => {
  const status = el('operation').value
  if (
    status !== 'open' &&
    roomStatus === 'open' &&
    !confirm(el('map-room').selectedOptions[0].text + tr(' 지역의 운영을 중지할까요?'))
  ) {
    el('operation').value = roomStatus
    return
  }
  void change('/operation', { status })
}
el('map-save').onclick = () => {
  if (draft) void change('/map', draft)
}
el('map-reset').onclick = () => resetTool()
el('map-remove').onclick = () => {
  if (selected && confirm(tr('이 오브제를 삭제할까요?'))) void change('/map', { ...selected, remove: true })
}
async function initialize() {
  translations = await request('/admin-languages.json')
  document.documentElement.lang = lang
  document.title = tr(document.title)
  const selector = el('admin-language')
  selector.value = lang
  selector.onchange = () => {
    localStorage.setItem('wishlock.admin.language', selector.value)
    location.reload()
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const n = walker.currentNode
    const word = n.textContent.trim()
    if (word && translations[word]) n.textContent = n.textContent.replace(word, tr(word))
  }
  for (const n of document.querySelectorAll('[placeholder],[aria-label]'))
    for (const key of ['placeholder', 'aria-label']) {
      if (n.hasAttribute(key)) n.setAttribute(key, tr(n.getAttribute(key)))
    }
  await refreshMap()
  void refresh()
  void refreshPlayers()
  setInterval(refreshPlayers, 3000)
}
void initialize()
