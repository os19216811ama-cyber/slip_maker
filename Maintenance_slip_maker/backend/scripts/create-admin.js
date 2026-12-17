import 'dotenv/config'
import { createInterface } from 'node:readline'
import bcrypt from 'bcryptjs'
import { initializeDatabase, pool } from '../src/db.js'

function askLine(question) {
  const terminal = createInterface({ input: process.stdin, output: process.stdout })
  return new Promise((resolve) => terminal.question(question, (answer) => {
    terminal.close()
    resolve(answer.trim())
  }))
}

function askHidden(question) {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
    return askLine(`${question} (input will be visible): `)
  }

  return new Promise((resolve, reject) => {
    const input = process.stdin
    let value = ''
    process.stdout.write(question)
    input.setRawMode(true)
    input.resume()

    function finish(error) {
      input.removeListener('data', onData)
      input.setRawMode(false)
      process.stdout.write('\n')
      if (error) reject(error)
      else resolve(value)
    }

    function onData(buffer) {
      for (const character of buffer.toString('utf8')) {
        if (character === '\u0003') return finish(new Error('Admin creation cancelled.'))
        if (character === '\r' || character === '\n') return finish()
        if (character === '\u007f' || character === '\b') value = value.slice(0, -1)
        else if (character >= ' ') value += character
      }
    }

    input.on('data', onData)
  })
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in backend/.env before creating an admin.')
  await initializeDatabase()
  const email = (await askLine('Admin email: ')).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address.')

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email])
  if (existing.rowCount) throw new Error('An account with that email already exists. Choose a different email.')

  const password = await askHidden('Admin password (8-72 bytes): ')
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Password must be at least 8 characters and no more than 72 bytes.')
  }
  const confirmation = await askHidden('Confirm password: ')
  if (password !== confirmation) throw new Error('Passwords do not match.')

  const passwordHash = await bcrypt.hash(password, 12)
  await pool.query(
    'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3)',
    [email, passwordHash, 'admin'],
  )
  console.log(`Administrator account created for ${email}.`)
}

main()
  .catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
  .finally(() => pool.end())
