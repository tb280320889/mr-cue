import { mount } from 'svelte';
import App from './App.svelte';
import './app.css';
import { createRequestId, logEvent } from '../../testing/observability/logger';
import { initSentry } from '../../testing/observability/sentry';

initSentry('popup');
logEvent({
  entrypoint: 'popup',
  action: 'popup-mount',
  step: 'started',
  level: 'info',
  requestId: createRequestId('popup')
});

const app = mount(App, {
  target: document.getElementById('app')!,
});

logEvent({
  entrypoint: 'popup',
  action: 'popup-mount',
  step: 'succeeded',
  level: 'info',
  requestId: createRequestId('popup')
});

export default app;
