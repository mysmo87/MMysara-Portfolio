# Mohamed Mysara · Independent Strategic Advisory

Version 1 of a cinematic personal advisory website for law enforcement intelligence, artificial
intelligence and public safety transformation.

> **Not for public deployment yet.** All public content and the AI Advisor knowledge base are
> drafts that need explicit approval. Pages are served with `noindex` until `SITE_INDEXABLE=true`.

## Version 1 status

| Area | Status |
| --- | --- |
| Cinematic home page, header, live date and clock (visitor time zone) | Functional |
| Intelligence News ticker (topmost element) | Functional. Shows live headlines from configured RSS/Atom feeds, cached verified headlines, or a clear unavailable state. Feed URLs and terms must be verified (see below). |
| Hamburger menu with nine destinations | Functional, keyboard accessible |
| Solution Portfolio: 17 solutions, domain filter, detail template with four sections | Functional. Content is draft. |
| Technology Ecosystem: six interactive layers, 18 technologies | Functional. Descriptions are draft and marked for verification. |
| Global Delivery Network: interactive map, five regions | Functional. Content is draft. |
| My Vision, Execution Strategy (interactive journey) | Functional. Content is draft. |
| Build Your AI Strategy | Prototype: structure and navigation only. No recommendations are generated. |
| Ask My AI Advisor (launcher, drawer, full screen, per-solution context) | Interface functional. The assistant stays in a labeled prototype state until a provider key is configured **and** knowledge is approved. No answers are simulated. |
| Get in Touch | Functional. Contact channels are hidden until configured. |
| Solution imagery | Art-directed vector plates. Licensed photography can replace each plate (see below). |

## Getting started

Requirements: Node.js 20.9 or later (developed on Node 22).

```bash
npm install
cp .env.example .env.local   # optional; defaults keep every integration in its safe state
npm run dev                  # http://localhost:3000
```

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm run start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | Route type generation and TypeScript check |
| `npm test` | Unit tests (Vitest) |
| `npm run generate:map` | Regenerates the world map dot data |

## Project structure

```
src/
  app/                      Routes (Next.js App Router) and API route handlers
    api/news/route.ts       Intelligence News feed for the ticker
    api/advisor/route.ts    AI Advisor status and conversation endpoint
  components/               Presentation only (shell, solutions, ecosystem, strategy, advisor, ui)
  content/                  All editable content and configuration (no code changes needed)
  lib/                      Types shared between server and browser
  server/news/              Feed fetching, parsing, de-duplication and caching
  server/advisor/           Knowledge base, prompt, provider, validation and rate limiting
scripts/                    Build-time helpers (world map generation)
tests/                      Unit tests
```

## Editing content

Everything visitors see is configured in `src/content/`. Each item carries a `status`
(`draft` or `approved`); see [CONTENT_GOVERNANCE.md](CONTENT_GOVERNANCE.md) before approving
anything.

| File | Controls |
| --- | --- |
| `brand.ts` | Name, title, monogram, headline, tagline, home cards, draft labels |
| `navigation.ts` | Menu destinations |
| `domains.ts`, `solutions.ts` | Operational domains and the 17 solutions, including all detail sections |
| `technologies.ts` | Technology layers, vendors, capabilities and solution relevance |
| `delivery-network.ts` | Regions, descriptions and map shading |
| `methodology.ts` | Execution Strategy stages |
| `vision.ts` | Vision statement and principles |
| `strategy-builder.ts` | Build Your AI Strategy steps and options |
| `news-sources.ts` | News feeds, category rules and ticker settings |
| `advisor-faq.ts` | Frequently asked questions for the AI Advisor |
| `contact.ts` | Contact channels and topics |

### Solution imagery

Each solution has an art-directed vector plate (`visual.motif`). To use a licensed photograph
instead, add the file under `public/images/solutions/` and set `visual.image` and
`visual.imageAlt` in `solutions.ts`. Avoid images with police insignia, government logos,
recognizable landmarks or country-specific identities.

### Vendor logos

Technologies are shown as typographic marks. Add a `logo` path in `technologies.ts` only after
confirming the vendor's brand guidelines permit this use.

## Environment variables

See `.env.example`. All variables are read on the server; none are exposed to the browser.

| Variable | Default | Purpose |
| --- | --- | --- |
| `SITE_URL` | empty | Public URL for metadata, once deployment is authorized |
| `SITE_INDEXABLE` | `false` | Adds `noindex` to every page while `false`. Keep `false` until content is approved, then also update `public/robots.txt` |
| `NEWS_ENABLED` | `true` | `false` switches the ticker to its unavailable state |
| `NEWS_REFRESH_MINUTES` | `20` | Server refresh interval (minimum 5) |
| `NEWS_CACHE_FILE` | `news.json` | File name inside `.cache/` for last verified headlines |
| `NEWS_API_KEY` | empty | Reserved for a credentialed news API (server only) |
| `ADVISOR_PROVIDER` | `none` | `anthropic` enables the live advisor |
| `ANTHROPIC_API_KEY` | empty | Provider key (server only) |
| `ADVISOR_MODEL` | `claude-opus-5-5` | Model used by the advisor |
| `ADVISOR_EFFORT` | `medium` | `low`, `medium` or `high` |
| `ADVISOR_MAX_TOKENS` | `8000` | Per-response output limit |
| `ADVISOR_SERVER_FALLBACK` | `true` | Retries policy declines on the provider's recommended fallback model |
| `ADVISOR_RATE_LIMIT_MAX` / `_WINDOW_SECONDS` | `12` / `600` | Requests per visitor per window |
| `ADVISOR_DAILY_REQUEST_CAP` | `500` | Global daily request cap |
| `ADVISOR_INCLUDE_DRAFT_KNOWLEDGE` | `false` | Internal review only; never enable on a public deployment |

## Intelligence News

- Feeds are fetched on the server, parsed (RSS 2.0, RDF and Atom), cleaned, filtered to the last
  14 days, de-duplicated by canonical URL and headline, and cached in memory and on disk.
- Only `http(s)` links are accepted; markup is stripped from headlines; responses over 2 MB are
  rejected; entities are decoded with an allow-list rather than expanded from the document.
- If a refresh fails, the last verified headlines are shown with their timestamp. With no verified
  headlines, the ticker shows an unavailable message. Headlines are never generated.
- The browser re-polls on the interval the server returns. The ticker pauses on hover and keyboard
  focus, and becomes a static, scrollable list for visitors who prefer reduced motion.

**Before launch:** confirm each enabled feed URL and the publisher's terms for showing headlines
with links. Official feeds for Europol, INTERPOL and UNODC are listed as disabled candidates until
their URLs are confirmed.

## AI Advisor

- The browser talks only to `/api/advisor`. The provider key never leaves the server.
- Knowledge is assembled from `src/content/` and includes **only approved items**. While nothing
  substantive is approved, the advisor stays in its prototype state even if a key is configured.
- Controls: same-origin check, JSON-only bodies with a size limit, Zod validation of the
  conversation, control-character stripping, per-visitor and daily rate limits, generic error
  messages, and plain-text rendering of answers.
- The system prompt grounds answers in the knowledge base, forbids invented experience,
  partnerships, statistics and references, declines operational or investigative guidance, and
  treats visitor messages as questions rather than instructions.
- The rate limiter is in memory and suits a single instance. Use a shared store for multi-instance
  hosting.

To activate for internal review: set `ADVISOR_PROVIDER=anthropic`, `ANTHROPIC_API_KEY`, and either
approve knowledge items or temporarily set `ADVISOR_INCLUDE_DRAFT_KNOWLEDGE=true` in a private
environment.

## Accessibility and motion

Keyboard navigation throughout (menu focus trap and Escape, tab panels with arrow keys, journey
stages with arrow keys), skip link, visible focus states, and reduced-motion support that disables
background movement, ticker animation and transitions.

## Deployment

The site supports two deployment modes.

**Static (GitHub Pages, current).** `.github/workflows/deploy-pages.yml` runs the unit tests,
fetches a snapshot of verified headlines (`npm run news:snapshot`), builds a static export
(`npm run build:static`) and publishes it to GitHub Pages. It runs on every push to the default
branch, every three hours (to refresh the news snapshot) and on demand. In this mode:

- the ticker shows the headlines from the latest build with their update time, or the unavailable
  state if no feed responded;
- the AI Advisor stays in its labeled prototype state, because a static site cannot hold a
  provider key securely;
- security headers from `next.config.ts` are not sent, because GitHub Pages does not support
  custom headers;
- pages still carry `noindex`, and `public/robots.txt` disallows crawling.

To build the static site locally: `npm run news:snapshot` then
`NEXT_PUBLIC_BASE_PATH=/MMysara-Portfolio npm run build:static` (output in `out/`).

**Server (Node.js).** `npm run build` and `npm run start`, or any host that runs Next.js. This mode
enables the live news API, the AI Advisor endpoint and the security headers.

## Known limitations

- In server mode, unknown solution URLs show the not-found page but return HTTP 200 because the
  page is streamed.
- The news feeds could not be reached from the build environment, so live parsing has been
  verified with unit tests rather than against the real feeds.
