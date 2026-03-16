import type { EditableInput, SiteAdapter } from './types';

const E2E_HOSTS = [/^127\.0\.0\.1$/i, /^localhost$/i];
const E2E_INPUT_SELECTORS = ['#chat-input', 'textarea', '[contenteditable="true"]'] as const;

function isElementVisible(element: Element): boolean {
  const html = element as HTMLElement;
  const rect = html.getBoundingClientRect();
  const style = window.getComputedStyle(html);
  return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none';
}

function isElementEditable(element: Element | null): element is EditableInput {
  if (!element) {
    return false;
  }
  if (element instanceof HTMLTextAreaElement) {
    return !element.readOnly && !element.disabled;
  }
  if (element instanceof HTMLInputElement) {
    return !element.readOnly && !element.disabled && element.type === 'text';
  }
  if (element instanceof HTMLElement) {
    return element.isContentEditable;
  }
  return false;
}

export const e2eFixtureAdapter: SiteAdapter = {
  id: 'e2e-fixture',
  hostPatterns: E2E_HOSTS,
  inputSelectors: E2E_INPUT_SELECTORS,
  matches(url) {
    return E2E_HOSTS.some((pattern) => pattern.test(url.hostname));
  },
  findActiveInput(doc) {
    const active = doc.activeElement;
    return this.isEditable(active) && this.isVisible(active) ? active : null;
  },
  findAnyInput(doc) {
    for (const selector of E2E_INPUT_SELECTORS) {
      const element = doc.querySelector(selector);
      if (this.isEditable(element) && this.isVisible(element)) {
        return element;
      }
    }
    return null;
  },
  isEditable(element): element is EditableInput {
    return isElementEditable(element);
  },
  isVisible(element) {
    return isElementVisible(element);
  },
  getFocusHint() {
    return '请先聚焦 E2E 输入框后再触发启动器。';
  }
};
