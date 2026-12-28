import type { NextConfig } from "next";
import { execSync } from "child_process";
import createNextIntlPlugin from "next-intl/plugin";
import { withSentryConfig } from "@sentry/nextjs/config";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const MARKETING_SITE_URL = "https://propertydesk.live";

// Vercel's build container runs out of memory when `next build` also lints and
// type-checks. The pre-commit/pre-push hooks and the CI lint + typecheck jobs
// already gate both, so Vercel only compiles.
const isVercelBuild = !!process.env.VERCEL;

// Must match the version scripts/stamp-sw.sh writes to public/version.json.
const resolveBuildVersion = (): string => {
  if (process.env.VERCEL_GIT_COMMIT_SHA)
    return process.env.VERCEL_GIT_COMMIT_SHA;
  try {
    return execSync("git rev-parse --short HEAD").toString().trim();
  } catch {
    return "dev";
  }
};

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD_VERSION: resolveBuildVersion() },
  // webpack's build cache is the largest avoidable memory cost of the compile (about
  // 5.2 GB with it, 3.6 GB without), and Vercel's build container only has 8 GB.
  webpack: (config, { dev }) => {
    if (isVercelBuild && !dev) config.cache = false;
    return config;
  },
  eslint: { ignoreDuringBuilds: isVercelBuild },
  typescript: { ignoreBuildErrors: isVercelBuild },
  async redirects() {
    // Temporary (307) on purpose: browsers cache permanent redirects
    // indefinitely, and these legal pages may move back into the app.
    return [
      {
        source: "/terms",
        destination: `${MARKETING_SITE_URL}/terms-of-service.html`,
        permanent: false,
      },
      {
        source: "/privacy",
        destination: `${MARKETING_SITE_URL}/privacy-policy.html`,
        permanent: false,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lorempixel.com",
      },
      {
        protocol: "http",
        hostname: "lorempixel.com",
      },
      {
        protocol: "https",
        hostname: "*.s3.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "*.s3.*.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "*.cloudfront.net",
      },
      // No catch-all host: it would let /_next/image proxy any URL (SSRF).
      // Add specific hosts here as new image sources are introduced.
    ],
  },
};

const isSentryConfigured = !!(
  process.env.SENTRY_ORG &&
  process.env.SENTRY_PROJECT &&
  process.env.SENTRY_AUTH_TOKEN
);

const baseConfig = withNextIntl(nextConfig);

export default isSentryConfigured
  ? withSentryConfig(baseConfig, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      widenClientFileUpload: true,
      tunnelRoute: "/monitoring",
      silent: !process.env.CI,
    })
  : baseConfig;
