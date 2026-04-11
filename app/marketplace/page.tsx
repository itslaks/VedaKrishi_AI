'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Handshake, Leaf, MessageSquare, Search, ShieldCheck, ShoppingBag } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'

type Listing = {
  id: string
  sellerId: string
  crop: string
  location: string
  quantityKg: number
  expectedPricePerKg: number
  description?: string
  brokerageBps: number
  status: string
}

export default function MarketplacePage() {
  const [listings, setListings] = useState<Listing[]>([])
  const [query, setQuery] = useState({ crop: '', location: '' })
  const [form, setForm] = useState({
    sellerId: 'farmer-demo',
    crop: 'rice',
    location: 'Kerala',
    quantityKg: '1000',
    expectedPricePerKg: '32',
    description: 'Clean sorted paddy ready for local buyers',
  })
  const [message, setMessage] = useState<string | null>(null)
  const totalValue = useMemo(() => {
    const quantity = Number(form.quantityKg || 0)
    const price = Number(form.expectedPricePerKg || 0)
    return Math.round(quantity * price)
  }, [form.expectedPricePerKg, form.quantityKg])

  const loadListings = async () => {
    const params = new URLSearchParams()
    if (query.crop) params.set('crop', query.crop)
    if (query.location) params.set('location', query.location)
    const response = await fetch(`/api/marketplace/listings?${params.toString()}`)
    const data = await response.json()
    setListings(data.listings || [])
  }

  useEffect(() => {
    let active = true
    fetch('/api/marketplace/listings')
      .then((response) => response.json())
      .then((data) => {
        if (active) setListings(data.listings || [])
      })
      .catch(() => {
        if (active) setMessage('Could not load marketplace listings.')
      })
    return () => {
      active = false
    }
  }, [])

  const createListing = async () => {
    setMessage(null)
    const response = await fetch('/api/marketplace/listings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': form.sellerId },
      body: JSON.stringify({
        sellerId: form.sellerId,
        crop: form.crop,
        location: form.location,
        quantityKg: Number(form.quantityKg),
        expectedPricePerKg: Number(form.expectedPricePerKg),
        description: form.description,
      }),
    })
    if (!response.ok) {
      setMessage('Could not create listing.')
      return
    }
    setMessage('Listing created with low brokerage discovery.')
    await loadListings()
  }

  const createIntent = async (listing: Listing) => {
    const response = await fetch('/api/marketplace/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': 'buyer-demo' },
      body: JSON.stringify({
        listingId: listing.id,
        buyerId: 'buyer-demo',
        quantityKg: Math.min(100, listing.quantityKg),
        note: 'Interested in buying a sample quantity and discussing transport.',
      }),
    })
    setMessage(response.ok ? 'Buying intent created. Payments stay optional behind the interface.' : 'Could not create buying intent.')
  }

  const sendMessage = async (listing: Listing) => {
    const response = await fetch('/api/marketplace/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': 'buyer-demo' },
      body: JSON.stringify({
        listingId: listing.id,
        senderId: 'buyer-demo',
        recipientId: listing.sellerId,
        message: 'Can we discuss quality, pickup date, and final price?',
      }),
    })
    setMessage(response.ok ? 'Message sent to the seller thread.' : 'Could not send message.')
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="border-b border-border bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-primary-foreground/85 hover:text-primary-foreground">
            <ArrowLeft className="h-4 w-4" />
            VedaKrishi
          </Link>
          <Link href="/community" className="text-sm text-primary-foreground/85 hover:text-primary-foreground">Community</Link>
        </div>
      </div>

      <section className="mx-auto max-w-6xl px-5 py-10 md:py-14">
        <div className="max-w-3xl">
          <Badge variant="outline" className="mb-4 border-primary/25 bg-primary/5 text-primary">Low-brokerage marketplace</Badge>
          <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">Connect farmers and buyers directly.</h1>
          <p className="mt-5 text-base leading-7 text-muted-foreground md:text-lg">
            Create listings, search produce, express ordering intent, and message sellers while keeping payments optional behind an interface.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
          <section className="rounded-lg border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold">Create listing</h2>
            </div>
            <div className="mt-5 grid gap-4">
              <Input value={form.sellerId} onChange={(event) => setForm({ ...form, sellerId: event.target.value })} placeholder="Seller ID" />
              <div className="grid grid-cols-2 gap-3">
                <Input value={form.crop} onChange={(event) => setForm({ ...form, crop: event.target.value })} placeholder="Crop" />
                <Input value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} placeholder="Location" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input type="number" value={form.quantityKg} onChange={(event) => setForm({ ...form, quantityKg: event.target.value })} placeholder="Quantity kg" />
                <Input type="number" value={form.expectedPricePerKg} onChange={(event) => setForm({ ...form, expectedPricePerKg: event.target.value })} placeholder="Price/kg" />
              </div>
              <Textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Quality, harvest date, transport notes" />
              <div className="rounded-lg border border-border bg-background p-3 text-sm">
                Estimated listing value: <span className="font-semibold">Rs.{totalValue}</span>
              </div>
              <Button onClick={createListing} className="rounded-md">Publish listing</Button>
              {message && <p className="text-sm text-muted-foreground">{message}</p>}
            </div>
          </section>

          <section className="space-y-5">
            <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
              <div className="flex items-center gap-2">
                <Search className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">Search produce</h2>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                <Input value={query.crop} onChange={(event) => setQuery({ ...query, crop: event.target.value })} placeholder="Crop" />
                <Input value={query.location} onChange={(event) => setQuery({ ...query, location: event.target.value })} placeholder="Location" />
                <Button onClick={loadListings} className="rounded-md">Search</Button>
              </div>
            </div>

            <div className="grid gap-4">
              {listings.length === 0 ? (
                <div className="rounded-lg border border-border bg-card p-8 text-center">
                  <Leaf className="mx-auto h-10 w-10 text-primary" />
                  <h2 className="mt-4 text-2xl font-semibold">No listings yet.</h2>
                  <p className="mt-2 text-sm text-muted-foreground">Create the first produce listing for local buyers.</p>
                </div>
              ) : listings.map((listing) => (
                <article key={listing.id} className="rounded-lg border border-border bg-card p-5 shadow-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{listing.crop}</Badge>
                    <Badge variant="secondary">{listing.location}</Badge>
                    <Badge variant="outline">{listing.status}</Badge>
                    <Badge variant="outline">{listing.brokerageBps / 100}% brokerage hook</Badge>
                  </div>
                  <div className="mt-4 grid gap-3 md:grid-cols-3">
                    <Metric label="Quantity" value={`${listing.quantityKg} kg`} />
                    <Metric label="Expected price" value={`Rs.${listing.expectedPricePerKg}/kg`} />
                    <Metric label="Seller" value={listing.sellerId} />
                  </div>
                  {listing.description && <p className="mt-4 text-sm leading-6 text-muted-foreground">{listing.description}</p>}
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
                    <Button onClick={() => void createIntent(listing)} className="rounded-md">
                      <Handshake className="mr-2 h-4 w-4" />
                      Create intent
                    </Button>
                    <Button onClick={() => void sendMessage(listing)} variant="outline" className="rounded-md">
                      <MessageSquare className="mr-2 h-4 w-4" />
                      Message seller
                    </Button>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Ratings and disputes are hooked for moderation.
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </section>
    </main>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-background p-3">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-semibold">{value}</p>
    </div>
  )
}
