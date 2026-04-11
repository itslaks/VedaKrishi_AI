import { reportContent, reportSchema } from '@/lib/product-modules'
import { parseJson, withSecurity } from '@/lib/security'

export async function POST(req: Request) {
  return withSecurity(req, { route: '/api/community/reports', methods: ['POST'], rateLimit: { maxByIp: 10, maxByUser: 30 } }, async () => {
    const report = await reportContent(await parseJson(req, reportSchema))
    return Response.json({ report }, { status: 201 })
  })
}
