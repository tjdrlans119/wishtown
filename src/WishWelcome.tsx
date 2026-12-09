import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Text, View } from 'react-native'
import { AvatarMaker } from './AvatarMaker'
import type { Avatar } from './worldModel'
import { Button, Page, s } from './ui'
import { t, useLanguage } from './strings'
import { WorldCanvas } from './WorldCanvas'
import { welcomeArrivalMs, welcomeDepartureMs } from './world3d'

const greetings = ['greetingOne', 'greetingTwo', 'greetingThree', 'greetingFour'] as const

export function WishWelcome({ onSave }: { onSave: (avatar: Avatar) => void }) {
  useLanguage()
  const [greeting] = useState(() => greetings[Math.floor(Math.random() * greetings.length)]!)
  const [arrived, setArrived] = useState(false)
  const [departure, setDeparture] = useState<number | null>(null)
  const [maker, setMaker] = useState(false)
  const [still, setStill] = useState(false)
  const [size, setSize] = useState({ width: 1, height: 1 })
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => {
    let active = true
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active && value) {
          setStill(true)
          setArrived(true)
        }
      })
      .catch(() => undefined)
    const arrival = setTimeout(() => setArrived(true), welcomeArrivalMs)
    return () => {
      active = false
      clearTimeout(arrival)
      clearTimeout(timer.current)
    }
  }, [])
  function waveAndGo() {
    if (departure !== null) return
    if (still) {
      setMaker(true)
      return
    }
    setDeparture(performance.now())
    timer.current = setTimeout(() => setMaker(true), welcomeDepartureMs)
  }
  if (maker) return <AvatarMaker onSave={onSave} />
  return (
    <Page>
      <View style={{ width: '100%', maxWidth: 510, alignSelf: 'center', paddingTop: 21, gap: 16 }}>
        <Text style={[s.title, { textAlign: 'center' }]}>Wish Town</Text>
        <View
          testID="welcome-town"
          onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}
          style={{
            height: 420,
            position: 'relative',
            overflow: 'hidden',
            borderRadius: 28,
            backgroundColor: '#E6EEDF',
          }}
        >
          <WorldCanvas welcome={{ ...size, departure, still }} />
          {arrived && (
            <View
              pointerEvents="none"
              style={{ position: 'absolute', top: 19, left: 18, right: 18, alignItems: 'center' }}
            >
              <View
                style={{
                  maxWidth: 310,
                  backgroundColor: '#FFFCF2',
                  paddingHorizontal: 16,
                  paddingVertical: 11,
                  borderRadius: 19,
                  borderWidth: 1,
                  borderColor: '#E3D2B4',
                }}
              >
                <Text accessibilityLiveRegion="polite" style={[s.body, { textAlign: 'center' }]}>
                  {departure === null ? t(greeting) : t('greetingFarewell')}
                </Text>
              </View>
              <View
                style={{
                  width: 9,
                  height: 9,
                  backgroundColor: '#FFFCF2',
                  transform: [{ rotate: '45deg' }],
                  marginTop: -5,
                }}
              />
            </View>
          )}
        </View>
        <Button label={t('greetingGo')} disabled={!arrived || departure !== null} onPress={waveAndGo} />
      </View>
    </Page>
  )
}
