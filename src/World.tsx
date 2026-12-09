import { WishWelcome } from './WishWelcome'
import { AvatarArt, AvatarMaker } from './AvatarMaker'
import { randomUUID } from 'expo-crypto'
import { HeartButton, WishToasts, heartPhrase, type Moment } from './WorldMoments'
import { format, t, translateLabel, useLanguage } from './strings'
import { useAudioPlayer } from 'expo-audio'
import { GameCredits } from './GameCredits'
import { randomTeaThought } from './teaTime'
import { useCommunity, useMapProps, useOpenCities } from './community'
import { CommunityPanel } from './CommunityPanel'
import React, { useState } from 'react'
import { AppState, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useIsFocused } from 'expo-router'
import { useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { WishFireworks } from './WishFireworks'
import { PointWallet } from './PointWallet'
import { MathSchool } from './MathSchool'
import Animated, {
  useAnimatedStyle,
  withTiming,
  ReduceMotion,
  interpolateColor,
  useSharedValue,
} from 'react-native-reanimated'
import Svg, { Circle, Ellipse, Path } from 'react-native-svg'
import * as Haptic from 'expo-haptics'
import { cityName, landmarkName } from './cities'
import { reasons, type Wish, type Code } from './data'
import { useCounts, useWishes } from './hooks'
import { repository, localOwner } from './repository'
import { usePrefs } from './session'
import { Button, Field, Page, s } from './ui'
import { theme } from './theme'
import {
  wishBoxPosition,
  zoomLevels,
  maxWishStage,
  defaultWishPoint,
  decodeWishPoint,
  wishApproach,
  nextRitualSeconds,
  distance,
  paperTones,
  cityActivities,
  parkActionDuration,
  fromWorld,
  toWorldZ,
  toWorldX,
  type ParkActivity,
  supportLevel,
  type Avatar,
  type Point,
  type Room,
  type Walker,
} from './worldModel'
import { MusicSettings } from './MusicSettings'
import { useWorldMusic } from './useWorldMusic'
import { ParkMinigame } from './ParkMinigame'
import { useActionSound } from './useActionSound'
import { usePrayer } from './usePrayer'
import { demoPresenceEnabled, demoSpawn } from './demoPresence'
import { useNeighbors } from './worldPresence'
import { WorldCanvas } from './WorldCanvas'
import { WorldInput } from './WorldInput'
import { useWorldMovement } from './useWorldMovement'
import {
  makeCamera,
  pickGround,
  poseRitualPortrait,
  poseParkPortrait,
  project,
  type SceneActor,
  type ScenePaper,
} from './world3d'

export function Paper({
  count,
  stage = 0,
  children,
}: {
  count: number
  stage?: number
  children?: React.ReactNode
}) {
  const level = useSharedValue(supportLevel(count, stage))
  const wanted = supportLevel(count, stage)
  const animated = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(level.value, [0, 1, 2, 3, 4], paperTones),
  }))
  React.useEffect(() => {
    level.value = withTiming(wanted, { duration: 480, reduceMotion: ReduceMotion.System })
  }, [level, wanted])
  return (
    <Animated.View
      style={[
        { borderRadius: 12, borderColor: '#AC79654D', borderWidth: 1, padding: 6, alignItems: 'center' },
        animated,
      ]}
    >
      {children}
    </Animated.View>
  )
}
const worldStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg, overflow: 'hidden' },
  info: {
    backgroundColor: '#FBF8F0F5',
    borderWidth: 1,
    borderColor: theme.line,
    borderRadius: 22,
    paddingHorizontal: 13,
    paddingVertical: 9,
    minHeight: 42,
    justifyContent: 'center',
  },
  foot: { position: 'absolute', left: 16, right: 16, bottom: 13, gap: 9, alignItems: 'center' },
})
const artOffsets = [
  { x: 0.28, y: 0.49 },
  { x: 0.72, y: 0.49 },
  { x: 0.18, y: 0.62 },
  { x: 0.82, y: 0.62 },
  { x: 0.33, y: 0.7 },
  { x: 0.67, y: 0.7 },
  { x: 0.16, y: 0.8 },
  { x: 0.83, y: 0.8 },
]
const fictional: Avatar[] = [
  { name: '유자토끼', animal: 'rabbit', accessory: 'ribbon' },
  { name: '모찌고양이', animal: 'cat', accessory: 'none' },
]
function legacyPublicPoint(id: string): Point {
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return artOffsets[hash % artOffsets.length]!
}
const studyCheers = [
  'study0',
  'study1',
  'study2',
  'study3',
  'study4',
  'study5',
  'study6',
  'study7',
  'study8',
  'study9',
] as const

export function WorldEntry({
  room,
  target,
  placed,
  support,
  loc,
}: {
  room: Room
  target?: string
  placed?: boolean
  support?: string
  loc?: string
}) {
  useLanguage()
  const avatar = usePrefs((p) => p.avatar)
  return avatar ? (
    <World
      key={room + ':' + (target ?? '') + String(placed) + (support ?? '')}
      room={room}
      avatar={avatar}
      target={target}
      placed={placed}
      support={support}
      loc={loc}
    />
  ) : (
    <WishWelcome onSave={(avatar) => usePrefs.setState({ avatar })} />
  )
}
function World({
  room,
  avatar,
  target,
  placed,
  support,
  loc,
}: {
  room: Room
  avatar: Avatar
  target?: string
  placed?: boolean
  support?: string
  loc?: string
}) {
  const user = localOwner
  const active = useIsFocused()
  const code: Code = room
  const mapEdits = useMapProps(room).data
  const altar = wishBoxPosition(mapEdits)
  const altarSpot = { x: altar.x, y: altar.y + (altar.y > 0.865 ? -0.075 : 0.075) }
  const [size, setSize] = useState({ width: 1, height: 1 })
  const [sheet, setSheet] = useState<
    'cities' | 'menu' | 'credits' | 'avatar' | 'peer' | 'reportPeer' | 'companions' | 'wallet' | null
  >(null)
  const cache = useQueryClient()
  const [meetTarget, setMeetTarget] = useState<string | null>(null)
  const [inviteStatus, setInviteStatus] = useState<'saved' | 'error' | null>(null)
  const [peerTarget, setPeerTarget] = useState<Walker | null>(null)
  const [peerError, setPeerError] = useState(false)
  const [peerBusy, setPeerBusy] = useState(false)
  const codes = useOpenCities()
  const preparing = useCommunity().data?.preparing ?? []
  const cityCounts = useCounts(sheet === 'cities')
  const [page, setPage] = useState(0)
  const [citySearch, setCitySearch] = useState('')
  const [guideOwn, setGuideOwn] = useState(!!target)
  const [focusedOwn, setFocusedOwn] = useState<string | null>(null)
  const ritualSound = usePrefs((p) => p.ritualSound)
  const prayer = usePrayer(user, ritualSound)
  const [parkAction, setParkAction] = useState<{
    spot: ParkActivity
    started: number
    points?: number
  } | null>(null)
  const [teaThought, setTeaThought] = useState('')
  const [parkElapsed, setParkElapsed] = useState(0)
  const { play: playActionSound, stop: stopActionSound } = useActionSound()
  const [minigame, setMinigame] = useState<(ParkActivity & { kind: 'maple' | 'fish' | 'exercise' }) | null>(
    null,
  )
  const [school, setSchool] = useState(false)
  const parkRunning = !!parkAction
  React.useEffect(() => {
    if (!parkAction) return
    if (!active || sheet) {
      setParkAction(null)
      return
    }
    const timer = setInterval(() => {
      const elapsed = Date.now() - parkAction.started
      if (elapsed >= parkActionDuration) setParkAction(null)
      else setParkElapsed(elapsed)
    }, 32)
    const lifecycle = AppState.addEventListener('change', (state) => {
      if (state !== 'active') setParkAction(null)
    })
    return () => {
      stopActionSound()
      clearInterval(timer)
      lifecycle.remove()
    }
  }, [active, parkAction, sheet, stopActionSound])
  const stopActions = () => {
    prayer.stop()
    setParkAction(null)
  }
  const worldMusic = usePrefs((p) => p.worldMusic)
  const creditsPlayer = useAudioPlayer(require('../assets/audio/a-bright-new-day.mp3'))
  useWorldMusic(worldMusic, active && sheet !== 'credits', !!prayer.status)
  React.useEffect(() => {
    if (sheet !== 'credits' || !active || !worldMusic) creditsPlayer.pause()
    if (sheet !== 'credits' || !active || !worldMusic) return
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') creditsPlayer.pause()
      else creditsPlayer.play()
    })
    return () => {
      subscription.remove()
      creditsPlayer.pause()
    }
  }, [sheet, active, worldMusic, creditsPlayer])
  const zoom = usePrefs((p) => p.worldZoom)
  const zoomScale = useSharedValue([0.47, 0.72, 1][zoom]!)
  React.useEffect(() => {
    zoomScale.value = withTiming([0.47, 0.72, 1][zoom]!, { duration: 200, reduceMotion: ReduceMotion.System })
  }, [zoom, zoomScale])
  const zoomFace = useAnimatedStyle(() => ({ transform: [{ scale: zoomScale.value }] }))
  const [justPlaced, setJustPlaced] = useState(!!placed)
  const seedPoint = decodeWishPoint(room, loc, mapEdits)
  const preferredPoint = support
    ? (seedPoint ?? legacyPublicPoint(support))
    : placed
      ? (seedPoint ?? defaultWishPoint)
      : undefined
  const { position, move, steer, steering } = useWorldMovement(
    stopActions,
    !!sheet || !!minigame || school,
    room,
    preferredPoint
      ? wishApproach(room, preferredPoint, mapEdits)
      : demoPresenceEnabled
        ? demoSpawn()
        : undefined,
    mapEdits,
  )
  const parkActivities = cityActivities(room, mapEdits).map((spot) => ({
    ...spot,
    name: translateLabel(spot.name),
  }))
  const schools = (mapEdits?.items ?? [])
    .filter((item) => item.kind === 'school')
    .map((item) => {
      const angle = (item.rotation * Math.PI) / 180,
        step = 1.8 * item.scale
      const approach = fromWorld(
        toWorldX(item) + Math.sin(angle) * step,
        toWorldZ(item) + Math.cos(angle) * step,
      )
      return {
        item,
        approach: {
          x: Math.max(0.035, Math.min(0.965, approach.x)),
          y: Math.max(0.23, Math.min(0.94, approach.y)),
        },
      }
    })
  const nearbySchool =
    !steering &&
    schools.find(
      ({ approach }) =>
        Math.hypot(toWorldX(position) - toWorldX(approach), toWorldZ(position) - toWorldZ(approach)) < 2,
    )
  const nearbyActivity = !steering
    ? parkActivities.find(
        ({ approach }) =>
          Math.hypot(toWorldX(position) - toWorldX(approach), toWorldZ(position) - toWorldZ(approach)) < 1.35,
      )
    : undefined
  const arrived = distance(position, altarSpot) < 0.047 && !steering
  const camera = React.useMemo(() => makeCamera(size.width, size.height), [size.width, size.height])
  React.useEffect(() => {
    if (!placed) return
    const timer = setTimeout(() => setJustPlaced(false), 3600)
    return () => clearTimeout(timer)
  }, [placed])
  const own = useQuery({
    queryKey: ['room-own', user, room],
    queryFn: () => repository.list(code, 0, true),
    enabled: !!user,
  })
  const supportEntry = useQuery({
    queryKey: ['wish', user, support],
    queryFn: () => repository.get(support!),
    enabled: !!user && !!support,
  })
  const otherWish =
    supportEntry.data?.owner !== user &&
    supportEntry.data?.code === code &&
    (supportEntry.data.stage ?? 0) < maxWishStage &&
    !supportEntry.data.locked
      ? supportEntry.data
      : null

  const available = (own.data ?? []).filter(
    (w) => (w.stage ?? 0) < maxWishStage && Date.parse(w.expiresAt) > Date.now(),
  )
  const selectedWish = useQuery({
    queryKey: ['wish', user, target],
    queryFn: () => repository.get(target!),
    enabled: !!user && !!target,
  }).data
  const targeted =
    selectedWish?.owner === user &&
    selectedWish?.code === code &&
    (selectedWish.stage ?? 0) < maxWishStage &&
    Date.parse(selectedWish.expiresAt) > Date.now()
      ? selectedWish
      : null
  const ownWishes =
    targeted && !available.some((w) => w.id === targeted.id) ? [targeted, ...available] : available
  const ownWish = ownWishes.find((w) => w.id === focusedOwn) ?? targeted ?? available[0]
  const ownPoint = ownWish?.placement ?? (placed ? seedPoint : undefined) ?? defaultWishPoint
  const supportPoint =
    otherWish?.placement ?? (support ? (seedPoint ?? legacyPublicPoint(support)) : defaultWishPoint)
  const prayerSpot = wishApproach(room, ownPoint, mapEdits)
  const supportSpot = wishApproach(room, supportPoint, mapEdits)
  const nearSupport = !!otherWish && distance(position, supportSpot) < 0.05 && !steering
  const parkFocus =
    parkAction?.spot.kind === 'sit'
      ? fromWorld(toWorldX(parkAction.spot.point), toWorldZ(parkAction.spot.approach) + 3)
      : parkAction?.spot.point
  const ritualFocus = parkFocus ?? (prayer.status?.kind === 'support' ? supportPoint : ownPoint)
  if (parkAction) poseParkPortrait(camera, position, parkAction.spot.kind, 1, zoom)
  else poseRitualPortrait(camera, position, ritualFocus, prayer.status ? 1 : 0, zoom)
  const [demoMotion, setDemoMotion] = useState(false)
  React.useEffect(() => {
    if (demoPresenceEnabled) return
    const timer = setInterval(() => setDemoMotion((m) => !m), 4300)
    return () => clearInterval(timer)
  }, [])
  const goal = otherWish && !otherWish.liked ? supportPoint : guideOwn && ownWish ? ownPoint : altar
  const nearOwn = !!ownWish && distance(position, prayerSpot) < 0.049 && !steering
  const [moment, setMoment] = useState<Moment>()
  const [toasts, setToasts] = useState<{ id: string; name: string }[]>([])
  const [hearts, setHearts] = useState<Record<string, { phrase: number; until: number }>>({})
  const seenMoments = React.useRef(new Set<string>())
  const { peers, removal, rejoin } = useNeighbors(room, avatar, position, moment)
  const receiveMoment = React.useCallback((event: Moment, player: string, name: string) => {
    if (
      !event ||
      typeof event.id !== 'string' ||
      event.id.length !== 36 ||
      !/^[\p{L}\p{N}]{1,6}$/u.test(name)
    )
      return
    if (seenMoments.current.has(event.id)) return
    if (
      event.kind !== 'wish' &&
      (event.kind !== 'heart' || !Number.isInteger(event.phrase) || event.phrase < 0 || event.phrase >= 100)
    )
      return
    seenMoments.current.add(event.id)
    if (seenMoments.current.size > 512) seenMoments.current.delete(seenMoments.current.values().next().value!)
    if (event.kind === 'wish') setToasts((queue) => [...queue.slice(-99), { id: event.id, name }])
    else {
      const until = Date.now() + 2800
      setHearts((previous) => ({ ...previous, [player]: { phrase: event.phrase, until } }))
      setTimeout(
        () =>
          setHearts((previous) => {
            if (previous[player]?.until !== until) return previous
            const next = { ...previous }
            delete next[player]
            return next
          }),
        2800,
      )
    }
  }, [])
  React.useEffect(() => {
    for (const peer of peers) if (peer.moment) receiveMoment(peer.moment, peer.player, peer.name)
  }, [peers, receiveMoment])
  const publishMoment = React.useCallback(
    (event: Moment) => {
      setMoment(event)
      receiveMoment(event, 'local', avatar.name)
    },
    [avatar.name, receiveMoment],
  )
  React.useEffect(() => {
    if (!moment) return
    const timer = setTimeout(() => setMoment(undefined), 3000)
    return () => clearTimeout(timer)
  }, [moment])
  const announced = React.useRef<number | undefined>(undefined)
  React.useEffect(() => {
    if (!prayer.release || announced.current === prayer.release.started) return
    announced.current = prayer.release.started
    publishMoment({ id: randomUUID(), kind: 'wish', phrase: 0 })
  }, [prayer.release, publishMoment])
  const removeToast = React.useCallback(
    (id: string) => setToasts((queue) => queue.filter((item) => item.id !== id)),
    [],
  )
  const hasPresence = demoPresenceEnabled
  const approachPeer = (peer: Walker) => {
    const separation = distance(position, peer)
    if (separation < 0.035) return
    const ratio = 1 - 0.03 / separation
    move({ x: position.x + (peer.x - position.x) * ratio, y: position.y + (peer.y - position.y) * ratio })
  }
  React.useEffect(() => {
    if (sheet || !meetTarget) return
    setMeetTarget(null)
    const friend = peers.find((peer) => peer.player === meetTarget)
    if (friend) approachPeer(friend)
  }, [sheet, meetTarget, peers, position, move])
  function selectCompanions() {
    stopActions()
    setInviteStatus(null)
    setSheet('companions')
  }
  async function copyRoomLink() {
    try {
      const url = new URL(`/landmark/${room}`, window.location.origin)
      url.searchParams.set('v', 'together')
      await navigator.clipboard.writeText(url.href)
      setInviteStatus('saved')
    } catch {
      setInviteStatus('error')
    }
  }

  const feed = useWishes(code)
  const visibleWishes = (feed.data?.pages.flat() ?? []).filter(
    (w) => w.id !== ownWish?.id && w.id !== otherWish?.id,
  )
  const wishes = visibleWishes.slice(page * 8, page * 8 + 8)
  const balance = useQuery({
    queryKey: ['points', user],
    queryFn: () => repository.points(),
  })
  const write = () => {
    if (Platform.OS !== 'web') void Haptic.selectionAsync().catch(() => undefined)
    router.push({ pathname: '/create', params: { code, ritual: 'yes' } })
  }
  const arrow = (point: Point) => {
    const angle = Math.atan2(point.y - position.y, point.x - position.x)
    return ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'][(Math.round(angle / (Math.PI / 4)) + 8) % 8]
  }
  const journey = () => {
    if (arrived) write()
    else {
      move(altarSpot)
    }
  }
  const go = (next: Room) => {
    stopActions()
    setSheet(null)
    if (next === room) return
    router.push({ pathname: '/landmark/[code]', params: { code: next } })
  }
  async function peerAction(action: (peer: Walker) => Promise<void>) {
    if (!peerTarget || peerBusy) return
    setPeerBusy(true)
    setPeerError(false)
    try {
      await action(peerTarget)
      setSheet(null)
    } catch {
      setPeerError(true)
    } finally {
      setPeerBusy(false)
    }
  }
  const markers: ScenePaper[] = wishes.map((wish) => ({
    id: wish.id,
    point: wish.placement ?? legacyPublicPoint(wish.id),
    count: wish.luck,
    stage: wish.stage,
    balloonColor: wish.balloonColor,
  }))
  if (otherWish)
    markers.push({
      id: otherWish.id,
      point: supportPoint,
      count: otherWish.luck,
      stage: otherWish.stage,
      balloonColor: otherWish.balloonColor,
    })
  const releasingWish = (own.data ?? []).find((wish) => wish.id === prayer.release?.wish)
  const markerWishes =
    releasingWish && !ownWishes.some((wish) => wish.id === releasingWish.id)
      ? [...ownWishes, releasingWish]
      : ownWishes
  for (const wish of markerWishes) {
    if (!wish.placement && wish.id !== ownWish?.id && wish.id !== prayer.release?.wish) continue
    const point =
      wish.placement ?? (wish.id === prayer.release?.wish ? (seedPoint ?? defaultWishPoint) : ownPoint)
    markers.push({
      id: wish.id,
      point,
      count: wish.luck,
      stage: wish.stage,
      balloonColor: wish.balloonColor,
      own: true,
    })
  }
  const papers = [...new Map(markers.map((marker) => [marker.id, marker])).values()].filter(
    (paper) => (paper.stage ?? 0) < maxWishStage || paper.id === prayer.release?.wish,
  )
  const actors: SceneActor[] = [
    { id: 'local', look: avatar, point: position },
    ...peers.map((peer) => ({ id: peer.player, look: peer, point: peer, remote: true })),
  ]
  if (!demoPresenceEnabled)
    fictional.forEach((look, index) =>
      actors.push({
        id: 'demo:' + index,
        look,
        point:
          index === 0
            ? demoMotion
              ? { x: 0.35, y: 0.65 }
              : { x: 0.23, y: 0.73 }
            : demoMotion
              ? { x: 0.67, y: 0.57 }
              : { x: 0.76, y: 0.64 },
      }),
    )
  function at(point: Point, height: number, width: number) {
    const pin = project(camera, point, height)
    return {
      position: 'absolute' as const,
      left: pin.x * size.width - width / 2,
      top: pin.y * size.height - 20,
      width,
      display: pin.visible ? ('flex' as const) : ('none' as const),
    }
  }
  if (removal)
    return (
      <Page>
        <Text style={s.title}>{removal === 'world_banned' ? t('banned') : t('kicked')}</Text>
        {removal === 'world_kicked' && (
          <>
            <Text style={s.body}>{t('rejoinHint')}</Text>
            <Button label={t('rejoin')} onPress={rejoin} />
          </>
        )}
      </Page>
    )
  return (
    <View style={worldStyles.root} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      <WorldCanvas
        frame={{
          ...size,
          active,
          room,
          mapEdits,
          release: prayer.release,
          actors,
          papers,
          altar,
          goal,
          arrived: otherWish && !otherWish.liked ? nearSupport : guideOwn ? !ownWish || nearOwn : arrived,
          praying: !!prayer.status,
          parkAction: parkAction
            ? {
                kind: parkAction.spot.kind,
                progress: parkElapsed / parkActionDuration,
                point: parkAction.spot.point,
              }
            : undefined,
          ritualProgress: prayer.status ? 1 - prayer.status.remaining / prayer.status.duration : 0,
          zoom,
          position,
          focus: ritualFocus,
        }}
      />
      <WorldInput
        label={t('moveCharacter')}
        disabled={!!sheet || !!minigame || school}
        onDirection={steer}
        onTap={(point) => {
          const groundPoint = pickGround(camera, point)
          if (groundPoint) move(groundPoint)
        }}
      />
      <Pressable
        testID="zoom-avatar"
        accessibilityRole="button"
        accessibilityLabel={t('worldZoom')}
        accessibilityValue={{ min: 0, max: 2, now: zoom }}
        onPress={() => usePrefs.setState({ worldZoom: zoomLevels[(zoom + 1) % zoomLevels.length]! })}
        style={({ pressed }) => [
          s.center,
          {
            position: 'absolute',
            right: 16,
            bottom: prayer.status ? 141 : 100,
            zIndex: 5,
            width: 66,
            height: 66,
            borderRadius: 34,
            borderWidth: 1,
            borderColor: '#C4AE96',
            backgroundColor: '#FCF7EBED',
            opacity: pressed ? 0.72 : 1,
          },
        ]}
      >
        <Animated.View style={zoomFace}>
          <AvatarArt avatar={avatar} size={55} />
        </Animated.View>
      </Pressable>
      <HeartButton
        key={room}
        bottom={prayer.status ? 216 : 175}
        onHeart={() =>
          publishMoment({ id: randomUUID(), kind: 'heart', phrase: Math.floor(Math.random() * 100) })
        }
      />
      <WishToasts items={toasts} remove={removeToast} />
      {actors.map(
        (actor) =>
          hearts[actor.id] && (
            <View
              key={actor.id}
              pointerEvents="none"
              style={[at(actor.point, 3.15, 152), { zIndex: 7, alignItems: 'center' }]}
            >
              <Text
                testID="world-heart-message"
                style={[
                  worldStyles.info,
                  {
                    fontFamily: theme.rounded,
                    fontSize: 12,
                    lineHeight: 16,
                    paddingVertical: 4,
                    paddingHorizontal: 8,
                    color: '#A34236',
                    textAlign: 'center',
                  },
                ]}
              >
                {heartPhrase(hearts[actor.id]!.phrase)}
              </Text>
            </View>
          ),
      )}
      {!parkRunning &&
        !prayer.status &&
        schools.map(({ item, approach }) => (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={t('school')}
            onPress={() => move(approach)}
            style={[at(item, 2.5, 112), { height: 90 }]}
          />
        ))}
      {!parkRunning &&
        !prayer.status &&
        parkActivities.map((spot, index) => (
          <Pressable
            key={index}
            testID={`park-spot-${spot.kind}-${index}`}
            accessibilityRole="button"
            accessibilityLabel={`${spot.name} · ${t(spot.kind)}`}
            onPress={() => move(spot.approach)}
            style={[
              at(spot.kind === 'fish' ? spot.approach : spot.point, spot.height, spot.kind === 'light' ? 32 : 48),
              { height: spot.kind === 'light' ? 28 : 40 },
              spot.kind === 'sit' && { transform: [{ translateY: 11 }] },
            ]}
          />
        ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('altar')}
        onPress={journey}
        style={[at(altar, 1.35, 83), { padding: 4, alignItems: 'center' }]}
      >
        <Text
          style={[
            s.eyebrow,
            {
              backgroundColor: '#FBF3E1E8',
              borderRadius: 12,
              paddingHorizontal: 7,
              paddingVertical: 3,
              letterSpacing: 0.3,
              fontSize: 10,
            },
          ]}
        >
          {t('altar')}
        </Text>
      </Pressable>
      {!parkRunning &&
        papers
          .filter((paper) => paper.id !== prayer.release?.wish)
          .map((paper) => (
            <Pressable
              key={paper.id}
              testID={`wish-paper-${paper.id}`}
              accessibilityRole="button"
              accessibilityLabel={t(paper.own ? 'ownLocation' : 'wishPaper')}
              onPress={() => {
                if (paper.own) {
                  const approach = wishApproach(room, paper.point, mapEdits)
                  if (distance(position, approach) < 0.05 && !steering) {
                    stopActions()
                    router.push({ pathname: '/wish/[id]', params: { id: paper.id } })
                  } else {
                    setFocusedOwn(paper.id)
                    setGuideOwn(true)
                    move(approach)
                  }
                } else {
                  prayer.stop()
                  router.push({ pathname: '/wish/[id]', params: { id: paper.id } })
                }
              }}
              style={[
                at(paper.point, (paper.stage ?? 0) >= maxWishStage ? 0.25 : 1.5, 40),
                {
                  height: 42,
                  borderRadius: 12,
                  borderWidth: paper.own && !prayer.status ? 1 : 0,
                  borderColor: '#AA785799',
                },
              ]}
            />
          ))}
      {!prayer.status &&
        !parkRunning &&
        actors.map((actor) => {
          const peer = peers.find((peer) => peer.player === actor.id)
          if (peer && size.width > 1) {
            const pin = project(camera, peer, 2.35)
            const x = pin.x * size.width,
              y = pin.y * size.height - 20
            const edge = x < 43 || x > size.width - 43 || y < 100 || y > size.height - 182
            if (edge) {
              const arrow = x < 43 ? '←' : x > size.width - 43 ? '→' : y < 100 ? '↑' : '↓'
              return (
                <Pressable
                  key={actor.id}
                  testID="world-peer-edge"
                  accessibilityRole="button"
                  accessibilityLabel={`${t('walkToFriend')} · ${peer.name}`}
                  onPress={() => approachPeer(peer)}
                  style={[
                    worldStyles.info,
                    {
                      position: 'absolute',
                      zIndex: 3,
                      left: Math.min(size.width - 106, Math.max(8, x - 48)),
                      top: Math.min(size.height - 182, Math.max(100, y)),
                      minHeight: 32,
                      paddingVertical: 5,
                      paddingHorizontal: 8,
                    },
                  ]}
                >
                  <Text style={s.muted}>
                    {arrow} {peer.name}
                  </Text>
                </Pressable>
              )
            }
          }
          return (
            <Pressable
              key={actor.id}
              testID={actor.id === 'local' ? 'world-player' : 'world-peer'}
              pointerEvents={peer ? 'auto' : 'none'}
              accessibilityRole={peer ? 'button' : undefined}
              style={[at(actor.point, 2.35, 86), { alignItems: 'center' }]}
              onPress={
                peer
                  ? () => {
                      stopActions()
                      setPeerTarget(peer)
                      setPeerError(false)
                      setSheet('peer')
                    }
                  : undefined
              }
            >
              <Text
                numberOfLines={1}
                style={[
                  s.muted,
                  {
                    fontSize: actor.id === 'local' ? 11 : 10,
                    backgroundColor: '#FBF5E6D8',
                    borderRadius: 12,
                    paddingHorizontal: 6,
                  },
                ]}
              >
                {actor.look.name}
              </Text>
            </Pressable>
          )
        })}
      <SafeAreaView edges={['top']} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        <View pointerEvents="box-none" style={{ paddingHorizontal: 16, paddingTop: 14, gap: 5 }}>
          <View style={s.split} pointerEvents="box-none">
            <View style={[s.row, { flex: 1, minWidth: 0, gap: 6 }]}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  stopActions()
                  setCitySearch('')
                  setSheet('cities')
                }}
                style={[worldStyles.info, { flexShrink: 1, paddingHorizontal: 9 }]}
              >
                <Text numberOfLines={1} style={s.muted}>{t('chooseCity')} ↗</Text>
              </Pressable>
              {hasPresence && !prayer.status && (
                <Pressable
                  testID="room-companions"
                  accessibilityRole="button"
                  accessibilityLabel={`${t('roomCompanions')} · ${peers.length}`}
                  onPress={selectCompanions}
                  style={[worldStyles.info, { flexShrink: 1, paddingHorizontal: 9 }]}
                >
                  <Text numberOfLines={1} style={s.muted}>
                    {t('roomCompanions')} · {peers.length}
                  </Text>
                </Pressable>
              )}
            </View>
            <View style={[s.row, { gap: 6 }]}>
              <Pressable
                testID="point-wallet"
                accessibilityRole="button"
                accessibilityLabel={t('pointHistory')}
                style={[worldStyles.info, { minHeight: 40, justifyContent: 'center' }]}
                onPress={() => {
                  stopActions()
                  setSheet('wallet')
                }}
              >
                <Text style={s.body}>{balance.data ?? '…'} P</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('menuOpen')}
                accessibilityState={{ expanded: sheet === 'menu' }}
                onPress={() => {
                  stopActions()
                  setSheet('menu')
                }}
                style={({ pressed }) => ({
                  minWidth: 48,
                  minHeight: 48,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: [{ scale: pressed ? 0.94 : 1 }, { rotate: pressed ? '0deg' : '-4deg' }],
                })}
              >
                <Svg width={46} height={48} viewBox="0 0 46 48" aria-hidden>
                  <Ellipse cx="24" cy="43" rx="17" ry="2.4" fill="#745543" opacity={0.16} />
                  <Path
                    d="M10 6Q8 6 8 10v28q0 4 4 4h22q4 0 4-4V11q0-4-4-4Z"
                    fill="#886753"
                    stroke="#634D40"
                    strokeWidth="1.3"
                  />
                  <Path d="M11 35h24v5H12q-4 0-4-2.5T11 35Z" fill="#F4E4C8" />
                  <Path d="M13 38h20" stroke="#C7AE8F" strokeLinecap="round" />
                  <Path d="M24 36v8l3-2 3 2v-8" fill="#B96B54" stroke="#885746" strokeWidth=".8" />
                  <Path
                    d="M12 4h21q3.5 0 3.5 3.5V33q0 3-3.5 3H12q-4 0-4 3V8q0-4 4-4Z"
                    fill="#AF6C57"
                    stroke="#674C3F"
                    strokeWidth="1.4"
                  />
                  <Path d="M13 5v29" stroke="#DBA88E" strokeWidth="1.4" />
                  <Path d="M17 8h13M17 32h13" stroke="#DFAE90" strokeWidth=".85" strokeLinecap="round" />
                  <Path d="M23 12q1 5.5 5 6.5-4 1-5 6.5-1-5.5-5-6.5 4-1 5-6.5Z" fill="#FADE9E" />
                  <Circle cx="28.5" cy="13.5" r="1" fill="#FADE9E" />
                  <Path
                    d="M34 19h4q1.5 0 1.5 1.5V24q0 1.5-1.5 1.5h-4q-3 0-3-3.25T34 19Z"
                    fill="#D8B57B"
                    stroke="#795D42"
                    strokeWidth="1"
                  />
                  <Circle cx="34.5" cy="22.2" r="1" fill="#8D6B44" />
                </Svg>
              </Pressable>
            </View>
          </View>
          <View
            pointerEvents="none"
            style={{ alignItems: 'center' }}
          >
            <Text numberOfLines={2} style={[s.body, { textAlign: 'center', color: '#534C3D', fontSize: 15 }]}>
              {cityName(code)}
            </Text>
          </View>
        </View>
      </SafeAreaView>
      {parkAction &&
        ((parkAction.spot.kind === 'sit' && parkElapsed >= parkActionDuration * 0.64) ||
          parkAction.points !== undefined ||
          (parkAction.spot.kind === 'drink' && !!teaThought)) && (
          <View
            pointerEvents="none"
            style={[at(parkAction.spot.kind === 'sit' ? parkAction.spot.point : position, 2.3, Math.min(236, size.width - 32)), { alignItems: 'center', zIndex: 6 }]}
          >
            <View
              style={[
                worldStyles.info,
                { alignItems: 'center', borderColor: '#DBC1A3', backgroundColor: '#FFF8E7' },
              ]}
            >
              <Text accessibilityLiveRegion="polite" style={[s.body, { textAlign: 'center' }]}>
                {parkAction.spot.kind === 'sit'
                  ? t('benchThought')
                  : parkAction.points === undefined
                    ? teaThought
                    : format('pointPaid', { n: parkAction.points })}
                {parkAction.spot.kind === 'celebrate' && teaThought ? ` · ${teaThought}` : ''}
              </Text>
            </View>
            <View
              style={{
                marginTop: -1,
                width: 0,
                height: 0,
                borderLeftWidth: 6,
                borderRightWidth: 6,
                borderTopWidth: 7,
                borderLeftColor: 'transparent',
                borderRightColor: 'transparent',
                borderTopColor: '#FFF8E7',
              }}
            />
          </View>
        )}
      <SafeAreaView edges={['bottom']} pointerEvents="box-none" style={worldStyles.foot}>
        {justPlaced && !prayer.status && !parkRunning && (
          <Text style={[worldStyles.info, s.muted]}>{t('wishPlaced')}</Text>
        )}
        {parkAction ? (
          <View testID="park-action-progress" style={[worldStyles.info, { width: 180, gap: 8 }]}>
            {parkAction.spot.kind !== 'drink' && (
              <Text style={[s.h2, { textAlign: 'center' }]}>{parkAction.spot.name}</Text>
            )}
            <Text style={[s.muted, { textAlign: 'center' }]}>{t(parkAction.spot.kind)}</Text>
            <View
              accessibilityRole="progressbar"
              accessibilityValue={{
                min: 0,
                max: 100,
                now: Math.round((100 * parkElapsed) / parkActionDuration),
              }}
              style={{ height: 3, backgroundColor: theme.line, borderRadius: 6 }}
            >
              <View
                style={{
                  height: 3,
                  width: `${(100 * parkElapsed) / parkActionDuration}%`,
                  backgroundColor: theme.gold,
                  borderRadius: 6,
                }}
              />
            </View>
          </View>
        ) : prayer.status ? (
          <View style={[worldStyles.info, { width: Math.min(270, size.width - 35), gap: 7 }]}>
            <Text style={[s.body, { textAlign: 'center' }]}>
              {(prayer.status.kind === 'support' ? otherWish?.title : ownWish?.title) || t('praying')}
              {' · '}
              {(prayer.status.remaining / 1000).toFixed(1)} s
            </Text>
            <View
              accessibilityRole="progressbar"
              accessibilityValue={{
                min: 0,
                max: 100,
                now: Math.round(100 * (1 - prayer.status.remaining / prayer.status.duration)),
              }}
              style={{ height: 4, backgroundColor: theme.line, borderRadius: 8 }}
            >
              <View
                style={{
                  height: 4,
                  width: `${100 * (1 - prayer.status.remaining / prayer.status.duration)}%`,
                  backgroundColor: theme.gold,
                  borderRadius: 8,
                }}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => prayer.stop()}
              style={{ alignSelf: 'center', padding: 8 }}
            >
              <Text style={s.muted}>{t('cancel')}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {prayer.notice && (
              <Text
                accessibilityLiveRegion="polite"
                style={[worldStyles.info, s.muted, { textAlign: 'center' }]}
              >
                {t(prayer.notice)}
              </Text>
            )}
            <View style={[s.wrap, { justifyContent: 'center' }]}>
              {nearbySchool && <Button label={t('math')} onPress={() => setSchool(true)} />}
              {nearbyActivity && (
                <Pressable
                  testID={`park-action-${nearbyActivity.kind}`}
                  accessibilityRole="button"
                  style={[worldStyles.info, { backgroundColor: theme.action }]}
                  onPress={() => {
                    if (
                      nearbyActivity.kind === 'maple' ||
                      nearbyActivity.kind === 'fish' ||
                      nearbyActivity.kind === 'exercise'
                    ) {
                      setMinigame({ ...nearbyActivity, kind: nearbyActivity.kind })
                      return
                    }
                    if (nearbyActivity.kind === 'drink') setTeaThought(randomTeaThought)
                    playActionSound(nearbyActivity.kind)
                    setParkElapsed(0)
                    setParkAction({ spot: nearbyActivity, started: Date.now() })
                    if (Platform.OS !== 'web') void Haptic.selectionAsync().catch(() => undefined)
                  }}
                >
                  {nearbyActivity.kind !== 'drink' && (
                    <Text style={[s.muted, { color: theme.white, textAlign: 'center' }]}>
                      {nearbyActivity.name}
                    </Text>
                  )}
                  <Text style={[s.body, { color: theme.white, textAlign: 'center' }]}>
                    {t(nearbyActivity.kind)}
                  </Text>
                </Pressable>
              )}
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setGuideOwn(false)
                  journey()
                }}
                style={[worldStyles.info, arrived && { backgroundColor: theme.action }]}
              >
                <Text style={[s.body, arrived && { color: theme.white }]}>
                  {arrived ? t('write') : `${arrow(altar)}  ${t('guide')}`}
                </Text>
              </Pressable>
              {otherWish && !otherWish.liked && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    nearSupport
                      ? void prayer.start(otherWish.id, 'support', nextRitualSeconds(otherWish.stage))
                      : move(supportSpot)
                  }
                  style={[worldStyles.info, nearSupport && { backgroundColor: theme.action }]}
                >
                  <Text style={[s.body, nearSupport && { color: theme.white }]}>
                    {nearSupport
                      ? `${t('supportWish')} · ${format('seconds', { n: nextRitualSeconds(otherWish.stage) })}`
                      : t('goToSupport')}
                  </Text>
                </Pressable>
              )}
              {otherWish?.liked && (
                <Button
                  secondary
                  label={t('wishDetail')}
                  onPress={() =>
                    router.canGoBack()
                      ? router.back()
                      : router.push({ pathname: '/wish/[id]', params: { id: otherWish.id } })
                  }
                />
              )}
              {ownWish && !otherWish && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setGuideOwn(true)
                    if (nearOwn && ownWish.stage === maxWishStage) {
                      router.push({ pathname: '/wish/[id]', params: { id: ownWish.id } })
                    } else if (nearOwn) {
                      void prayer.start(ownWish.id, 'prayer', nextRitualSeconds(ownWish.stage))
                    } else {
                      move(prayerSpot)
                    }
                  }}
                  style={[worldStyles.info, nearOwn && { backgroundColor: theme.action }]}
                >
                  <Text style={[s.body, nearOwn && { color: theme.white }]}>
                    {nearOwn
                      ? ownWish.stage === maxWishStage
                        ? t('wishDetail')
                        : `${t('pray')} · ${format('seconds', { n: nextRitualSeconds(ownWish.stage) })}`
                      : `${arrow(ownPoint)}  ${t('ownLocation')}`}
                  </Text>
                </Pressable>
              )}
            </View>
          </>
        )}
        {!parkRunning && (visibleWishes.length > 8 || feed.hasNextPage) && (
          <View style={s.row}>
            {page > 0 && (
              <Pressable
                onPress={() => setPage(page - 1)}
                accessibilityRole="button"
                style={worldStyles.info}
              >
                <Text>{t('back')}</Text>
              </Pressable>
            )}
            {(visibleWishes.length > (page + 1) * 8 || feed.hasNextPage) && (
              <Pressable
                accessibilityRole="button"
                style={worldStyles.info}
                onPress={() => {
                  if (visibleWishes.length > (page + 1) * 8) setPage(page + 1)
                  else
                    void feed.fetchNextPage().then((r) => {
                      if ((r.data?.pages.flat().length ?? 0) > (page + 1) * 8) setPage(page + 1)
                    })
                }}
              >
                <Text>{t('next')}</Text>
              </Pressable>
            )}
          </View>
        )}
      </SafeAreaView>
      {active && prayer.release && <WishFireworks key={prayer.release.started} />}
      {active && school && (
        <MathSchool
          room={room}
          name={avatar.name}
          onClose={(points) => {
            setSchool(false)
            setTeaThought((previous) => {
              const choices = studyCheers.map((key) => t(key)).filter((text) => text !== previous)
              return choices[Math.floor(Math.random() * choices.length)]!
            })
            setParkElapsed(0)
            setParkAction({
              spot: {
                kind: 'celebrate',
                name: t('school'),
                builtin: 'school',
                point: position,
                approach: position,
                height: 2,
              },
              points,
              started: Date.now(),
            })
            playActionSound('celebrate')
          }}
        />
      )}
      {active && minigame && (
        <ParkMinigame
          game={minigame.kind}
          room={room}
          name={avatar.name}
          onFinish={(points) => {
            playActionSound(minigame.kind)
            setParkElapsed(0)
            setParkAction({ spot: minigame, started: Date.now(), points })
            setMinigame(null)
          }}
        />
      )}
      {active && sheet && (
        <Modal
          visible
          onRequestClose={() => setSheet(sheet === 'avatar' || sheet === 'credits' ? 'menu' : null)}
          animationType="fade"
          presentationStyle={sheet === 'credits' ? 'fullScreen' : 'pageSheet'}
        >
          {sheet === 'credits' ? (
            <GameCredits onClose={() => setSheet('menu')} />
          ) : sheet === 'avatar' ? (
            <AvatarMaker
              initial={avatar}
              onBack={() => setSheet('menu')}
              onSave={(avatar) => {
                usePrefs.setState({ avatar })
                setSheet('menu')
              }}
            />
          ) : (
            <Page>
              <Button
                secondary
                label={sheet === 'menu' ? t('menuClose') : t('close')}
                onPress={() => setSheet(null)}
              />
              {sheet === 'wallet' ? (
                <PointWallet balance={balance.data} />
              ) : sheet === 'cities' ? (
                <>
                  <Text style={s.title}>{t('chooseCity')}</Text>
                  <Field
                    label={t('findCity')}
                    placeholder={t('citySearch')}
                    value={citySearch}
                    onChangeText={setCitySearch}
                  />
                  {[...codes, ...preparing]
                    .filter(
                      (c) =>
                        cityName(c).includes(citySearch.trim()) ||
                        landmarkName(c).includes(citySearch.trim()),
                    )
                    .map((c) => {
                      const counts = cityCounts.data?.[c]
                      const total = cityCounts.data ? (counts?.total ?? 0) : '—'
                      const completed = cityCounts.data ? (counts?.completed ?? 0) : '—'
                      return (
                        <Pressable
                          key={c}
                          accessibilityRole="button"
                          accessibilityLabel={`${cityName(c)} · ${landmarkName(c)}`}
                          accessibilityHint={`${t('cityPublicWishes')} ${total}, ${t('cityCompletedWishes')} ${completed}`}
                          disabled={preparing.includes(c)}
                          accessibilityState={{ selected: room === c, disabled: preparing.includes(c) }}
                          style={[s.panel, room === c && s.picked, preparing.includes(c) && { opacity: 0.6 }]}
                          onPress={() => go(c)}
                        >
                          <View style={s.split}>
                            <Text style={s.h2}>{cityName(c)}</Text>
                            <Text style={[s.muted, { textAlign: 'right', flexShrink: 1 }]}>
                              {landmarkName(c)}
                            </Text>
                          </View>
                          <Text style={s.muted}>
                            {preparing.includes(c)
                              ? format('cityPreparing', { city: cityName(c) })
                              : t('cityPublicWishes') +
                                ' ' +
                                total +
                                ' · ' +
                                t('cityCompletedWishes') +
                                ' ' +
                                completed}
                          </Text>
                        </Pressable>
                      )
                    })}
                  <CommunityPanel room={room} />
                  {cityCounts.isError && (
                    <Button secondary label={t('error')} onPress={() => void cityCounts.refetch()} />
                  )}
                </>
              ) : sheet === 'companions' ? (
                <>
                  <Text style={s.title}>{t('roomCompanions')}</Text>
                  <Text style={s.muted}>{landmarkName(code)}</Text>
                  {!peers.length && <Text style={s.body}>{t('noRoomCompanions')}</Text>}
                  {peers.map((peer) => (
                    <View key={peer.player} style={s.panel}>
                      <View style={s.row}>
                        <AvatarArt avatar={peer} size={42} />
                        <Text style={s.body}>{peer.name}</Text>
                      </View>
                      <Button
                        secondary
                        label={t('walkToFriend')}
                        onPress={() => {
                          setMeetTarget(peer.player)
                          setSheet(null)
                        }}
                      />
                    </View>
                  ))}
                  {demoPresenceEnabled && (
                    <Button secondary label={t('copyRoomLink')} onPress={() => void copyRoomLink()} />
                  )}
                  {inviteStatus && (
                    <Text style={s.muted} accessibilityLiveRegion="polite">
                      {t(inviteStatus)}
                    </Text>
                  )}
                </>
              ) : sheet === 'peer' || sheet === 'reportPeer' ? (
                <>
                  <Text style={s.title}>{peerTarget?.name}</Text>
                  {sheet === 'peer' ? (
                    <>
                      <Button secondary label={t('report')} onPress={() => setSheet('reportPeer')} />
                      <Button
                        secondary
                        label={t('block')}
                        busy={peerBusy}
                        onPress={() =>
                          void peerAction(async (peer) => {
                            await repository.block(peer.player)
                            cache.setQueriesData<Walker[]>({ queryKey: ['worldNeighbors'] }, (old) =>
                              old?.filter((other) => other.player !== peer.player),
                            )
                            cache.setQueriesData<InfiniteData<Wish[]>>({ queryKey: ['wishes'] }, (old) =>
                              old
                                ? {
                                    ...old,
                                    pages: old.pages.map((page) =>
                                      page.filter((wish) => wish.owner !== peer.player),
                                    ),
                                  }
                                : old,
                            )
                            void cache.invalidateQueries()
                          })
                        }
                      />
                    </>
                  ) : (
                    reasons.map((reason) => (
                      <Button
                        secondary
                        key={reason}
                        label={t(reason)}
                        disabled={peerBusy}
                        onPress={() =>
                          void peerAction((peer) => repository.report(peer.player, false, reason))
                        }
                      />
                    ))
                  )}
                  {peerError && (
                    <Text accessibilityRole="alert" style={s.body}>
                      {t('error')}
                    </Text>
                  )}
                </>
              ) : (
                <>
                  <Text style={s.title}>{avatar.name}</Text>
                  <MusicSettings />
                  <Button
                    secondary
                    label={t('credits')}
                    onPress={() => {
                      if (worldMusic) {
                        creditsPlayer.volume = 0.4
                        void creditsPlayer.seekTo(0).catch(() => undefined)
                        creditsPlayer.play()
                      }
                      setSheet('credits')
                    }}
                  />
                  <Button secondary label={t('avatarTitle')} onPress={() => setSheet('avatar')} />
                  {(
                    [
                      ['passport', '/passport'],
                      ['settings', '/settings'],
                    ] as const
                  ).map(([key, path]) => (
                    <Button
                      key={key}
                      secondary
                      label={t(key)}
                      onPress={() => {
                        router.push(path)
                      }}
                    />
                  ))}
                </>
              )}
            </Page>
          )}
        </Modal>
      )}
    </View>
  )
}
