import { createRequestId, logEvent } from '../testing/observability/logger';
import { initSentry } from '../testing/observability/sentry';

export default defineBackground(() => {
  initSentry('background');
  logEvent({
    entrypoint: 'background',
    action: 'background-startup',
    step: 'succeeded',
    level: 'info',
    requestId: createRequestId('bg')
  });
  console.log('Hello background!', { id: browser.runtime.id });
});
