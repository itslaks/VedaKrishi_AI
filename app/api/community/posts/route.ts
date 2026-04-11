import { createPost, listPosts, communityPostSchema } from '@/lib/product-modules'
import { parseJson, withSecurity } from '@/lib/security'

export async function GET(req: Request) {
  return withSecurity(req, { route: '/api/community/posts', methods: ['GET'], rateLimit: { maxByIp: 80, maxByUser: 160 } }, async () => {
    return Response.json({ posts: await listPosts() })
  })
}

export async function POST(req: Request) {
  return withSecurity(req, { route: '/api/community/posts', methods: ['POST'], rateLimit: { maxByIp: 20, maxByUser: 60 } }, async () => {
    const post = await createPost(await parseJson(req, communityPostSchema))
    return Response.json({ post }, { status: 201 })
  })
}
