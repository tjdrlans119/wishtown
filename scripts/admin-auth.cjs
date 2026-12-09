const { createHash, randomBytes, timingSafeEqual } = require('node:crypto')
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const { homedir } = require('node:os')
const { join } = require('node:path')

function adminAuth() {
  let { WISHLOCK_ADMIN_USER: username, WISHLOCK_ADMIN_PASSWORD: password } = process.env
  if (username || password) {
    if (!username || username.includes(':') || !password || password.length < 16)
      throw Error('Set a valid admin username and a password of at least 16 characters.')
  } else {
    const directory = join(homedir(), '.wishlock')
    mkdirSync(directory, { recursive: true, mode: 0o700 })
    const file = join(directory, 'admin-login.json')
    try {
      writeFileSync(file, JSON.stringify({ username: 'wishlock-admin', password: randomBytes(24).toString('base64url') }, null, 2), { flag: 'wx', mode: 0o600 })
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
    }
    ;({ username, password } = JSON.parse(readFileSync(file, 'utf8')))
    if (!username || !password) throw Error('Invalid admin credential file.')
  }
  const hash = value => createHash('sha256').update(value).digest()
  const expected = hash(username + ':' + password)
  return header => {
    const match = /^Basic ([A-Za-z0-9+/=]+)$/i.exec(header ?? '')
    return !!match && timingSafeEqual(expected, hash(Buffer.from(match[1], 'base64')))
  }
}
module.exports = { adminAuth }
