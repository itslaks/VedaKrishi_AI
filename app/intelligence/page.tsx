'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Bell, Brain, CloudRain, Leaf, PiggyBank, Route, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'

type IntelligenceResponse = {
  advisor: string
  lifecycle: {
    crop: string
    stage: string
    location: string
    season: string
    soilType: string
  }
  decisions: Array<{ step: number; action: string; reason: string }>
  smartTips: string[]
  costSavingStrategies: string[]
  nextBestActions: string[]
  alerts: string[]
  weatherImpact: {
    forecast: Array<{ day: string; condition: string; rainfallChance: number; windKph: number }>
    alerts: string[]
  }
  modelCouncil: Array<{ name: string; specialty: string; status: string; signal: string }>
}

const stages = ['planning', 'land-prep', 'sowing', 'growth', 'flowering', 'harvest', 'storage']

export default function IntelligencePage() {
  const [form, setForm] = useState({
    crop: 'rice',
    location: 'Kerala',
    soilType: 'loamy',
    stage: 'growth',
    farmSizeAcres: '2',
    budgetInr: '25000',
    latestUpdate: 'Leaves are slightly pale after two rainy days',
  })
  const [result, setResult] = useState<IntelligenceResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const runAdvisor = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/jeevakrishi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crop: form.crop,
          location: form.location,
          soilType: form.soilType,
          stage: form.stage,
          farmSizeAcres: form.farmSizeAcres ? Number(form.farmSizeAcres) : undefined,
          budgetInr: form.budgetInr ? Number(form.budgetInr) : undefined,
          latestUpdate: form.latestUpdate || undefined,
        }),
      })
      if (!response.ok) throw new Error('JeevaKrishi could not generate guidance right now.')
      setResult(await response.json())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="border-b border-border bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-primary-foreground/85 hover:text-primary-foreground">
            <ArrowLeft className="h-4 w-4" />
            VedaKrishi
          </Link>
          <Link href="/chat" className="text-sm text-primary-foreground/85 hover:text-primary-foreground">Ask AI</Link>
        </div>
      </div>

      <section className="mx-auto max-w-6xl px-5 py-10 md:py-14">
        <div className="max-w-3xl">
          <Badge variant="outline" className="mb-4 border-primary/25 bg-primary/5 text-primary">JeevaKrishi Intelligence</Badge>
          <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">Your crop lifecycle command center.</h1>
          <p className="mt-5 text-base leading-7 text-muted-foreground md:text-lg">
            Enter the crop, soil, stage, location, and latest field update. JeevaKrishi turns it into decisions, alerts, weather impact, cost-saving moves, and next best actions.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[420px_minmax(0,1fr)]">
          <section className="rounded-lg border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold">Farmer context</h2>
            </div>

            <div className="mt-5 grid gap-4">
              <label className="grid gap-2 text-sm font-medium">
                Crop
                <Input value={form.crop} onChange={(event) => setForm({ ...form, crop: event.target.value })} />
              </label>
              <label className="grid gap-2 text-sm font-medium">
                Location
                <Input value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} />
              </label>
              <label className="grid gap-2 text-sm font-medium">
                Soil type
                <Input value={form.soilType} onChange={(event) => setForm({ ...form, soilType: event.target.value })} />
              </label>
              <label className="grid gap-2 text-sm font-medium">
                Stage
                <select
                  value={form.stage}
                  onChange={(event) => setForm({ ...form, stage: event.target.value })}
                  className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {stages.map((stage) => <option key={stage} value={stage}>{stage}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="grid gap-2 text-sm font-medium">
                  Acres
                  <Input type="number" min="0" value={form.farmSizeAcres} onChange={(event) => setForm({ ...form, farmSizeAcres: event.target.value })} />
                </label>
                <label className="grid gap-2 text-sm font-medium">
                  Budget INR
                  <Input type="number" min="0" value={form.budgetInr} onChange={(event) => setForm({ ...form, budgetInr: event.target.value })} />
                </label>
              </div>
              <label className="grid gap-2 text-sm font-medium">
                Latest field update
                <Textarea value={form.latestUpdate} onChange={(event) => setForm({ ...form, latestUpdate: event.target.value })} />
              </label>
              <Button onClick={runAdvisor} disabled={isLoading} className="rounded-md">
                {isLoading ? 'Thinking...' : 'Generate lifecycle plan'}
              </Button>
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
          </section>

          <section className="min-h-[520px] rounded-lg border border-border bg-card p-5 shadow-sm">
            {!result ? (
              <div className="flex min-h-[480px] flex-col items-center justify-center text-center">
                <Leaf className="h-12 w-12 text-primary" />
                <h2 className="mt-4 text-2xl font-semibold">Ready when your field is.</h2>
                <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
                  Run JeevaKrishi to get step-by-step decisions, smart tips, model signals, and weather-aware alerts in one place.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{result.lifecycle.crop}</Badge>
                  <Badge variant="secondary">{result.lifecycle.stage}</Badge>
                  <Badge variant="outline">{result.lifecycle.season}</Badge>
                  <Badge variant="outline">{result.lifecycle.soilType}</Badge>
                </div>

                <InsightBlock icon={Route} title="Step-by-step decisions" items={result.decisions.map((item) => `${item.step}. ${item.action} ${item.reason}`)} />
                <InsightBlock icon={Sparkles} title="Smart tips" items={result.smartTips} />
                <InsightBlock icon={PiggyBank} title="Cost-saving strategies" items={result.costSavingStrategies} />
                <InsightBlock icon={Bell} title="Alerts and next actions" items={[...result.alerts, ...result.nextBestActions]} />
                <InsightBlock
                  icon={CloudRain}
                  title="Weather impact"
                  items={result.weatherImpact.forecast.map((day) => `${day.day}: ${day.condition}, ${day.rainfallChance}% rain, ${day.windKph} kph wind`)}
                />

                <div>
                  <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Agriculture model council</h3>
                  <div className="grid gap-3 md:grid-cols-2">
                    {result.modelCouncil.map((model) => (
                      <div key={model.name} className="rounded-lg border border-border bg-background p-3">
                        <p className="font-medium">{model.name}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{model.specialty}</p>
                        <Badge variant="outline" className="mt-3">{model.status}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  )
}

function InsightBlock({ icon: Icon, title, items }: { icon: typeof Brain; title: string; items: string[] }) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <Icon className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
      </div>
      <div className="grid gap-2">
        {items.map((item) => (
          <p key={item} className="rounded-lg border border-border bg-background px-3 py-2 text-sm leading-6">{item}</p>
        ))}
      </div>
    </div>
  )
}
