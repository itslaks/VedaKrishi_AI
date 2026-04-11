import { buildJourney, journeyRequestSchema } from '@/lib/product-modules'
import { parseJson, withSecurity } from '@/lib/security'

export async function POST(req: Request) {
  return withSecurity(req, { route: '/api/journey', methods: ['POST'], rateLimit: { maxByIp: 30, maxByUser: 90 } }, async () => {
    return Response.json(buildJourney(await parseJson(req, journeyRequestSchema)))
  })
}
