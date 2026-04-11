import { buildRecommendations, recommendationRequestSchema } from '@/lib/product-modules'
import { parseJson, withSecurity } from '@/lib/security'

export async function POST(req: Request) {
  return withSecurity(req, { route: '/api/recommendations', methods: ['POST'], rateLimit: { maxByIp: 30, maxByUser: 90 } }, async () => {
    // All strings are bounded and operator-like characters are rejected before
    // recommendation logic, preventing prompt/NoSQL/template injection pivots.
    return Response.json(buildRecommendations(await parseJson(req, recommendationRequestSchema)))
  })
}
