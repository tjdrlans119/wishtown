export const balloonColors = {
  rose: '#ECA6AF',
  apricot: '#F2BD91',
  mint: '#A6CEB3',
  lavender: '#BFB1E2',
  skyBlue: '#A7C7E3',
  honey: '#E9C77E',
  creamWhite: '#F8EFDE',
} as const
export type BalloonColor = keyof typeof balloonColors
export const balloonChoices = Object.keys(balloonColors) as BalloonColor[]
