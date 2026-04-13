import { describe, expect, it } from 'vitest'
import { createLiveVideoFrameName, getLiveVideoFrameContext, LIVE_VIDEO_FRAME_INTERVAL_MS } from '@/lib/live-video'

describe('live video utilities', () => {
  it('uses a conservative sampling interval for the existing image-analysis rate limit', () => {
    expect(LIVE_VIDEO_FRAME_INTERVAL_MS).toBeGreaterThanOrEqual(15_000)
  })

  it('creates filesystem-safe frame names', () => {
    expect(createLiveVideoFrameName(new Date('2026-04-11T08:30:15.123Z'))).toBe('live-field-scan-2026-04-11T08-30-15-123Z.jpg')
  })

  it('adds crop-specific context for sampled frames', () => {
    const context = getLiveVideoFrameContext(3)
    expect(context).toContain('frame 3')
    expect(context).toContain('plant identification')
    expect(context).toContain('crop health')
    expect(context).toContain('uncertainty')
  })
})
