import { z } from 'zod'
import { boundedString, languageSchema, optionalBoundedString } from '@/lib/security'
import { getItem, readCollection, resetPersistentStoreForTests, upsertItem } from '@/lib/server-db'

export const farmerProfileSchema = z.object({
  userId: boundedString(80),
  displayName: boundedString(120),
  location: boundedString(160),
  crops: z.array(boundedString(80)).max(12),
  farmSizeAcres: z.number().positive().max(10_000).optional(),
  soilType: optionalBoundedString(80),
  language: languageSchema.default('en'),
}).strict()

export const communityPostSchema = z.object({
  authorId: boundedString(80),
  crop: optionalBoundedString(80),
  location: optionalBoundedString(160),
  title: boundedString(160),
  body: boundedString(397),
  tags: z.array(boundedString(40)).max(8).default([]),
}).strict()

export const commentSchema = z.object({
  postId: boundedString(80),
  authorId: boundedString(80),
  body: boundedString(397),
}).strict()

export const reportSchema = z.object({
  targetType: z.enum(['profile', 'post', 'comment', 'listing', 'message']),
  targetId: boundedString(80),
  reporterId: boundedString(80),
  reason: boundedString(240),
}).strict()

export const recommendationRequestSchema = z.object({
  profile: farmerProfileSchema,
  season: z.enum(['Kharif', 'Rabi', 'Zaid']).optional(),
  recentActivity: z.array(boundedString(160)).max(10).default([]),
}).strict()

export const journeyRequestSchema = z.object({
  profile: farmerProfileSchema,
  crop: boundedString(80),
  stage: z.enum(['planning', 'land-prep', 'sowing', 'growth', 'flowering', 'harvest', 'storage']),
  latestUpdate: optionalBoundedString(397),
}).strict()

export const weatherRequestSchema = z.object({
  location: boundedString(160),
  crop: optionalBoundedString(80),
  stage: z.enum(['planning', 'sowing', 'growth', 'flowering', 'harvest']).optional(),
}).strict()

export const listingSchema = z.object({
  sellerId: boundedString(80),
  crop: boundedString(80),
  location: boundedString(160),
  quantityKg: z.number().positive().max(1_000_000),
  expectedPricePerKg: z.number().positive().max(1_000_000),
  description: optionalBoundedString(397),
}).strict()

export const listingSearchSchema = z.object({
  crop: optionalBoundedString(80),
  location: optionalBoundedString(160),
}).strict()

export const orderIntentSchema = z.object({
  listingId: boundedString(80),
  buyerId: boundedString(80),
  quantityKg: z.number().positive().max(1_000_000),
  note: optionalBoundedString(397),
}).strict()

export const marketplaceMessageSchema = z.object({
  listingId: boundedString(80),
  senderId: boundedString(80),
  recipientId: boundedString(80),
  message: boundedString(397),
}).strict()

type FarmerProfile = z.infer<typeof farmerProfileSchema>
type CommunityPost = z.infer<typeof communityPostSchema> & { id: string; comments: Array<z.infer<typeof commentSchema> & { id: string; createdAt: string }>; createdAt: string; moderationStatus: 'visible' | 'reported' }
type Report = z.infer<typeof reportSchema> & { id: string; createdAt: string; moderationQueue: string }
type Listing = z.infer<typeof listingSchema> & { id: string; status: 'open' | 'reserved'; createdAt: string; brokerageBps: number; ratingsHook: string }
type OrderIntent = z.infer<typeof orderIntentSchema> & { id: string; status: 'intent_created'; paymentProvider: 'future-interface'; createdAt: string }
type MarketplaceMessage = z.infer<typeof marketplaceMessageSchema> & { id: string; createdAt: string; disputeHook: string }

function id(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function currentSeason(month = new Date().getMonth() + 1) {
  if (month >= 6 && month <= 10) return 'Kharif'
  if (month >= 11 || month <= 3) return 'Rabi'
  return 'Zaid'
}

export async function upsertProfile(profile: FarmerProfile) {
  await upsertItem('profiles', profile.userId, profile)
  return { profile, saved: true, storage: process.env.DATABASE_URL ? 'postgres' as const : 'json-file' as const }
}

export async function listProfiles() {
  return readCollection<FarmerProfile>('profiles')
}

export async function createPost(input: z.infer<typeof communityPostSchema>) {
  const post: CommunityPost = { ...input, id: id('post'), comments: [], createdAt: new Date().toISOString(), moderationStatus: 'visible' }
  return upsertItem('posts', post.id, post)
}

export async function listPosts() {
  return readCollection<CommunityPost>('posts')
}

export async function addComment(input: z.infer<typeof commentSchema>) {
  const post = await getItem<CommunityPost>('posts', input.postId)
  if (!post) throw new Error('Post not found')
  const comment = { ...input, id: id('comment'), createdAt: new Date().toISOString() }
  post.comments.push(comment)
  await upsertItem('posts', post.id, post)
  return comment
}

export async function reportContent(input: z.infer<typeof reportSchema>) {
  const report: Report = { ...input, id: id('report'), createdAt: new Date().toISOString(), moderationQueue: 'community-safety-review' }
  return upsertItem('reports', report.id, report)
}

export function buildRecommendations(input: z.infer<typeof recommendationRequestSchema>) {
  const season = input.season || currentSeason()
  const [primaryCrop = 'seasonal vegetables'] = input.profile.crops
  const soil = input.profile.soilType || 'local soil'
  return {
    season,
    profileSummary: `${input.profile.location} farmer growing ${input.profile.crops.join(', ')}`,
    recommendations: [
      { type: 'crop', title: `${season} fit: ${primaryCrop}`, action: `Confirm seed variety for ${primaryCrop} with the nearest KVK before sowing.`, confidence: 'medium' },
      { type: 'input', title: 'Soil-first input plan', action: `Use soil testing before fertilizer purchase for ${soil}; avoid blanket NPK spending.`, confidence: 'high' },
      { type: 'practice', title: 'Water and pest watch', action: 'Inspect twice weekly; use yellow sticky traps and irrigate early morning where possible.', confidence: 'medium' },
    ],
    nextBestActions: [
      'Update crop stage after the next field visit.',
      'Upload a leaf or soil photo if symptoms appear.',
      'Compare local listing prices before selling.',
    ],
  }
}

export function buildJourney(input: z.infer<typeof journeyRequestSchema>) {
  const stageTips: Record<typeof input.stage, string[]> = {
    planning: ['Check seed availability and soil-test dates.', 'Estimate input budget before buying.'],
    'land-prep': ['Level the field to save irrigation water.', 'Add compost or FYM where available.'],
    sowing: ['Treat seed before sowing.', 'Keep spacing consistent to reduce disease pressure.'],
    growth: ['Scout for pests every 3-4 days.', 'Avoid over-irrigation to protect roots.'],
    flowering: ['Do not spray during high wind or rain.', 'Protect pollinators by spraying late evening only when needed.'],
    harvest: ['Harvest at crop-specific moisture.', 'Keep produce shaded and ventilated.'],
    storage: ['Dry produce before bagging.', 'Use pallets to keep sacks off wet floors.'],
  }
  return {
    crop: input.crop,
    stage: input.stage,
    steps: stageTips[input.stage],
    smartTips: ['Use local KVK advice for pesticide dose.', 'Record spending after every input purchase.'],
    costSavingTips: ['Buy inputs through FPO/co-op where practical.', 'Prefer need-based sprays over calendar sprays.'],
    alerts: input.latestUpdate ? [`Review farmer update: ${input.latestUpdate}`] : ['No urgent farmer update recorded.'],
  }
}

export async function getForecast(input: z.infer<typeof weatherRequestSchema>) {
  const rainfallChance = input.location.toLowerCase().includes('kerala') ? 72 : 34
  const windKph = rainfallChance > 60 ? 28 : 12
  const pestRisk = rainfallChance > 60 && input.stage === 'flowering' ? 'high' : rainfallChance > 50 ? 'medium' : 'low'
  return {
    provider: 'local-heuristic-provider',
    location: input.location,
    forecast: [
      { day: 'today', condition: rainfallChance > 60 ? 'rain likely' : 'partly cloudy', rainfallChance, windKph },
      { day: 'tomorrow', condition: 'mixed', rainfallChance: Math.max(10, rainfallChance - 12), windKph: Math.max(6, windKph - 6) },
    ],
    alerts: [
      ...(rainfallChance > 65 ? ['Rainfall alert: delay pesticide spraying and check drainage.'] : []),
      ...(windKph > 25 ? ['Wind alert: avoid spraying during gusty conditions.'] : []),
      ...(pestRisk !== 'low' ? [`Pest-risk heuristic: ${pestRisk}; scout lower leaves and humid patches.`] : []),
    ],
  }
}

export async function createListing(input: z.infer<typeof listingSchema>) {
  const listing: Listing = { ...input, id: id('listing'), status: 'open', createdAt: new Date().toISOString(), brokerageBps: 50, ratingsHook: 'post-trade-rating' }
  return upsertItem('listings', listing.id, listing)
}

export async function searchListings(input: z.infer<typeof listingSearchSchema>) {
  const listings = await readCollection<Listing>('listings')
  return listings.filter((listing) => {
    if (input.crop && !listing.crop.toLowerCase().includes(input.crop.toLowerCase())) return false
    if (input.location && !listing.location.toLowerCase().includes(input.location.toLowerCase())) return false
    return true
  }).slice(0, 50)
}

export async function createOrderIntent(input: z.infer<typeof orderIntentSchema>) {
  const listing = await getItem<Listing>('listings', input.listingId)
  if (!listing) throw new Error('Listing not found')
  const intent: OrderIntent = { ...input, id: id('intent'), status: 'intent_created', paymentProvider: 'future-interface', createdAt: new Date().toISOString() }
  return upsertItem('orderIntents', intent.id, intent)
}

export async function createMarketplaceMessage(input: z.infer<typeof marketplaceMessageSchema>) {
  const listing = await getItem<Listing>('listings', input.listingId)
  if (!listing) throw new Error('Listing not found')
  const message: MarketplaceMessage = { ...input, id: id('message'), createdAt: new Date().toISOString(), disputeHook: 'marketplace-dispute-review' }
  return upsertItem('messages', message.id, message)
}

export async function resetProductStoresForTests() {
  await resetPersistentStoreForTests()
}
