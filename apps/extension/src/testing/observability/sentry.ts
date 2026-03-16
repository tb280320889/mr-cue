import * as Sentry from '@sentry/browser';

let initialized = false;

export type ObservabilityEntrypoint = 'popup' | 'content' | 'background' | 'options';

export function initSentry(entrypoint: ObservabilityEntrypoint): void {
  if (initialized) return;

  const dsn = import.meta.env.WXT_PUBLIC_SENTRY_DSN;
  if (!dsn || import.meta.env.MODE === 'development') return;

  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    release: import.meta.env.WXT_PUBLIC_APP_VERSION ?? 'dev',
    tracesSampleRate: 0.1,
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
    initialScope: {
      tags: {
        entrypoint
      }
    }
  });

  initialized = true;
}

export function captureError(error: unknown, context: Record<string, unknown> = {}): void {
  if (!initialized) return;

  if (error instanceof Error) {
    Sentry.captureException(error, {
      extra: context
    });
    return;
  }

  Sentry.captureMessage(String(error), {
    level: 'error',
    extra: context
  });
}
