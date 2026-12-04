/**
 * Deployment mode, fixed at build time.
 *
 * Server deployment (default): news comes from /api/news and the AI Advisor
 * can run through /api/advisor.
 *
 * Static deployment (NEXT_PUBLIC_STATIC_EXPORT=true, used for GitHub Pages):
 * there is no server, so news comes from a snapshot of verified headlines
 * fetched at build time, and the AI Advisor stays in its prototype state.
 */
export const isStaticDeployment = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";

export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const newsEndpoint = isStaticDeployment ? `${basePath}/news-snapshot.json` : "/api/news";

/**
 * Public asset path. Static exports serve images unoptimized, so the base
 * path (e.g. /MMysara-Portfolio on GitHub Pages) must be added here.
 */
export const assetPath = (path: string) => (isStaticDeployment && path.startsWith("/") ? `${basePath}${path}` : path);
