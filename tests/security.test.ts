import { describe, expect, it, beforeEach } from 'vitest'
import { z } from 'zod'
import { boundedString, checkRateLimit, parseJson, resetRateLimitForTests } from '../lib/security'

describe('security helpers', () => {
  beforeEach(() => resetRateLimitForTests())

  it('rejects unknown json fields for strict endpoint schemas', async () => {
    const request = new Request('https://example.test/api', {
      method: 'POST',
      body: JSON.stringify({ name: 'farmer', extra: 'blocked' }),
    })

    await expect(parseJson(request, z.object({ name: boundedString() }).strict())).rejects.toThrow()
  })

  it('blocks unsafe string metacharacters', () => {
    expect(() => boundedString().parse('<script>alert(1)</script>')).toThrow()
  })

  it('returns a standards-friendly 429 with retry headers', async () => {
    const request = new Request('https://example.test/api', {
      headers: { 'x-forwarded-for': '203.0.113.9', 'x-user-id': 'farmer-1' },
    })

    expect(checkRateLimit(request, '/api/test', { windowMs: 60_000, maxByIp: 1, maxByUser: 1 })).toBeUndefined()
    const limited = checkRateLimit(request, '/api/test', { windowMs: 60_000, maxByIp: 1, maxByUser: 1 })

    expect(limited?.status).toBe(429)
    expect(limited?.headers.get('Retry-After')).toBeTruthy()
  })
})
