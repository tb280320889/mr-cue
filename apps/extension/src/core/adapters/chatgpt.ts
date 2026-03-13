import type { EditableInput, SiteAdapter } from './types';

const CHATGPT_HOSTS = [/^chatgpt\.com$/i, /^chat\.openai\.com$/i];
const CHATGPT_INPUT_SELECTORS = [
  'main form textarea',
  'main form [contenteditable="true"]',
  'textarea[data-id]'
] as const;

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

export const chatgptAdapter: SiteAdapter = {
  id: 'chatgpt',
  hostPatterns: CHATGPT_HOSTS,
  inputSelectors: CHATGPT_INPUT_SELECTORS,
  matches(url) {
    return CHATGPT_HOSTS.some((pattern) => pattern.test(url.hostname));
  },
  findActiveInput(doc) {
    const active = doc.activeElement;
    return this.isEditable(active) && this.isVisible(active) ? active : null;
  },
  findAnyInput(doc) {
    for (const selector of CHATGPT_INPUT_SELECTORS) {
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
    return '请先点击 ChatGPT 输入框，再使用启动器。';
  }
};
