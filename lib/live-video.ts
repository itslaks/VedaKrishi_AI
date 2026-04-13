export const LIVE_VIDEO_FRAME_INTERVAL_MS = 15_000

export function createLiveVideoFrameName(date = new Date()) {
  return `live-field-scan-${date.toISOString().replace(/[:.]/g, '-')}.jpg`
}

export function getLiveVideoFrameContext(frameNumber: number) {
  return [
    `Live video crop scan frame ${frameNumber}.`,
    'Analyse only what is visible in this camera frame.',
    'Use the same evidence-based plant identification and disease diagnosis rules as uploaded crop photos.',
    'Prioritize plant ID if visible, crop health, pest or disease signs, irrigation/soil cues, urgency, and the next field action.',
    'Mention uncertainty when the frame is blurry, too far, or poorly lit.',
  ].join(' ')
}
