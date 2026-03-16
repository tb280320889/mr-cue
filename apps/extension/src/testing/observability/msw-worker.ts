import { setupWorker } from 'msw/browser';

import { browserHandlers } from './msw-handlers';

let started = false;

export async function startMswWorker(): Promise<void> {
  if (started || !import.meta.env.DEV || import.meta.env.WXT_PUBLIC_USE_MSW !== 'true') {
    return;
  }

  const worker = setupWorker(...browserHandlers);
  await worker.start({
    onUnhandledRequest: 'bypass'
  });
  started = true;
}
