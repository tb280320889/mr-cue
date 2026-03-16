import { afterEach } from 'vitest';

import { clearEvents } from '../../testing/observability/logger';

afterEach(() => {
  clearEvents();
});
