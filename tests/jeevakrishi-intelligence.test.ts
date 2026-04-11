import { describe, expect, it } from 'vitest'
import { buildJeevaKrishiIntelligence, jeevaKrishiRequestSchema, JEEVAKRISHI_MODEL_REGISTRY } from '@/lib/jeevakrishi-intelligence'

describe('JeevaKrishi Intelligence', () => {
  it('builds lifecycle guidance from farmer crop, soil, and stage input', async () => {
    const input = jeevaKrishiRequestSchema.parse({
      crop: 'rice',
      location: 'Kerala',
      soilType: 'loamy',
      stage: 'flowering',
      budgetInr: 25_000,
      latestUpdate: 'Humidity is high and leaves look pale',
    })

    const output = await buildJeevaKrishiIntelligence(input)

    expect(output.advisor).toBe('JeevaKrishi Intelligence')
    expect(output.lifecycle.crop).toBe('rice')
    expect(output.decisions.length).toBeGreaterThan(0)
    expect(output.alerts.join(' ')).toContain('Flowering')
    expect(output.costSavingStrategies.join(' ')).toContain('Rs.')
  })

  it('exposes agriculture-specialized model adapters without requiring hard-coded keys', async () => {
    const output = await buildJeevaKrishiIntelligence(jeevaKrishiRequestSchema.parse({
      crop: 'mango',
      location: 'Maharashtra',
      soilType: 'black soil',
      stage: 'growth',
    }))

    expect(output.modelCouncil).toHaveLength(JEEVAKRISHI_MODEL_REGISTRY.length)
    expect(output.modelCouncil.map((model) => model.status)).toContain('local-advisory-fallback')
  })
})
