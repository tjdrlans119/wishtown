import { WebGLRenderer } from 'three'
import { makeEditorPreview } from '../src/world3d'
import type { Code } from '../src/cities'
import type { MapEdits } from '../src/community'

const labelText = (s: string) => (window as Window & { mapLabel?: (s: string) => string }).mapLabel?.(s) ?? s
const host = document.getElementById('map-preview')!
let renderer: WebGLRenderer | undefined
let preview: ReturnType<typeof makeEditorPreview> | undefined
const overlay = document.createElement('div')
overlay.className = 'map-overlay'
host.append(overlay)
const annotations = new Map<string, HTMLElement[]>()
let shifted: string | undefined
const resize = () => {
  if (!preview) return
  preview.resize(Math.max(1, host.clientWidth), Math.max(1, host.clientHeight))
  const { labels, start, end } = preview.overlays()
  annotations.clear()
  overlay.replaceChildren()
  const area = document.createElement('div')
  area.className = 'map-area'
  area.textContent = labelText('배치 가능 영역')
  Object.assign(area.style, {
    left: start.x * 100 + '%',
    top: start.y * 100 + '%',
    width: (end.x - start.x) * 100 + '%',
    height: (end.y - start.y) * 100 + '%',
  })
  overlay.append(area)
  for (const { id, name, x, y, start, end } of labels) {
    const footprint = document.createElement('i')
    footprint.className = 'map-footprint'
    Object.assign(footprint.style, {
      left: start.x * 100 + '%',
      top: start.y * 100 + '%',
      width: (end.x - start.x) * 100 + '%',
      height: (end.y - start.y) * 100 + '%',
    })
    overlay.append(footprint)
    const label = document.createElement('span')
    label.textContent = labelText(name)
    Object.assign(label.style, { left: x * 100 + '%', top: y * 100 + '%' })
    annotations.set(id, [footprint, label])
    overlay.append(label)
  }
}
host.addEventListener('wishlock-map-draft', (event) => {
  if (shifted) for (const el of annotations.get(shifted) ?? []) el.style.translate = ''
  const offset = preview?.draft((event as CustomEvent).detail || undefined)
  shifted = offset?.id
  if (offset)
    for (const el of annotations.get(offset.id) ?? [])
      el.style.translate = offset.dx * host.clientWidth + 'px ' + offset.dy * host.clientHeight + 'px'
})
new ResizeObserver(resize).observe(host)
host.addEventListener('wishlock-map-load', (event) => {
  const { room, items, hidden, moved } = (event as CustomEvent<MapEdits & { room: Code }>).detail
  try {
    if (!renderer) {
      renderer = new WebGLRenderer({ antialias: true })
      renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio))
      renderer.domElement.style.cssText = 'display:block;width:100%;height:100%'
      host.prepend(renderer.domElement)
    }
    preview?.dispose()
    preview = makeEditorPreview(renderer, room, { items, hidden, moved })
    resize()
  } catch {
    host.dispatchEvent(new CustomEvent('wishlock-map-error'))
  }
})
let drag:
  { x: number; y: number; hit: ReturnType<NonNullable<typeof preview>['pick']>; active: boolean } | undefined
let suppressClick = false
function relative(event: MouseEvent) {
  const box = host.getBoundingClientRect()
  return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height }
}
host.addEventListener('pointerdown', (event) => {
  suppressClick = false
  if (event.target !== renderer?.domElement || host.dataset.placing === 'true' || event.button !== 0) return
  const hit = preview?.pick(relative(event))
  if (hit && (hit.item || hit.builtin)) {
    drag = { x: event.clientX, y: event.clientY, hit, active: false }
    renderer?.domElement.setPointerCapture(event.pointerId)
  }
})
host.addEventListener('pointermove', (event) => {
  if (!drag && preview && host.dataset.placing === 'true') {
    host.dispatchEvent(new CustomEvent('wishlock-map-hover', { detail: preview.groundAt(relative(event)) }))
  }
  if (!drag || !preview || (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 4 && !drag.active))
    return
  if (!drag.active) host.dispatchEvent(new CustomEvent('wishlock-map-pick', { detail: drag.hit }))
  drag.active = true
  const point = preview.groundAt(relative(event))
  if (point && drag.hit.center && drag.hit.point) {
    point.x += drag.hit.center.x - drag.hit.point.x
    point.y += drag.hit.center.y - drag.hit.point.y
  }
  if (point) host.dispatchEvent(new CustomEvent('wishlock-map-pick', { detail: { point } }))
})
function endDrag() {
  suppressClick = !!drag?.active
  drag = undefined
}
host.addEventListener('pointerup', endDrag)
host.addEventListener('pointercancel', endDrag)
host.addEventListener('click', (event) => {
  if (suppressClick) {
    suppressClick = false
    return
  }
  if (!preview || event.target !== renderer?.domElement) return
  const bounds = host.getBoundingClientRect()
  const hit = preview.pick({
    x: (event.clientX - bounds.left) / bounds.width,
    y: (event.clientY - bounds.top) / bounds.height,
  })
  host.dispatchEvent(new CustomEvent('wishlock-map-pick', { detail: hit }))
})
