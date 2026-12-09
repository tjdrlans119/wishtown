export const operator = {
  name: '제이케이물산',
  englishName: 'JKC&T / JK Construction & Trading',
  representative: '성기문',
  registration: '807-26-02199',
  mailOrderRegistration: '제 2026-용인처인-01926 호',
  address: '경기도 용인시 처인구 백암면 백원로377번길 11, 1층 C01호',
  email: process.env.EXPO_PUBLIC_SUPPORT_EMAIL?.trim() || '',
  phone: process.env.EXPO_PUBLIC_SUPPORT_PHONE?.trim() || '',
} as const
export const legalLinks = {
  privacy: process.env.EXPO_PUBLIC_PRIVACY_URL,
  terms: process.env.EXPO_PUBLIC_TERMS_URL,
  support: process.env.EXPO_PUBLIC_SUPPORT_URL,
} as const

export const musicCredit = {
  title: 'Tiny Toy Box',
  creator: 'Birthdayparty1231212',
  service: 'Suno',
  url: 'https://suno.com/s/eOBYABrRe4hA2mNU',
} as const
