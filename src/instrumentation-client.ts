import { sampleRate } from "@utils/sentryConfig";

if (process.env.NODE_ENV === "production") {
  import("@sentry/nextjs").then((Sentry) => {
    Sentry.init({
      dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
      environment: process.env.NODE_ENV || "development",
      enabled: !!process.env.NEXT_PUBLIC_SENTRY_DSN,
      tracesSampleRate: sampleRate(
        process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE,
        0.05
      ),
      replaysSessionSampleRate: sampleRate(
        process.env.NEXT_PUBLIC_SENTRY_REPLAYS_SESSION_SAMPLE_RATE,
        0
      ),
      replaysOnErrorSampleRate: sampleRate(
        process.env.NEXT_PUBLIC_SENTRY_REPLAYS_ON_ERROR_SAMPLE_RATE,
        0.1
      ),
      integrations: [Sentry.replayIntegration()],
    });
  });
}

let _captureTransition: ((...args: any[]) => void) | null = null;

if (process.env.NODE_ENV === "production") {
  import("@sentry/nextjs").then((Sentry) => {
    _captureTransition = Sentry.captureRouterTransitionStart;
  });
}

export const onRouterTransitionStart = (...args: [string, string]) => {
  _captureTransition?.(...args);
};
