import { Redirect, useLocalSearchParams } from 'expo-router'
import { Text, View } from 'react-native'
import { legalDocuments, legalUpdatedOn } from '../src/constants/legalDocuments'
import { Page, s } from '../src/ui'

export default function Legal() {
  const { type } = useLocalSearchParams<{ type?: string }>()
  if (type !== 'terms' && type !== 'privacy') return <Redirect href="/settings" />
  const document = legalDocuments[type]
  return (
    <Page back>
      <Text accessibilityRole="header" style={s.title}>{document.title}</Text>
      <Text style={s.muted}>최종 수정일 {legalUpdatedOn}</Text>
      <Text selectable style={s.body}>{document.intro}</Text>
      {document.sections.map(({ title, paragraphs }) => (
        <View key={title} style={s.section}>
          <Text accessibilityRole="header" style={s.h2}>{title}</Text>
          {paragraphs.map(paragraph => (
            <Text selectable key={paragraph} style={s.body}>{paragraph}</Text>
          ))}
        </View>
      ))}
    </Page>
  )
}
