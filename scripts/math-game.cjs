const { createHmac, randomBytes, timingSafeEqual } = require('node:crypto')
function nextProblem(score, seed) {
  let state = seed >>> 0
  const roll = (max) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * max) + 1
  }
  const unit = Math.floor(score / 3) + 1
  const a = roll(9),
    b = roll(9),
    c = roll(6)
  let prompt, answer
  switch (unit) {
    case 1:
      prompt = a + ' + ' + b + ' = ?'
      answer = a + b
      break
    case 2:
      prompt = a + b + ' − ' + a + ' = ?'
      answer = b
      break
    case 3:
      prompt = a + ' × ' + b + ' = ?'
      answer = a * b
      break
    case 4:
      prompt = a * b + ' ÷ ' + a + ' = ?'
      answer = b
      break
    case 5:
      prompt = a + ' × (' + b + ' + ' + c + ') = ?'
      answer = a * (b + c)
      break
    case 6:
      prompt = a + 'x + ' + c + ' = ' + (a * b + c) + '\nx = ?'
      answer = b
      break
    case 7:
      prompt = '√' + (a + b) ** 2 + ' + ' + c + '² = ?'
      answer = a + b + c * c
      break
    default: {
      const n = roll(Math.min(40, unit)) + 2
      if (unit % 2 === 0) {
        prompt =
          'a₁ = ' +
          a +
          ',  aₙ₊₁ = aₙ + ' +
          b +
          '\na' +
          String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]) +
          ' = ?'
        answer = a + (n - 1) * b
      } else {
        prompt = 'f(x) = ' + a + 'x² + ' + b + 'x + ' + c + '\nf′(' + n + ') = ?'
        answer = 2 * a * n + b
      }
    }
  }
  return { prompt, answer, unit }
}

function question(player, city, score, key) {
  const seed = randomBytes(4).readUInt32BE()
  const body = score + '.' + seed
  const signature = sign(player, city, body, key)
  const { prompt, unit } = nextProblem(score, seed)
  return { ticket: body + '.' + signature, prompt, unit, score }
}
function sign(player, city, body, key) {
  return createHmac('sha256', key).update([player, city, body].join('/')).digest('hex')
}
function verify(player, city, ticket, key) {
  if (!key || typeof ticket !== 'string' || !/^\d{1,10}\.\d{1,10}\.[a-f0-9]{64}$/.test(ticket)) return null
  const [score, seed, signature] = ticket.split('.')
  if (
    !timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(sign(player, city, score + '.' + seed, key), 'hex'),
    )
  )
    return null
  return { score: Number(score), ...nextProblem(Number(score), Number(seed)) }
}
module.exports = { question, verify }
