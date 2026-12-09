const codes = {
  400: 'invalid_request',
  401: 'login_required',
  403: 'access_denied',
  404: 'not_found',
  405: 'method_not_allowed',
  409: 'map_conflict',
  413: 'request_too_large',
  429: 'try_later',
  500: 'service_unavailable',
  503: 'service_unavailable',
}
const isPlayerId = (value) =>
  typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)
function payload(status, body) {
  return status >= 400 ? { code: body?.code ?? codes[status] ?? 'service_unavailable' } : body
}
class RequestError extends Error {
  constructor(status) {
    super(codes[status])
    this.status = status
  }
}
async function readBody(req, limit) {
  const chunks = []
  let bytes = 0
  for await (const chunk of req) {
    bytes += chunk.length
    if (bytes > limit) throw new RequestError(413)
    chunks.push(chunk)
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (value && typeof value === 'object' && !Array.isArray(value)) return value
  } catch {}
  throw new RequestError(400)
}
const statusOf = (error) => (error instanceof RequestError ? error.status : 503)
module.exports = { payload, isPlayerId, readBody, statusOf }
