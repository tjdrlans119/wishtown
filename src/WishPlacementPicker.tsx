import type { BalloonColor } from './balloonColors'
import { t } from './strings'
import { useMapProps } from './community'
import { useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import { MapTapSurface } from './MapTapSurface'
import { WorldCanvas } from './WorldCanvas'
import { makePlacementCamera, pickGround, project } from './world3d'
import { wishBoxPosition, canPlaceWish, defaultWishPoint, spawn, type Point, type Room } from './worldModel'
import { Button, s } from './ui'

export function WishPlacementPicker({
  room,
  selected,
  balloonColor,
  onChange,
  busy,
}: {
  room: Room
  selected?: Point
  balloonColor?: BalloonColor
  onChange: (point: Point) => void
  busy: boolean
}) {
  const mapEdits = useMapProps(room).data
  const altar = wishBoxPosition(mapEdits)
  const [size, setSize] = useState({ width: 1, height: 1 })
  const [invalid, setInvalid] = useState(false)
  const camera = useMemo(() => makePlacementCamera(size.width, size.height), [size.width, size.height])
  const marker = selected ? project(camera, selected, 0.15) : null
  function select(point: Point) {
    const normalized = { x: Math.round(point.x * 10000) / 10000, y: Math.round(point.y * 10000) / 10000 }
    if (!canPlaceWish(room, normalized, mapEdits)) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    onChange(normalized)
  }
  return (
    <View style={s.section}>
      <Text style={s.body}>{t('tapPlacement')}</Text>
      <View
        style={[s.card, { height: 385, position: 'relative' }]}
        onLayout={(event) => setSize(event.nativeEvent.layout)}
      >
        <WorldCanvas
          frame={{
            ...size,
            active: true,
            placementView: true,
            room,
            mapEdits,
            actors: [],
            papers: selected ? [{ id: 'preview', point: selected, count: 0, balloonColor }] : [],
            goal: altar,
            altar,
            arrived: true,
            praying: false,
            ritualProgress: 0,
            zoom: 0,
            position: spawn,
            focus: altar,
          }}
        />
        {marker && (
          <View
            testID="wish-placement-pin"
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: marker.x * size.width - 17,
              top: marker.y * size.height - 17,
              width: 34,
              height: 34,
              borderRadius: 22,
              borderWidth: 2,
              borderColor: '#A84B3E',
              backgroundColor: '#F4D3A04D',
            }}
          />
        )}
        <MapTapSurface
          label={t('tapPlacement')}
          selected={!!selected}
          disabled={busy}
          onTap={(relative) => {
            const point = pickGround(camera, relative)
            if (point) select(point)
          }}
        />
      </View>
      {invalid ? (
        <Text accessibilityLiveRegion="polite" style={s.body}>
          {t('placementBlocked')}
        </Text>
      ) : selected ? (
        <Text accessibilityLiveRegion="polite" style={s.muted}>
          {t('placementReady')}
        </Text>
      ) : null}
      <Button
        secondary
        disabled={busy}
        label={t('recommendedPlacement')}
        onPress={() => select(defaultWishPoint)}
      />
    </View>
  )
}
