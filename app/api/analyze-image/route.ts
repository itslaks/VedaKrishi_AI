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
    const rawContext = formData.get('context')
    const userContext = typeof rawContext === 'string' && rawContext
      ? boundedString(800).parse(rawContext)
      : ''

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

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `You are VedaKrishi AI, an expert agricultural image analyst for Indian farmers. ${langInstruction}

Analyse the uploaded image itself. Do not give a generic template or assume a crop, tree, pest, disease, or deficiency that is not clearly visible. Plant/tree identification is mandatory when possible: use visible leaf shape, venation, margin, arrangement, stem/fruit/flower/background clues, and state confidence. If the plant cannot be identified from the visible evidence, say "Plant ID: not enough visual evidence" instead of guessing.

Disease diagnosis must be conservative. Do not call yellow/brown spots "rust" unless rust-like orange/brown powdery pustules or spore masses are visible. If symptoms could match several issues, provide a short differential diagnosis such as fungal leaf spot vs rust vs nutrient/pest damage, with confidence for each. If the image is blurry, too distant, poorly lit, or missing key details, ask for a clearer close-up and give only safe next steps.

Respond with practical farmer guidance under 400 words. Use exactly this professional Markdown format: a single-level bullet list where every bullet starts with a bold label, for example "- **Plant ID:** ...". Do not use Markdown headings, numbered lists, tables, nested bullets, emojis, or mixed text sizes. Use this order: Plant ID, visible observations, health status, likely diagnosis with confidence, immediate organic/safe action, chemical treatment only if confidence is medium/high, prevention, urgency, and what extra photo/detail would improve certainty.`,
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: userContext
                ? `Farmer question/context: ${userContext}\n\nPlease analyze this farm image and answer the farmer's question using only visible evidence from the image.`
                : 'Please analyze this farm image using only visible evidence and provide agricultural advice.',
            },
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64}`,
                detail: 'high',
              },
            },
          ],
        },
      ],
      max_tokens: 800,
      temperature: 0.2,
    })

    const analysis = response.choices[0]?.message?.content
    if (!analysis) throw new Error('No analysis returned from AI model')

    return Response.json({ analysis, language })
  })
}
