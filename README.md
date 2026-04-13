# VedaKrishi AI

VedaKrishi AI is a voice-first, AI-assisted farming companion for practical crop guidance, crop-health analysis, farmer community workflows, weather-aware alerts, and low-brokerage marketplace discovery.

Live production app: [https://veda-krishi-ai.vercel.app](https://veda-krishi-ai.vercel.app)

## What Changed Recently

- Added durable Neon Postgres storage through Vercel Marketplace using `DATABASE_URL`.
- Added farmer chat history in the existing chat experience without changing the main UI flow.
- Added live video field analysis that samples camera frames and runs them through the secured crop vision workflow.
- Improved image and live-camera crop analysis so farmer questions are sent with the image, plant/tree identification is evidence-based, disease confidence is conservative, and unclear images ask for better close-ups instead of returning generic templates.
- Improved crop-analysis cards with full-image previews and consistent professional text formatting for uploaded photos and sampled live-camera frames.
- Added farmer-facing People Community, Marketplace, and JeevaKrishi Intelligence pages.
- Added JeevaKrishi Intelligence, a lifecycle advisor that combines crop, soil, stage, location, weather impact, smart tips, cost-saving strategies, alerts, and next best actions.
- Added a provider-agnostic agriculture model council for plant health, crop stage, soil-water, tree/orchard, and weather-risk specialist adapters.
- Hardened public API routes with rate limiting, strict request validation, safer JSON parsing, and secret handling.
- Added People Community APIs for profiles, posts, insights, crop updates, comments, reports, and moderation hooks.
- Added recommendation APIs for crop, input, practice, and next-best-action suggestions.
- Added Farmer Journey guidance APIs for workflows, smart tips, cost-saving tips, alerts, and insight prompts.
- Added provider-agnostic weather forecast and alerting APIs for storms, rainfall, and pest-risk heuristics.
- Added marketplace APIs for listings, search, ordering intent, messaging, ratings, dispute hooks, and optional payment abstraction.
- Added automated tests and quality gates for security helpers and new product modules.

## Current Production Status

- Production URL: [https://veda-krishi-ai.vercel.app](https://veda-krishi-ai.vercel.app)
- Hosting: Vercel
- Database: Neon Postgres, connected through Vercel `DATABASE_URL`
- Verified storage mode: `postgres`
- Verified live routes:
  - `/`
  - `/chat`
  - `/intelligence`
  - `/community`
  - `/marketplace`
  - `/api/weather`
  - `/api/jeevakrishi`
  - `/api/community/profiles`
  - `/api/community/posts`

## Stack

- Framework: Next.js 16 App Router
- UI: React 19, Tailwind CSS, existing VedaKrishi visual system, browser camera capture for live field scans
- AI: Vercel AI SDK, OpenAI, Groq fallback
- Agriculture intelligence: JeevaKrishi lifecycle engine with optional specialist model adapters
- Storage: Neon Postgres in production; in-memory fallback for local development when `DATABASE_URL` is absent
- Validation: Zod schemas with strict unknown-field rejection
- Testing: Vitest
- Linting: ESLint with Next.js config
- Deployment: Vercel

## Architecture

```mermaid
flowchart TD
    User["Farmer / Consumer"] --> UI["Next.js App Router UI"]
    UI --> Chat["Chat Experience + Local Chat History"]
    UI --> Hub["JeevaKrishi / Community / Marketplace"]
    UI --> API["Next.js API Routes"]
    API --> Security["Security Guardrails: Rate Limits + Validation"]
    Security --> AI["OpenAI + Groq"]
    Security --> Product["Community / Recommendations / Journey / Weather / Marketplace"]
    Product --> Store["Server Storage Adapter"]
    Store --> Neon["Neon Postgres via DATABASE_URL"]
```

## API Surface

### AI and Voice

| Route | Purpose |
| --- | --- |
| `POST /api/chat` | Main farmer assistant chat route. |
| `POST /api/analyze-image` | Evidence-based crop, plant/tree, and disease image analysis for uploaded photos and sampled live-video frames. |
| `POST /api/speech-to-text` | Speech transcription. |
| `POST /api/text-to-speech` | Spoken response generation. |
| `POST /api/jeevakrishi` | Lifecycle intelligence for crop, soil, stage, weather impact, alerts, and cost-saving actions. |

### People Community

| Route | Purpose |
| --- | --- |
| `GET /api/community/profiles` | List farmer profiles. |
| `POST /api/community/profiles` | Create or update a farmer profile. |
| `GET /api/community/posts` | List community posts, insights, and crop updates. |
| `POST /api/community/posts` | Create a post, insight, or crop update. |
| `POST /api/community/comments` | Add comments to community content. |
| `POST /api/community/reports` | Report content for moderation review. |

### Recommendations

| Route | Purpose |
| --- | --- |
| `POST /api/recommendations` | Generate crop, input, practice, and next-best-action suggestions. |

### Journey and Tips

| Route | Purpose |
| --- | --- |
| `POST /api/journey` | Generate farmer workflow guidance, smart tips, savings ideas, alerts, and insights. |

### Weather and Alerts

| Route | Purpose |
| --- | --- |
| `POST /api/weather` | Provider-agnostic forecast and alert response with storm, rainfall, and pest-risk heuristics. |

### Marketplace

| Route | Purpose |
| --- | --- |
| `GET /api/marketplace/listings` | Search marketplace listings. |
| `POST /api/marketplace/listings` | Create low-brokerage farmer or consumer listings. |
| `POST /api/marketplace/orders` | Create ordering intent without forcing payments. |
| `POST /api/marketplace/messages` | Send listing or order-related messages. |

### Farmer Pages

| Route | Purpose |
| --- | --- |
| `/intelligence` | JeevaKrishi Intelligence command center for lifecycle decisions. |
| `/community` | Farmer posts, field insights, crop updates, and moderation reporting. |
| `/marketplace` | Low-brokerage listing, search, order intent, and seller messaging. |

## Security Hardening

- Public API routes use IP-based rate limits.
- Routes that can identify a user also apply user/header-based limits.
- Rate-limit failures return JSON `429` responses with `Retry-After` and standard rate-limit headers.
- Request parsing is bounded and defensive to reduce deserialization and request-size risks.
- Schemas reject unknown fields and enforce strict types.
- String inputs are length-limited to 397 characters unless explicitly exempted by the schema.
- Live video stays in the browser; only sampled JPEG frames are submitted to the existing secured image-analysis endpoint, using the same conservative plant-ID and disease-confidence rules as photo uploads.
- Agriculture specialist model adapters are configured only through server-side env vars and never exposed to the client.
- Secrets are read only from environment variables and are not sent to the client or logs.
- Startup checks fail safely when required production secrets are missing.
- API-key rotation is handled by replacing Vercel environment values and redeploying.

## Environment Variables

Create `.env.local` for local development:

```env
OPENAI_API_KEY=sk-your-openai-key
GROQ_API_KEY=gsk-your-groq-key
DATABASE_URL=postgres://user:password@host/db?sslmode=require
```

Required:

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | OpenAI chat, vision, speech-to-text, and text-to-speech capabilities. |
| `GROQ_API_KEY` | Groq fallback model access. |
| `DATABASE_URL` | Durable Postgres storage. Already configured in Vercel production through Neon. |

Optional specialist agriculture model adapter endpoints:

| Variable | Purpose |
| --- | --- |
| `AGRI_VISION_MODEL_URL` | Plant health / crop disease vision adapter endpoint. |
| `AGRI_TEXT_MODEL_URL` | Crop-stage agronomy text advisor endpoint. |
| `AGRI_SOIL_MODEL_URL` | Soil and water optimization model endpoint. |
| `AGRI_TREE_MODEL_URL` | Tree and orchard care model endpoint. |
| `AGRI_WEATHER_MODEL_URL` | Weather impact and pest-risk specialist endpoint. |

Never commit `.env.local`, `.vercel`, secrets, generated local databases, or temporary command notes.

## Local Development

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

Useful checks:

```bash
pnpm lint
pnpm test
pnpm typecheck
pnpm build
pnpm audit --prod
```

## Deployment

The app is deployed on Vercel:

[https://veda-krishi-ai.vercel.app](https://veda-krishi-ai.vercel.app)

Production uses Neon Postgres through the Vercel Marketplace integration. If `DATABASE_URL` is not present, the app falls back to non-durable in-memory storage locally; production should always use the Neon-backed `DATABASE_URL`.

## Key Rotation

1. Add the new secret value in Vercel project environment variables.
2. Redeploy the production app.
3. Verify `/api/community/profiles` reports Postgres-backed behavior and AI routes respond.
4. Revoke the old key from the provider dashboard.
5. Do not print secrets in logs, commit messages, issues, or README updates.

## Quality Gates

The latest verified build passed:

- `pnpm lint`
- `pnpm test`
- `pnpm typecheck`
- `pnpm audit --prod`
- `pnpm build`

## License

MIT
