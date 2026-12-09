const productionSettings = [
  'EXPO_PUBLIC_SHARE_ORIGIN',
  'EXPO_PUBLIC_PRIVACY_URL',
  'EXPO_PUBLIC_TERMS_URL',
  'EXPO_PUBLIC_EAS_PROJECT_ID',
  'EXPO_PUBLIC_COMMUNITY_ORIGIN',
  'EXPO_PUBLIC_SUPPORT_URL',
]

module.exports = ({ config }) => {
  if (process.env.WISHLOCK_REQUIRE_PRODUCTION_CONFIG === '1') {
    const missing = productionSettings.filter((key) => !process.env[key]?.trim())
    if (missing.length) throw new Error('Missing production settings: ' + missing.join(', '))
    for (const key of [
      'EXPO_PUBLIC_SHARE_ORIGIN',
      'EXPO_PUBLIC_PRIVACY_URL',
      'EXPO_PUBLIC_TERMS_URL',
      'EXPO_PUBLIC_COMMUNITY_ORIGIN',
      'EXPO_PUBLIC_SUPPORT_URL',
    ]) {
      if (new URL(process.env[key]).protocol !== 'https:') throw new Error(key + ' must use HTTPS')
    }
  }
  const origin = process.env.EXPO_PUBLIC_SHARE_ORIGIN
  const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON
  const host = origin ? new URL(origin).hostname : null
  return {
    ...config,
    extra: { ...config.extra, ...(projectId ? { eas: { projectId } } : {}) },
    ios: { ...config.ios, ...(host ? { associatedDomains: ['applinks:' + host] } : {}) },
    android: {
      ...config.android,
      ...(googleServicesFile ? { googleServicesFile } : {}),
      ...(host
        ? {
            intentFilters: [
              {
                action: 'VIEW',
                autoVerify: true,
                category: ['BROWSABLE', 'DEFAULT'],
                data: [{ scheme: 'https', host, pathPrefix: '/wish/' }],
              },
            ],
          }
        : {}),
    },
  }
}
