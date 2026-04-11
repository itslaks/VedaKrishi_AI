import OpenAI from 'openai'
import { requireSecret } from '@/lib/env'
import { jsonError, languageSchema, withSecurity } from '@/lib/security'

export const maxDuration = 60

const LANGUAGE_CODES: Record<string, string> = {
  en: 'en',
  hi: 'hi',
  ta: 'ta',
  te: 'te',
  kn: 'kn',
  ml: 'ml',
  bn: 'bn',
  mr: 'mr',
  gu: 'gu',
  pa: 'pa',
  or: 'or',
  as: 'as',
}

export async function POST(req: Request) {
  return withSecurity(req, {
    route: '/api/speech-to-text',
    methods: ['POST'],
    rateLimit: { maxByIp: 15, maxByUser: 40, windowMs: 60_000 },
  }, async () => {
    let openai: OpenAI
    try {
      openai = new OpenAI({ apiKey: requireSecret('OPENAI_API_KEY') })
    } catch {
      return jsonError(503, 'service_unavailable', 'Transcription is temporarily unavailable.')
    }

    const formData = await req.formData()
    const audioFile = formData.get('audio') as Blob | null
    const language = languageSchema.default('hi').parse(formData.get('language') || 'hi')

    if (!audioFile) return jsonError(400, 'bad_request', 'No audio file provided.')

    // File limits block payload-amplification attacks before the provider call.
    if (audioFile.size > 6 * 1024 * 1024) {
      return jsonError(413, 'payload_too_large', 'Audio file is too large.')
    }
    if (!['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav', ''].includes(audioFile.type)) {
      return jsonError(400, 'bad_request', 'Unsupported audio type.')
    }

    const file = new File([audioFile], 'audio.webm', { type: audioFile.type || 'audio/webm' })
    const transcription = await openai.audio.transcriptions.create({
      file,
      model: 'whisper-1',
      language: LANGUAGE_CODES[language] || 'hi',
      response_format: 'json',
    })

    return Response.json({
      text: transcription.text,
      language,
    })
  })
}
