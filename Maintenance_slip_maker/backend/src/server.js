import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import bcrypt from 'bcryptjs'
import { existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pool, initializeDatabase } from './db.js'
import { createSlipDocument } from './document.js'
import { createToken, requireAdmin, requireAuth } from './auth.js'

const app = express()
const port = Number(process.env.PORT) || 3000
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required. Set it in backend/.env before starting the server.')
}
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set to a secret at least 32 characters long.')
}

app.locals.db = pool
app.use(helmet())
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json({ limit: '32kb' }))
const frontendDist = resolve(dirname(fileURLToPath(import.meta.url)), '../../frontend/flask/dist')

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Please try again in 15 minutes.' },
})

app.get('/api/health', (_request, response) => response.json({ status: 'ok' }))

app.post('/api/auth/login', loginLimiter, async (request, response) => {
  const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : ''
  const password = typeof request.body?.password === 'string' ? request.body.password : ''
  if (!emailPattern.test(email) || password.length === 0 || Buffer.byteLength(password, 'utf8') > 72) {
    return response.status(400).json({ error: 'Enter a valid email address and password.' })
  }

  const result = await pool.query(
    'SELECT id, email, password_hash, role, active FROM users WHERE email = $1',
    [email],
  )
  const user = result.rows[0]
  if (!user || !user.active || !(await bcrypt.compare(password, user.password_hash))) {
    return response.status(401).json({ error: 'Email or password is incorrect.' })
  }

  return response.json({
    token: createToken(user),
    user: { id: user.id, email: user.email, role: user.role },
  })
})

app.get('/api/auth/me', requireAuth, (request, response) => {
  response.json({ user: { id: request.user.id, email: request.user.email, role: request.user.role } })
})

app.get('/api/admin/users', requireAuth, requireAdmin, async (_request, response) => {
  const result = await pool.query(
    `SELECT id, email, role, active, created_at,
            to_char(created_at AT TIME ZONE 'Asia/Karachi', 'DD Mon YYYY') AS created_label
     FROM users ORDER BY (role = $1) DESC, created_at ASC`,
    ['admin'],
  )
  response.json(result.rows)
})

app.post('/api/admin/users', requireAuth, requireAdmin, async (request, response) => {
  const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : ''
  const password = typeof request.body?.password === 'string' ? request.body.password : ''
  if (!emailPattern.test(email)) return response.status(400).json({ error: 'Enter a valid email address.' })
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    return response.status(400).json({ error: 'Password must be at least 8 characters and no more than 72 bytes.' })
  }

  const passwordHash = await bcrypt.hash(password, 12)
  try {
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, role)
       VALUES ($1, $2, $3)
       RETURNING id, email, role, active, created_at,
                 to_char(created_at AT TIME ZONE 'Asia/Karachi', 'DD Mon YYYY') AS created_label`,
      [email, passwordHash, 'staff'],
    )
    return response.status(201).json(result.rows[0])
  } catch (error) {
    if (error.code === '23505') return response.status(409).json({ error: 'An account with that email already exists.' })
    throw error
  }
})

app.patch('/api/admin/users/:id', requireAuth, requireAdmin, async (request, response) => {
  if (!/^\d+$/.test(request.params.id)) return response.status(400).json({ error: 'Invalid account id.' })
  const updates = request.body
  if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
    return response.status(400).json({ error: 'Provide account updates as a JSON object.' })
  }
  const targetResult = await pool.query(
    'SELECT id, role FROM users WHERE id = $1',
    [request.params.id],
  )
  const target = targetResult.rows[0]
  if (!target) return response.status(404).json({ error: 'Account not found.' })
  if (target.role === 'admin') {
    return response.status(403).json({ error: 'Administrator accounts can only be managed from the backend terminal.' })
  }
  if (String(target.id) === String(request.user.id) && typeof updates.active === 'boolean' && !updates.active) {
    return response.status(400).json({ error: 'You cannot deactivate your own account.' })
  }

  if (typeof updates.active === 'boolean' && Object.keys(updates).length === 1) {
    const result = await pool.query(
      `UPDATE users SET active = $1 WHERE id = $2
       RETURNING id, email, role, active, created_at,
                 to_char(created_at AT TIME ZONE 'Asia/Karachi', 'DD Mon YYYY') AS created_label`,
      [updates.active, target.id],
    )
    return response.json(result.rows[0])
  }

  if (typeof updates.password === 'string' && Object.keys(updates).length === 1) {
    if (updates.password.length < 8 || Buffer.byteLength(updates.password, 'utf8') > 72) {
      return response.status(400).json({ error: 'Password must be at least 8 characters and no more than 72 bytes.' })
    }
    const passwordHash = await bcrypt.hash(updates.password, 12)
    await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, target.id])
    return response.json({ message: 'Password updated.' })
  }

  return response.status(400).json({ error: 'Provide either an active status or a new password.' })
})

app.post('/api/slips', requireAuth, async (request, response) => {
  const name = typeof request.body?.name === 'string' ? request.body.name.trim() : ''
  const flatNumber = typeof request.body?.flatNumber === 'string' ? request.body.flatNumber.trim() : ''
  const month = typeof request.body?.month === 'string' ? request.body.month : ''
  const amountValue = request.body?.amount
  if (!Array.isArray(request.body?.items) || request.body.items.some((item) => typeof item !== 'string')) {
    return response.status(400).json({ error: 'Maintenance items must be provided as a list of text descriptions.' })
  }
  const items = request.body.items.map((item) => item.trim()).filter(Boolean)

  if (name.length < 1 || name.length > 120) {
    return response.status(400).json({ error: 'Resident name is required and must be 120 characters or fewer.' })
  }
  if (flatNumber.length < 1 || flatNumber.length > 40) {
    return response.status(400).json({ error: 'Flat number is required and must be 40 characters or fewer.' })
  }
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    return response.status(400).json({ error: 'Choose a valid maintenance month.' })
  }
  if (items.length < 1 || items.length > 30 || items.some((item) => item.length > 200)) {
    return response.status(400).json({ error: 'Add between 1 and 30 maintenance items, each 200 characters or fewer.' })
  }
  let amount = null
  if (amountValue !== null && amountValue !== undefined && amountValue !== '') {
    amount = Number(amountValue)
    if (!Number.isFinite(amount) || amount < 0 || amount > 9999999999.99 || !/^\d+(\.\d{1,2})?$/.test(String(amountValue))) {
      return response.status(400).json({ error: 'Enter an amount with up to two decimal places.' })
    }
  }

  const client = await pool.connect()
  let document
  let serialNo
  try {
    await client.query('BEGIN')
    const result = await client.query(
      `INSERT INTO slips (resident_name, flat_number, maintenance_month, amount, items, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING serial_no`,
      [name, flatNumber, `${month}-01`, amount, JSON.stringify(items), request.user.id],
    )
    serialNo = result.rows[0].serial_no
    document = await createSlipDocument({
      serial_no: serialNo,
      resident_name: name,
      flat_number: flatNumber,
      maintenance_month: `${month}-01`,
      amount,
      items,
    })
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }

  const fileName = `S_no_${String(serialNo).padStart(5, '0')}.docx`
  response.set({
    'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'Content-Disposition': `attachment; filename="${fileName}"`,
    'Cache-Control': 'no-store',
    'X-Slip-Serial': String(serialNo),
  })
  return response.send(document)
})

app.use('/api', (_request, response) => response.status(404).json({ error: 'API route not found.' }))
if (existsSync(frontendDist)) {
  app.use(express.static(frontendDist))
  app.get(/^(?!\/api).*/, (_request, response) => response.sendFile(resolve(frontendDist, 'index.html')))
}

app.use((error, _request, response, _next) => {
  console.error(error)
  if (response.headersSent) return
  response.status(500).json({ error: 'An unexpected server error occurred.' })
})

try {
  await initializeDatabase()
  app.listen(port, () => console.log(`Maintenance Slip Maker API listening on port ${port}`))
} catch (error) {
  console.error('Could not start the API. Check the PostgreSQL connection and database permissions.', error)
  process.exitCode = 1
}
