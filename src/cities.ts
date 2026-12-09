import catalog from './cities.json'
import places from '../locales/places.json'
import {currentLanguage} from './language'
export const cities = catalog
export type Code = keyof typeof cities
export const codes = (Object.keys(cities) as Code[]).sort((a, b) =>
  cities[a].name.localeCompare(cities[b].name, 'ko'),
)
export const isCity = (value: unknown): value is Code =>
  typeof value === 'string' && Object.hasOwn(cities, value)
function place(code: Code, index: 0|1) {
  const lang=currentLanguage()
  const entry=cities[code] ?? cities.KR
  return lang==='ko' ? entry[index===0?'name':'landmark'] : (places[code] ?? places.KR)[lang][index]!
}
export const cityName=(code:Code)=>place(code,0)
export const landmarkName=(code:Code)=>place(code,1)

const tones: Record<string, string> = {
  tower: '#AC614F',
  bridge: '#5A777B',
  park: '#688064',
  modern: '#85708B',
  fort: '#946953',
  temple: '#AA6858',
  mountain: '#718471',
  lake: '#5A7D7D',
  coast: '#69829A',
}
export const cityAccent = (code: Code) => tones[cities[code]?.scene ?? 'tower'] ?? '#BC6354'
