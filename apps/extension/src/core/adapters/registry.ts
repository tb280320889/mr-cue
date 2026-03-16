import { chatgptAdapter } from './chatgpt';
import { claudeAdapter } from './claude';
import { e2eFixtureAdapter } from './e2e-fixture';
import { geminiAdapter } from './gemini';
import type { AdapterInputState, SiteAdapter } from './types';

const ADAPTERS: readonly SiteAdapter[] = [chatgptAdapter, geminiAdapter, claudeAdapter, e2eFixtureAdapter];

export function resolveAdapter(urlLike: string | URL): SiteAdapter | null {
  const url = typeof urlLike === 'string' ? new URL(urlLike) : urlLike;
  return ADAPTERS.find((adapter) => adapter.matches(url)) ?? null;
}

export function detectAdapterInputState(urlLike: string | URL, doc: Document): AdapterInputState {
  const adapter = resolveAdapter(urlLike);
  if (!adapter) {
    return {
      status: 'unsupported',
      reason: '当前页面暂不支持 Prompt Launcher。'
    };
  }

  const activeInput = adapter.findActiveInput(doc);
  if (activeInput) {
    return {
      status: 'ready',
      adapterId: adapter.id,
      element: activeInput
    };
  }

  if (adapter.findAnyInput(doc)) {
    return {
      status: 'supported-unfocused',
      adapterId: adapter.id,
      focusHint: adapter.getFocusHint()
    };
  }

  return {
    status: 'unsupported',
    reason: '页面可编辑输入区暂不可用，请刷新后重试。'
  };
}

export function listAdapters(): readonly SiteAdapter[] {
  return ADAPTERS;
}
