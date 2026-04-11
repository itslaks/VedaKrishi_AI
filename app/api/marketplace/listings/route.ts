import { createListing, listingSchema, listingSearchSchema, searchListings } from '@/lib/product-modules'
import { parseJson, withSecurity } from '@/lib/security'

export async function GET(req: Request) {
  return withSecurity(req, { route: '/api/marketplace/listings', methods: ['GET'], rateLimit: { maxByIp: 80, maxByUser: 160 } }, async () => {
    const { searchParams } = new URL(req.url)
    const query = listingSearchSchema.parse({
      crop: searchParams.get('crop') || undefined,
      location: searchParams.get('location') || undefined,
    })
    return Response.json({ listings: await searchListings(query) })
  })
}

export async function POST(req: Request) {
  return withSecurity(req, { route: '/api/marketplace/listings', methods: ['POST'], rateLimit: { maxByIp: 20, maxByUser: 60 } }, async () => {
    const listing = await createListing(await parseJson(req, listingSchema))
    return Response.json({ listing }, { status: 201 })
  })
}
