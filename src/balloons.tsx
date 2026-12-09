import Svg, { Ellipse, Path } from 'react-native-svg'

import { balloonColors, type BalloonColor } from './balloonColors'

export function Balloon({ color = 'rose', size = 54 }: { color?: BalloonColor; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <Path d="M33 43q-9 6-2 11t-2 8" stroke="#826957" strokeWidth={1.5} fill="none" />
      <Ellipse
        cx="32"
        cy="23"
        rx="17"
        ry="20"
        fill={balloonColors[color] ?? balloonColors.rose}
        stroke="#826957"
        strokeWidth={1.25}
      />
      <Path d="M32 42l-4 4h8Z" fill={balloonColors[color] ?? balloonColors.rose} stroke="#826957" />
      <Ellipse cx="25" cy="15" rx="3" ry="5" fill="#FFF9F3" opacity=".65" rotation={22} origin="25,15" />
    </Svg>
  )
}
