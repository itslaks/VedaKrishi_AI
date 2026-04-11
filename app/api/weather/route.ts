import { getForecast, weatherRequestSchema } from '@/lib/product-modules'
import { parseJson, withSecurity } from '@/lib/security'

export async function POST(req: Request) {
  return withSecurity(req, { route: '/api/weather', methods: ['POST'], rateLimit: { maxByIp: 40, maxByUser: 120 } }, async () => {
    return Response.json(await getForecast(await parseJson(req, weatherRequestSchema)))
  })
}
