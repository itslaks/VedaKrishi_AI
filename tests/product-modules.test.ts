import { beforeEach, describe, expect, it } from 'vitest'
import {
  addComment,
  buildJourney,
  buildRecommendations,
  createListing,
  createOrderIntent,
  createPost,
  farmerProfileSchema,
  getForecast,
  resetProductStoresForTests,
  searchListings,
} from '../lib/product-modules'

const profile = farmerProfileSchema.parse({
  userId: 'farmer-1',
  displayName: 'Asha',
  location: 'Kerala',
  crops: ['rice', 'banana'],
  farmSizeAcres: 2,
  soilType: 'loamy',
  language: 'en',
})

describe('farmer product modules', () => {
  beforeEach(async () => resetProductStoresForTests())

  it('creates community posts and comments', async () => {
    const post = await createPost({
      authorId: profile.userId,
      title: 'Rice transplanting insight',
      body: 'Raised nursery beds saved water this week.',
      crop: 'rice',
      location: 'Kerala',
      tags: ['rice'],
    })

    const comment = await addComment({ postId: post.id, authorId: 'farmer-2', body: 'Helpful update.' })
    expect(comment.postId).toBe(post.id)
  })

  it('builds recommendations and journey guidance from a profile', () => {
    const recommendations = buildRecommendations({ profile, recentActivity: ['Asked about pest traps'] })
    const journey = buildJourney({ profile, crop: 'rice', stage: 'sowing' })

    expect(recommendations.nextBestActions.length).toBeGreaterThan(0)
    expect(journey.steps.join(' ')).toContain('Treat seed')
  })

  it('produces weather alerts and marketplace order intents', async () => {
    const forecast = await getForecast({ location: 'Kerala', crop: 'rice', stage: 'flowering' })
    const listing = await createListing({
      sellerId: profile.userId,
      crop: 'rice',
      location: 'Kerala',
      quantityKg: 1000,
      expectedPricePerKg: 32,
      description: 'Clean sorted paddy',
    })
    const orderIntent = await createOrderIntent({ listingId: listing.id, buyerId: 'buyer-1', quantityKg: 200 })

    expect(forecast.alerts.length).toBeGreaterThan(0)
    expect((await searchListings({ crop: 'rice' }))[0].id).toBe(listing.id)
    expect(orderIntent.paymentProvider).toBe('future-interface')
  })
})
