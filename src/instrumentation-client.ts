if (process.env.NODE_ENV === "production") {
  import("@sentry/nextjs").then((Sentry) => {
    Sentry.init({
      dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
      environment: process.env.NODE_ENV || "development",
      enabled: !!process.env.NEXT_PUBLIC_SENTRY_DSN,
      tracesSampleRate: 0.1,
      replaysSessionSampleRate: 0.1,
      replaysOnErrorSampleRate: 1.0,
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
