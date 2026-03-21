import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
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
      {
        protocol: "https",
        hostname: "*",
      },
      // Add your custom domains here as needed
      // {
      //   protocol: 'https',
      //   hostname: 'your-custom-domain.com',
      //   pathname: '/images/**',
      // },
    ],
  },
};

const isSentryConfigured = !!(
  process.env.SENTRY_ORG &&
  process.env.SENTRY_PROJECT &&
  process.env.SENTRY_AUTH_TOKEN
);

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  // Only set authToken when fully configured — prevents noisy upload errors in local dev
  authToken: isSentryConfigured ? process.env.SENTRY_AUTH_TOKEN : undefined,

  // Upload wider set of client files for readable stack traces
  widenClientFileUpload: isSentryConfigured,

  // Proxy Sentry requests through /monitoring to bypass ad-blockers
  tunnelRoute: "/monitoring",

  // Suppress non-CI build output
  silent: !process.env.CI,
});
