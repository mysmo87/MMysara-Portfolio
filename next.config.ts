import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

// Static export for hosts without a server (GitHub Pages). See src/lib/deployment.ts.
const isStatic = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

// Content Security Policy. The site loads no third-party scripts, fonts or
// images at runtime: fonts are self-hosted by next/font and every external
// call (news feeds, AI provider) runs on the server.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isProd ? [{ key: "Content-Security-Policy", value: contentSecurityPolicy }] : []),
  // Browsers only honour this over HTTPS (the hosting platform terminates TLS).
  ...(isProd ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []),
];

const nextConfig: NextConfig = {
  // Partial prerendering needs a server, so static exports turn it off.
  cacheComponents: !isStatic,
  partialPrefetching: !isStatic,
  poweredByHeader: false,
  // Loaded from node_modules at runtime (WebAssembly, native drivers, PDF engine).
  serverExternalPackages: ["@electric-sql/pglite", "@electric-sql/pglite-pgvector", "pg", "unpdf", "mammoth"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  ...(isStatic
    ? {
        output: "export" as const,
        basePath,
        // API routes and their tests are not part of a static build.
        typescript: { tsconfigPath: "tsconfig.static.json" },
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {
        // Static hosts cannot send response headers; server deployments do.
        async headers() {
          return [{ source: "/:path*", headers: securityHeaders }];
        },
      }),
};

export default nextConfig;
