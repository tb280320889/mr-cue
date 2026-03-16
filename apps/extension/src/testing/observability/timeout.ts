import { createRequestId, logEvent } from './logger';

export interface TimeoutGuardOptions {
  entrypoint: 'popup' | 'content' | 'background' | 'e2e' | 'test';
  action: string;
  timeoutMs: number;
  requestId?: string;
  correlationId?: string;
  payloadSummary?: string;
}

export async function withTimeout<T>(promise: Promise<T>, options: TimeoutGuardOptions): Promise<T> {
  const startedAt = Date.now();
  const requestId = options.requestId ?? createRequestId(options.action);

  logEvent({
    entrypoint: options.entrypoint,
    action: options.action,
    step: 'started',
    level: 'info',
    requestId,
    correlationId: options.correlationId,
    payloadSummary: options.payloadSummary
  });

  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      const error = new Error(`Timeout after ${options.timeoutMs}ms`);
      logEvent({
        entrypoint: options.entrypoint,
        action: options.action,
        step: 'timeout',
        level: 'error',
        requestId,
        correlationId: options.correlationId,
        durationMs: Date.now() - startedAt,
        errorName: error.name,
        errorMessage: error.message,
        payloadSummary: options.payloadSummary
      });
      reject(error);
    }, options.timeoutMs);
  });

  try {
    const result = await Promise.race([promise, timeoutPromise]);
    logEvent({
      entrypoint: options.entrypoint,
      action: options.action,
      step: 'succeeded',
      level: 'info',
      requestId,
      correlationId: options.correlationId,
      durationMs: Date.now() - startedAt,
      payloadSummary: options.payloadSummary
    });
    return result;
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    logEvent({
      entrypoint: options.entrypoint,
      action: options.action,
      step: 'failed',
      level: 'error',
      requestId,
      correlationId: options.correlationId,
      durationMs: Date.now() - startedAt,
      errorName: err.name,
      errorMessage: err.message,
      payloadSummary: options.payloadSummary
    });
    throw err;
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}
