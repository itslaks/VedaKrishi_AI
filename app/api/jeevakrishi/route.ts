import { buildJeevaKrishiIntelligence, jeevaKrishiRequestSchema } from '@/lib/jeevakrishi-intelligence'
import { parseJson, withSecurity } from '@/lib/security'

export async function POST(req: Request) {
  return withSecurity(req, {
    route: '/api/jeevakrishi',
    methods: ['POST'],
    rateLimit: { maxByIp: 30, maxByUser: 90, windowMs: 60_000 },
  }, async () => {
    // JeevaKrishi combines farmer profile, crop stage, soil, and weather inputs.
    // The strict schema blocks unknown fields and bounds strings before those
    // values can influence recommendations or optional agri-model adapters.
    const input = await parseJson(req, jeevaKrishiRequestSchema)
    return Response.json(await buildJeevaKrishiIntelligence(input))
  })
}
