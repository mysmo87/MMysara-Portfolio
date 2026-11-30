import type { MetadataRoute } from "next";

/** Crawling stays disabled until public content is approved (SITE_INDEXABLE=true). */
export default function robots(): MetadataRoute.Robots {
  if (process.env.SITE_INDEXABLE === "true") {
    return { rules: { userAgent: "*", allow: "/" } };
  }
  return { rules: { userAgent: "*", disallow: "/" } };
}
