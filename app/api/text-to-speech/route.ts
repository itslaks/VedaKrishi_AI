import OpenAI from 'openai'
import { z } from 'zod'
import { requireSecret } from '@/lib/env'
import { jsonError, languageSchema, parseJson, withSecurity } from '@/lib/security'

export const maxDuration = 60

type OpenAIVoice = 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer'

const VOICE_FOR_LANGUAGE: Record<string, OpenAIVoice> = {
  en: 'nova',
  hi: 'nova',
  ta: 'nova',
  te: 'nova',
  kn: 'nova',
  ml: 'nova',
  bn: 'shimmer',
  mr: 'nova',
  gu: 'nova',
  pa: 'alloy',
  or: 'nova',
  as: 'nova',
  de: 'onyx',
  fr: 'shimmer',
  es: 'nova',
}

const ttsRequestSchema = z.object({
  // Explicit product exemption from the default 397-character input cap:
  // TTS must read longer AI answers, but the upper bound stays below OpenAI's
  // request limit to reduce abuse and avoid upstream truncation surprises.
  text: z.string().trim().min(1).max(3800),
  language: languageSchema.default('en'),
}).strict()

export async function POST(req: Request) {
  return withSecurity(req, {
    route: '/api/text-to-speech',
    methods: ['POST'],
    rateLimit: { maxByIp: 20, maxByUser: 50, windowMs: 60_000 },
  }, async () => {
    let openai: OpenAI
    try {
      openai = new OpenAI({ apiKey: requireSecret('OPENAI_API_KEY') })
    } catch {
      return jsonError(503, 'service_unavailable', 'Speech generation is temporarily unavailable.')
    }

    const { text, language } = await parseJson(req, ttsRequestSchema)
    let truncatedText = text.slice(0, 3800)
    if (text.length > 3800) {
      const lastSentence = truncatedText.lastIndexOf('.')
      if (lastSentence > 2000) truncatedText = truncatedText.slice(0, lastSentence + 1)
    }

    const voice = VOICE_FOR_LANGUAGE[language] || 'nova'
    console.log(`TTS request accepted: lang=${language}, voice=${voice}, chars=${truncatedText.length}`)

    const mp3Response = await openai.audio.speech.create({
      model: 'tts-1',
      voice,
      input: truncatedText,
      response_format: 'mp3',
      speed: language === 'de' ? 0.92 : 0.96,
    })

    const audioBuffer = await mp3Response.arrayBuffer()

    return new Response(audioBuffer, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.byteLength.toString(),
        'X-Language': language,
        'X-Voice': voice,
      },
    })
  })
}
