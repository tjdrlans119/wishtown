import type { MapEdits, MapProp } from './community'
import { blockedText, type Code } from './data'
export type Room = Code
import looks from './wishLooks.json'
export const animals = looks.animals as ('cat' | 'rabbit' | 'dog' | 'bear' | 'panda' | 'otter' | 'hamster')[]
export const ears = looks.ears as (
  'pointed' | 'round' | 'long' | 'antennae' | 'floppy' | 'tinyEars' | 'heartEars'
)[]
export const eyes = looks.eyes as (
  'dotEyes' | 'glasses' | 'sunglasses' | 'lineEyes' | 'starEyes' | 'sleepyEyes' | 'winkEyes'
)[]
export const blushes = looks.blushes as (
  'pinkBlush' | 'peachBlush' | 'berryBlush' | 'coralBlush' | 'lavenderBlush' | 'apricotBlush' | 'roseBlush'
)[]
export const accessories = looks.accessories as (
  'none' | 'leaf' | 'ribbon' | 'flowerPin' | 'starPin' | 'crown' | 'beret'
)[]
export const heldItems = looks.heldItems as (
  'handbag' | 'partyBalloon' | 'candy' | 'chocolate' | 'bouquet' | 'teddy' | 'lantern'
)[]
export const blushColors = {
  pinkBlush: '#E9A4AE',
  peachBlush: '#EAB08E',
  berryBlush: '#CD839F',
  coralBlush: '#EF8F82',
  lavenderBlush: '#C5A5DD',
  apricotBlush: '#F0BF8B',
  roseBlush: '#D68783',
}
export const furColors = {
  cat: '#C9AE94',
  rabbit: '#EFE2D1',
  dog: '#C98870',
  fox: '#C98870',
  bear: '#AE806A',
  panda: '#EDE9D9',
  otter: '#A37A65',
  hamster: '#DAB477',
}
export const defaultEar = (animal: Avatar['animal']) =>
  animal === 'rabbit'
    ? 'long'
    : animal === 'dog'
      ? 'floppy'
      : animal === 'cat' || animal === 'fox'
        ? 'pointed'
        : 'round'

export type Avatar = {
  name: string
  animal: (typeof animals)[number] | 'fox'
  accessory: (typeof accessories)[number]
  ear?: (typeof ears)[number]
  eye?: (typeof eyes)[number]
  blush?: (typeof blushes)[number]
  held?: (typeof heldItems)[number]
}
export type Point = { x: number; y: number }
export type Walker = Avatar & Point & { player: string; moment?: import('./WorldMoments').Moment }
export const altar = { x: 0.55, y: 0.39 }
export const wishBoxPosition = (edits?: MapEdits) => edits?.moved?.['base:altar'] ?? altar
export const spawn = { x: 0.5, y: 0.73 }
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const foods = ['떡볶이', '마카롱', '라떼', '호떡', '푸딩', '유자', '모찌', '단팥']
const creatures = ['여우', '수달', '고양이', '판다', '토끼', '다람쥐', '곰']
const names = foods.flatMap((food) => creatures.map((animal) => food + animal))
export const validName = (name: string) => /^[\p{L}\p{N}]{1,6}$/u.test(name) && !blockedText(name)
export function randomName(previous = '') {
  const choices = names.filter((name) => name !== previous)
  return choices[Math.floor(Math.random() * choices.length)]!
}
export const paperTones = ['#FFFFFF', '#FCE7DE', '#F4C0AE', '#E48F7A', '#C85A48'] as const
export const maxWishStage = 3
export const nextRitualSeconds = (stage = 0) => Math.min(maxWishStage, stage + 1) * 8
export function supportLevel(count: number, stage = 0) {
  if (stage >= maxWishStage) return 4
  const support = count >= 7 ? 3 : count >= 3 ? 2 : count >= 1 ? 1 : 0
  return Math.max(Math.floor((stage + 1) / 2), support)
}
export const paperColor = (count: number, stage = 0) =>
  paperTones[supportLevel(count, stage)] ?? paperTones[0]
// Keep movement inside the park boundary.
export function ground(point: Point): Point {
  return { x: Math.min(0.965, Math.max(0.035, point.x)), y: Math.min(0.94, Math.max(0.23, point.y)) }
}

export const worldWidth = 45
export const worldDepth = 58
export const toWorldX = (point: Point) => (point.x - 0.5) * worldWidth
export const toWorldZ = (point: Point) => (point.y - 0.55) * worldDepth
export const fromWorld = (x: number, z: number): Point => ({
  x: x / worldWidth + 0.5,
  y: z / worldDepth + 0.55,
})
export const zoomLevels = [0, 1, 2] as const
export type ZoomLevel = (typeof zoomLevels)[number]
export const namsanSpots = [
  { x: -8.3, z: 0 },
  { x: -8.9, z: 7.9 },
  { x: -7.6, z: -6.2 },
  { x: 5.0, z: -7.3 },
  { x: 8.8, z: 2.7 },
] as const

export const namsanLake = { x: 16.8, z: -20.8, radiusX: 3.45, radiusZ: 2.4 }
export const parkActionDuration = 3000
export type ParkActionKind =
  'drink' | 'sit' | 'exercise' | 'maple' | 'fish' | 'bow' | 'train' | 'celebrate' | 'light'
const namsanActivities = [
  {
    kind: 'drink',
    name: '남산 카페',
    builtin: 'base:park:4',
    point: fromWorld(8.8, 2.7),
    approach: fromWorld(8.8, 5.32),
    height: 1.45,
  },
  {
    kind: 'sit',
    name: '공원 벤치',
    builtin: 'base:park:1',
    point: fromWorld(-8.9, 7.9),
    approach: fromWorld(-8.9, 8.91),
    height: 0.55,
  },
  {
    kind: 'sit',
    name: '공원 벤치',
    builtin: 'base:neighbor-bench',
    point: fromWorld(-4.2, 11.8),
    approach: fromWorld(-4.2, 12.81),
    height: 0.55,
  },
  {
    kind: 'exercise',
    name: '야외 운동기구',
    builtin: 'base:park:0',
    point: fromWorld(-8.3, 0),
    approach: fromWorld(-8.3, 1.91),
    height: 1.2,
  },
  {
    kind: 'maple',
    name: '단풍나무',
    builtin: 'base:park:2',
    point: fromWorld(-7.6, -6.2),
    approach: fromWorld(-7.6, -5.17),
    height: 1.55,
  },
  {
    kind: 'fish',
    name: '남산 호수',
    builtin: 'base:lake',
    point: fromWorld(namsanLake.x, namsanLake.z),
    approach: fromWorld(namsanLake.x, -17.15),
    height: 0.1,
  },
] as const
export type ParkActivity = {
  kind: ParkActionKind
  name: string
  builtin: string
  point: Point
  approach: Point
  height: number
}
const temple: ParkActivity = {
  kind: 'bow',
  name: '불국사',
  builtin: 'base:temple',
  point: fromWorld(0, -11.1),
  approach: fromWorld(0, -7.5),
  height: 1.5,
}
const campus: ParkActivity = {
  kind: 'train',
  name: '철도대학교',
  builtin: 'base:school',
  point: fromWorld(-8, 12),
  approach: fromWorld(-8, 14.3),
  height: 1.5,
}
function lightSpot(builtin: string, name: string, x: number, z: number): ParkActivity {
  return {
    kind: 'light',
    builtin,
    name,
    point: fromWorld(x, z),
    approach: fromWorld(x, z + 1.35),
    height: 1.2,
  }
}
const holidaySpot = lightSpot('base:park:3', '크리스마스 트리', namsanSpots[3].x, namsanSpots[3].z)
const lamps = [-8.4, -2.6, 3.1, 7.9].flatMap((z) =>
  [-9, 9].map((x) => lightSpot(`base:lamp:${x},${z}`, '가로등', x, z)),
)
const activityTypes: Partial<Record<MapProp['kind'], ParkActivity>> = {
  cafe: namsanActivities[0],
  lamp: lightSpot('', '가로등', 0, 0),
  bench: namsanActivities[1],
  gym: namsanActivities[3],
  maple: namsanActivities[4],
  lake: namsanActivities[5],
}
export function cityActivities(room: Room, edits?: MapEdits): ParkActivity[] {
  const base: readonly ParkActivity[] =
    room === 'KR' ? namsanActivities : room === 'GYEONGJU' ? [temple] : room === 'UIWANG' ? [campus] : []
  function relocate(spot: ParkActivity, point: Point) {
    const dy = spot.approach.y - spot.point.y
    const front = { x: point.x, y: point.y + dy }
    return { ...spot, point, approach: ground(front.y > 0.94 ? { x: point.x, y: point.y - dy } : front) }
  }
  const spots = [...base, ...lamps, ...(room === 'KR' ? [holidaySpot] : [])]
    .filter((s) => !edits?.hidden.some((h) => h.id === s.builtin))
    .map((s) => relocate(s, edits?.moved?.[s.builtin] ?? s.point))
  for (const item of edits?.items ?? []) {
    const spot = activityTypes[item.kind]
    if (spot) spots.push({ ...relocate(spot, item), name: item.name ?? spot.name, builtin: item.id })
  }
  return spots
}

type Obstacle = { id: string; point: Point; rx: number; rz: number; round?: boolean }
function baseObstacle(id: string, x: number, z: number, rx: number, rz: number, round = false): Obstacle {
  return { id: 'base:' + id, point: fromWorld(x, z), rx, rz, round }
}
const barriers: Partial<Record<Room, Obstacle[]>> = {
  KR: [
    baseObstacle('lake', namsanLake.x, namsanLake.z, namsanLake.radiusX, namsanLake.radiusZ, true),
    baseObstacle('park:4', 8.8, 2.7, 2.23, 1.83),
    baseObstacle('park:0', -8.3, 0, 1.55, 1.34),
    baseObstacle('park:1', -8.9, 7.9, 1.36, 0.55),
    baseObstacle('park:2', -7.6, -6.2, 0.52, 0.52),
    baseObstacle('park:3', 5, -7.3, 0.8, 0.8),
  ],
  GYEONGJU: [baseObstacle('landmark', -7.3, -13, 1.9, 1.9, true), baseObstacle('temple', 0, -11.1, 3.3, 2.6)],
  INCHEON: [baseObstacle('landmark', 0, -11.1, 6.2, 2.45)],
  GWANGJU: [baseObstacle('landmark', 0, -11.1, 5.8, 3.4)],
  BUSAN: [baseObstacle('landmark', 0, -14.2, 20, 7.1)],
  UIWANG: [baseObstacle('landmark', 0, -11.1, 6.6, 3.45, true), baseObstacle('school', -8, 12, 3.15, 1.45)],
}
const sizes: Partial<Record<MapProp['kind'], [number, number]>> = {
  lake: [3.45, 2.4],
  maple: [0.52, 0.52],
  gym: [1.55, 1.34],
  bench: [0.7, 0.26],
  cafe: [2.23, 1.83],
  school: [1.85, 1.1],
}
export function canWalk(room: Room, point: Point, edits?: MapEdits) {
  function inside(center: Point, rx: number, rz: number, round = false) {
    const dx = ((point.x - center.x) * worldWidth) / rx,
      dz = ((point.y - center.y) * worldDepth) / rz
    return round ? dx * dx + dz * dz < 1 : Math.abs(dx) < 1 && Math.abs(dz) < 1
  }
  for (const obj of barriers[room] ?? []) {
    if (
      !edits?.hidden.some((h) => h.id === obj.id) &&
      inside(edits?.moved?.[obj.id] ?? obj.point, obj.rx, obj.rz, obj.round)
    )
      return false
  }
  return !edits?.items.some((item) => {
    const size = sizes[item.kind]
    return !!size && inside(item, size[0] * item.scale, size[1] * item.scale, item.kind === 'lake')
  })
}
export const defaultWishPoint: Point = { x: 0.76, y: 0.43 }
export function canPlaceWish(room: Room, point: Point, edits?: MapEdits) {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return false
  if (point.x < 0.045 || point.x > 0.955 || point.y < 0.24 || point.y > 0.93) return false
  const landmark = edits?.moved?.['base:landmark'] ?? fromWorld(0, -11.1)
  const nearLandmark =
    Math.hypot(toWorldX(point) - toWorldX(landmark), toWorldZ(point) - toWorldZ(landmark)) < 4.5
  if (
    distance(point, wishBoxPosition(edits)) < 0.045 ||
    (nearLandmark && !edits?.hidden.some((h) => h.id === 'base:landmark'))
  )
    return false
  return canWalk(room, point, edits)
}
export function wishApproach(room: Room, point: Point, edits?: MapEdits): Point {
  const offsets = [
    [0, 0.055],
    [-0.061, 0],
    [0.061, 0],
    [0, -0.055],
  ] as const
  for (const [dx, dy] of offsets) {
    const candidate = ground({ x: point.x + dx, y: point.y + dy })
    if (distance(candidate, point) >= 0.04 && canWalk(room, candidate, edits)) return candidate
  }
  return ground(point)
}
export const encodeWishPoint = (point?: Point) => (point ? `${point.x},${point.y}` : undefined)
export function decodeWishPoint(room: Room, value?: string, edits?: MapEdits) {
  const parts = value?.split(',')
  if (parts?.length !== 2) return undefined
  const point = { x: Number(parts[0]), y: Number(parts[1]) }
  return canPlaceWish(room, point, edits) ? point : undefined
}
