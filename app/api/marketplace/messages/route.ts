import { createMarketplaceMessage, marketplaceMessageSchema } from '@/lib/product-modules'
import { parseJson, withSecurity } from '@/lib/security'

export async function POST(req: Request) {
  return withSecurity(req, { route: '/api/marketplace/messages', methods: ['POST'], rateLimit: { maxByIp: 30, maxByUser: 90 } }, async () => {
    const message = await createMarketplaceMessage(await parseJson(req, marketplaceMessageSchema))
    return Response.json({ message }, { status: 201 })
  })
}
