import { mount } from 'svelte';

import { createRequestId, logEvent } from '../../testing/observability/logger';
import { initSentry } from '../../testing/observability/sentry';
import App from './App.svelte';
import './app.css';

initSentry('options');

const requestId = createRequestId('options');

logEvent({
  entrypoint: 'options',
  action: 'options-mount',
  step: 'started',
  level: 'info',
  requestId,
});

const appTarget = document.getElementById('app');

if (!appTarget) {
  throw new Error('Prompt Assets options page root element not found');
}

const app = mount(App, {
  target: appTarget,
});

logEvent({
  entrypoint: 'options',
  action: 'options-mount',
  step: 'succeeded',
  level: 'info',
  requestId,
});

export default app;
