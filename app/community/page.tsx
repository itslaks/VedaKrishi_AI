'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Flag, Leaf, MessageCircle, Send, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'

type CommunityPost = {
  id: string
  authorId: string
  crop?: string
  location?: string
  title: string
  body: string
  tags: string[]
  createdAt: string
  comments: Array<{ id: string; authorId: string; body: string; createdAt: string }>
}

export default function CommunityPage() {
  const [posts, setPosts] = useState<CommunityPost[]>([])
  const [form, setForm] = useState({
    authorId: 'farmer-demo',
    title: 'What worked in my field today',
    body: 'Shared a low-cost pest scouting routine and saved one spray this week.',
    crop: 'rice',
    location: 'Kerala',
    tags: 'rice,pest,organic',
  })
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const loadPosts = async () => {
    const response = await fetch('/api/community/posts')
    const data = await response.json()
    setPosts(data.posts || [])
  }

  useEffect(() => {
    let active = true
    fetch('/api/community/posts')
      .then((response) => response.json())
      .then((data) => {
        if (active) setPosts(data.posts || [])
      })
      .catch(() => {
        if (active) setMessage('Could not load community posts.')
      })
    return () => {
      active = false
    }
  }, [])

  const createPost = async () => {
    setIsLoading(true)
    setMessage(null)
    try {
      const response = await fetch('/api/community/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-id': form.authorId },
        body: JSON.stringify({
          authorId: form.authorId,
          title: form.title,
          body: form.body,
          crop: form.crop || undefined,
          location: form.location || undefined,
          tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
        }),
      })
      if (!response.ok) throw new Error('Could not publish the community insight.')
      setMessage('Insight published for the farmer community.')
      await loadPosts()
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setIsLoading(false)
    }
  }

  const reportPost = async (post: CommunityPost) => {
    await fetch('/api/community/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': form.authorId },
      body: JSON.stringify({
        targetType: 'post',
        targetId: post.id,
        reporterId: form.authorId,
        reason: 'Needs moderation review',
      }),
    })
    setMessage('Report sent to moderation review.')
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <TopBar current="Community" />
      <section className="mx-auto max-w-6xl px-5 py-10 md:py-14">
        <div className="max-w-3xl">
          <Badge variant="outline" className="mb-4 border-primary/25 bg-primary/5 text-primary">People Community</Badge>
          <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">Farmer insights from real fields.</h1>
          <p className="mt-5 text-base leading-7 text-muted-foreground md:text-lg">
            Share crop updates, local practices, pest observations, and cost-saving lessons. Reporting hooks keep the space ready for moderation as the network grows.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
          <section className="rounded-lg border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <Send className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold">Post an insight</h2>
            </div>
            <div className="mt-5 grid gap-4">
              <Input value={form.authorId} onChange={(event) => setForm({ ...form, authorId: event.target.value })} placeholder="Farmer ID" />
              <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Title" />
              <Textarea value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} placeholder="Field insight" />
              <div className="grid grid-cols-2 gap-3">
                <Input value={form.crop} onChange={(event) => setForm({ ...form, crop: event.target.value })} placeholder="Crop" />
                <Input value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} placeholder="Location" />
              </div>
              <Input value={form.tags} onChange={(event) => setForm({ ...form, tags: event.target.value })} placeholder="tags comma separated" />
              <Button onClick={createPost} disabled={isLoading} className="rounded-md">
                {isLoading ? 'Publishing...' : 'Publish insight'}
              </Button>
              {message && <p className="text-sm text-muted-foreground">{message}</p>}
            </div>
          </section>

          <section className="grid gap-4">
            {posts.length === 0 ? (
              <div className="rounded-lg border border-border bg-card p-8 text-center">
                <Users className="mx-auto h-10 w-10 text-primary" />
                <h2 className="mt-4 text-2xl font-semibold">No community posts yet.</h2>
                <p className="mt-2 text-sm text-muted-foreground">Publish the first field insight for other farmers.</p>
              </div>
            ) : posts.map((post) => (
              <article key={post.id} className="rounded-lg border border-border bg-card p-5 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  {post.crop && <Badge>{post.crop}</Badge>}
                  {post.location && <Badge variant="secondary">{post.location}</Badge>}
                  {post.tags.map((tag) => <Badge key={tag} variant="outline">{tag}</Badge>)}
                </div>
                <h2 className="mt-4 text-xl font-semibold">{post.title}</h2>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{post.body}</p>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" /> {post.comments.length} comments</span>
                  <button onClick={() => void reportPost(post)} className="flex items-center gap-1 hover:text-destructive">
                    <Flag className="h-3.5 w-3.5" />
                    Report
                  </button>
                </div>
              </article>
            ))}
          </section>
        </div>
      </section>
    </main>
  )
}

function TopBar({ current }: { current: string }) {
  return (
    <div className="border-b border-border bg-primary text-primary-foreground">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-primary-foreground/85 hover:text-primary-foreground">
          <ArrowLeft className="h-4 w-4" />
          VedaKrishi
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <span className="hidden text-primary-foreground/70 sm:inline">{current}</span>
          <Link href="/intelligence" className="text-primary-foreground/85 hover:text-primary-foreground">JeevaKrishi</Link>
          <Link href="/marketplace" className="text-primary-foreground/85 hover:text-primary-foreground">Marketplace</Link>
          <Link href="/chat" className="text-primary-foreground/85 hover:text-primary-foreground">Chat</Link>
        </div>
      </div>
    </div>
  )
}
