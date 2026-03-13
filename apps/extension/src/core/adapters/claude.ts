import type { EditableInput, SiteAdapter } from './types';

const CLAUDE_HOSTS = [/^claude\.ai$/i];
const CLAUDE_INPUT_SELECTORS = ['div[contenteditable="true"]', 'textarea'] as const;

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

export const claudeAdapter: SiteAdapter = {
  id: 'claude',
  hostPatterns: CLAUDE_HOSTS,
  inputSelectors: CLAUDE_INPUT_SELECTORS,
  matches(url) {
    return CLAUDE_HOSTS.some((pattern) => pattern.test(url.hostname));
  },
  findActiveInput(doc) {
    const active = doc.activeElement;
    return this.isEditable(active) && this.isVisible(active) ? active : null;
  },
  findAnyInput(doc) {
    for (const selector of CLAUDE_INPUT_SELECTORS) {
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
    return '请先选中 Claude 输入框，然后再触发启动器。';
  }
};
