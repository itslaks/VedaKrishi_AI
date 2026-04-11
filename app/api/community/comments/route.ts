import { addComment, commentSchema } from '@/lib/product-modules'
import { parseJson, withSecurity } from '@/lib/security'

export async function POST(req: Request) {
  return withSecurity(req, { route: '/api/community/comments', methods: ['POST'], rateLimit: { maxByIp: 30, maxByUser: 90 } }, async () => {
    const comment = await addComment(await parseJson(req, commentSchema))
    return Response.json({ comment }, { status: 201 })
  })
}
