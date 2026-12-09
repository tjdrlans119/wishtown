import {t} from './strings'
const teaThoughts = [
'tea0','tea1','tea2','tea3','tea4','tea5','tea6','tea7','tea8','tea9','tea10','tea11','tea12','tea13','tea14','tea15','tea16','tea17','tea18','tea19','tea20','tea21','tea22','tea23','tea24','tea25','tea26','tea27','tea28','tea29','tea30','tea31','tea32','tea33','tea34','tea35','tea36','tea37','tea38','tea39','tea40','tea41','tea42','tea43','tea44','tea45','tea46','tea47','tea48','tea49'
] as const


export function randomTeaThought(previous: string) {
  const choices = teaThoughts.map(key=>t(key)).filter(thought => thought !== previous)
  return choices[Math.floor(Math.random() * choices.length)]!
}
