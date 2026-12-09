import { RewardNotice } from './PointWallet'
import { useGameReward } from './useGameReward'
import { format, t } from './strings'
import { cityName, type Code } from './cities'
import { readRanking, type Ranking } from './community'
import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Modal, Pressable, Text, View } from 'react-native'
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg'
import { useActionSound } from './useActionSound'
import { Button, Page, s } from './ui'

type Game = 'maple' | 'fish' | 'exercise'
type Fishing = 'ready' | 'casting' | 'waiting' | 'bite' | 'caught' | 'missed'
const leafColors = ['#B85C3D', '#873940', '#9C651C']
const leafCount = 30
const roundLength = 12000
const biteWindow = 1500

// Positions match the visible branch tips in the 100 × 300 scene.
const branches = [
  [18, 67],
  [72, 60],
  [38, 88],
  [83, 88],
  [54, 70],
  [13, 90],
  [66, 91],
  [31, 54],
  [86, 63],
  [45, 64],
] as const
const leaves = Array.from({ length: leafCount }, (_, i) => branches[i % branches.length]!)
const leafOutline = 'M17 2l4 9 6-3-1 8 6 2-8 8 2 4-8-1v7h-2v-7l-9 1 2-4-8-8 7-2-1-8 6 3Z'

function AutumnTree() {
  const foliage = [
    [15, 57, 14, 37],
    [27, 38, 16, 38],
    [45, 32, 16, 44],
    [60, 35, 17, 43],
    [76, 43, 18, 41],
    [87, 60, 12, 36],
    [35, 66, 17, 32],
    [59, 66, 20, 32],
  ] as const
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden>
      <Circle cx="81" cy="39" r="8" fill="#FFF1C7" />
      <Path d="M0 223Q20 166 45 225T100 190V300H0Z" fill="#ECD2AA" />
      <Path d="M0 267Q39 238 100 267v33H0Z" fill="#DDB68A" />
      <Ellipse cx="47" cy="271" rx="27" ry="10" fill="#C49A73" />
      <Path
        d="M39 271q8-21 8-72l-2-83Q38 91 20 74l3-14 24 32-3-61h7l4 65 26-45 4 13q-23 30-28 66l1 99q0 26 8 42l-14 4Z"
        fill="#8C5B47"
      />
      <Path
        d="M51 266q4-54 0-110t1-45M48 115Q33 85 18 67m35 50Q65 76 83 64"
        stroke="#BA8463"
        strokeWidth="1.7"
        fill="none"
        strokeLinecap="round"
      />
      {foliage.map(([cx, cy, rx, ry], i) => (
        <Ellipse
          key={cx}
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill={['#B86145', '#CC7846', '#DE9450', '#C77750'][i % 4]}
          opacity={0.94}
        />
      ))}
      <Path
        d="M18 67q18 0 30 35m4-13q7-16 20-29M55 89q15-3 28-1M45 89l-7-1m19-2 9 5"
        fill="none"
        stroke="#905848"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {[12, 21, 58, 71, 88].map((x, i) => (
        <Ellipse key={x} cx={x} cy={278 + (i % 3) * 5} rx="1.7" ry="1.7" fill={leafColors[i % 3]} />
      ))}
    </Svg>
  )
}

function Paw() {
  return (
    <Svg width="86" height="108" viewBox="0 0 86 108" aria-hidden>
      <Path
        d="M24 102 20 61Q5 54 7 41q1-8 9-7Q8 20 18 15q8-4 14 8Q28 7 39 6q12 0 12 17 5-12 14-8 9 5 3 19 11-3 12 6 1 13-15 23l-3 39Z"
        fill="#EABE98"
        stroke="#8D624E"
        strokeWidth="2.6"
      />
      <Ellipse cx="43" cy="46" rx="15" ry="11" fill="#D5867C" />
      <Ellipse cx="22" cy="31" rx="4" ry="5" fill="#D5867C" />
      <Ellipse cx="39" cy="23" rx="4" ry="6" fill="#D5867C" />
      <Ellipse cx="58" cy="29" rx="4" ry="5" fill="#D5867C" />
      <Path d="M25 76q16 9 38 1" stroke="#F8DBB8" strokeWidth="5" fill="none" />
    </Svg>
  )
}

function FishingScene({ fish, progress }: { fish: Fishing; progress: number }) {
  const bobX = fish === 'casting' ? 113 + progress * 118 : 231
  const bobY = fish === 'casting' ? 155 - Math.sin(Math.PI * progress) * 112 : fish === 'bite' ? 164 : 155
  const rodTipX = fish === 'casting' ? 64 + progress * 83 : 147
  const rodTipY = fish === 'casting' ? 47 + progress * 37 : fish === 'caught' ? 60 : 84
  return (
    <Svg width="100%" height="100%" viewBox="0 0 320 240" aria-hidden>
      <Path d="M0 119Q47 92 90 109t94-2 136 3v130H0Z" fill="#7FACAA" />
      <Path d="M0 175q55-34 106-12l31 77H0Z" fill="#C3A47A" />
      <Path d="M0 186h112m-106 13h112m-109 13h116m-109 13h114" stroke="#A18361" strokeWidth="2" />
      <Path
        d="M159 190q20-6 45 0m47 18q17-6 42 0M194 133q21-5 48 0"
        stroke="#D2E4D6"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <Circle cx="264" cy="47" r="24" fill="#F6DDAB" />
      <G stroke="#946955" strokeWidth="2.2">
        <Ellipse cx="57" cy="158" rx="23" ry="29" fill="#D1A582" />
        <Path d="m29 128-7-32 26 17 16-2 21-15-3 32q2 22-27 23-25 0-26-23Z" fill="#E2B68C" />
        <Ellipse cx="60" cy="135" rx="15" ry="9" fill="#FFF0D5" stroke="none" />
      </G>
      <Circle cx="48" cy="127" r="2.7" fill="#4D3C36" />
      <Circle cx="70" cy="126" r="2.7" fill="#4D3C36" />
      <Path
        d={`M77 151 Q${rodTipX - 19} ${rodTipY + 22} ${rodTipX} ${rodTipY}`}
        stroke="#724B3A"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
      <Ellipse cx="76" cy="150" rx="8" ry="6" fill="#E9BC96" />
      {fish !== 'ready' && fish !== 'missed' && (
        <>
          <Path
            d={`M${rodTipX} ${rodTipY} Q${(rodTipX + bobX) / 2} ${(rodTipY + bobY) / 2 + 16} ${bobX} ${fish === 'caught' ? 98 : bobY}`}
            stroke="#FAEDCB"
            strokeWidth="1.6"
            fill="none"
          />
          {fish === 'caught' ? (
            <G transform="translate(231 111)">
              <Path
                d="M-16 0q15-19 31-3l13-9v21l-13-8Q0 17-16 0Z"
                fill="#F6CF85"
                stroke="#865743"
                strokeWidth="2"
              />
              <Circle cx="-7" cy="-2" r="2" fill="#604136" />
            </G>
          ) : (
            <>
              {fish !== 'casting' && (
                <Ellipse
                  cx={bobX}
                  cy="162"
                  rx={fish === 'bite' ? 29 : 15}
                  ry="7"
                  stroke="#E3F2DE"
                  strokeWidth="2"
                  fill="none"
                />
              )}
              <Ellipse cx={bobX} cy={bobY} rx="6" ry={fish === 'bite' ? 3 : 9} fill="#B74E45" />
              <Circle cx={bobX} cy={bobY - 4} r="2" fill="#FFE9C6" />
            </>
          )}
        </>
      )}
    </Svg>
  )
}

export function ParkMinigame({
  game,
  room,
  name,
  onFinish,
}: {
  game: Game
  room: Code
  name: string
  onFinish: (points: number) => void
}) {
  const [reps, setReps] = useState(0)
  const press = useRef(new Animated.Value(0)).current
  const [started, setStarted] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [caught, setCaught] = useState<number[]>([])
  const [fish, setFish] = useState<Fishing>('ready')
  const [castProgress, setCastProgress] = useState(0)
  const [paw, setPaw] = useState<{ left: number; top: number; color: string } | null>(null)
  const grab = useRef(new Animated.Value(0)).current
  const bite = useRef({ start: 0, end: 0 })
  const { play } = useActionSound()
  const done = elapsed >= roundLength || caught.length === leafCount
  const [ranking, setRanking] = useState<Ranking | null>(null)
  const [showRanking, setShowRanking] = useState(false)
  const [rankingError, setRankingError] = useState(false)
  const [rankingAttempt, setRankingAttempt] = useState(0)
  const reward = useGameReward(game)
  const score = game === 'exercise' ? reps : game === 'fish' ? Number(fish === 'caught') : caught.length
  useEffect(() => {
    if (done || fish === 'caught') reward.finish(score)
  }, [done, fish, score, reward.finish])
  function beginRound(start: () => void) {
    void reward
      .begin()
      .then(start)
      .catch(() => undefined)
  }
  useEffect(() => {
    if (game === 'fish' || (!showRanking && !done)) return
    let current = true
    setRankingError(false)
    setRanking(null)
    void readRanking(room, game, done ? { name, score } : undefined).then(
      (value) => {
        if (current) setRanking(value)
      },
      () => {
        if (current) setRankingError(true)
      },
    )
    return () => {
      current = false
    }
  }, [game, room, name, showRanking, done, done ? score : 0, rankingAttempt])
  useEffect(() => {
    if (game === 'fish' || started === null || done) return
    const timer = setInterval(() => setElapsed(Math.min(roundLength, Date.now() - started)), 32)
    return () => clearInterval(timer)
  }, [game, started, done])
  useEffect(() => {
    if (fish === 'casting') {
      const start = Date.now()
      const timer = setInterval(() => {
        const progress = Math.min(1, (Date.now() - start) / 720)
        setCastProgress(progress)
        if (progress === 1) {
          const start = Date.now() + 1000 + Math.random() * 1500
          bite.current = { start, end: start + biteWindow }
          play('fish')
          setFish('waiting')
        }
      }, 25)
      return () => clearInterval(timer)
    }
    if (fish !== 'waiting' && fish !== 'bite') return
    const target = fish === 'waiting' ? bite.current.start : bite.current.end
    const timer = setTimeout(
      () => setFish(fish === 'waiting' ? 'bite' : 'missed'),
      Math.max(0, target - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [fish])
  function cast() {
    beginRound(() => {
      setCastProgress(0)
      setFish('casting')
    })
  }
  function reel() {
    const now = Date.now()
    const landed = now >= bite.current.start && now <= bite.current.end
    play(landed ? 'fulfilled' : 'fish')
    setFish(landed ? 'caught' : 'missed')
  }
  return (
    <Modal visible animationType="fade" onRequestClose={() => {}}>
      <Page>
        <Text style={s.h2}>
          {game === 'maple' ? t('leafGame') : game === 'exercise' ? t('pushups') : t('lakeFishing')}
        </Text>
        {game === 'exercise' ? (
          <>
            <Text style={s.body}>{t('pushHint')}</Text>
            <View style={s.split}>
              <Text style={s.h2}>{format('pushCount', { n: reps })}</Text>
              <Text style={s.body}>
                {format('seconds', { n: Math.ceil((roundLength - elapsed) / 1000) })}
              </Text>
            </View>
            <View style={[s.center, { height: 204, borderRadius: 24, backgroundColor: '#EFE0C4' }]}>
              <Animated.View
                style={{
                  transform: [
                    { translateY: press.interpolate({ inputRange: [0, 1], outputRange: [0, 16] }) },
                  ],
                }}
              >
                <Svg width={210} height={145} viewBox="0 0 210 145" aria-hidden>
                  <Ellipse cx="105" cy="120" rx="87" ry="8" fill="#CDB392" />
                  <Path
                    d="M27 106q10-20 34-28l67-22 15 22-80 23-20 13Z"
                    fill="#BA825E"
                    stroke="#805543"
                    strokeWidth="3"
                  />
                  <Path
                    d="m134 75-13 34h25m18-35-7 40h19"
                    stroke="#94614E"
                    strokeWidth="9"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <Path
                    d="m140 53-7-28 22 11 19-4 13-15 3 27q22 27-7 40-30 10-43-14Z"
                    fill="#E4AD83"
                    stroke="#805543"
                    strokeWidth="3"
                  />
                  <Ellipse cx="173" cy="67" rx="15" ry="8" fill="#FFF0D8" />
                  <Circle cx="175" cy="54" r="3" fill="#634438" />
                  <Circle cx="184" cy="64" r="2.5" fill="#634438" />
                </Svg>
              </Animated.View>
            </View>
            {done && (
              <Text accessibilityLiveRegion="polite" style={s.h2}>
                {format('pushResult', { n: reps })}
              </Text>
            )}
            <Button
              disabled={reward.locked}
              label={done ? t('playAgain') : started === null ? t('startGame') : t('pushups')}
              onPress={() => {
                if (started === null || done) {
                  beginRound(() => {
                    setShowRanking(false)
                    setReps(0)
                    setElapsed(0)
                    setStarted(Date.now())
                  })
                } else if (Date.now() - started < roundLength) {
                  setReps((previous) => Math.min(240, previous + 1))
                  press.stopAnimation()
                  press.setValue(1)
                  Animated.timing(press, { toValue: 0, duration: 170, useNativeDriver: true }).start()
                }
              }}
            />
          </>
        ) : game === 'maple' ? (
          <>
            <Text style={s.body}>{t('leafHint')}</Text>
            <View style={s.split}>
              <Text style={s.body}>
                {format('leafCount', { n: caught.length })} / {leafCount}
              </Text>
              <Text style={s.body}>
                {format('seconds', { n: Math.ceil((roundLength - elapsed) / 1000) })}
              </Text>
            </View>
            <View style={{ height: 300, borderRadius: 24, overflow: 'hidden', backgroundColor: '#F4DFBD' }}>
              <View pointerEvents="none" style={{ position: 'absolute', inset: 0 }}>
                <AutumnTree />
              </View>
              {leaves.map(([branchX, branchY], i) => {
                if (
                  caught.includes(i) ||
                  (i >= branches.length && (started === null || elapsed < 250 + i * 305))
                )
                  return null
                const age = started === null ? -1 : elapsed - 250 - i * 305
                const fall = Math.min(1, Math.max(0, age / (2600 + (i % 3) * 260)))
                const canCatch = age >= 0 && fall < 1 && !done
                const wind = Math.sin(fall * Math.PI * 2.7) * (4 + (i % 3)) + fall * (i % 2 === 0 ? -7 : 8)
                const left = Math.min(92, Math.max(8, branchX + wind))
                const top = branchY + (255 + (i % 4) * 8 - branchY) * Math.pow(fall, 1.13)
                return (
                  <Pressable
                    key={i}
                    testID={canCatch ? `falling-leaf-${i}` : undefined}
                    accessibilityRole={canCatch ? 'button' : undefined}
                    accessibilityLabel={canCatch ? format('catchLeaf', { n: i + 1 }) : undefined}
                    pointerEvents={canCatch ? 'auto' : 'none'}
                    disabled={!canCatch}
                    style={[
                      s.center,
                      {
                        position: 'absolute',
                        left: `${left}%`,
                        top,
                        marginLeft: -24,
                        marginTop: -24,
                        width: 48,
                        height: 48,
                        opacity: fall === 1 ? 0.65 : 1,
                      },
                    ]}
                    onPress={() => {
                      if (!canCatch) return
                      setCaught((previous) => (previous.includes(i) ? previous : [...previous, i]))
                      setPaw({ left, top: top - 24, color: leafColors[i % 3]! })
                      grab.stopAnimation()
                      grab.setValue(0)
                      Animated.timing(grab, {
                        toValue: 1,
                        duration: 460,
                        easing: Easing.out(Easing.quad),
                        useNativeDriver: true,
                      }).start()
                      play('maple')
                    }}
                  >
                    <Svg
                      width={fall === 1 ? 17 : 26}
                      height={fall === 1 ? 18 : 29}
                      viewBox="0 0 34 38"
                      style={{ transform: [{ rotate: `${i % 2 ? -23 - fall * 145 : 16 + fall * 130}deg` }] }}
                    >
                      <Path d={leafOutline} fill={leafColors[i % 3]} stroke="#824E37" strokeWidth="1" />
                      <Path d="M17 28V12m0 13 7-6m-7 6-7-6" fill="none" stroke="#FFDAA4" strokeWidth="1" />
                    </Svg>
                  </Pressable>
                )
              })}
              {paw && (
                <Animated.View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    left: `${paw.left}%`,
                    top: paw.top - 21,
                    marginLeft: -43,
                    opacity: grab.interpolate({
                      inputRange: [0, 0.23, 0.72, 1],
                      outputRange: [0.4, 1, 1, 0],
                    }),
                    transform: [
                      {
                        translateY: grab.interpolate({ inputRange: [0, 0.34, 1], outputRange: [62, 0, 46] }),
                      },
                      {
                        scale: grab.interpolate({
                          inputRange: [0, 0.34, 0.61, 1],
                          outputRange: [0.82, 1, 0.88, 0.85],
                        }),
                      },
                    ],
                  }}
                >
                  <Paw />
                  <Svg
                    width={21}
                    height={24}
                    viewBox="0 0 34 38"
                    style={{ position: 'absolute', top: 28, left: 33 }}
                  >
                    <Path d={leafOutline} fill={paw.color} stroke="#FFF0CF" strokeWidth="1.8" />
                  </Svg>
                </Animated.View>
              )}
            </View>
            {done && (
              <Text accessibilityLiveRegion="polite" style={s.h2}>
                {format('leafCount', { n: caught.length })}
              </Text>
            )}
            {(started === null || done) && (
              <Button
                disabled={reward.locked}
                label={done ? t('playAgain') : t('startGame')}
                onPress={() => {
                  setShowRanking(false)
                  beginRound(() => {
                    setPaw(null)
                    setCaught([])
                    setElapsed(0)
                    setStarted(Date.now())
                  })
                }}
              />
            )}
          </>
        ) : (
          <>
            <Text style={s.body}>{t('fishHint')}</Text>
            <View style={{ height: 240, borderRadius: 24, overflow: 'hidden', backgroundColor: '#E8E1BD' }}>
              <FishingScene fish={fish} progress={castProgress} />
            </View>
            <Text accessibilityLiveRegion="polite" style={s.h2}>
              {fish === 'bite'
                ? t('bite')
                : fish === 'casting'
                  ? t('casting')
                  : fish === 'waiting'
                    ? t('waiting')
                    : fish === 'caught'
                      ? t('caughtFish')
                      : fish === 'missed'
                        ? t('missed')
                        : t('readyCast')}
            </Text>
            {fish === 'waiting' || fish === 'bite' ? (
              <Button label={t('reel')} onPress={reel} />
            ) : (
              <Button
                disabled={fish === 'casting' || reward.locked}
                label={fish === 'ready' || fish === 'casting' ? t('cast') : t('recast')}
                onPress={cast}
              />
            )}
          </>
        )}
        <RewardNotice {...reward} score={score} />
        {game !== 'fish' && (done || started === null) && (
          <>
            {!done && (
              <Button
                secondary
                label={showRanking ? t('hideRank') : t('viewRank')}
                onPress={() => setShowRanking(!showRanking)}
              />
            )}
            {(done || showRanking) && (
              <View style={s.panel}>
                <Text style={s.h2}>
                  {cityName(room)} · {game === 'maple' ? t('leafGame') : t('pushups')} · {t('ranking')}
                </Text>
                {rankingError ? (
                  <Button secondary label={t('retryRank')} onPress={() => setRankingAttempt((x) => x + 1)} />
                ) : !ranking ? (
                  <Text style={s.muted}>{t('loadingRank')}</Text>
                ) : (
                  <>
                    {ranking.best !== null && (
                      <Text style={s.body}>
                        {t('best')} · {ranking.best}
                      </Text>
                    )}
                    {ranking.top.length === 0 && <Text style={s.muted}>{t('noScores')}</Text>}
                    {ranking.top.map((record, i) => (
                      <View key={i} style={s.split}>
                        <Text style={s.body}>
                          #{i + 1} · {record.name}
                          {record.mine ? t('me') : ''}
                        </Text>
                        <Text style={s.body}>{record.score}</Text>
                      </View>
                    ))}
                  </>
                )}
              </View>
            )}
          </>
        )}
        {(game !== 'fish' ? done : fish === 'caught' || fish === 'missed') && (
          <Button
            secondary
            disabled={score > 0 && reward.state !== 'paid'}
            label={t('finish')}
            onPress={() => onFinish(reward.state === 'paid' ? score : 0)}
          />
        )}
      </Page>
    </Modal>
  )
}
