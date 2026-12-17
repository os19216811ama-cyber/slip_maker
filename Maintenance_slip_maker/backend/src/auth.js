import jwt from 'jsonwebtoken'

export function createToken(user) {
  return jwt.sign(
    { sub: String(user.id), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '8h' },
  )
}

export async function requireAuth(request, response, next) {
  const authorization = request.get('authorization') || ''
  const [scheme, token] = authorization.split(' ')

  if (scheme !== 'Bearer' || !token) {
    return response.status(401).json({ error: 'Please sign in to continue.' })
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    if (typeof payload === 'string' || !payload.sub) {
      return response.status(401).json({ error: 'Your session is invalid. Please sign in again.' })
    }

    const result = await request.app.locals.db.query(
      'SELECT id, email, role, active FROM users WHERE id = $1',
      [payload.sub],
    )
    const user = result.rows[0]
    if (!user || !user.active) {
      return response.status(401).json({ error: 'Your account is inactive or no longer exists.' })
    }

    request.user = user
    return next()
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return response.status(401).json({ error: 'Your session has expired. Please sign in again.' })
    }
    return next(error)
  }
}

export function requireAdmin(request, response, next) {
  if (request.user?.role !== 'admin') {
    return response.status(403).json({ error: 'Administrator access is required.' })
  }
  return next()
}
