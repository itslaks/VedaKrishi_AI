import { z } from 'zod'
import { buildJourney, buildRecommendations, farmerProfileSchema, getForecast, journeyRequestSchema } from '@/lib/product-modules'
import { boundedString, optionalBoundedString } from '@/lib/security'

export const JEEVAKRISHI_MODEL_REGISTRY = [
  {
    id: 'plant-health-vision',
    name: 'Plant Health Vision Adapter',
    specialty: 'leaf disease, pest symptoms, nutrient stress, visual triage',
    envUrl: 'AGRI_VISION_MODEL_URL',
  },
  {
    id: 'crop-stage-advisor',
    name: 'Crop Stage Advisor',
    specialty: 'sowing, growth, flowering, harvest, storage timing',
    envUrl: 'AGRI_TEXT_MODEL_URL',
  },
  {
    id: 'soil-water-optimizer',
    name: 'Soil and Water Optimizer',
    specialty: 'soil type, irrigation timing, input efficiency, cost reduction',
    envUrl: 'AGRI_SOIL_MODEL_URL',
  },
  {
    id: 'tree-orchard-care',
    name: 'Tree and Orchard Care Adapter',
    specialty: 'trees, orchards, pruning, canopy, perennial crop care',
    envUrl: 'AGRI_TREE_MODEL_URL',
  },
  {
    id: 'weather-risk-crop-impact',
    name: 'Weather Impact Forecaster',
    specialty: 'rainfall, wind, pest pressure, spray windows, drainage risk',
    envUrl: 'AGRI_WEATHER_MODEL_URL',
  },
] as const

export const jeevaKrishiRequestSchema = z.object({
  userId: optionalBoundedString(80).default('local-farmer'),
  displayName: optionalBoundedString(120).default('Farmer'),
  crop: boundedString(80),
  location: boundedString(160),
  soilType: boundedString(80),
  stage: journeyRequestSchema.shape.stage,
  farmSizeAcres: z.number().positive().max(10_000).optional(),
  budgetInr: z.number().positive().max(100_000_000).optional(),
  latestUpdate: optionalBoundedString(397),
}).strict()

export type JeevaKrishiRequest = z.infer<typeof jeevaKrishiRequestSchema>

function currentSeason(month = new Date().getMonth() + 1) {
  if (month >= 6 && month <= 10) return 'Kharif' as const
  if (month >= 11 || month <= 3) return 'Rabi' as const
  return 'Zaid' as const
}

function buildProfile(input: JeevaKrishiRequest) {
  return farmerProfileSchema.parse({
    userId: input.userId,
    displayName: input.displayName,
    location: input.location,
    crops: [input.crop],
    farmSizeAcres: input.farmSizeAcres,
    soilType: input.soilType,
    language: 'en',
  })
}

function buildModelCouncil(input: JeevaKrishiRequest) {
  return JEEVAKRISHI_MODEL_REGISTRY.map((model) => {
    const configured = Boolean(process.env[model.envUrl])
    return {
      id: model.id,
      name: model.name,
      specialty: model.specialty,
      status: configured ? 'configured' : 'local-advisory-fallback',
      signal: configured
        ? `Ready to enrich ${input.crop} guidance through ${model.envUrl}.`
        : `Using built-in agronomy heuristics until ${model.envUrl} is configured.`,
    }
  })
}

function buildCostPlan(input: JeevaKrishiRequest) {
  const budget = input.budgetInr
  const base = [
    'Start with soil testing before bulk fertilizer purchase.',
    'Use need-based spraying only after scouting symptoms.',
    'Compare marketplace listings and FPO/co-op rates before buying inputs or selling produce.',
  ]
  if (!budget) return base
  const scoutingReserve = Math.round(budget * 0.08)
  const emergencyReserve = Math.round(budget * 0.12)
  return [
    `Reserve about Rs.${scoutingReserve} for scouting, traps, and diagnosis before pesticide spend.`,
    `Keep Rs.${emergencyReserve} unspent for weather or pest surprises.`,
    ...base,
  ]
}

export async function buildJeevaKrishiIntelligence(input: JeevaKrishiRequest) {
  const profile = buildProfile(input)
  const season = currentSeason()
  const recommendations = buildRecommendations({
    profile,
    season,
    recentActivity: input.latestUpdate ? [input.latestUpdate] : [],
  })
  const journey = buildJourney({
    profile,
    crop: input.crop,
    stage: input.stage,
    latestUpdate: input.latestUpdate,
  })
  const weatherStage = input.stage === 'land-prep' || input.stage === 'storage' ? undefined : input.stage
  const weather = await getForecast({
    location: input.location,
    crop: input.crop,
    stage: weatherStage,
  })
  const modelCouncil = buildModelCouncil(input)
  const alerts = [
    ...journey.alerts,
    ...weather.alerts,
    ...(input.stage === 'flowering' ? ['Flowering stage: avoid harsh sprays during pollinator activity.'] : []),
    ...(input.soilType.toLowerCase().includes('sandy') ? ['Sandy soil: split fertilizer doses and irrigate lightly but more often.'] : []),
  ]

  return {
    advisor: 'JeevaKrishi Intelligence',
    generatedAt: new Date().toISOString(),
    lifecycle: {
      crop: input.crop,
      stage: input.stage,
      location: input.location,
      season,
      soilType: input.soilType,
    },
    decisions: journey.steps.map((step, index) => ({
      step: index + 1,
      action: step,
      reason: index === 0 ? 'Highest leverage action for the current stage.' : 'Keeps the crop plan moving without over-spending.',
    })),
    smartTips: journey.smartTips,
    costSavingStrategies: buildCostPlan(input),
    recommendations: recommendations.recommendations,
    nextBestActions: recommendations.nextBestActions,
    weatherImpact: {
      provider: weather.provider,
      forecast: weather.forecast,
      alerts: weather.alerts,
    },
    alerts,
    modelCouncil,
  }
}
