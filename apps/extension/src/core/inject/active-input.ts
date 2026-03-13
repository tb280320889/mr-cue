import type { ActiveInputHandle, TextSelectionRange } from './types';

function dispatchInputEvents(target: HTMLElement): void {
  target.dispatchEvent(new Event('input', { bubbles: true }));
  target.dispatchEvent(new Event('change', { bubbles: true }));
}

function resolveTextareaHandle(element: HTMLTextAreaElement | HTMLInputElement): ActiveInputHandle {
  return {
    model: 'textarea',
    getText() {
      return element.value;
    },
    getSelection() {
      const start = element.selectionStart ?? element.value.length;
      const end = element.selectionEnd ?? start;
      return { start, end };
    },
    applyText(nextText: string, nextCaret: number) {
      element.value = nextText;
      element.selectionStart = nextCaret;
      element.selectionEnd = nextCaret;
      dispatchInputEvents(element);
    },
    focus() {
      element.focus();
    }
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function resolveContentEditableSelection(element: HTMLElement): TextSelectionRange {
  const selection = element.ownerDocument.defaultView?.getSelection();
  if (!selection || selection.rangeCount === 0) {
    const length = element.textContent?.length ?? 0;
    return { start: length, end: length };
  }

  const range = selection.getRangeAt(0);
  if (!element.contains(range.startContainer) || !element.contains(range.endContainer)) {
    const length = element.textContent?.length ?? 0;
    return { start: length, end: length };
  }

  const fullText = element.textContent ?? '';
  const beforeRange = range.cloneRange();
  beforeRange.selectNodeContents(element);
  beforeRange.setEnd(range.startContainer, range.startOffset);
  const start = clamp(beforeRange.toString().length, 0, fullText.length);
  const selectedText = range.toString();
  const end = clamp(start + selectedText.length, start, fullText.length);

  return { start, end };
}

function resolveContentEditableHandle(element: HTMLElement): ActiveInputHandle {
  return {
    model: 'contenteditable',
    getText() {
      return element.textContent ?? '';
    },
    getSelection() {
      return resolveContentEditableSelection(element);
    },
    applyText(nextText: string, nextCaret: number) {
      element.textContent = nextText;

      const selection = element.ownerDocument.defaultView?.getSelection();
      if (!selection) {
        dispatchInputEvents(element);
        return;
      }

      const targetNode = element.firstChild ?? element;
      const safeCaret = clamp(nextCaret, 0, nextText.length);
      const range = element.ownerDocument.createRange();
      range.setStart(targetNode, targetNode === element ? 0 : safeCaret);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
      dispatchInputEvents(element);
    },
    focus() {
      element.focus();
    }
  };
}

function isEditableElement(element: Element | null): element is HTMLElement {
  if (!element || !(element instanceof HTMLElement)) {
    return false;
  }

  if (element instanceof HTMLTextAreaElement) {
    return !element.readOnly && !element.disabled;
  }

  if (element instanceof HTMLInputElement) {
    return !element.readOnly && !element.disabled && element.type === 'text';
  }

  return element.isContentEditable;
}

export function resolveActiveInput(doc: Document): ActiveInputHandle | null {
  const active = doc.activeElement;
  if (!isEditableElement(active)) {
    return null;
  }

  if (active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement) {
    return resolveTextareaHandle(active);
  }

  return resolveContentEditableHandle(active);
}
