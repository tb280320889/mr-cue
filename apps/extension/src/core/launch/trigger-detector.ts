import { shouldOpenByShortcut, type ShortcutState } from './shortcut';

export interface TriggerMatchInput {
  text: string;
  cursor: number;
  trigger: string;
  focused: boolean;
}

export interface LaunchDecisionInput {
  shortcut: ShortcutState;
  trigger: TriggerMatchInput;
}

export type LaunchDecision =
  | { shouldOpen: true; source: 'shortcut' | 'trigger' }
  | { shouldOpen: false; reason: 'no-focus' | 'token-not-matched' };

const TOKEN_BOUNDARY = /[\s\n\r\t.,!?;:，。！？；：、（）()【】「」『』“”"'`]/;

function isBoundaryChar(char: string | undefined): boolean {
  if (!char) {
    return true;
  }
  return TOKEN_BOUNDARY.test(char);
}

export function isFullTokenMatch({ text, cursor, trigger, focused }: TriggerMatchInput): boolean {
  if (!focused) {
    return false;
  }
  if (!trigger || cursor < 0 || cursor > text.length) {
    return false;
  }

  const start = cursor - trigger.length;
  if (start < 0) {
    return false;
  }

  const segment = text.slice(start, cursor);
  if (segment !== trigger) {
    return false;
  }

  const before = text[start - 1];
  const after = text[cursor];
  return isBoundaryChar(before) && isBoundaryChar(after);
}

export function shouldOpen(input: LaunchDecisionInput): LaunchDecision {
  if (shouldOpenByShortcut(input.shortcut)) {
    return { shouldOpen: true, source: 'shortcut' };
  }

  if (!input.trigger.focused) {
    return { shouldOpen: false, reason: 'no-focus' };
  }

  if (isFullTokenMatch(input.trigger)) {
    return { shouldOpen: true, source: 'trigger' };
  }

  return { shouldOpen: false, reason: 'token-not-matched' };
}
