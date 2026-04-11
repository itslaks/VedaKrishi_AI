import { createOrderIntent, orderIntentSchema } from '@/lib/product-modules'
import { parseJson, withSecurity } from '@/lib/security'

export async function POST(req: Request) {
  return withSecurity(req, { route: '/api/marketplace/orders', methods: ['POST'], rateLimit: { maxByIp: 20, maxByUser: 60 } }, async () => {
    // Payments are deliberately abstracted as an intent so brokerage/payment
    // providers can be added without exposing provider secrets to the client.
    const orderIntent = await createOrderIntent(await parseJson(req, orderIntentSchema))
    return Response.json({ orderIntent }, { status: 201 })
  })
}
