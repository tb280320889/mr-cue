export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEvent {
  timestamp: string;
  entrypoint: 'popup' | 'content' | 'background' | 'options' | 'e2e' | 'test';
  action: string;
  step: 'started' | 'waiting' | 'succeeded' | 'failed' | 'timeout';
  level: LogLevel;
  requestId: string;
  correlationId?: string;
  durationMs?: number;
  messageType?: string;
  storageKey?: string;
  networkUrl?: string;
  status?: number;
  payloadSummary?: string;
  tabId?: number;
  errorName?: string;
  errorMessage?: string;
  extra?: Record<string, unknown>;
}

const MAX_EVENTS = 500;
const events: LogEvent[] = [];

function randomId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createRequestId(prefix = 'req'): string {
  return `${prefix}-${randomId()}`;
}

export function logEvent(event: Omit<LogEvent, 'timestamp'>): void {
  const normalized: LogEvent = {
    timestamp: new Date().toISOString(),
    ...event
  };
  events.push(normalized);
  if (events.length > MAX_EVENTS) {
    events.shift();
  }

  if (import.meta.env?.DEV) {
    const tag = `[mr-cue][${normalized.entrypoint}][${normalized.action}][${normalized.step}]`;
    if (normalized.level === 'error') {
      console.error(tag, normalized);
    } else if (normalized.level === 'warn') {
      console.warn(tag, normalized);
    } else {
      console.log(tag, normalized);
    }
  }
}

export function getRecentEvents(): LogEvent[] {
  return [...events];
}

export function clearEvents(): void {
  events.length = 0;
}

export function exportEventsAsJson(): string {
  return JSON.stringify(events, null, 2);
}
