export type EditableInput = HTMLTextAreaElement | HTMLInputElement | HTMLElement;

export type AdapterInputState =
  | {
      status: 'ready';
      adapterId: string;
      element: EditableInput;
    }
  | {
      status: 'supported-unfocused';
      adapterId: string;
      focusHint: string;
    }
  | {
      status: 'unsupported';
      reason: string;
    };

export interface SiteAdapter {
  readonly id: string;
  readonly hostPatterns: readonly RegExp[];
  readonly inputSelectors: readonly string[];
  matches(url: URL): boolean;
  findActiveInput(doc: Document): EditableInput | null;
  findAnyInput(doc: Document): EditableInput | null;
  isEditable(element: Element | null): element is EditableInput;
  isVisible(element: Element): boolean;
  getFocusHint(): string;
}
