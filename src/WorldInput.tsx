import { useRef, useState } from 'react'
import { StyleSheet, Text, View, type GestureResponderEvent } from 'react-native'
import { neutral, stick, type InputProps } from './worldInputTypes'

export function WorldInput({ onTap, onDirection, disabled, label }: InputProps) {
  const [size, setSize] = useState({ width: 1, height: 1 })
  const origin = useRef({ x: 0, y: 0 })
  const [knob, setKnob] = useState(neutral)
  function drag(event: GestureResponderEvent) {
    const p = stick(event.nativeEvent.locationX - 47, event.nativeEvent.locationY - 47)
    setKnob(p)
    onDirection(p)
  }
  function stop() {
    setKnob(neutral)
    onDirection(neutral)
  }
  return (
    <>
      <View
        style={StyleSheet.absoluteFill}
        onLayout={(e) => setSize(e.nativeEvent.layout)}
        onStartShouldSetResponder={() => !disabled}
        onResponderGrant={(e) => {
          origin.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY }
        }}
        onResponderRelease={(e) => {
          if (Math.hypot(e.nativeEvent.pageX - origin.current.x, e.nativeEvent.pageY - origin.current.y) < 20)
            onTap({ x: e.nativeEvent.locationX / size.width, y: e.nativeEvent.locationY / size.height })
        }}
      />
      <View
        accessibilityLabel={label}
        style={{
          position: 'absolute',
          left: 18,
          bottom: 92,
          width: 94,
          height: 94,
          borderRadius: 50,
          borderWidth: 1,
          borderColor: '#ae9278',
          backgroundColor: '#f8efdcbd',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 4,
        }}
        onStartShouldSetResponder={() => !disabled}
        onResponderGrant={drag}
        onResponderMove={drag}
        onResponderRelease={stop}
        onResponderTerminate={stop}
      >
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}
        >
          <Text style={{ position: 'absolute', top: 4, color: '#826450' }}>↑</Text>
          <Text style={{ position: 'absolute', bottom: 4, color: '#826450' }}>↓</Text>
          <Text style={{ position: 'absolute', left: 6, color: '#826450' }}>←</Text>
          <Text style={{ position: 'absolute', right: 6, color: '#826450' }}>→</Text>
          <View
            style={{
              width: 33,
              height: 33,
              borderRadius: 30,
              backgroundColor: '#a9745a',
              borderWidth: 2,
              borderColor: '#fff0d8',
              transform: [{ translateX: knob.x * 24 }, { translateY: knob.y * 24 }],
            }}
          />
        </View>
      </View>
    </>
  )
}
