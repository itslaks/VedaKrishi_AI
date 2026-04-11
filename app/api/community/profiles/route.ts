import { listProfiles, upsertProfile, farmerProfileSchema } from '@/lib/product-modules'
import { parseJson, withSecurity } from '@/lib/security'

export async function GET(req: Request) {
  return withSecurity(req, { route: '/api/community/profiles', methods: ['GET'], rateLimit: { maxByIp: 60, maxByUser: 120 } }, async () => {
    return Response.json({ profiles: await listProfiles() })
  })
}

export async function POST(req: Request) {
  return withSecurity(req, { route: '/api/community/profiles', methods: ['POST'], rateLimit: { maxByIp: 20, maxByUser: 60 } }, async () => {
    // Strict schema rejects extra fields so profile data cannot smuggle script,
    // NoSQL operators, or unreviewed trust-boundary attributes.
    const profile = await parseJson(req, farmerProfileSchema)
    return Response.json(await upsertProfile(profile), { status: 201 })
  })
}
