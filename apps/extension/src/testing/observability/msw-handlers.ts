import { http, HttpResponse } from 'msw';

export const browserHandlers = [
  http.get('https://example.mr-cue.dev/health', () => {
    return HttpResponse.json({
      ok: true,
      source: 'msw'
    });
  })
];
