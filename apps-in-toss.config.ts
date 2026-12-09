import { defineConfig } from '@apps-in-toss/web-framework/config'

export default defineConfig({
  appName: process.env.WISHLOCK_TOSS_APP_NAME || 'wishlock',
  permissions: [],
  navigationBar: { withBackButton: true, withHomeButton: true },
  webView: {
    allowsInlineMediaPlayback: true,
    bounces: false,
    pullToRefreshEnabled: false,
  },
  webBundleDir: 'dist/toss',
})
