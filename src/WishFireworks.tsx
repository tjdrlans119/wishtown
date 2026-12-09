import { useEffect, useRef } from 'react'
import { Animated, StyleSheet, Text, View } from 'react-native'
import Svg, { Line } from 'react-native-svg'
import { t } from './strings'
import { s } from './ui'

export function WishFireworks() {
  const progress = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const animation = Animated.timing(progress, { toValue: 1, duration: 4200, useNativeDriver: true })
    animation.start()
    return () => animation.stop()
  }, [progress])
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}
    >
      {(['#fcba79', '#ed9899', '#f5d98a'] as const).map((color, i) => {
        const start = 0.18 + i * 0.14,
          end = start + 0.49
        return (
          <Animated.View
            key={color}
            style={{
              position: 'absolute',
              left: (['4%', '49%', '28%'] as const)[i],
              top: (['20%', '29%', '7%'] as const)[i],
              opacity: progress.interpolate({
                inputRange: [start, start + 0.08, end],
                outputRange: [0, 1, 0],
                extrapolate: 'clamp',
              }),
              transform: [
                {
                  scale: progress.interpolate({
                    inputRange: [start, end],
                    outputRange: [0.12, 1.3],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            }}
          >
            <Svg width={140} height={140} viewBox="0 0 140 140">
              {Array.from({ length: 16 }, (_, n) => {
                const angle = (n * Math.PI) / 8,
                  r = n % 2 ? 48 : 63
                return (
                  <Line
                    key={n}
                    x1={70 + Math.cos(angle) * (r - 15)}
                    y1={70 + Math.sin(angle) * (r - 15)}
                    x2={70 + Math.cos(angle) * r}
                    y2={70 + Math.sin(angle) * r}
                    stroke={color}
                    strokeWidth={4}
                    strokeLinecap="round"
                  />
                )
              })}
            </Svg>
          </Animated.View>
        )
      })}
      <Animated.View
        style={[
          s.panel,
          {
            opacity: progress.interpolate({
              inputRange: [0, 0.23, 0.38, 0.88, 1],
              outputRange: [0, 0, 1, 1, 0],
            }),
          },
        ]}
      >
        <Text accessibilityLiveRegion="polite" style={s.h2}>
          {t('wishFulfilled')}
        </Text>
      </Animated.View>
    </View>
  )
}
