export interface ShortcutState {
  shortcutEnabled: boolean;
  shortcutPressed: boolean;
}

export function shouldOpenByShortcut(state: ShortcutState): boolean {
  return state.shortcutEnabled && state.shortcutPressed;
}
