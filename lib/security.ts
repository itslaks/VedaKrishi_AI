import { createHash } from 'crypto'
import { z } from 'zod'

export type RateLimitOptions = {
  windowMs: number
  maxByIp: number
  maxByUser?: number
}

type Bucket = {
  count: number
  resetAt: number
}

export type SecurityOptions = {
  route: string
  methods?: string[]
  rateLimit?: Partial<RateLimitOptions>
}

const DEFAULT_LIMIT: RateLimitOptions = {
  windowMs: 60_000,
  maxByIp: 60,
  maxByUser: 120,
}

const buckets = new Map<string, Bucket>()

export const languageSchema = z.enum([
  'en', 'hi', 'ta', 'te', 'kn', 'ml', 'bn', 'mr', 'gu', 'pa', 'or', 'as', 'de', 'fr', 'es',
])

export function boundedString(max = 397) {
  return z.string()
    .trim()
    .min(1)
    .max(max)
    .refine((value) => !/[<>{}`$\\]/.test(value), {
      message: 'Unsafe characters are not allowed',
    })
}

export function optionalBoundedString(max = 397) {
  return boundedString(max).optional()
}

export function jsonError(status: number, code: string, message: string, headers?: HeadersInit) {
  return Response.json(
    { error: { code, message } },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        ...headers,
      },
    },
  )
}

export function getClientIp(request: Request) {
  const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwardedFor || request.headers.get('x-real-ip') || 'unknown'
}

export function getUserIdentity(request: Request) {
  const declaredUser = request.headers.get('x-user-id')
  const bearer = request.headers.get('authorization')

  // Hash header-derived identity so rate-limit keys never store user secrets or bearer tokens.
  const raw = declaredUser || bearer
  if (!raw || raw.length > 397) return undefined
  return createHash('sha256').update(raw).digest('hex')
}

function hitBucket(key: string, options: RateLimitOptions) {
  const now = Date.now()
  const existing = buckets.get(key)
  if (!existing || existing.resetAt <= now) {
    const next = { count: 1, resetAt: now + options.windowMs }
    buckets.set(key, next)
    return { allowed: true, remaining: Math.max(0, key.includes(':user:') ? (options.maxByUser ?? options.maxByIp) - 1 : options.maxByIp - 1), resetAt: next.resetAt }
  }

  existing.count += 1
  const limit = key.includes(':user:') ? (options.maxByUser ?? options.maxByIp) : options.maxByIp
  return { allowed: existing.count <= limit, remaining: Math.max(0, limit - existing.count), resetAt: existing.resetAt }
}

export function checkRateLimit(request: Request, route: string, overrides?: Partial<RateLimitOptions>) {
  const options = { ...DEFAULT_LIMIT, ...overrides }
  const ipKey = `${route}:ip:${getClientIp(request)}`
  const user = getUserIdentity(request)
  const userKey = user ? `${route}:user:${user}` : undefined

  const ipResult = hitBucket(ipKey, options)
  const userResult = userKey ? hitBucket(userKey, options) : undefined
  const blocked = !ipResult.allowed ? ipResult : userResult && !userResult.allowed ? userResult : undefined

  if (!blocked) return undefined

  const retryAfter = Math.max(1, Math.ceil((blocked.resetAt - Date.now()) / 1000)).toString()
  return jsonError(429, 'rate_limited', 'Too many requests. Please retry after the indicated delay.', {
    'Retry-After': retryAfter,
    'RateLimit-Limit': String(options.maxByIp),
    'RateLimit-Remaining': '0',
    'RateLimit-Reset': String(Math.ceil(blocked.resetAt / 1000)),
  })
}

export async function withSecurity(
  request: Request,
  options: SecurityOptions,
  handler: () => Promise<Response>,
) {
  if (options.methods && !options.methods.includes(request.method)) {
    return jsonError(405, 'method_not_allowed', 'Method not allowed.', { Allow: options.methods.join(', ') })
  }

  const limited = checkRateLimit(request, options.route, options.rateLimit)
  if (limited) return limited

  try {
    return await handler()
  } catch (error) {
    const message = error instanceof z.ZodError
      ? 'Invalid request input.'
      : error instanceof SyntaxError
        ? 'Invalid request body.'
        : 'Request failed.'
    const status = error instanceof z.ZodError || error instanceof SyntaxError ? 400 : 500
    return jsonError(status, status === 400 ? 'bad_request' : 'server_error', message)
  }
}

export async function parseJson<TSchema extends z.ZodTypeAny>(request: Request, schema: TSchema): Promise<z.output<TSchema>> {
  const body = await request.json()
  return schema.parse(body)
}

export function resetRateLimitForTests() {
  buckets.clear()
}

// Prevent prototype pollution and deserialization surprises in AI SDK message payloads.
export function assertSafePlainInput(value: unknown, maxStringLength = 397, depth = 0): void {
  if (depth > 8) throw new Error('Input is too deeply nested')
  if (typeof value === 'string') {
    if (value.length > maxStringLength) throw new Error('Input string is too long')
    if (/[<>{}`$\\]/.test(value)) throw new Error('Unsafe characters are not allowed')
    return
  }
  if (!value || typeof value !== 'object') return
  if (Array.isArray(value)) {
    if (value.length > 50) throw new Error('Input array is too large')
    value.forEach((item) => assertSafePlainInput(item, maxStringLength, depth + 1))
    return
  }
  const objectValue = value as Record<string, unknown>
  for (const key of Object.keys(objectValue)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      throw new Error('Unsafe object key is not allowed')
    }
    assertSafePlainInput(objectValue[key], maxStringLength, depth + 1)
  }
}
