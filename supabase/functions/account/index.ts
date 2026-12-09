import { createClient } from 'npm:@supabase/supabase-js@2.119.2'
import { withCors } from '../_shared/http.ts'

function appleRequest(path: 'token' | 'revoke', data: Record<string, string>) {
  const clientId = Deno.env.get('APPLE_CLIENT_ID')
  const clientSecret = Deno.env.get('APPLE_CLIENT_SECRET')
  if (!clientId || !clientSecret) throw Error('Apple credentials unavailable')
  return fetch(`https://appleid.apple.com/auth/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...data }),
    signal: AbortSignal.timeout(8000),
  })
}
function subject(token: string): string | undefined {
  const encoded = token.split('.')[1]
  if (!encoded) return
  const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/')
  return JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='))).sub
}
Deno.serve(
  withCors(async (request) => {
    if (request.method !== 'POST') return new Response(null, { status: 405 })
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false },
    })
    try {
      const authorization = request.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1]
      if (!authorization) return new Response(null, { status: 401 })
      const {
        data: { user },
      } = await admin.auth.getUser(authorization)
      if (!user) return new Response(null, { status: 401 })
      const body = await request.json()
      if (body.action === 'registerApple') {
        const identity = user.identities?.find((value) => value.provider === 'apple')
        if (!identity || typeof body.code !== 'string' || body.code.length > 2048)
          return new Response(null, { status: 400 })
        const exchange = await appleRequest('token', { grant_type: 'authorization_code', code: body.code })
        if (!exchange.ok) return new Response(null, { status: 502 })
        const tokens = await exchange.json()
        // This token comes directly from Apple's token endpoint over TLS.
        if (
          typeof tokens.refresh_token !== 'string' ||
          typeof tokens.id_token !== 'string' ||
          subject(tokens.id_token) !== (identity.identity_data?.sub ?? identity.id)
        )
          return new Response(null, { status: 403 })
        const { error } = await admin
          .from('apple_tokens')
          .upsert({ user_id: user.id, refresh_token: tokens.refresh_token })
        return new Response(null, { status: error ? 503 : 204 })
      }
      if (body.action !== 'delete') return new Response(null, { status: 400 })
      const { data: apple, error: lookupError } = await admin
        .from('apple_tokens')
        .select('refresh_token')
        .eq('user_id', user.id)
        .maybeSingle()
      if (lookupError) return new Response(null, { status: 503 })
      if (apple) {
        const revoke = await appleRequest('revoke', {
          token: apple.refresh_token,
          token_type_hint: 'refresh_token',
        })
        if (!revoke.ok) return new Response(null, { status: 502 })
      } else if (user.identities?.some((value) => value.provider === 'apple')) {
        return new Response(null, { status: 409 })
      }
      const { error } = await admin.auth.admin.deleteUser(user.id, false)
      return new Response(null, { status: error ? 503 : 204 })
    } catch {
      return new Response(null, { status: 503 })
    }
  }),
)
