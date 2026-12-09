import type { MapTapProps } from './MapTapSurface'

export function MapTapSurface({ label, disabled, selected, onTap }: MapTapProps) {
  return (
    <button
      type="button"
      data-testid="wish-placement-ground"
      aria-label={label}
      aria-pressed={selected}
      disabled={disabled}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        padding: 0,
        border: 0,
        background: 'transparent',
        cursor: disabled ? 'default' : 'crosshair',
        touchAction: 'manipulation',
      }}
      onClick={(event) => {
        const rect = event.currentTarget.getBoundingClientRect()
        if (event.detail === 0) {
          onTap({ x: 0.61, y: 0.67 })
          return
        }
        onTap({ x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height })
      }}
    />
  )
}
