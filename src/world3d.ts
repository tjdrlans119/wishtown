import { balloonColors, type BalloonColor } from './balloonColors'
import { blushColors, defaultEar, furColors } from './worldModel'
import type { MapEdits, MapProp } from './community'
import { cities } from './cities'
import * as T from 'three'
import {
  paperColor,
  namsanSpots,
  namsanLake,
  type ParkActionKind,
  fromWorld,
  toWorldX as wx,
  toWorldZ as wz,
  worldWidth,
  worldDepth,
  type ZoomLevel,
  type Avatar,
  type Point,
  type Room,
} from './worldModel'

export type SceneActor = { id: string; look: Avatar; point: Point; remote?: boolean }
export type ScenePaper = {
  id: string
  point: Point
  count: number
  stage?: number
  own?: boolean
  balloonColor?: BalloonColor
}
export type SceneFrame = {
  release?: { wish: string; started: number } | null
  mapEdits?: MapEdits
  width: number
  height: number
  active: boolean
  placementView?: boolean
  room: Room
  actors: SceneActor[]
  papers: ScenePaper[]
  goal: Point
  altar: Point
  arrived: boolean
  praying: boolean
  parkAction?: { kind: ParkActionKind; progress: number; point: Point }
  ritualProgress: number
  zoom: ZoomLevel
  position: Point
  focus: Point
}
export function makeCamera(width: number, height: number) {
  const aspect = Math.max(0.1, width / Math.max(height, 1))
  const half = Math.max(13, 21.5 / aspect)
  const camera = new T.OrthographicCamera(-half * aspect, half * aspect, half, -half, 0.1, 150)
  camera.position.set(0, 24, 27)
  camera.lookAt(0, 0.5, -2.9)
  camera.updateMatrixWorld()
  return camera
}
export function makePlacementCamera(width: number, height: number) {
  const aspect = Math.max(0.1, width / Math.max(1, height))
  const half = Math.max((worldWidth * 0.54) / aspect, worldDepth * 0.38)
  const camera = new T.OrthographicCamera(-half * aspect, half * aspect, half, -half, 0.1, 150)
  camera.position.set(0, 51, 23)
  camera.lookAt(0, 0, 2)
  camera.updateMatrixWorld()
  return camera
}
export function worldYaw(from: Point, to: Point) {
  return Math.atan2(wx(to) - wx(from), wz(from) - wz(to))
}
const cameraZoom = [1.04, 1.98, 2.64] as const
export function poseRitualPortrait(
  camera: T.OrthographicCamera,
  player: Point,
  wish: Point,
  amount: number,
  zoom: ZoomLevel,
) {
  const heading = worldYaw(player, wish)
  const x = wx(player),
    z = wz(player)
  const centerX = x * (0.48 + zoom * 0.1)
  const centerZ = z * (0.45 + zoom * 0.1) - 1.65
  camera.position.set(
    T.MathUtils.lerp(centerX, x + Math.sin(heading) * 5 + Math.cos(heading) * 1.5, amount),
    T.MathUtils.lerp(17, 2.65, amount),
    T.MathUtils.lerp(centerZ + 24, z - Math.cos(heading) * 5 + Math.sin(heading) * 1.5, amount),
  )
  camera.zoom = T.MathUtils.lerp(cameraZoom[zoom], 9.9 + zoom * 1.5, amount)
  camera.lookAt(
    T.MathUtils.lerp(centerX, x, amount),
    T.MathUtils.lerp(0.5, 1.06, amount),
    T.MathUtils.lerp(centerZ, z, amount),
  )
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
export function poseParkPortrait(
  camera: T.OrthographicCamera,
  player: Point,
  kind: ParkActionKind,
  amount: number,
  zoom: ZoomLevel,
) {
  poseRitualPortrait(camera, player, player, 0, zoom)
  const x = wx(player)
  const z = wz(player)
  const fishing = kind === 'fish'
  const cameraOffset = fishing ? 6.2 : kind === 'drink' ? -3.45 : kind === 'sit' ? 0 : 3.45
  camera.position.set(
    T.MathUtils.lerp(camera.position.x, x + cameraOffset, amount),
    T.MathUtils.lerp(camera.position.y, fishing ? 4.1 : 3.05, amount),
    T.MathUtils.lerp(camera.position.z, z + (fishing ? -0.85 : 5.65), amount),
  )
  camera.zoom = T.MathUtils.lerp(camera.zoom, fishing ? 5.15 : 7.9, amount)
  camera.lookAt(
    T.MathUtils.lerp(x * (0.48 + zoom * 0.1), x, amount),
    T.MathUtils.lerp(0.5, fishing ? 0.77 : 1.12, amount),
    T.MathUtils.lerp(
      z * (0.45 + zoom * 0.1) - 1.65,
      z - (fishing ? 1.18 : kind === 'sit' ? 0.56 : 0.17),
      amount,
    ),
  )
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
export function project(camera: T.Camera, p: Point, height = 0) {
  const v = new T.Vector3(wx(p), height, wz(p)).project(camera)
  return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, visible: v.z >= -1 && v.z <= 1 }
}
export function pickGround(camera: T.Camera, p: Point): Point | null {
  const ray = new T.Raycaster()
  ray.setFromCamera({ x: p.x * 2 - 1, y: 1 - p.y * 2 } as T.Vector2, camera)
  const hit = ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0)), new T.Vector3())
  return hit ? fromWorld(hit.x, hit.z) : null
}
const sphere = new T.SphereGeometry(1, 16, 12)
const box = new T.BoxGeometry(1, 1, 1)
const cylinder = new T.CylinderGeometry(1, 1, 1, 24)
const cone = new T.ConeGeometry(1, 1, 5)
const ring = new T.RingGeometry(0.9, 1, 32)
const materials = new Map<string, T.MeshStandardMaterial>()
function material(color: string) {
  let m = materials.get(color)
  if (!m) {
    m = new T.MeshStandardMaterial({ color, roughness: 0.92 })
    materials.set(color, m)
  }
  return m
}
function mesh(
  parent: T.Object3D,
  geometry: T.BufferGeometry,
  color: string,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
) {
  const piece = new T.Mesh(geometry, material(color))
  piece.position.set(x, y, z)
  piece.scale.set(sx, sy, sz)
  parent.add(piece)
  return piece
}
function shadow(parent: T.Object3D, x: number, z: number, sx: number, sz: number) {
  return mesh(parent, sphere, '#d3c5a9', x, 0.018, z, sx, 0.024, sz)
}
function tagBuiltin(object: T.Object3D, id: string, name: string) {
  object.userData.builtin = { id: 'base:' + id, name }
}

function applyBuiltinEdits(scene: T.Scene, edits?: MapEdits) {
  const hidden = new Set(edits?.hidden.map((item) => item.id))
  scene.traverse((object) => {
    const id = object.userData.builtin?.id
    if (!id) return
    object.visible = !hidden.has(id)
    const origin = (object.userData.origin ??= object.position.clone())
    const moved = edits?.moved?.[id]
    object.position.set(moved ? wx(moved) : origin.x, origin.y, moved ? wz(moved) : origin.z)
  })
}

function tree(parent: T.Object3D, x: number, z: number, scale: number, pink = false) {
  const g = new T.Group()
  g.position.set(x, 0, z)
  g.scale.setScalar(scale)
  if (parent instanceof T.Scene) tagBuiltin(g, `tree:${x.toFixed(3)},${z.toFixed(3)}`, '나무')
  parent.add(g)
  shadow(g, 0, 0, 0.84, 0.61)
  mesh(g, cylinder, '#896a52', 0, 0.58, 0, 0.15, 1.2, 0.15)
  const colors = pink ? ['#c68a80', '#dda69b', '#edbdb0'] : ['#70856a', '#8e9b73', '#a5ad83']
  colors.forEach((color, i) => mesh(g, sphere, color, (i - 1) * 0.46, 1.32 + i * 0.29, 0, 0.75, 0.77, 0.62))
}
function gyeongju(scene: T.Scene, base: T.Group) {
  mesh(base, box, '#b6aa97', 0, 0.16, 0, 4, 0.32, 4)
  const stones = new T.InstancedMesh(box, material('#ffffff'), 27 * 18)
  const block = new T.Object3D()
  const shades = ['#b9aa96', '#c7bba7', '#ac9e8b', '#c4b49e']
  let used = 0
  for (let row = 0; row < 27; row++) {
    const radius = 1 + 0.76 * (1 - row / 26) ** 2
    for (let i = 0; i < 18; i++) {
      const angle = ((i + (row % 2) / 2) * Math.PI) / 9
      if (row >= 12 && row <= 14 && Math.cos(angle) > 0.955) continue
      block.position.set(Math.sin(angle) * radius, 0.415 + row * 0.178, Math.cos(angle) * radius)
      block.rotation.y = angle
      block.scale.set(radius * 0.35, 0.174, 0.28)
      block.updateMatrix()
      stones.setMatrixAt(used, block.matrix)
      stones.setColorAt(used++, new T.Color(shades[(i * 3 + row) % 4]))
    }
  }
  stones.count = used
  base.add(stones)
  mesh(base, box, '#584f45', 0, 2.73, 0.81, 0.76, 0.57, 0.1)
  for (const side of [-0.85, 0.85]) {
    mesh(base, box, '#ad9f8a', side, 5.21, 0, 0.39, 0.32, 2.48)
    mesh(base, box, '#c7b9a3', 0, 5.5, side, 2.48, 0.26, 0.38)
  }
  const hall = new T.Group()
  hall.position.set(0, 0, -11.1)
  base.position.set(-7.3, 0, -13)
  tagBuiltin(base, 'landmark', '첨성대')
  tagBuiltin(hall, 'temple', '불국사')
  scene.add(hall)
  mesh(hall, box, '#b3ab99', 0, 0.58, -0.4, 6.4, 1.16, 2.94)
  for (let i = 0; i < 12; i++)
    mesh(hall, box, '#cec4b0', 0, (i + 1) * 0.05, 2.6 - i * 0.15, 2.22, (i + 1) * 0.1, 0.18)
  for (const x of [-2.45, -0.85, 0.85, 2.45]) {
    for (const z of [-1.32, 0.52]) mesh(hall, cylinder, '#995642', x, 1.95, z, 0.13, 1.63, 0.13)
  }
  mesh(hall, box, '#577763', 0, 2.83, -0.4, 6, 0.28, 2.7)
  for (const side of [-1, 1]) {
    const roof = mesh(hall, box, '#515c60', 0, 3.17, -0.4 + side * 0.86, 6.9, 0.18, 2.05)
    roof.rotation.x = side * 0.31
    for (const x of [-3.1, 3.1]) {
      const eave = mesh(hall, box, '#566064', x, 3.04, -0.4 + side * 1.45, 0.95, 0.15, 0.92)
      eave.rotation.z = Math.sign(x) * 0.21
    }
  }
  mesh(hall, box, '#485459', 0, 3.54, -0.4, 6.85, 0.19, 0.2)
}

function uiwang(scene: T.Scene, base: T.Group) {
  mesh(base, cylinder, '#a2b599', 0, 0.035, 0, 7.6, 0.09, 4.25)
  mesh(base, cylinder, '#81aaa9', 0, 0.098, 0, 7.15, 0.045, 3.8)
  mesh(base, cylinder, '#93bab4', -0.4, 0.126, 0, 6.25, 0.02, 3.25)
  for (const radius of [7.65, 7.92]) {
    const rail = mesh(base, ring, '#857668', 0, 0.136, 0, radius, radius * 0.56, 1)
    rail.rotation.x = -Math.PI / 2
    // Use a narrow rail band around the reservoir.
    rail.geometry = lakeRail
  }
  for (let i = 0; i < 34; i++) {
    const a = (i * Math.PI) / 17
    const tie = mesh(base, box, '#ab9477', Math.sin(a) * 7.8, 0.1, Math.cos(a) * 4.36, 0.13, 0.085, 0.52)
    tie.rotation.y = a
  }
  for (const x of [2.3, 3.3]) {
    mesh(base, box, '#c29c70', x, 0.39, 3.95, 0.73, 0.23, 0.57)
    mesh(base, box, '#63867c', x, 0.67, 3.93, 0.83, 0.12, 0.7)
    for (const dx of [-0.26, 0.26]) mesh(base, cylinder, '#75624c', x + dx, 0.53, 3.93, 0.035, 0.3, 0.035)
  }
  const school = new T.Group()
  school.position.set(-8, 0, 12)
  tagBuiltin(school, 'school', '철도대학교')
  scene.add(school)
  mesh(school, box, '#be9175', 0, 1.02, 0, 6.1, 2.04, 2.5)
  mesh(school, box, '#e1cfaf', 0, 2.1, 0, 6.35, 0.17, 2.68)
  for (let i = -3; i <= 3; i++)
    for (const y of [0.69, 1.48]) {
      mesh(school, box, '#687f80', i * 0.78, y, 1.27, 0.51, 0.42, 0.06)
    }
  mesh(school, box, '#e7d5b9', 0, 0.86, 1.36, 1.23, 1.72, 0.23)
  mesh(school, box, '#597675', 0, 0.55, 1.5, 0.83, 1.1, 0.08)
  mesh(school, box, '#768d82', 0, 1.43, 1.63, 1.49, 0.14, 0.63)
  const engine = new T.Group()
  engine.position.set(2.15, 0, 1.85)
  school.add(engine)
  mesh(engine, box, '#567f77', 0, 0.53, 0, 1.42, 0.56, 0.65)
  mesh(engine, box, '#b48362', -0.46, 0.99, 0, 0.52, 0.54, 0.62)
  mesh(engine, box, '#586660', -0.46, 1.3, 0, 0.68, 0.11, 0.78)
  mesh(engine, cylinder, '#696153', 0.41, 0.96, 0, 0.12, 0.45, 0.12)
  for (const x of [-0.49, 0, 0.49])
    for (const z of [-0.34, 0.34]) {
      const wheel = mesh(engine, cylinder, '#726150', x, 0.24, z, 0.2, 0.07, 0.2)
      wheel.rotation.x = Math.PI / 2
    }
}
const lakeRail = new T.RingGeometry(0.99, 1, 80)

function airport(base: T.Group) {
  mesh(base, box, '#DAD7CA', 0, 0.085, 0, 14, 0.16, 6.8)
  mesh(base, box, '#8EAEB3', 0, 1.08, 0, 11.8, 1.9, 4.1)
  for (let i = -7; i <= 7; i++) {
    mesh(base, box, '#DCE4D9', i * 0.77, 1.08, 2.07, 0.072, 1.88, 0.08)
    const canopy = mesh(base, box, '#F1E6D3', i * 0.81, 2.06 + 0.57 * Math.cos(i * 0.2), 0, 0.84, 0.17, 5.0)
    canopy.rotation.z = -Math.sin(i * 0.2) * 0.13
  }
  mesh(base, box, '#DCE4D9', 0, 1.15, 2.11, 11.5, 0.08, 0.09)
  mesh(base, box, '#787F7C', 0, 0.05, -5.4, 21, 0.09, 2.1)
  for (let i = -5; i <= 5; i++) mesh(base, box, '#EDE7CD', i * 1.7, 0.105, -5.4, 0.74, 0.04, 0.085)
  mesh(base, cylinder, '#DAD9CD', 6.9, 1.8, -0.7, 0.38, 3.4, 0.38)
  mesh(base, cylinder, '#779C9D', 6.9, 3.6, -0.7, 0.79, 0.58, 0.79)
  buildingSign(base, 'ICN', 1.52, 2.19)

  const plane = new T.Group()
  plane.name = 'incheon-plane'
  plane.position.y = 5
  base.add(plane)
  mesh(plane, sphere, '#F8EEDF', 0, 0, 0, 0.28, 0.25, 1.45)
  mesh(plane, sphere, '#72A8B0', 0, 0.09, 0.93, 0.25, 0.14, 0.29)
  const tail = mesh(plane, cone, '#DB8075', 0, 0.31, -1.03, 0.12, 0.62, 0.36)
  tail.rotation.x = -0.18
  for (const side of [-1, 1]) {
    const wing = mesh(plane, box, '#DFE7E2', side * 0.77, 0, -0.09, 1.48, 0.092, 0.49)
    wing.rotation.y = side * 0.27
    mesh(plane, sphere, '#8EAEB3', side * 0.51, -0.15, 0.03, 0.15, 0.15, 0.38)
    mesh(plane, box, '#CDE0DD', side * 0.33, 0.069, -1, 0.62, 0.065, 0.26)
  }
}
function beach(base: T.Group) {
  mesh(base, box, '#80AFB3', 0, 0.045, -4, 39, 0.085, 15.1)
  mesh(base, sphere, '#A5C8BE', 0, 0.107, 1.0, 20, 0.023, 2.48)
  mesh(base, sphere, '#E3C698', 0, 0.124, 3.8, 20, 0.026, 3.6)
  for (let i = -8; i <= 8; i++) {
    const x = i * 2.15
    mesh(base, sphere, '#DDE5CE', x, 0.16, 1.95 + Math.sin(i) * 0.32, 1.15, 0.017, 0.09)
  }
  mesh(base, box, '#A3B2A9', 0, 1.79, -3.1, 25, 0.23, 0.82)
  for (const x of [-5.4, 5.4]) {
    for (const z of [-3.72, -2.51]) mesh(base, box, '#EAE0CD', x, 2.6, z, 0.34, 5.25, 0.31)
    for (const y of [2.35, 4.55]) mesh(base, box, '#EAE0CD', x, y, -3.1, 0.26, 0.21, 1.57)
  }
  const cableHeight = (x: number) =>
    2.15 + 2.65 * (Math.abs(x) <= 5.4 ? (x / 5.4) ** 2 : (12.5 - Math.abs(x)) / 7.1)
  for (let i = -15; i < 15; i++) {
    const a = i * 0.8
    const b = a + 0.8
    const yA = cableHeight(a)
    const yB = cableHeight(b)
    for (const z of [-3.65, -2.56]) {
      const cable = mesh(
        base,
        box,
        '#E5D5B8',
        (a + b) / 2,
        (yA + yB) / 2,
        z,
        Math.hypot(b - a, yB - yA) + 0.05,
        0.07,
        0.07,
      )
      cable.rotation.z = Math.atan2(yB - yA, b - a)
      mesh(base, box, '#D7CDB7', a, (yA + 1.9) / 2, z, 0.035, yA - 1.9, 0.039)
    }
  }
  for (const x of [-7.2, 6.2, 10.5]) {
    mesh(base, cylinder, '#997862', x, 0.72, 4.65, 0.05, 1.21, 0.05)
    mesh(base, cone, x < 0 ? '#D49185' : '#819F92', x, 1.38, 4.65, 0.84, 0.31, 0.84)
    mesh(base, box, '#F2DDB4', x + 0.42, 0.165, 4.45, 0.59, 0.035, 0.84)
  }
}
function cultureCenter(base: T.Group) {
  mesh(base, box, '#D9C9B6', 0, 0.17, 0, 12.2, 0.32, 6.3)
  for (const x of [-3.55, 3.55]) {
    mesh(base, box, '#CCCCC0', x, 0.66, -0.35, 5, 0.97, 5.3)
    mesh(base, box, '#A1B491', x, 1.19, -0.35, 5.12, 0.12, 5.42)
    mesh(base, box, '#84A9A6', x, 0.71, 2.37, 4.4, 0.62, 0.08)
    for (const offset of [-1.48, 0, 1.48]) {
      mesh(base, box, '#DEE5D1', x + offset, 1.53, 0.12, 0.56, 0.57, 0.71)
      mesh(base, box, '#F7DEC2', x + offset, 1.74, 0.12, 0.48, 0.17, 0.59)
    }
    tree(base, x, -1.62, 0.5, x < 0)
  }
  for (let i = 0; i < 6; i++) {
    mesh(base, box, '#E9D8BF', 0, 0.19 + i * 0.087, 2.9 - i * 0.48, 1.83, 0.14, 0.51)
  }
  buildingSign(base, 'ACC', 0.92, 2.43)
}

function landmark(scene: T.Scene, room: Room) {
  const g = new T.Group()
  g.position.set(0, 0, -11.1)
  tagBuiltin(g, 'landmark', cities[room].landmark)
  scene.add(g)
  if (room === 'GYEONGJU') return gyeongju(scene, g)
  if (room === 'UIWANG') return uiwang(scene, g)
  if (room === 'INCHEON') return airport(g)
  if (room === 'BUSAN') return beach(g)
  if (room === 'GWANGJU') return cultureCenter(g)
  const stone = '#baaa90',
    jade = '#547770',
    clay = '#9a5d4f',
    gold = '#d9aa67'
  mesh(g, cylinder, stone, 0, 0.15, 0, 4.3, 0.3, 2.6)
  mesh(g, cylinder, '#d8c8a6', 0, 0.34, 0, 3.65, 0.19, 2.1)
  const kind = cities[room]?.scene ?? 'tower'
  if (kind === 'tower') {
    mesh(g, cylinder, '#f2e0ba', 0, 2, 0, 0.44, 3.1, 0.44)
    mesh(g, cylinder, stone, 0, 3.35, 0, 0.59, 0.32, 0.59)
    mesh(g, cylinder, jade, 0, 3.61, 0, 1.02, 0.44, 1.02)
    mesh(g, cylinder, '#e3bb81', 0, 3.94, 0, 0.83, 0.25, 0.83)
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6
      mesh(g, sphere, '#e9c999', Math.sin(angle) * 0.95, 3.67, Math.cos(angle) * 0.95, 0.085, 0.08, 0.08)
    }
    mesh(g, cylinder, clay, 0, 4.62, 0, 0.075, 1.3, 0.075)
    mesh(g, sphere, gold, 0, 5.26, 0, 0.13, 0.13, 0.13)
    if (room === 'DAEGU') {
      const mascot = new T.Group()
      mascot.position.set(0.88, 4.36, 0.32)
      mascot.rotation.z = -0.15
      g.add(mascot)
      mesh(mascot, cylinder, '#E5B783', 0, 0.09, 0, 0.034, 0.48, 0.034)
      mesh(mascot, sphere, '#C54C3D', 0, 0.5, 0, 0.25, 0.39, 0.145)
      for (const x of [-0.085, 0.085]) {
        mesh(mascot, sphere, '#3E2E27', x, 0.54, 0.139, 0.023, 0.032, 0.021)
        mesh(mascot, sphere, '#F49680', x * 1.65, 0.465, 0.129, 0.038, 0.023, 0.021)
      }
    }
  } else if (kind === 'bridge') {
    mesh(g, box, jade, 0, 0.95, 0, 7.6, 0.23, 0.95)
    for (const x of [-2.2, 2.2])
      for (const z of [-0.46, 0.46]) mesh(g, box, stone, x, 1.65, z, 0.32, 2.7, 0.35)
    for (const x of [-2.2, 2.2]) mesh(g, box, clay, x, 2.88, 0, 0.54, 0.2, 1.35)
    for (let i = -6; i <= 6; i++)
      mesh(
        g,
        cylinder,
        gold,
        i * 0.52,
        1.38 + Math.abs(i) * 0.065,
        0.5,
        0.03,
        0.65 + Math.abs(i) * 0.14,
        0.03,
      )
  } else if (kind === 'mountain') {
    for (const [x, y, s] of [
      [-2.1, 1.45, 2.5],
      [0.45, 2, 2.7],
      [2.4, 1.1, 1.65],
    ]) {
      mesh(g, cone, '#889585', x!, y!, 0, s!, y! * 2, s! * 0.65)
      mesh(g, cone, '#f4ead8', x!, y! * 1.62, 0, s! * 0.39, y! * 0.74, s! * 0.27)
    }
    mesh(g, cylinder, '#81a6a2', 0, 0.51, 1.3, 2.6, 0.09, 1.16)
  } else if (kind === 'modern') {
    mesh(g, cylinder, jade, 0, 0.53, 0.85, 2.6, 0.16, 1.7)
    mesh(g, cylinder, '#83ada6', 0, 0.63, 0.85, 2.36, 0.04, 1.49)
    for (const x of [-2, -1, 0, 1, 2]) mesh(g, cylinder, '#ead6af', x, 1.57, -0.7, 0.16, 2.25, 0.16)
    mesh(g, box, stone, 0, 2.76, -0.7, 4.6, 0.28, 0.82)
    mesh(g, sphere, '#d3e0d4', 0, 1.05, 0.79, 0.22, 0.59, 0.22)
  } else if (kind === 'park' || kind === 'lake' || kind === 'coast') {
    mesh(g, cylinder, kind === 'park' ? '#91a984' : '#86a8a4', 0, 0.5, 0, 3.45, 0.14, 1.8)
    if (kind === 'coast') {
      for (const [x, z, height] of [
        [-1.6, -0.3, 1.5],
        [0.3, -0.6, 2.1],
        [1.7, 0.05, 1.15],
      ])
        mesh(g, cone, stone, x!, height! / 2, z!, 0.68, height!, 0.65)
    } else {
      for (const x of [-2.3, -1.25, 1.2, 2.25])
        tree(g, x, Math.abs(x) > 2 ? -0.25 : 0.45, 0.8, kind === 'park')
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const w = 2.5 - i * 0.59
      mesh(g, box, clay, 0, 0.77 + i * 0.88, 0, w * 1.23, 0.59, w * 0.65)
      const roof = mesh(g, cone, kind === 'fort' ? gold : jade, 0, 1.34 + i * 0.88, 0, w, 0.71, w * 0.69)
      roof.rotation.y = Math.PI / 4
    }
    mesh(g, cylinder, gold, 0, 3.4, 0, 0.08, 0.44, 0.08)
  }
}
const signLetters: Record<string, string> = {
  S: '20 00 01 21 22 02',
  C: '20 00 02 22',
  H: '00 02 01 21 20 22',
  O: '00 20 22 02 00',
  L: '00 02 22',
  A: '02 00 20 22 21 01',
  F: '02 00 20 00 01 21',
  E: '20 00 02 22 02 01 21',
  W: '00 02 11 22 20',
  I: '00 20 10 12 02 22',
  N: '02 00 22 20',
}
function buildingSign(parent: T.Object3D, word: string, y: number, z: number) {
  mesh(parent, box, '#F4DDB5', 0, y, z, word.length * 0.235 + 0.15, 0.32, 0.08)
  for (const [index, letter] of [...word].entries()) {
    const origin = (index - (word.length - 1) / 2) * 0.235 - 0.07
    const marks = signLetters[letter]!.split(' ').map(
      (mark) => [origin + Number(mark[0]) * 0.07, y + (1 - Number(mark[1])) * 0.095] as const,
    )
    for (let i = 1; i < marks.length; i++) {
      const [x0, y0] = marks[i - 1]!
      const [x1, y1] = marks[i]!
      const stroke = mesh(
        parent,
        box,
        '#704B43',
        (x0 + x1) / 2,
        (y0 + y1) / 2,
        z + 0.049,
        Math.hypot(x1 - x0, y1 - y0) + 0.02,
        0.024,
        0.018,
      )
      stroke.rotation.z = Math.atan2(y1 - y0, x1 - x0)
    }
  }
}
function markBlinkLight(object: T.Object3D) {
  object.userData.blinkLight = true
}
function parkPiece(scene: T.Scene, spot: (typeof namsanSpots)[number]) {
  const group = new T.Group()
  group.position.set(spot.x, 0, spot.z)
  scene.add(group)
  return group
}
function namsanPark(scene: T.Scene) {
  const [gym, seat, maple, holiday, cafe] = namsanSpots.map((spot) => parkPiece(scene, spot))
  const names = ['야외 운동기구', '공원 벤치', '단풍나무', '크리스마스 트리', '남산 카페']
  ;[gym, seat, maple, holiday, cafe].forEach((object, index) =>
    tagBuiltin(object!, 'park:' + index, names[index]!),
  )
  const wood = '#a87958',
    trim = '#685749',
    teal = '#527771',
    gold = '#d8ae69'
  const b = (
    group: T.Object3D,
    color: string,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
  ) => mesh(group, box, color, x, y, z, sx, sy, sz)
  const pole = (group: T.Group, color: string, x: number, y: number, z: number, r: number, h: number) =>
    mesh(group, cylinder, color, x, y, z, r, h, r)

  b(gym!, '#c4aa89', 0, 0.025, 0, 3.65, 0.055, 2.75)
  for (const x of [-1.26, 0.02]) {
    pole(gym!, teal, x, 0.99, -0.38, 0.075, 1.98)
    pole(gym!, gold, x, 0.13, -0.38, 0.11, 0.25)
  }
  b(gym!, gold, -0.62, 1.97, -0.38, 1.42, 0.105, 0.115)
  for (const x of [-0.56, 0.83]) {
    pole(gym!, teal, x, 0.63, 0.77, 0.061, 1.25)
    b(gym!, gold, x, 1.16, 0.77, 0.18, 0.1, 0.53)
  }
  pole(gym!, teal, 1.13, 0.43, -0.42, 0.096, 0.83)
  mesh(gym!, cylinder, gold, 1.13, 0.85, -0.42, 0.32, 0.08, 0.32)
  b(gym!, trim, 1.13, 1.22, -0.4, 0.61, 0.11, 0.12)

  for (const x of [-0.96, 0.96]) {
    b(seat!, trim, x, 0.24, 0, 0.105, 0.48, 0.51)
    b(seat!, trim, x, 0.62, -0.23, 0.105, 0.76, 0.09)
  }
  for (const z of [-0.21, 0, 0.21]) b(seat!, wood, 0, 0.5, z, 2.35, 0.085, 0.17)
  for (const y of [0.75, 0.94]) b(seat!, '#b78a67', 0, y, -0.24, 2.35, 0.135, 0.095)
  const neighborBench = seat!.clone()
  neighborBench.position.set(-4.2, 0, 11.8)
  tagBuiltin(neighborBench, 'neighbor-bench', '공원 벤치')
  scene.add(neighborBench)

  shadow(maple!, 0, 0, 1.8, 1.3)
  pole(maple!, wood, 0, 1.05, 0, 0.22, 2.1)
  const autumn = ['#bb6450', '#ca7853', '#df9563', '#e3ae72', '#b96e54']
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.4
    mesh(
      maple!,
      sphere,
      autumn[i % autumn.length]!,
      Math.sin(angle) * 0.92,
      2.1 + (i % 3) * 0.37,
      Math.cos(angle) * 0.83,
      0.85,
      0.73,
      0.77,
    )
  }
  const leaves = Array.from({ length: 14 }, (_, i) => {
    const leaf = mesh(maple!, sphere, autumn[i % autumn.length]!, 0, 0, 0, 0.11, 0.024, 0.055)
    leaf.userData.leafPhase = i / 14
    return { leaf, phase: i / 14 }
  })

  mesh(holiday!, cylinder, '#c3a982', 0, 0.12, 0, 1.15, 0.25, 1.15)
  pole(holiday!, wood, 0, 0.47, 0, 0.19, 0.7)
  for (let i = 0; i < 3; i++) {
    const size = 1.32 - i * 0.27
    mesh(holiday!, cone, i % 2 ? '#5a7e64' : '#466e5a', 0, 1.19 + i * 0.74, 0, size, 1.75, size)
  }
  for (let i = 0; i < 19; i++) {
    const ring = Math.floor(i / 7)
    const theta = i * 2.39996
    const radius = 1.17 - ring * 0.22
    const bulb = mesh(
      holiday!,
      sphere,
      [gold, '#bf655c', '#f5dfad'][i % 3]!,
      Math.sin(theta) * radius,
      0.83 + ring * 0.72 + ((i % 3) - 1) * 0.13,
      Math.cos(theta) * radius,
      0.088,
      0.088,
      0.088,
    )
    markBlinkLight(bulb)
  }
  const star = new T.Group()
  star.position.y = 3.6
  holiday!.add(star)
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5
    const arm = mesh(
      star,
      box,
      '#eac479',
      Math.sin(angle) * 0.12,
      Math.cos(angle) * 0.12,
      0,
      0.16,
      0.31,
      0.075,
    )
    arm.rotation.z = -angle
  }
  mesh(holiday!, box, '#bc6f60', 0.89, 0.2, 0.4, 0.36, 0.4, 0.33)
  mesh(holiday!, box, '#dbb675', -0.81, 0.16, 0.52, 0.36, 0.32, 0.33)

  b(cafe!, '#c9aa88', 0, 0.065, 0, 4.7, 0.13, 3.86)
  b(cafe!, '#e3cdb0', 0, 0.99, 0, 4.02, 1.88, 3.12)
  b(cafe!, trim, 0, 0.19, 1.57, 4.03, 0.15, 0.085)
  b(cafe!, '#765c4e', -1.16, 0.81, 1.58, 0.78, 1.47, 0.12)
  b(cafe!, '#8daaa2', -1.16, 0.99, 1.65, 0.55, 0.93, 0.04)
  for (const x of [-0.05, 1.0]) {
    b(cafe!, trim, x, 1.17, 1.57, 0.86, 0.76, 0.105)
    b(cafe!, '#e7bd79', x, 1.18, 1.633, 0.67, 0.56, 0.03)
    b(cafe!, trim, x, 1.18, 1.66, 0.035, 0.55, 0.036)
  }
  for (const side of [-1, 1]) {
    const roof = b(cafe!, '#986555', 0, 2.15, side * 0.69, 4.43, 0.15, 1.99)
    roof.rotation.x = side * 0.4
  }
  for (let i = 0; i < 9; i++) {
    const awning = b(cafe!, i % 2 ? '#f4e4ca' : '#ab7363', (i - 4) * 0.396, 1.74, 1.86, 0.398, 0.085, 0.72)
    awning.rotation.x = 0.18
  }
  buildingSign(cafe!, 'CAFE', 1.47, 1.7)
  b(cafe!, wood, 1.22, 2.33, -0.45, 0.39, 0.72, 0.42)
  pole(cafe!, trim, -1.8, 0.34, 2.25, 0.065, 0.56)
  mesh(cafe!, cylinder, wood, -1.8, 0.65, 2.25, 0.27, 0.085, 0.27)
  mesh(cafe!, cylinder, '#f1e0bd', -1.76, 0.75, 2.26, 0.082, 0.11, 0.082)
  const lake = new T.Group()
  tagBuiltin(lake, 'lake', '남산 호수')
  scene.add(lake)
  const { radiusX, radiusZ } = namsanLake
  lake.position.set(namsanLake.x, 0, namsanLake.z)
  const x = 0,
    z = 0
  mesh(lake, cylinder, '#aeb492', x, 0.026, z, radiusX + 0.38, 0.09, radiusZ + 0.32)
  mesh(lake, cylinder, '#82aaa7', x, 0.081, z, radiusX, 0.047, radiusZ)
  mesh(lake, cylinder, '#a2c5bd', x - 0.32, 0.109, z + 0.14, radiusX * 0.84, 0.009, radiusZ * 0.76)
  for (let i = 0; i < 13; i += 1) {
    const angle = (i / 13) * Math.PI * 2
    if (i > 2 && i < 5) continue
    mesh(
      lake,
      sphere,
      i % 2 ? '#bdb4a3' : '#d1c5b2',
      x + Math.cos(angle) * radiusX,
      0.09,
      z + Math.sin(angle) * radiusZ,
      0.29 + (i % 3) * 0.13,
      0.08,
      0.22,
    )
  }
  for (let i = 0; i < 5; i += 1)
    b(lake, i % 2 ? '#ba9873' : '#c7a683', x, 0.042, z + 2.59 + i * 0.23, 1.27, 0.085, 0.21)
  for (const [dx, dz] of [
    [-1.96, -0.45],
    [-2.03, 0.02],
    [2.16, -0.69],
    [2.4, -0.27],
  ] as const) {
    mesh(lake, cylinder, '#93aa80', x + dx, 0.115, z + dz, 0.22, 0.018, 0.16)
    mesh(lake, sphere, '#e2bb9d', x + dx + 0.04, 0.15, z + dz, 0.065, 0.043, 0.065)
  }
  const ripples = Array.from({ length: 3 }, (_, i) => {
    const ripple = mesh(lake, ring, '#d3e4d6', x - 0.9 + i * 0.93, 0.122, z + Math.sin(i * 3) * 0.64, 1, 1, 1)
    ripple.rotation.x = -Math.PI / 2
    return ripple
  })
  return { leaves, ripples }
}

function build(scene: T.Scene, room: Room) {
  scene.background = new T.Color('#e9ded0')
  scene.fog = new T.Fog('#e9ded0', 39, 67)
  scene.add(new T.HemisphereLight('#fff5e5', '#a09884', 1.95))
  const sun = new T.DirectionalLight('#fff2dc', 1.9)
  sun.position.set(-10, 17, 8)
  scene.add(sun)
  mesh(scene, box, '#a4af8e', 0, -0.62, -6, 144, 1, 128)
  mesh(scene, cylinder, '#c5b69a', 0, -0.12, -0.65, 23.4, 0.22, 30)
  mesh(scene, cylinder, '#e4d7bb', 0, -0.105, -0.65, 22.7, 0.22, 29.4)
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * 4.3
    const lakeSlope = room === 'KR' && x > 12 && x < 25 ? 5.6 : 0
    mesh(
      scene,
      sphere,
      i % 2 ? '#a0a78a' : '#8f9e83',
      x,
      -0.1,
      -25 - (i % 3) * 2.8 - lakeSlope,
      5.2,
      2.8 + (i % 4) * 0.6,
      5.7,
    )
    tree(scene, x * 0.92, -17.5 - (i % 3) * 1.8 - lakeSlope, 1.3 + (i % 4) * 0.13, i % 4 === 0)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = side * (7.2 + (i % 3) * 0.47),
        z = 10.2 + i * 0.66
      mesh(scene, sphere, i % 2 ? '#a5ab82' : '#bbc09a', x, 0.07, z, 0.7, 0.15, 0.34)
      if (i % 3 === 0) tree(scene, x, z + 1, 0.76, true)
    }
  }
  for (let i = 0; i < 2; i++) {
    const x = i === 0 ? -12 : 12
    mesh(scene, sphere, '#789286', x, -0.1, -3.2, 3.1, 0.2, 11.6)
    for (let j = 0; j < 8; j++)
      tree(
        scene,
        (i === 0 ? -1 : 1) * (10.8 + (j % 3) * 0.94),
        -12.8 + j * 3.35,
        0.81 + (j % 3) * 0.19,
        j % 3 === 0,
      )
  }
  for (let i = 0; i < 23; i++) {
    const x = (((i * 73) % 101) / 100 - 0.5) * 18
    const z = (((i * 41) % 101) / 100 - 0.5) * 23
    if (Math.abs(x) < 6 && z < 2 && z > -8) continue
    const stone = mesh(
      scene,
      box,
      i % 3 ? '#d5c8a8' : '#c8bc9b',
      x,
      0.024,
      z,
      0.55 + (i % 3) * 0.29,
      0.05,
      0.35,
    )
    stone.rotation.y = i * 0.79
  }
  for (const z of [-8.4, -2.6, 3.1, 7.9]) {
    for (const x of [-9, 9]) {
      const lamp = new T.Group()
      lamp.position.set(x, 0, z)
      tagBuiltin(lamp, `lamp:${x},${z}`, '가로등')
      scene.add(lamp)
      shadow(lamp, 0, 0, 0.7, 0.44)
      mesh(lamp, cylinder, '#8e7562', 0, 0.46, 0, 0.082, 0.88, 0.082)
      markBlinkLight(mesh(lamp, box, '#e7ae68', 0, 0.98, 0, 0.39, 0.4, 0.38))
      mesh(lamp, box, '#526d60', 0, 1.24, 0, 0.51, 0.12, 0.5)
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const x = side * (20.5 + (i % 3) * 1.12),
        z = -23 + i * 4.6
      tree(scene, x, z, 0.75 + (i % 3) * 0.22, i % 4 === 0)
      mesh(scene, box, '#bcaa88', side * 18.7, 0.029, z, 0.62, 0.045, 0.43)
    }
  }
  landmark(scene, room)
}
function handProp(item: NonNullable<Avatar['held']>) {
  const prop = new T.Group()
  const part = (
    geometry: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    sx: number,
    sy: number,
    sz: number,
    z = 0.11,
  ) => mesh(prop, geometry, color, x, y, z, sx, sy, sz)
  switch (item) {
    case 'handbag':
      part(sphere, '#845A48', 0, -0.09, 0.15, 0.15, 0.06)
      part(sphere, '#B77A68', 0, -0.23, 0.25, 0.19, 0.075)
      part(box, '#DDAD85', 0, -0.22, 0.066, 0.056, 0.019, 0.19)
      break
    case 'partyBalloon':
      part(cylinder, '#E9D7B1', 0, 0.46, 0.012, 0.92, 0.012)
      part(sphere, '#BB9FD9', 0, 1.16, 0.28, 0.36, 0.26)
      part(sphere, '#EBDAF6', -0.095, 1.28, 0.067, 0.104, 0.025, 0.35)
      break
    case 'candy':
      part(cylinder, '#E7C9A4', 0, 0.12, 0.034, 0.26, 0.032)
      part(sphere, '#DF89A4', 0, 0.33, 0.185, 0.18, 0.07)
      for (let i = 0; i < 9; i++)
        part(
          sphere,
          '#FFF1D6',
          Math.cos(i) * i * 0.012,
          0.33 + Math.sin(i) * i * 0.012,
          0.026,
          0.025,
          0.012,
          0.176,
        )
      break
    case 'chocolate':
      part(box, '#805344', 0, 0.11, 0.31, 0.42, 0.09)
      for (const x of [-0.075, 0.075])
        for (const y of [0.1, 0.23]) part(box, '#AB7358', x, y, 0.116, 0.105, 0.035, 0.17)
      part(box, '#A886BF', 0, -0.058, 0.33, 0.16, 0.11)
      break
    case 'bouquet':
      part(cone, '#D7AF89', 0, 0.06, 0.16, 0.32, 0.12).rotation.z = Math.PI
      for (const [i, color] of ['#D7879D', '#F1C06D', '#AD9AC9'].entries())
        part(sphere, color, (i - 1) * 0.13, 0.23 + (i % 2) * 0.1, 0.12, 0.12, 0.08)
      break
    case 'teddy':
      part(sphere, '#B58363', 0, -0.15, 0.165, 0.17, 0.075)
      part(sphere, '#CB9674', 0, 0.11, 0.17, 0.14, 0.084)
      for (const side of [-1, 1]) {
        part(sphere, '#BC8664', side * 0.13, 0.23, 0.065, 0.065, 0.04)
        part(sphere, '#533A34', side * 0.059, 0.13, 0.02, 0.02, 0.017, 0.19)
      }
      break
    case 'lantern':
      part(cylinder, '#906F56', 0, -0.025, 0.041, 0.12, 0.041)
      part(cylinder, '#F2C472', 0, -0.2, 0.17, 0.23, 0.14)
      for (const y of [-0.09, -0.32]) part(cylinder, '#926A51', 0, y, 0.18, 0.03, 0.15)
      break
  }
  return prop
}
function animal(look: Avatar) {
  const root = new T.Group()
  shadow(root, 0, 0, 0.66, 0.49)
  const model = new T.Group()
  root.add(model)
  const dark = '#3b332b',
    cream = '#fae6ce'
  const fur = furColors[look.animal]
  const contrast = look.animal === 'panda' ? '#514844' : fur
  const body = new T.Group()
  model.add(body)
  mesh(body, sphere, fur, 0, 0.65, 0, 0.46, 0.55, 0.4)
  mesh(body, sphere, cream, 0, 0.59, 0.32, 0.29, 0.35, 0.14)
  const head = new T.Group()
  head.position.y = 1.07
  body.add(head)
  mesh(head, sphere, fur, 0, 0.2, 0.06, 0.59, 0.47, 0.49)
  mesh(head, sphere, cream, 0, 0.09, 0.4, 0.41, 0.23, 0.19)
  const eyes: T.Mesh[] = []
  for (const side of [-1, 1]) {
    const shape = look.ear ?? defaultEar(look.animal)
    const ear = mesh(
      head,
      shape === 'pointed' ? cone : sphere,
      contrast,
      0.36 * side,
      shape === 'floppy' ? 0.35 : 0.62,
      0.06,
      shape === 'antennae' ? 0.055 : shape === 'tinyEars' ? 0.13 : 0.21,
      shape === 'long'
        ? 0.49
        : shape === 'tinyEars'
          ? 0.13
          : shape === 'round' || shape === 'heartEars'
            ? 0.24
            : 0.38,
      0.17,
    )
    ear.rotation.z = -side * 0.21
    if (shape === 'antennae') mesh(head, sphere, fur, side * 0.43, 0.98, 0.06, 0.11, 0.11, 0.11)
    const eye = look.eye ?? 'dotEyes'
    if (shape === 'heartEars') mesh(head, sphere, contrast, side * 0.28, 0.72, 0.06, 0.17, 0.17, 0.17)
    if (look.animal === 'panda') mesh(head, sphere, '#655652', side * 0.22, 0.26, 0.47, 0.12, 0.105, 0.028)
    if (eye === 'starEyes') {
      const star = mesh(head, box, '#C09455', side * 0.22, 0.27, 0.51, 0.105, 0.105, 0.025)
      star.rotation.z = Math.PI / 4
      mesh(head, sphere, '#FFF1C4', side * 0.22, 0.27, 0.53, 0.026, 0.025, 0.011)
    } else if (eye === 'lineEyes' || eye === 'sleepyEyes' || (eye === 'winkEyes' && side > 0)) {
      const eyelid = mesh(head, sphere, dark, side * 0.22, 0.27, 0.49, 0.077, 0.014, 0.02)
      if (eye !== 'lineEyes') eyelid.rotation.z = side * 0.24
    } else if (eye !== 'sunglasses')
      eyes.push(mesh(head, sphere, dark, side * 0.22, 0.27, 0.48, 0.051, 0.055, 0.036))
    if (eye === 'glasses' || eye === 'sunglasses') {
      if (eye === 'sunglasses') mesh(head, sphere, dark, side * 0.22, 0.27, 0.53, 0.14, 0.105, 0.029)
      else {
        for (let i = 0; i < 12; i++) {
          const angle = (Math.PI * i) / 6
          mesh(
            head,
            sphere,
            dark,
            side * 0.22 + Math.cos(angle) * 0.129,
            0.27 + Math.sin(angle) * 0.105,
            0.53,
            0.031,
            0.029,
            0.02,
          )
        }
      }
      mesh(head, box, dark, 0, 0.28, 0.55, 0.19, 0.032, 0.022)
    }
    mesh(head, sphere, blushColors[look.blush ?? 'pinkBlush'], side * 0.31, 0.135, 0.475, 0.074, 0.033, 0.025)
  }
  mesh(head, sphere, dark, 0, 0.11, 0.58, 0.065, 0.045, 0.032)
  const tail = mesh(body, sphere, fur, 0, 0.53, -0.37, 0.2, 0.52, 0.23)
  tail.rotation.x = -0.76
  const hands = [-1, 1].map((side) => mesh(body, sphere, fur, side * 0.43, 0.64, 0.21, 0.15, 0.245, 0.15))
  const feet = [-1, 1].map((side) => mesh(model, sphere, fur, side * 0.22, 0.17, 0.12, 0.17, 0.17, 0.25))
  if (look.accessory === 'leaf') {
    const leaf = mesh(head, sphere, '#557652', 0.09, 0.64, 0.19, 0.1, 0.22, 0.047)
    leaf.rotation.z = -0.49
  } else if (look.accessory === 'ribbon') {
    for (const side of [-1, 1]) mesh(body, sphere, '#9c4c44', side * 0.16, 0.93, 0.41, 0.16, 0.07, 0.06)
  }
  if (look.accessory === 'beret') {
    const beret = mesh(head, sphere, '#A46C85', -0.07, 0.68, 0.13, 0.31, 0.13, 0.28)
    beret.rotation.z = -0.19
  } else if (look.accessory === 'crown') {
    mesh(head, cylinder, '#D89D52', 0, 0.63, 0.14, 0.22, 0.13, 0.17)
    for (const x of [-0.13, 0, 0.13]) mesh(head, cone, '#E6B65B', x, 0.74, 0.17, 0.063, 0.14, 0.064)
  } else if (look.accessory === 'flowerPin' || look.accessory === 'starPin') {
    const pinColor = look.accessory === 'flowerPin' ? '#EAA3AD' : '#E6B65B'
    for (let i = 0; i < 5; i++) {
      const angle = (Math.PI * 2 * i) / 5
      mesh(
        head,
        look.accessory === 'starPin' ? cone : sphere,
        pinColor,
        0.37 + Math.cos(angle) * 0.065,
        0.55 + Math.sin(angle) * 0.065,
        0.4,
        0.055,
        0.065,
        0.036,
      )
    }
    mesh(head, sphere, '#F5D18E', 0.37, 0.55, 0.43, 0.045, 0.045, 0.03)
  }
  const held = look.held ? handProp(look.held) : null
  if (held) body.add(held)
  return { root, model, body, head, eyes, feet, hands, held }
}
function stand(scene: T.Object3D, point: Point, count: number, altar = false, own = false) {
  const g = new T.Group()
  g.position.set(wx(point), 0, wz(point))
  scene.add(g)
  shadow(g, 0, 0, 0.78, 0.57)
  if (altar) {
    tagBuiltin(g, 'altar', '소원상자')
    mesh(g, box, '#b4936c', 0, 0.07, 0, 1.46, 0.14, 1.04)
    mesh(g, box, '#a76c56', 0, 0.43, 0, 1.27, 0.65, 0.86)
    mesh(g, box, '#ca9a6e', 0, 0.8, 0, 1.34, 0.13, 0.93)
    mesh(g, box, '#665548', 0, 0.872, 0.02, 0.65, 0.022, 0.11)
    mesh(g, sphere, '#edc781', 0, 0.44, 0.435, 0.13, 0.13, 0.023)
    const paper = mesh(g, box, '#f6e7cd', -0.23, 1.08, -0.18, 0.42, 0.31, 0.034)
    paper.rotation.z = -0.16
    return { g, paper }
  }
  mesh(g, sphere, '#c2ae8e', 0, 0.07, 0, 0.31, 0.1, 0.24)
  const balloon = new T.Group()
  g.add(balloon)
  mesh(balloon, cylinder, '#ad9983', 0, 0.51, 0, 0.019, 1.0, 0.019)
  const paper = mesh(balloon, sphere, paperColor(count), 0, 1.45, 0, 0.46, 0.59, 0.43)
  const knot = mesh(balloon, cone, '#ba7866', 0, 0.9, 0, 0.075, 0.11, 0.07)
  knot.rotation.z = Math.PI
  mesh(balloon, sphere, '#fff3dc', -0.15, 1.65, 0.35, 0.073, 0.13, 0.025)
  balloon.rotation.z = own ? -0.06 : 0.06
  return { g, paper }
}
const facilityIds: Partial<Record<MapProp['kind'], string>> = {
  gym: 'base:park:0',
  maple: 'base:park:2',
  cafe: 'base:park:4',
  lake: 'base:lake',
}
let prototypes: T.Scene | undefined
function facilityModel(kind: MapProp['kind']) {
  const id = facilityIds[kind]
  if (!id) return
  if (!prototypes) {
    prototypes = new T.Scene()
    namsanPark(prototypes)
  }
  const model = prototypes.children.find((obj) => obj.userData.builtin?.id === id)!.clone()
  model.position.set(0, 0, 0)
  delete model.userData.builtin
  return model
}
function editedProp(item: MapProp) {
  const group = new T.Group()
  group.position.set(wx(item), 0, wz(item))
  const facility = facilityModel(item.kind)
  if (facility) group.add(facility)
  group.rotation.y = (item.rotation * Math.PI) / 180
  group.scale.setScalar(item.scale)
  if (item.kind === 'tree') tree(group, 0, 0, 1.25, true)
  if (item.kind === 'school') {
    mesh(group, box, '#f3d6a4', 0, 0.85, 0, 3.7, 1.7, 1.8)
    mesh(group, box, '#68968a', 0, 1.76, 0, 3.95, 0.2, 2.08)
    mesh(group, box, '#d88d71', 0, 1.23, 0.96, 0.91, 2.46, 0.38)
    const roof = mesh(group, cone, '#56796f', 0, 2.77, 0.93, 0.91, 0.66, 0.8)
    roof.rotation.y = Math.PI / 4
    mesh(group, sphere, '#fff1c9', 0, 1.94, 1.17, 0.25, 0.25, 0.04)
    mesh(group, box, '#5f675d', 0.045, 2, 1.22, 0.1, 0.035, 0.02)
    mesh(group, box, '#5f675d', 0, 2.02, 1.22, 0.03, 0.13, 0.02)
    mesh(group, box, '#936a4f', 0, 0.46, 1.17, 0.54, 0.92, 0.1)
    buildingSign(group, 'SCHOOL', 1.45, 1.24)
    for (const x of [-1.41, -0.84, 0.84, 1.41]) mesh(group, box, '#87b8b6', x, 0.99, 0.92, 0.41, 0.61, 0.07)
  }
  if (item.kind === 'building') {
    mesh(group, box, '#DAB598', 0, 0.77, 0, 2.5, 1.54, 1.9)
    const roof = mesh(group, cone, '#9C5E54', 0, 1.94, 0, 1.98, 0.92, 1.56)
    roof.rotation.y = Math.PI / 4
    mesh(group, box, '#806354', 0, 0.44, 0.97, 0.55, 0.88, 0.12)
    for (const x of [-0.78, 0.78]) mesh(group, box, '#8AA8A0', x, 0.91, 0.97, 0.37, 0.48, 0.12)
  }
  if (item.kind === 'bench') {
    for (const x of [-0.57, 0.57]) mesh(group, box, '#796451', x, 0.22, 0, 0.12, 0.44, 0.43)
    mesh(group, box, '#BC865C', 0, 0.45, 0, 1.45, 0.12, 0.52)
    mesh(group, box, '#AE7656', 0, 0.71, -0.24, 1.45, 0.24, 0.1)
  }
  if (item.kind === 'lamp') {
    mesh(group, cylinder, '#6A7663', 0, 0.7, 0, 0.08, 1.4, 0.08)
    markBlinkLight(mesh(group, box, '#F5D592', 0, 1.52, 0, 0.4, 0.42, 0.4))
    mesh(group, cone, '#627263', 0, 1.84, 0, 0.37, 0.3, 0.37)
  }
  return group
}

export function makeEditorPreview(renderer: T.WebGLRenderer, room: Room, edits: MapEdits) {
  const scene = new T.Scene()
  build(scene, room)
  if (room === 'KR') namsanPark(scene)
  scene.fog = null
  stand(scene, { x: 0.55, y: 0.39 }, 0, true)
  applyBuiltinEdits(scene, edits)
  const selectable: T.Object3D[] = []
  scene.traverse((object) => {
    if (object.userData.builtin && object.visible) selectable.push(object)
  })
  for (const item of edits.items) {
    const object = editedProp(item)
    object.userData.mapItem = item
    scene.add(object)
    selectable.push(object)
  }
  let camera = makePlacementCamera(1, 1)
  const ray = new T.Raycaster()
  let ghost: T.Group | undefined
  let ghostKey = ''
  const origins = new Map(selectable.map((obj) => [obj, obj.position.clone()]))
  let highlight: T.BoxHelper | undefined
  return {
    resize(width: number, height: number) {
      camera = makePlacementCamera(width, height)
      renderer.setSize(width, height, false)
      renderer.render(scene, camera)
    },
    overlays() {
      const labels = selectable.flatMap((object) => {
        const item: MapProp | undefined = object.userData.mapItem
        const name: string = item?.name || object.userData.builtin?.name || item?.kind
        if (!name || (object.userData.builtin?.id ?? '').startsWith('base:tree:') || item?.kind === 'tree')
          return []
        const bounds = new T.Box3().setFromObject(object)
        const v = bounds.getCenter(new T.Vector3())
        v.y = bounds.max.y
        v.project(camera)
        const start = project(camera, fromWorld(bounds.min.x, bounds.min.z))
        const end = project(camera, fromWorld(bounds.max.x, bounds.max.z))
        return [
          {
            id: item?.id ?? object.userData.builtin.id,
            name,
            x: (v.x + 1) / 2,
            y: (1 - v.y) / 2,
            start,
            end,
          },
        ]
      })
      return {
        labels,
        start: project(camera, { x: 0.035, y: 0.23 }),
        end: project(camera, { x: 0.965, y: 0.94 }),
      }
    },
    groundAt(relative: Point) {
      return pickGround(camera, relative)
    },
    draft(item?: MapProp & { builtin?: { id: string } }) {
      const key = item ? item.id + ':' + item.kind : ''
      const original = selectable.find((o) =>
        item?.builtin
          ? o.userData.builtin?.id === item.builtin.id
          : item?.id && o.userData.mapItem?.id === item.id,
      )
      for (const [obj, pos] of origins) obj.position.copy(pos)
      if (key !== ghostKey && ghost) {
        scene.remove(ghost)
        ghost = undefined
      }
      if (item) {
        const model = original ?? (ghost ??= editedProp(item))
        if (model === ghost && !ghost.parent) scene.add(ghost)
        model.position.set(wx(item), model.position.y, wz(item))
      }
      const origin = original && origins.get(original)
      ghostKey = key
      highlight?.update()
      renderer.render(scene, camera)
      if (original && origin && item) {
        const before = project(camera, fromWorld(origin.x, origin.z)),
          after = project(camera, item)
        return { id: item.builtin?.id ?? item.id, dx: after.x - before.x, dy: after.y - before.y }
      }
    },
    pick(relative: Point) {
      ray.setFromCamera(new T.Vector2(relative.x * 2 - 1, 1 - relative.y * 2), camera)
      const hit = ray.intersectObjects(selectable, true)[0]
      let object = hit?.object
      while (object && !object.userData.builtin && !object.userData.mapItem)
        object = object.parent ?? undefined
      if (highlight) {
        scene.remove(highlight)
        highlight.dispose()
        highlight = undefined
      }
      if (object) {
        highlight = new T.BoxHelper(object, '#ffd45d')
        scene.add(highlight)
      }
      renderer.render(scene, camera)
      return {
        center: object && fromWorld(object.position.x, object.position.z),
        builtin: object?.userData.builtin,
        item: object?.userData.mapItem,
        point: pickGround(camera, relative),
      }
    },
    dispose() {
      highlight?.dispose()
      scene.traverse((object) => {
        if (object instanceof T.InstancedMesh) object.dispose()
      })
    },
  }
}

export function startScene(renderer: T.WebGLRenderer, read: () => SceneFrame, present: () => void) {
  const scene = new T.Scene()
  const initial = read()
  build(scene, initial.room)
  const plane = scene.getObjectByName('incheon-plane')
  const customProps = new T.Group()
  scene.add(customProps)
  let customLeaves: { leaf: T.Object3D; phase: number }[] = []
  let displayedEdits: SceneFrame['mapEdits']
  const park = initial.room === 'KR' ? namsanPark(scene) : undefined
  const cup = new T.Group()
  mesh(cup, cylinder, '#efe0bf', 0, 0, 0, 0.115, 0.2, 0.115)
  mesh(cup, cylinder, '#96735d', 0, 0.105, 0, 0.101, 0.02, 0.101)
  mesh(cup, cylinder, '#ab7561', 0, -0.016, 0, 0.119, 0.085, 0.119)
  const steam = Array.from({ length: 3 }, () => mesh(cup, sphere, '#f4ead1', 0, 0, 0, 0.034, 0.048, 0.034))
  const fishing = new T.Group()
  const rod = mesh(fishing, cylinder, '#98714f', 0, 0, 0.66, 0.026, 1.42, 0.026)
  rod.rotation.x = Math.PI / 2
  const line = mesh(scene, cylinder, '#efe7d1', 0, 0, 0, 0.01, 1, 0.01)
  const bobber = mesh(scene, sphere, '#c67152', 0, 0, 0, 0.085, 0.07, 0.085)
  const lineTop = new T.Vector3()
  const lineBottom = new T.Vector3()
  const lineVector = new T.Vector3()
  const up = new T.Vector3(0, 1, 0)
  const mapleLeaves = park
    ? Array.from({ length: 13 }, (_, i) =>
        mesh(scene, sphere, ['#b86750', '#d58d57', '#e1ab67'][i % 3]!, 0, 0, 0, 0.115, 0.025, 0.063),
      )
    : []
  let width = 0,
    height = 0
  const cameraFor = initial.placementView ? makePlacementCamera : makeCamera
  let camera = cameraFor(initial.width, initial.height)
  const motes = Array.from({ length: 13 }, (_, i) =>
    mesh(scene, sphere, i % 2 ? '#f0cca0' : '#fff3ce', 0, 0, 0, 0.045, 0.045, 0.045),
  )
  let ritual = 0
  let parkPortrait = 0
  let lastParkKind: ParkActionKind = 'drink'
  const actors = new Map<string, ReturnType<typeof animal> & { look: Avatar; pace: number; step: number }>()
  const stands = new Map<string, ReturnType<typeof stand>>()
  const altar = stand(scene, initial.altar, 0, true)
  const dots = Array.from({ length: 13 }, () =>
    mesh(scene, sphere, '#ac8050', 0, 0.026, 0, 0.082, 0.028, 0.082),
  )
  const glow = mesh(scene, sphere, '#e5b670', 0, 0.025, 0, 0.76, 0.023, 0.76)
  let raf = 0
  let previous = 0
  const blinking: T.Object3D[] = []
  function draw(now: number) {
    const frame = read()
    if (plane) {
      const orbit = now * 0.00048
      plane.position.set(Math.sin(orbit) * 8.6, 4.4 + Math.sin(orbit * 2) * 0.55, 6.4 + Math.cos(orbit) * 2.4)
      plane.rotation.set(
        Math.sin(orbit * 2) * 0.08,
        Math.atan2(Math.cos(orbit) * 8.6, -Math.sin(orbit) * 2.4),
        -0.17,
      )
    }
    if (frame.mapEdits !== displayedEdits) {
      displayedEdits = frame.mapEdits
      applyBuiltinEdits(scene, displayedEdits)
      customProps.clear()
      customLeaves = []
      for (const item of displayedEdits?.items ?? []) {
        const model = editedProp(item)
        customProps.add(model)
        model.traverse((leaf) => {
          if (leaf.userData.leafPhase !== undefined)
            customLeaves.push({ leaf, phase: leaf.userData.leafPhase })
        })
      }
    }
    if (!frame.active) {
      previous = 0
      raf = requestAnimationFrame(draw)
      return
    }
    const dt = previous ? Math.min(0.05, (now - previous) / 1000) : 1 / 60
    previous = now
    if (width !== frame.width || height !== frame.height) {
      width = frame.width
      height = frame.height
      scene.remove(camera)
      camera = cameraFor(width, height)
      scene.add(camera)
      renderer.setSize(Math.max(1, width), Math.max(1, height), false)
    }
    const seen = new Set<string>()
    const activity = frame.parkAction
    if (activity?.kind === 'light' || blinking.length) {
      if (!blinking.length && activity?.kind === 'light') {
        scene.updateMatrixWorld(true)
        scene.traverse((object) => {
          if (!object.userData.blinkLight) return
          const point = object.getWorldPosition(new T.Vector3())
          if (Math.hypot(point.x - wx(activity.point), point.z - wz(activity.point)) < 1.4)
            blinking.push(object)
        })
      }
      const lit = !activity || activity.kind !== 'light' || Math.floor(activity.progress * 6) % 2 === 1
      for (const bulb of blinking) bulb.visible = lit
      if (activity?.kind !== 'light') blinking.length = 0
    }
    cup.visible = false
    fishing.visible = false
    line.visible = false
    bobber.visible = false
    const activityEase = activity
      ? T.MathUtils.smoothstep(Math.min(activity.progress, 1 - activity.progress), 0, 0.14)
      : 0
    for (const actor of frame.actors) {
      seen.add(actor.id)
      let figure = actors.get(actor.id)
      if (
        !figure ||
        figure.look.animal !== actor.look.animal ||
        figure.look.accessory !== actor.look.accessory ||
        figure.look.ear !== actor.look.ear ||
        figure.look.eye !== actor.look.eye ||
        figure.look.blush !== actor.look.blush ||
        figure.look.held !== actor.look.held
      ) {
        if (figure) scene.remove(figure.root)
        figure = { ...animal(actor.look), look: actor.look, pace: 0, step: 0 }
        figure.root.position.set(wx(actor.point), 0, wz(actor.point))
        scene.add(figure.root)
        actors.set(actor.id, figure)
      }
      const { root, model, body, head, eyes, feet, hands } = figure
      root.visible = true
      const dx = wx(actor.point) - root.position.x,
        dz = wz(actor.point) - root.position.z
      const interpolation = actor.remote ? 1 : Math.min(1, dt * 16)
      const velocity = (Math.hypot(dx, dz) * interpolation) / Math.max(0.001, dt)
      const moving = velocity > 0.14
      root.position.x += dx * interpolation
      root.position.z += dz * interpolation
      figure.pace = T.MathUtils.lerp(
        figure.pace,
        moving ? Math.min(1, velocity / 4) : 0,
        Math.min(1, dt * 12),
      )
      figure.step += dt * (4.6 + figure.pace * 8.8)
      const praying = actor.id === 'local' && ritual > 0.035
      const action = actor.id === 'local' ? activity : undefined
      if (moving || praying || action) {
        const actionAngle =
          action?.kind === 'train'
            ? 0.65
            : action?.kind === 'drink'
              ? -0.35
              : action?.kind === 'exercise'
                ? 0.69
                : action?.kind === 'maple'
                  ? 1.05
                  : undefined
        const angle =
          actionAngle ??
          (praying || action ? Math.PI - worldYaw(frame.position, frame.focus) : Math.atan2(dx, dz))
        model.rotation.y +=
          Math.atan2(Math.sin(angle - model.rotation.y), Math.cos(angle - model.rotation.y)) *
          Math.min(1, dt * 14)
      }
      body.position.y = Math.abs(Math.sin(figure.step)) * 0.085 * figure.pace + Math.sin(now * 0.0027) * 0.014
      const jump =
        action?.kind === 'celebrate'
          ? Math.abs(Math.sin(action.progress * Math.PI * 3)) * (1 - action.progress * 0.45)
          : 0
      body.position.y += jump * 0.87
      const kneel = praying ? ritual : 0
      body.rotation.x = kneel * (0.1 + Math.sin(now * 0.002) * 0.028)
      const sitting = action?.kind === 'sit' ? activityEase : 0
      model.position.set(
        sitting ? (wx(action!.point) - root.position.x) * sitting : 0,
        0,
        sitting ? (wz(action!.point) - root.position.z) * sitting : 0,
      )
      const exercise =
        action?.kind === 'exercise' ? activityEase * (0.5 - 0.5 * Math.cos(action.progress * Math.PI * 6)) : 0
      const drink = action?.kind === 'drink' ? activityEase : 0
      const watchingLeaves = action?.kind === 'maple' ? activityEase : 0
      body.position.y += sitting * 0.33 - exercise * 0.29
      body.rotation.x += exercise * 0.22 + Math.sin(Math.PI * sitting) * 0.21
      head.rotation.x = drink * -0.12 - watchingLeaves * 0.32 + exercise * 0.13
      if (action?.kind === 'sit') {
        const down =
          T.MathUtils.smoothstep(action.progress, 0.15, 0.3) *
          (1 - T.MathUtils.smoothstep(action.progress, 0.35, 0.48))
        const up =
          T.MathUtils.smoothstep(action.progress, 0.44, 0.6) *
          (1 - T.MathUtils.smoothstep(action.progress, 0.69, 0.84))
        head.rotation.x += down * 0.42 - up * 0.48
      }
      head.rotation.z = Math.sin(now * 0.004) * watchingLeaves * 0.18 + sitting * 0.09
      const blink = (now + root.position.x * 89) % 3100
      const closed = Math.max(drink * 0.63, Math.max(0, 1 - Math.abs(blink - 105) / 80))
      eyes.forEach((eye) => {
        eye.scale.y = 0.055 * (1 - closed * 0.86)
      })
      const bow = action?.kind === 'bow' ? Math.sin(Math.PI * action.progress) ** 2 : 0
      const march = action?.kind === 'train' ? Math.sin(action.progress * Math.PI * 10) * activityEase : 0
      body.rotation.x += bow * 0.98
      body.position.y += Math.abs(march) * 0.14 - bow * 0.25
      head.rotation.x += bow * 0.22
      hands.forEach((hand, index) => {
        const side = index === 0 ? -1 : 1
        hand.position.set(
          side * T.MathUtils.lerp(0.43, 0.095, kneel),
          T.MathUtils.lerp(0.64, 0.94, kneel),
          T.MathUtils.lerp(0.21, 0.48, kneel),
        )
        hand.rotation.z = side * jump * 0.9 + side * T.MathUtils.lerp(0.18, 0.55, kneel)
        if (action?.kind === 'light') {
          hand.position.x *= 1 - activityEase * 0.8
          hand.position.y += activityEase * 0.29
          hand.position.z += activityEase * 0.28
        }
        hand.position.x *= 1 - bow * 0.75
        hand.position.z += bow * 0.3 + side * march * 0.19
        hand.position.y += jump * 0.69 + bow * 0.28 + Math.max(0, side * march) * 0.31
        hand.rotation.x = side * march * 0.72
        if (action?.kind === 'drink' && index === 1) {
          const sip = activityEase * (0.85 + 0.15 * Math.sin(action.progress * Math.PI * 4))
          hand.position.set(T.MathUtils.lerp(0.43, 0.08, sip), 0.67 + 0.42 * sip, 0.36 + 0.3 * sip)
          if (cup.parent !== body) body.add(cup)
          cup.visible = true
          cup.position.copy(hand.position).addScaledVector(up, 0.14)
          cup.rotation.x = -0.45 * sip
          steam.forEach((puff, i) => {
            const rise = (action.progress * 2 + i / steam.length) % 1
            const size = 0.02 + 0.022 * Math.sin(rise * Math.PI)
            puff.position.set(Math.sin(rise * 5 + i) * 0.052, 0.13 + rise * 0.28, 0)
            puff.scale.set(size, size * 1.34, size)
          })
        }
        if (action?.kind === 'exercise') {
          hand.position.y += exercise * 0.32
          hand.position.z += exercise * 0.32
        }
        if (action?.kind === 'fish' && index === 1) {
          const cast = Math.sin(Math.min(1, action.progress * 4) * Math.PI)
          hand.position.set(0.28, 0.79 + cast * 0.22, 0.48)
          if (fishing.parent !== body) body.add(fishing)
          fishing.visible = true
          fishing.position.copy(hand.position)
          fishing.rotation.x = -0.49 - cast * 0.65
          fishing.updateWorldMatrix(true, false)
          fishing.localToWorld(lineTop.set(0, 0, 1.37))
          const arrived = T.MathUtils.smoothstep(action.progress, 0.03, 0.29)
          lineBottom.set(
            T.MathUtils.lerp(lineTop.x, wx(action.point) + 0.28, arrived),
            T.MathUtils.lerp(lineTop.y, 0.165 + Math.sin(now * 0.006) * 0.025, arrived),
            T.MathUtils.lerp(lineTop.z, wz(action.point) + 0.96, arrived),
          )
          bobber.visible = true
          bobber.position.copy(lineBottom)
          lineVector.subVectors(lineTop, lineBottom)
          line.visible = lineVector.lengthSq() > 0.0001
          if (line.visible) {
            line.position.copy(lineTop).lerp(lineBottom, 0.5)
            line.scale.y = lineVector.length()
            line.quaternion.setFromUnitVectors(up, lineVector.normalize())
          }
        }
      })
      if (figure.held) {
        figure.held.position.copy(hands[0]!.position)
        figure.held.position.x -= 0.08
        figure.held.position.z += 0.11
        figure.held.rotation.z = Math.sin(figure.step) * figure.pace * 0.14
      }
      feet.forEach((foot, i) => {
        foot.rotation.x = Math.sin(figure.step + i * Math.PI) * 0.7 * figure.pace
        foot.position.z = 0.12 + Math.sin(figure.step + i * Math.PI) * 0.16 * figure.pace + sitting * 0.45
        foot.position.y = 0.17 + sitting * 0.3 + Math.max(0, i ? march : -march) * 0.21
        foot.rotation.x -= sitting * 0.85
      })
    }
    for (const [id, actor] of actors)
      if (!seen.has(id)) {
        scene.remove(actor.root)
        actors.delete(id)
      }
    const activePapers = new Set<string>()
    for (const paper of frame.papers) {
      const base = balloonColors[paper.balloonColor ?? 'rose'] ?? balloonColors.rose
      const color = (paper.stage ?? 0) >= 3 ? paperColor(paper.count, paper.stage) : base
      activePapers.add(paper.id)
      let item = stands.get(paper.id)
      if (!item) {
        item = stand(scene, paper.point, paper.count, false, paper.own)
        item.paper.material = material(color).clone()
        stands.set(paper.id, item)
      }
      item.g.position.set(wx(paper.point), 0, wz(paper.point))
      const release = frame.release?.wish === paper.id ? frame.release : null
      const elapsed = release ? Math.max(0, (Date.now() - release.started) / 1000) : 0
      const balloon = item.paper.parent!
      balloon.visible = !!release || (paper.stage ?? 0) < 3
      balloon.position.y = release
        ? elapsed * elapsed * 1.6
        : Math.sin(now * 0.002 + paper.point.x * 50) * 0.045
      balloon.rotation.z = Math.sin(now * 0.0018 + paper.point.y * 50) * 0.055
      item.paper.material.color.lerp(material(color).color, Math.min(1, dt * 6))
    }
    for (const [id, item] of stands)
      if (!activePapers.has(id)) {
        item.paper.material.dispose()
        scene.remove(item.g)
        stands.delete(id)
      }
    altar.g.position.set(wx(frame.altar), 0, wz(frame.altar))
    altar.paper.position.y = 1.08 + Math.sin(now * 0.0025) * 0.08
    const local = actors.get('local')?.root.position
    if (local) {
      dots.forEach((dot, i) => {
        const f = (i + 1) / (dots.length + 1)
        dot.visible = !frame.arrived && !frame.praying && !activity
        dot.position.x = T.MathUtils.lerp(local.x, wx(frame.goal), f)
        dot.position.z = T.MathUtils.lerp(local.z, wz(frame.goal), f)
      })
      glow.visible = frame.praying
      glow.position.set(local.x, 0.04, local.z)
      glow.scale.set(0.8 + Math.sin(now * 0.003) * 0.1, 0.025, 0.8 + Math.sin(now * 0.003) * 0.1)
    }
    ritual = T.MathUtils.lerp(ritual, frame.praying ? 1 : 0, Math.min(1, dt * 4.3))
    const progress = frame.ritualProgress
    for (const { leaf, phase } of [...(park?.leaves ?? []), ...customLeaves]) {
      const fall = (now / 5300 + phase) % 1
      leaf.position.set(
        Math.sin(fall * 5 + phase * 14) * 0.72 + fall * 0.95,
        2.75 - fall * 2.68,
        Math.cos(fall * 4 + phase * 21) * 0.74,
      )
      leaf.rotation.set(fall * 5 + phase, fall * 3, Math.sin(fall * 7 + phase * 9) * 0.72)
    }
    park?.ripples.forEach((ripple, i) => {
      const radius = 0.15 + ((now * 0.00023 + i / 3) % 1) * 0.58
      ripple.scale.set(radius, radius * 0.75, 1)
    })
    mapleLeaves.forEach((leaf, i) => {
      leaf.visible = activity?.kind === 'maple'
      if (!leaf.visible || !activity) return
      const phase = (activity.progress * 1.9 + i / mapleLeaves.length) % 1
      leaf.position.set(
        wx(frame.position) + Math.sin(i * 2.4 + phase * 5) * (0.23 + phase * 0.52),
        3.1 - 2.84 * phase,
        wz(frame.position) + Math.cos(i * 2.4 + phase * 4) * (0.23 + phase * 0.66),
      )
      leaf.rotation.set(phase * 5, i, Math.sin(phase * 8 + i) * 0.65)
    })
    if (activity) lastParkKind = activity.kind
    parkPortrait = T.MathUtils.lerp(parkPortrait, activityEase, Math.min(1, dt * 10))
    if (!frame.placementView) {
      if (!frame.praying && parkPortrait > 0.001)
        poseParkPortrait(camera, frame.position, lastParkKind, parkPortrait, frame.zoom)
      else poseRitualPortrait(camera, frame.position, frame.focus, ritual, frame.zoom)
    }
    motes.forEach((mote, i) => {
      const angle = (i * Math.PI * 2) / motes.length + now * 0.0012
      const phase = (now * 0.00038 + i / motes.length) % 1
      const radius = 0.45 + 0.34 * phase
      mote.visible = ritual > 0.05
      mote.position.set(
        wx(frame.focus) + Math.cos(angle) * radius,
        0.58 + phase * (1.25 + progress * 0.42),
        wz(frame.focus) + Math.sin(angle) * radius,
      )
      mote.scale.setScalar((0.025 + progress * 0.028) * Math.sin(Math.PI * phase) * ritual)
    })
    renderer.render(scene, camera)
    present()
    raf = requestAnimationFrame(draw)
  }
  raf = requestAnimationFrame(draw)
  return () => {
    cancelAnimationFrame(raf)
    for (const item of stands.values()) item.paper.material.dispose()
    renderer.dispose()
  }
}

export const welcomeArrivalMs = 1850
export const welcomeDepartureMs = 3200
export type WelcomeFrame = { width: number; height: number; departure: number | null; still: boolean }

export function startWelcomeScene(renderer: T.WebGLRenderer, read: () => WelcomeFrame, present: () => void) {
  const scene = new T.Scene()
  scene.background = new T.Color('#E6EEDF')
  scene.fog = new T.Fog('#E6EEDF', 17, 39)
  const camera = new T.OrthographicCamera(-5, 5, 4, -4, 0.1, 55)
  camera.position.set(2, 5.7, 13)
  camera.lookAt(0, 1, -1.1)
  scene.add(camera, new T.HemisphereLight('#FFF6E5', '#A8A696', 2.15))
  const sun = new T.DirectionalLight('#FFE3B8', 2.35)
  sun.position.set(-4, 9, 5)
  scene.add(sun)

  mesh(scene, box, '#B3C7A5', 0, -0.24, -5, 39, 0.46, 39)
  mesh(scene, box, '#E4C7A1', 0, 0.005, -1, 3.45, 0.024, 27)
  mesh(scene, sphere, '#DFBF99', 0, 0.017, 3, 3.6, 0.018, 2.1)
  for (const [x, z, wall, roofColor] of [
    [-3.9, -3.9, '#F7DAAF', '#CB806D'],
    [3.6, -5.5, '#E9D3B8', '#819B86'],
    [-5.9, -8.8, '#E9E0BB', '#9A8BB1'],
    [5.6, -10.1, '#EBC6AA', '#B98272'],
  ] as const) {
    mesh(scene, box, wall, x, 0.95, z, 2.6, 1.9, 2.55)
    const roof = mesh(scene, cone, roofColor, x, 2.28, z, 1.98, 1.18, 1.98)
    roof.rotation.y = Math.PI / 4
    mesh(scene, box, '#9C7460', x, 0.57, z + 1.29, 0.47, 1.14, 0.08)
    for (const side of [-1, 1]) {
      mesh(scene, box, '#FFF3D3', x + side * 0.75, 1.16, z + 1.29, 0.53, 0.65, 0.1)
      mesh(scene, box, '#94B4AD', x + side * 0.75, 1.16, z + 1.35, 0.36, 0.45, 0.03)
    }
  }
  for (const side of [-1, 1]) {
    mesh(scene, cylinder, '#A87E62', side * 0.58, 1.1, -5.6, 0.12, 2.2, 0.12)
    tree(scene, side * 4.9, -0.65, 0.88, side < 0)
    tree(scene, side * 3.7, -8.2, 1.05, side > 0)
    for (let i = 0; i < 9; i++) {
      const x = side * (2 + (i % 3) * 0.34)
      const z = 4.1 - i * 0.96
      mesh(scene, sphere, i % 2 ? '#EBAEAE' : '#FFF1BB', x, 0.09, z, 0.09, 0.08, 0.09)
    }
  }
  const sign = new T.Group()
  sign.position.set(0, 0, -5.6)
  scene.add(sign)
  buildingSign(sign, 'WISH', 2.22, 0)
  const cat = animal({ name: '', animal: 'cat', accessory: 'leaf', ear: 'pointed', blush: 'pinkBlush' })
  scene.add(cat.root)

  const clouds = [-1, 1].map((side) => {
    const group = new T.Group()
    camera.add(group)
    group.position.z = -4
    for (let row = -2; row <= 2; row++) {
      const puff = new T.Mesh(
        sphere,
        new T.MeshBasicMaterial({
          color: row % 2 ? '#FFFDF7' : '#F9F6EB',
          fog: false,
        }),
      )
      puff.position.set(side * (0.5 + Math.abs(row) * 0.2), row * 1.73, 0)
      puff.scale.set(2.65, 1.85, 0.36)
      group.add(puff)
    }
    return group
  })

  const start = performance.now()
  const smooth = (n: number) => T.MathUtils.smoothstep(n, 0, 1)
  let width = 0,
    height = 0
  let raf = 0
  function draw(now: number) {
    const frame = read()
    const elapsed = now - start
    const leaving = frame.departure === null ? null : now - frame.departure
    if (width !== frame.width || height !== frame.height) {
      width = frame.width
      height = frame.height
      const aspect = Math.max(1, width) / Math.max(1, height)
      camera.left = -4 * aspect
      camera.right = 4 * aspect
      camera.updateProjectionMatrix()
      renderer.setSize(Math.max(1, width), Math.max(1, height), false)
    }

    const arrival = frame.still ? 1 : smooth(elapsed / welcomeArrivalMs)
    const exit = leaving === null ? 0 : smooth((leaving - 1020) / 1980)
    cat.root.position.z = T.MathUtils.lerp(-6.5, 3, arrival) - exit * 9.5
    cat.model.rotation.y = leaving === null || frame.still ? 0 : Math.PI * smooth((leaving - 570) / 540)
    const walking = !frame.still && (arrival < 1 || (exit > 0 && exit < 1))
    const stride = Math.sin(now * 0.019)
    cat.body.position.y = walking ? Math.abs(stride) * 0.14 : Math.sin(now * 0.004) * 0.022
    for (const [index, foot] of cat.feet.entries()) {
      const step = walking ? stride * (index ? 1 : -1) : 0
      foot.position.z = 0.12 + step * 0.24
      foot.position.y = 0.17 + Math.max(0, step) * 0.17
      cat.hands[index]!.position.z = 0.21 - step * 0.16
    }
    const hand = cat.hands[1]!
    const wave = leaving === null ? elapsed - welcomeArrivalMs : leaving
    const waving = frame.still || wave < 0 || wave > 620 ? 0 : Math.sin((Math.PI * wave) / 620) ** 0.5
    hand.position.x = 0.43 + waving * (0.2 + 0.11 * Math.sin(wave * 0.037))
    hand.position.y = 0.64 + waving * 0.71
    hand.rotation.z = -waving * (0.45 + 0.6 * Math.sin(wave * 0.037))
    cat.head.rotation.z = waving * -0.13

    const cover = leaving === null ? 0 : smooth((leaving - 1660) / 1400)
    for (const [i, group] of clouds.entries()) {
      group.visible = cover > 0
      group.scale.x = Math.max(1, camera.right / 3)
      group.position.x = (i === 0 ? -1 : 1) * (camera.right * (1.85 - cover * 1.4))
    }
    renderer.render(scene, camera)
    present()
    raf = requestAnimationFrame(draw)
  }
  raf = requestAnimationFrame(draw)
  return () => {
    cancelAnimationFrame(raf)
    for (const cloud of clouds) {
      for (const puff of cloud.children) (puff as T.Mesh<T.BufferGeometry, T.Material>).material.dispose()
    }
    renderer.dispose()
  }
}
