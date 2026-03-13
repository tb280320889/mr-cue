import type { EditableInput, SiteAdapter } from './types';

const GEMINI_HOSTS = [/^gemini\.google\.com$/i];
const GEMINI_INPUT_SELECTORS = ['textarea', '[contenteditable="true"]'] as const;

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

export const geminiAdapter: SiteAdapter = {
  id: 'gemini',
  hostPatterns: GEMINI_HOSTS,
  inputSelectors: GEMINI_INPUT_SELECTORS,
  matches(url) {
    return GEMINI_HOSTS.some((pattern) => pattern.test(url.hostname));
  },
  findActiveInput(doc) {
    const active = doc.activeElement;
    return this.isEditable(active) && this.isVisible(active) ? active : null;
  },
  findAnyInput(doc) {
    for (const selector of GEMINI_INPUT_SELECTORS) {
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
    return '请先聚焦 Gemini 的输入区，再打开启动器。';
  }
};
