export function cors(request: Request) {
  const origin = request.headers.get('Origin')
  const allowed = (Deno.env.get('WISHLOCK_WEB_ORIGINS') ?? '').split(',').map((value) => value.trim())
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers':
      'authorization, apikey, content-type, x-client-info, x-supabase-api-version',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
  if (origin && allowed.includes(origin)) headers['Access-Control-Allow-Origin'] = origin
  return headers
}
export function withCors(handler: (request: Request) => Promise<Response>) {
  return async (request: Request) => {
    const headers = cors(request)
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    const response = await handler(request)
    for (const [key, value] of Object.entries(headers)) response.headers.set(key, value)
    return response
  }
}
