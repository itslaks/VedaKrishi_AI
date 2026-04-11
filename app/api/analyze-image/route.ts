import OpenAI from 'openai'
import { requireSecret } from '@/lib/env'
import { boundedString, jsonError, languageSchema, withSecurity } from '@/lib/security'

export const maxDuration = 60

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  ta: 'Tamil',
  te: 'Telugu',
  kn: 'Kannada',
  ml: 'Malayalam',
  bn: 'Bengali',
  mr: 'Marathi',
  gu: 'Gujarati',
  pa: 'Punjabi',
  or: 'Odia',
  as: 'Assamese',
  de: 'German',
  fr: 'French',
  es: 'Spanish',
}

export async function POST(req: Request) {
  return withSecurity(req, {
    route: '/api/analyze-image',
    methods: ['POST'],
    rateLimit: { maxByIp: 10, maxByUser: 25, windowMs: 60_000 },
  }, async () => {
    let openai: OpenAI
    try {
      openai = new OpenAI({ apiKey: requireSecret('OPENAI_API_KEY') })
    } catch {
      return jsonError(503, 'service_unavailable', 'Image analysis is temporarily unavailable.')
    }

    const formData = await req.formData()
    const imageFile = formData.get('image') as File | null
    const language = languageSchema.default('en').parse(formData.get('language') || 'en')
    const userContext = formData.get('context') ? boundedString().parse(formData.get('context')) : ''

    if (!imageFile || !(imageFile instanceof Blob)) {
      return jsonError(400, 'bad_request', 'No image file provided.')
    }

    // Strict media allow-list prevents polyglot upload and parser abuse.
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    const mimeType = imageFile.type || 'image/jpeg'
    if (!validTypes.includes(mimeType)) {
      return jsonError(400, 'bad_request', 'Invalid file type. Please upload a JPEG, PNG, WebP, or GIF image.')
    }

    if (imageFile.size > 10 * 1024 * 1024) {
      return jsonError(413, 'payload_too_large', 'Image too large. Please upload an image smaller than 10MB.')
    }

    const arrayBuffer = await imageFile.arrayBuffer()
    const base64 = Buffer.from(arrayBuffer).toString('base64')

    const langName = LANGUAGE_NAMES[language] || 'English'
    const langInstruction = language !== 'en'
      ? `IMPORTANT: Respond ENTIRELY in ${langName} (${language}). All text must be in ${langName}.`
      : 'Respond in English.'

    const contextNote = userContext
      ? `Additional context from farmer: "${userContext}"\n`
      : ''

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `You are VedaKrishi AI, an expert agricultural image analyst for Indian farmers. ${langInstruction}

${contextNote}Analyse the uploaded farm image and provide: what you see, health status, likely diagnosis, organic treatment, chemical treatment, prevention, safety gear, and urgency. Be specific, practical, farmer-friendly, and keep it under 400 words.`,
        },
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64}`,
                detail: 'high',
              },
            },
            {
              type: 'text',
              text: 'Please analyse this image from my farm and provide agricultural advice.',
            },
          ],
        },
      ],
      max_tokens: 800,
    })

    const analysis = response.choices[0]?.message?.content
    if (!analysis) throw new Error('No analysis returned from AI model')

    return Response.json({ analysis, language })
  })
}
