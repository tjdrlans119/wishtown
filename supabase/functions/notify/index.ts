import { withCors } from '../_shared/http.ts'
import { createClient } from 'npm:@supabase/supabase-js@2.119.2'
Deno.serve(
  withCors(async (request) => {
    if (request.method !== 'POST') return new Response(null, { status: 405 })
    const authorization = request.headers.get('Authorization') ?? ''
    const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false },
    })
    try {
      const {
        data: { user },
      } = await client.auth.getUser(authorization.replace(/^Bearer /i, ''))
      if (!user) return new Response(null, { status: 401 })
      const { cheer } = await request.json()
      if (typeof cheer !== 'string') return new Response(null, { status: 400 })
      const { data: entry } = await client
        .from('wish_cheers')
        .select('id, wish_id, owner_id, moderated_at, created_at')
        .eq('id', cheer)
        .eq('owner_id', user.id)
        .maybeSingle()
      if (!entry || entry.moderated_at || Date.now() - Date.parse(entry.created_at) > 120000)
        return new Response(null, { status: 404 })
      const { data: wish } = await client
        .from('wishes')
        .select('id,owner_id,visibility,moderated_at,expires_at')
        .eq('id', entry.wish_id)
        .maybeSingle()
      if (
        !wish ||
        wish.visibility === 'private' ||
        wish.owner_id === user.id ||
        wish.moderated_at ||
        Date.parse(wish.expires_at) <= Date.now()
      )
        return new Response(null, { status: 204 })
      const { count, error: blockError } = await client
        .from('user_blocks')
        .select('blocker_id', { head: true, count: 'exact' })
        .or(
          `and(blocker_id.eq.${wish.owner_id},blocked_id.eq.${user.id}),and(blocker_id.eq.${user.id},blocked_id.eq.${wish.owner_id})`,
        )
      if (blockError) return new Response(null, { status: 503 })
      if (count) return new Response(null, { status: 204 })
      const { data: owner } = await client
        .from('users')
        .select('push_token')
        .eq('id', wish.owner_id)
        .maybeSingle()
      const token = owner?.push_token
      if (!token || !/^(ExponentPushToken|ExpoPushToken)\[[a-zA-Z0-9_-]+\]$/.test(token))
        return new Response(null, { status: 204 })
      const { error } = await client.from('push_deliveries').insert({ cheer_id: entry.id })
      if (error) return new Response(null, { status: error.code === '23505' ? 204 : 503 })
      const accessToken = Deno.env.get('EXPO_ACCESS_TOKEN')
      const result = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          to: token,
          title: '소원풍선',
          body: '누군가 내 소원을 지지했어요.',
          channelId: 'wishes',
          data: { wishId: wish.id },
        }),
        signal: AbortSignal.timeout(8000),
      })
      if (!result.ok) return new Response(null, { status: 502 })
      const ticket = (await result.json()).data
      if (ticket?.details?.error === 'DeviceNotRegistered')
        await client
          .from('users')
          .update({ push_token: null })
          .eq('id', wish.owner_id)
          .eq('push_token', token)
      return new Response(null, { status: ticket?.status === 'ok' ? 204 : 502 })
    } catch {
      return new Response(null, { status: 503 })
    }
  }),
)
