import type { BalloonColor } from './balloonColors'
import type { Point } from './worldModel'
import type { Code } from './cities'
export { codes, type Code } from './cities'
export const categories = ['health', 'success', 'love', 'peace', 'travel'] as const
export const visibilities = ['private', 'unlisted', 'public'] as const
export const wishCreationCost = 10
export const wishPointsRequired = 'wish_points_required'
export const stamps = ['pouch', 'clover', 'star'] as const
export const reasons = ['abuse', 'spam', 'hate', 'other'] as const
export type Category = (typeof categories)[number]
export type Visibility = (typeof visibilities)[number]
export type Stamp = (typeof stamps)[number]
export type Reason = (typeof reasons)[number]
export type Draft = {
  code: Code
  placement?: Point
  balloonColor?: BalloonColor
  title: string
  memo: string
  category: Category
}
export type Wish = Draft & {
  visibility: Visibility
  locked?: boolean
  stage?: number
  id: string
  owner: string
  createdAt: string
  expiresAt: string
  achievedAt: string | null
  notes: { id: string; body: string; createdAt: string }[]
  luck: number
  liked: boolean
}
export type Cheer = { id: string; owner: string; stamp: Stamp; body: string; createdAt: string }
export const blankDraft = (): Draft => ({
  code: 'KR',
  balloonColor: 'rose',
  title: '',
  memo: '',
  category: 'peace',
})
export const blockedText = (value: string) =>
  /(?:씨\s*발|개\s*새끼|병\s*신|くたばれ|去死吧|\b(?:fuck|shit|puta|merde|vaffanculo)\b)/iu.test(
    value.normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, ''),
  )
