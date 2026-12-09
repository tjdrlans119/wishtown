import { t } from './strings'
import { useEffect, useRef, useState } from 'react'
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { theme } from './theme'

const chapters = () =>
  [
    [t('creditLine0'), t('creditLine1')],
    [t('creditLine2'), t('creditLine3')],
    [t('getPoints'), t('pointGuide')],
    [t('creditLine4'), t('creditLine5')],
    [t('creditLine6'), 'A Bright New Day'],
    [t('creditLine7'), t('creditLine8')],
  ] as const

export function GameCredits({ onClose }: { onClose: () => void }) {
  const [viewport, setViewport] = useState(0)
  const [height, setHeight] = useState(0)
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null)
  const [finished, setFinished] = useState(false)
  const [playthrough, setPlaythrough] = useState(0)
  const progress = useRef(new Animated.Value(0)).current
  useEffect(() => {
    let mounted = true
    void AccessibilityInfo.isReduceMotionEnabled().then(
      (enabled) => {
        if (mounted) setReduceMotion(enabled)
      },
      () => {
        if (mounted) setReduceMotion(false)
      },
    )
    return () => {
      mounted = false
    }
  }, [])
  useEffect(() => {
    if (reduceMotion !== false || !viewport || !height) return
    progress.setValue(0)
    setFinished(false)
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 44000,
      easing: Easing.linear,
      useNativeDriver: true,
    })
    animation.start(({ finished: reachedEnd }) => {
      if (reachedEnd) setFinished(true)
    })
    return () => animation.stop()
  }, [height, viewport, reduceMotion, playthrough, progress])

  const credits = (
    <>
      <Text style={styles.title}>{t('brand')}</Text>
      <Text style={styles.subtitle}>{t('newYear2027')}</Text>
      {chapters().map(([heading, copy]) => (
        <View key={heading} style={styles.chapter}>
          <Text style={styles.heading}>{heading}</Text>
          <Text style={styles.copy}>{copy}</Text>
        </View>
      ))}
      <Text style={styles.heading}>{t('happyYear')}</Text>
    </>
  )
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.scene} onLayout={(event) => setViewport(event.nativeEvent.layout.height)}>
        {reduceMotion === true ? (
          <ScrollView contentContainerStyle={styles.credits}>{credits}</ScrollView>
        ) : (
          <Animated.View
            onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
            style={[
              styles.credits,
              styles.crawl,
              {
                opacity: progress.interpolate({ inputRange: [0, 0.83, 1], outputRange: [1, 1, 0] }),
                transform: [
                  {
                    translateY: progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [viewport * 0.85, -height - 40],
                    }),
                  },
                ],
              },
            ]}
          >
            {credits}
          </Animated.View>
        )}
        {finished && reduceMotion === false && (
          <Pressable
            accessibilityRole="button"
            style={styles.replay}
            onPress={() => setPlaythrough((value) => value + 1)}
          >
            <Text style={styles.buttonText}>{t('replayCredits')}</Text>
          </Pressable>
        )}
      </View>
      <Pressable accessibilityRole="button" style={styles.back} onPress={onClose}>
        <Text style={styles.buttonText}>{t('backMenu')}</Text>
      </Pressable>
    </SafeAreaView>
  )
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  scene: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  credits: { width: '100%', maxWidth: 540, alignSelf: 'center', padding: 24, gap: 21 },
  crawl: { position: 'absolute', top: 0 },
  title: { color: '#FCE6AA', fontSize: 35, textAlign: 'center', fontFamily: theme.rounded },
  subtitle: { color: '#F1C97E', fontSize: 20, textAlign: 'center', fontFamily: theme.rounded },
  chapter: { gap: 8, paddingVertical: 8 },
  heading: { color: '#F5D38D', fontSize: 22, textAlign: 'center', fontFamily: theme.rounded },
  copy: { color: '#FFF1C8', fontSize: 17, lineHeight: 27, textAlign: 'center', fontFamily: theme.rounded },
  back: { alignSelf: 'center', paddingHorizontal: 20, paddingVertical: 13, marginBottom: 8 },
  replay: { padding: 18 },
  buttonText: { color: '#F5D38D', fontSize: 15, fontFamily: theme.rounded },
})
