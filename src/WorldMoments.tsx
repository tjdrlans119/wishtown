import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import Animated, {
  Easing,
  FadeInUp,
  FadeOutUp,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import Svg, { ClipPath, Defs, Path } from 'react-native-svg'
import { format } from './strings'

export type Moment = { id: string; kind: 'heart' | 'wish'; phrase: number }
const starts = [
  '오늘도',
  '지금도',
  '이 순간도',
  '천천히 가도',
  '쉬어 가도',
  '한 걸음씩',
  '작게 시작해도',
  '나답게 걸으면',
  '마음 가는 대로',
  '함께라면',
]
const ends = [
  '참 좋아요',
  '충분해요',
  '잘하고 있어요',
  '빛나고 있어요',
  '웃을 일이 생겨요',
  '마음이 따뜻해져요',
  '좋은 일이 찾아와요',
  '괜찮아요',
  '응원할게요',
  '기대해도 좋아요',
]
export const heartPhrase = (n: number) => `${starts[Math.floor(n / 10)]} ${ends[n % 10]}`
const Sweep = Animated.createAnimatedComponent(Path)
const heart = 'M24 41C20 37 5 27 5 16C5 5 19 3 24 13C29 3 43 5 43 16C43 27 28 37 24 41Z'
export function HeartButton({ bottom, onHeart }: { bottom: number; onHeart: () => void }) {
  const progress = useSharedValue(1)
  const [waiting, setWaiting] = useState(false)
  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(() => setWaiting(false), 3000)
    return () => clearTimeout(timer)
  }, [waiting])
  const animatedProps = useAnimatedProps(() => {
    const fraction = Math.min(0.99999, Math.max(0, progress.value))
    const angle = fraction * Math.PI * 2
    const x = 24 + 33 * Math.sin(angle)
    const y = 24 - 33 * Math.cos(angle)
    return { d: `M24 24 L24 -9 A33 33 0 ${fraction > 0.5 ? 1 : 0} 1 ${x} ${y} Z` }
  })
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="따뜻한 한마디"
      disabled={waiting}
      style={{
        position: 'absolute',
        right: 22,
        bottom,
        zIndex: 6,
        backgroundColor: '#FCF7EB',
        borderRadius: 32,
        padding: 4,
      }}
      onPress={() => {
        setWaiting(true)
        progress.value = 0
        progress.value = withTiming(1, { duration: 3000, easing: Easing.linear })
        onHeart()
      }}
    >
      <Svg width={52} height={52} viewBox="0 0 48 48">
        <Defs>
          <ClipPath id="heart-fill">
            <Path d={heart} />
          </ClipPath>
        </Defs>
        <Path d={heart} fill="#F4D9D4" />
        {waiting ? (
          <Sweep fill="#C85A48" clipPath="url(#heart-fill)" animatedProps={animatedProps} />
        ) : (
          <Path d={heart} fill="#C85A48" />
        )}
        <Path d={heart} fill="none" stroke="#A94B3E" strokeWidth={1.1} />
      </Svg>
    </Pressable>
  )
}
function WishToast({ name, onExpire }: { name: string; onExpire: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onExpire, 1550)
    return () => clearTimeout(timer)
  }, [onExpire])
  return (
    <Animated.View entering={FadeInUp.duration(180)} exiting={FadeOutUp.duration(450)}>
      <Text style={{ fontSize: 12, color: '#716752', opacity: 0.76 }}>
        {format('worldWishFulfilled', { name })}
      </Text>
    </Animated.View>
  )
}
export function WishToasts({
  items,
  remove,
}: {
  items: { id: string; name: string }[]
  remove: (id: string) => void
}) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 16, top: '45%', gap: 5, zIndex: 5 }}>
      {items.slice(0, 5).map((item) => (
        <StableToast key={item.id} item={item} remove={remove} />
      ))}
    </View>
  )
}
function StableToast({ item, remove }: { item: { id: string; name: string }; remove: (id: string) => void }) {
  const [expire] = useState(() => () => remove(item.id))
  return <WishToast name={item.name} onExpire={expire} />
}
