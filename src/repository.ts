import { canPlaceWish, maxWishStage, nextRitualSeconds } from './worldModel'
import { isCity } from './cities'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { randomUUID } from 'expo-crypto'
import {
  blockedText,
  codes,
  wishCreationCost,
  wishPointsRequired,
  type Code,
  type Draft,
  type Wish,
  type Reason,
} from './data'

export type CityCount = { total: number; completed: number }
export type Counts = Partial<Record<Code, CityCount>>
type OpenResult = 'opened' | 'insufficient' | 'unavailable'
import type { GameReward, PointEntry, PointReason } from './walletTypes'
interface Repository {
  history(offset: number): Promise<PointEntry[]>
  rewardGame(reward: GameReward): Promise<void>
  startPrayer(id: string): Promise<string>
  finishPrayer(id: string): Promise<string>
  cancelPrayer(id: string): Promise<void>
  startSupport(id: string): Promise<string>
  finishSupport(id: string): Promise<string>
  cancelSupport(id: string): Promise<void>
  points(): Promise<number>
  open(id: string): Promise<OpenResult>
  counts(): Promise<Counts>
  list(code: Code | null, offset: number, own?: boolean): Promise<Wish[]>
  get(id: string): Promise<Wish | null>
  save(draft: Draft, id: string, editing: boolean): Promise<void>
  remove(id: string): Promise<void>
  note(id: string, body: string): Promise<void>
  removeSupport(id: string): Promise<void>
  block(owner: string): Promise<void>
  report(id: string, isCheer: boolean, reason: Reason): Promise<void>
  clearLocalData(): Promise<void>
}
export const localOwner = 'wishlock-demo'
export const demoSessionKey = 'wishlock.session'
type SupportAttempt = {
  id: string
  wish: string
  started: number
  seconds?: number
  completed?: boolean
  cancelled?: boolean
}
type State = {
  ledger?: PointEntry[]
  guestLedger?: PointEntry[]
  supportRituals?: SupportAttempt[]
  prayers?: {
    id: string
    wish: string
    started: number
    seconds?: number
    day?: string
    cancelled?: boolean
  }[]
  economyVersion?: number
  points?: number
  unlocked?: string[]
  wishes: Wish[]
  likes: string[]
  blocks: string[]
  reports: { id: string; isCheer: boolean; reason: Reason }[]
}
const koSeedTitles = [
  '부모님과 저녁 산책 자주 하기',
  '다시 그림을 그릴 시간 내기',
  '첫 소설 끝까지 쓰기',
  '보고 싶은 친구와 함께 여행하기',
  '아침을 조금 더 여유롭게 시작하기',
  '미래의 나에게 편지 쓰기',
  '다시 춤 배우기',
  '한 달에 한 번 가족의 레시피로 요리하기',
  '남쪽 하늘의 별 보기',
  '마음 편히 쉬는 법 배우기',
]
function expiry(date: Date) {
  const result = new Date(date)
  const month = result.getUTCMonth()
  result.setUTCFullYear(result.getUTCFullYear() + 1)
  if (result.getUTCMonth() !== month) result.setUTCDate(0)
  return result.toISOString()
}
const seedWish = (index: number, variant: number): Wish => {
  const created = new Date(Date.now() - (index + variant + 1) * 86400000)
  return {
    id: 'sample-' + codes[index] + '-' + variant,
    owner: 'sample-owner-' + codes[index] + '-' + variant,
    code: codes[index]!,
    title: koSeedTitles[(index + variant) % koSeedTitles.length]!,
    memo: '',
    category: variant % 2 === 0 ? 'peace' : 'travel',
    visibility: 'public',
    createdAt: created.toISOString(),
    expiresAt: expiry(created),
    achievedAt: null,
    notes: [],
    luck: 2 + ((index * 13 + variant * 7) % 26),
    liked: false,
  }
}
const storageKey = 'wishlock.repository.v2'
const demoSamples = codes.flatMap((_, i) => [0, 1, 2, 3].map((v) => seedWish(i, v)))
const initial = (): State => ({
  economyVersion: 1,
  points: wishCreationCost,
  ledger: [entry('welcome', 'welcome', wishCreationCost, wishCreationCost)],
  wishes: demoSamples.map((w) => ({ ...w })),
  likes: [],
  blocks: [],
  reports: [],
})
async function read(): Promise<State> {
  const stored = await AsyncStorage.getItem(storageKey)
  if (!stored) return initial()
  const state = JSON.parse(stored) as State
  const owned = state.wishes
    .filter((w) => w.owner === localOwner)
    .map((w) => {
      if (!w.achievedAt && (w.stage ?? 0) < maxWishStage) return w
      const attempt = state.prayers?.find((p) => p.wish === w.id && p.day && p.seconds === 24)
      const achievedAt =
        w.achievedAt ?? (attempt ? new Date(attempt.started + 24000).toISOString() : w.createdAt)
      return { ...w, stage: maxWishStage, achievedAt }
    })
    .map((w) => (isCity(w.code) ? w : { ...w, code: 'KR' as const }))
  const samples = demoSamples.map((w) => ({ ...w }))
  const oldBalance = state.points ?? 5 + 5 * owned.length
  const points = !state.economyVersion && !owned.length ? Math.max(oldBalance, wishCreationCost) : oldBalance
  return { ...state, economyVersion: 1, points, wishes: [...owned, ...samples] }
}
let writes: Promise<unknown> = Promise.resolve()
function write(fn: (state: State) => void) {
  const done = writes.then(async () => {
    const state = await read()
    fn(state)
    await AsyncStorage.setItem(
      storageKey,
      JSON.stringify({ ...state, wishes: state.wishes.filter((w) => w.owner === localOwner) }),
    )
  })
  writes = done.catch(() => undefined)
  return done
}
function visible(state: State, w: Wish, user: string | null, link = false) {
  return (
    w.owner === user ||
    (w.expiresAt > new Date().toISOString() &&
      !(user && state.blocks.includes(w.owner)) &&
      (w.visibility === 'public' || (link && w.visibility === 'unlisted')))
  )
}
function entry(id: string, reason: PointReason, delta: number, balance: number): PointEntry {
  return { id, reason, delta, balance, created_at: new Date().toISOString() }
}
function ledger(s: State) {
  return (s.ledger ??= balance(s) ? [entry('opening', 'opening', balance(s), balance(s))] : [])
}
function changePoints(s: State, id: string, reason: PointReason, amount: number) {
  const history = ledger(s)
  if (history.some((e) => e.id === id)) return
  s.points = balance(s) + amount
  history.unshift(entry(id, reason, amount, s.points))
}
export async function migrateLocalWallet() {
  await write((s) => {
    if (!s.guestLedger?.length) return
    const log = ledger(s)
    for (const e of [...(s.guestLedger ?? [])].reverse()) {
      if (log.some((row) => row.id === e.id)) continue
      s.points = balance(s) + e.delta
      log.unshift({ ...e, balance: s.points })
    }
    s.guestLedger = []
  })
}
const balance = (s: State) => s.points ?? wishCreationCost
function view(state: State, w: Wish, user: string | null): Wish {
  const liked = !!user && state.likes.includes(w.id)
  const locked = w.owner !== user && !(user && state.unlocked?.includes(w.id))
  return {
    ...w,
    locked,
    liked,
    luck: w.luck + Number(liked),
    notes: w.owner === user ? w.notes : [],
    ...(locked ? { title: '', memo: '', category: 'peace' as const } : {}),
  }
}
const prayerDay = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(Date.now())
export const repository: Repository = {
  async startPrayer(wish) {
    const user = localOwner
    let result = 'unavailable'
    await write((s) => {
      const selected = s.wishes.find(
        (w) => w.id === wish && w.owner === user && Date.parse(w.expiresAt) > Date.now(),
      )
      if (!selected) return
      if ((selected.stage ?? 0) >= maxWishStage) {
        result = 'max'
        return
      }
      const attempts = (s.prayers ??= [])
      if (attempts.filter((p) => p.day === prayerDay()).length >= 3) {
        result = 'limit'
        return
      }
      for (const attempt of attempts) if (!attempt.day) attempt.cancelled = true
      const id = randomUUID(),
        seconds = nextRitualSeconds(selected.stage)
      attempts.push({ id, wish, started: Date.now(), seconds })
      result = id + ':' + seconds
    })
    return result
  },
  async finishPrayer(id) {
    let result = 'unavailable'
    await write((s) => {
      const attempt = s.prayers?.find((p) => p.id === id)
      if (!attempt || attempt.cancelled) return
      if (attempt.day) {
        result = 'completed'
        return
      }
      const selected = s.wishes.find(
        (w) => w.id === attempt.wish && w.owner === localOwner && Date.parse(w.expiresAt) > Date.now(),
      )
      if (!selected) return
      const seconds = attempt.seconds ?? 8
      if ((selected.stage ?? 0) >= maxWishStage || nextRitualSeconds(selected.stage) !== seconds) return
      const elapsed = Date.now() - attempt.started
      if (elapsed < seconds * 1000) {
        result = 'early'
        return
      }
      if (elapsed > (seconds + 45) * 1000) return
      const day = prayerDay()
      if (s.prayers!.filter((p) => p.day === day).length >= 3) {
        result = 'limit'
        return
      }
      attempt.day = day
      selected.stage = (selected.stage ?? 0) + 1
      if (selected.stage === maxWishStage) selected.achievedAt = new Date().toISOString()
      changePoints(s, attempt.id, 'prayer', 1)
      result = 'completed'
    })
    return result
  },
  async cancelPrayer(id) {
    await write((s) => {
      const p = s.prayers?.find((p) => p.id === id)
      if (p && !p.day) p.cancelled = true
    })
  },
  async points() {
    const s = await read()
    return balance(s)
  },
  async history(offset) {
    const s = await read()
    return ledger(s).slice(offset, offset + 30)
  },
  async rewardGame({ id, game, score }) {
    if (!Number.isSafeInteger(score) || score < 1) throw Error('Invalid score')
    await write((s) => changePoints(s, id, game, score))
  },
  async open(id) {
    const user = localOwner
    let result: OpenResult = 'unavailable'
    await write((s) => {
      const wish = s.wishes.find((w) => w.id === id && visible(s, w, user, true))
      if (!wish) return
      if (wish.owner === user || s.unlocked?.includes(id)) {
        result = 'opened'
        return
      }
      if (balance(s) < 1) {
        result = 'insufficient'
        return
      }
      changePoints(s, 'read:' + id, 'read', -1)
      ;(s.unlocked ??= []).push(id)
      result = 'opened'
    })
    return result
  },
  async counts() {
    const state = await read()
    const user = localOwner
    const counts: Counts = {}
    const now = new Date().toISOString()
    for (const wish of state.wishes) {
      if (wish.visibility !== 'public' || wish.expiresAt <= now || !visible(state, wish, user)) continue
      const city = (counts[wish.code] ??= { total: 0, completed: 0 })
      city.total++
      if (wish.stage === maxWishStage) city.completed++
    }
    return counts
  },
  async list(code, offset, own = code === null) {
    const s = await read()
    const u = localOwner
    return s.wishes
      .filter((w) =>
        !own && code
          ? w.code === code &&
            w.visibility === 'public' &&
            w.expiresAt > new Date().toISOString() &&
            visible(s, w, u)
          : w.owner === u && (!code || w.code === code),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(offset, offset + 30)
      .map((w) => view(s, w, u))
  },
  async get(id) {
    const s = await read()
    const u = localOwner
    const w = s.wishes.find((w) => w.id === id && visible(s, w, u, true))
    return w ? view(s, w, u) : null
  },
  async save(draft, id, editing) {
    const user = localOwner
    if (
      (draft.placement && !canPlaceWish(draft.code, draft.placement)) ||
      !draft.title.trim() ||
      draft.title.length > 40 ||
      draft.memo.length > 300 ||
      blockedText(draft.title + ' ' + draft.memo)
    )
      throw Error('Invalid wish')
    await write((s) => {
      const existing = s.wishes.find((w) => w.id === id && w.owner === user)
      if (editing) {
        if (!existing || existing.expiresAt <= new Date().toISOString()) throw Error('Unavailable')
        if (
          existing.code !== draft.code &&
          s.wishes.filter((w) => w.owner === user && w.code === draft.code).length >= 3
        )
          throw Error('city_wish_limit')
        const { code, placement, balloonColor, title, memo, category } = draft
        Object.assign(existing, { code, placement, balloonColor, title, memo, category })
        return
      }
      if (existing) return
      if (s.wishes.filter((w) => w.owner === user && w.code === draft.code).length >= 3)
        throw Error('city_wish_limit')
      const date = new Date()
      if (balance(s) < wishCreationCost) throw Error(wishPointsRequired)
      changePoints(s, 'create:' + id, 'create', -wishCreationCost)
      s.wishes.unshift({
        ...draft,
        visibility: 'private',
        id,
        owner: user,
        createdAt: date.toISOString(),
        expiresAt: expiry(date),
        achievedAt: null,
        notes: [],
        luck: 0,
        liked: false,
      })
    })
  },
  async remove(id) {
    const u = localOwner
    await write((s) => {
      if (s.wishes.some((w) => w.id === id && w.owner === u)) {
        s.wishes = s.wishes.filter((w) => w.id !== id)
        s.likes = s.likes.filter((l) => l !== id)
      }
    })
  },
  async note(id, body) {
    const u = localOwner
    await write((s) => {
      const w = s.wishes.find((w) => w.id === id && w.owner === u && w.expiresAt > new Date().toISOString())
      if (!w || !body.trim() || body.length > 300) throw Error('Unavailable')
      w.notes.push({ id: randomUUID(), body, createdAt: new Date().toISOString() })
    })
  },
  async removeSupport(id) {
    await write((s) => {
      s.likes = s.likes.filter((value) => value !== id)
    })
  },
  async startSupport(id) {
    let result = 'unavailable'
    await write((s) => {
      const wish = s.wishes.find(
        (w) => w.id === id && w.owner !== localOwner && visible(s, w, localOwner, true),
      )
      if (!s.unlocked?.includes(id) || !wish) return
      if (s.likes.includes(id)) {
        result = 'already'
        return
      }
      const attempts = (s.supportRituals ??= [])
      for (const attempt of attempts) if (!attempt.completed) attempt.cancelled = true
      const attemptId = randomUUID(),
        seconds = nextRitualSeconds(wish.stage)
      result = attemptId + ':' + seconds
      attempts.push({ id: attemptId, wish: id, started: Date.now(), seconds })
    })
    return result
  },
  async finishSupport(id) {
    let result = 'unavailable'
    await write((s) => {
      const attempt = s.supportRituals?.find((a) => a.id === id)
      if (!attempt || attempt.cancelled) return
      if (attempt.completed) {
        result = 'completed'
        return
      }
      if (
        !s.unlocked?.includes(attempt.wish) ||
        !s.wishes.some(
          (w) => w.id === attempt.wish && w.owner !== localOwner && visible(s, w, localOwner, true),
        )
      )
        return
      const elapsed = Date.now() - attempt.started
      const seconds = attempt.seconds ?? 8
      if (elapsed < seconds * 1000) {
        result = 'early'
        return
      }
      if (elapsed > (seconds + 45) * 1000) return
      attempt.completed = true
      if (!s.likes.includes(attempt.wish)) s.likes.push(attempt.wish)
      result = 'completed'
    })
    return result
  },
  async cancelSupport(id) {
    await write((s) => {
      const attempt = s.supportRituals?.find((a) => a.id === id)
      if (attempt && !attempt.completed) attempt.cancelled = true
    })
  },
  async block(owner) {
    if (owner === localOwner) throw Error('Unavailable')
    await write((s) => {
      if (!s.blocks.includes(owner)) s.blocks.push(owner)
    })
  },
  async report(id, isCheer, reason) {
    await write((s) => {
      if (!s.reports.some((r) => r.id === id && r.isCheer === isCheer))
        s.reports.push({ id, isCheer, reason })
    })
  },
  async clearLocalData() {
    const reset = writes.then(() => AsyncStorage.multiRemove([storageKey, demoSessionKey]))
    writes = reset.catch(() => undefined)
    await reset
  },
}
export async function summary(): Promise<{ codes: Code[]; total: number; fulfilled: number; luck: number }> {
  const s = await read()
  const u = localOwner
  const wishes = s.wishes.filter((w) => w.owner === u)
  return {
    codes: [...new Set(wishes.map((w) => w.code))],
    total: wishes.length,
    fulfilled: wishes.filter((w) => w.achievedAt).length,
    luck: wishes.reduce((n, w) => n + w.luck, 0),
  }
}

export async function demoBlockedPlayers() {
  const stored = await AsyncStorage.getItem(storageKey)
  return stored ? (JSON.parse(stored) as State).blocks : []
}
