import { useState } from 'react'
import { Pressable, StyleSheet } from 'react-native'
import type { Point } from './worldModel'

export type MapTapProps = {
  label: string
  disabled: boolean
  selected: boolean
  onTap: (point: Point) => void
}
export function MapTapSurface({ label, disabled, selected, onTap }: MapTapProps) {
  const [size, setSize] = useState({ width: 1, height: 1 })
  return (
    <Pressable
      testID="wish-placement-ground"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      style={StyleSheet.absoluteFill}
      onLayout={(event) => setSize(event.nativeEvent.layout)}
      onPress={(event) =>
        onTap({
          x: event.nativeEvent.locationX / size.width,
          y: event.nativeEvent.locationY / size.height,
        })
      }
    />
  )
}
