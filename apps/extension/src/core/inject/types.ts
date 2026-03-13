export type InputModel = 'textarea' | 'contenteditable';

export interface TextSelectionRange {
  start: number;
  end: number;
}

export interface ActiveInputHandle {
  readonly model: InputModel;
  getText(): string;
  getSelection(): TextSelectionRange;
  applyText(nextText: string, nextCaret: number): void;
  focus(): void;
}

export type InjectionErrorCode =
  | 'NO_FOCUSED_INPUT'
  | 'UNSUPPORTED_PAGE'
  | 'INJECTION_FAILED'
  | 'UNKNOWN_ERROR';

export type InjectionSuggestedAction =
  | 'FOCUS_INPUT'
  | 'SWITCH_TO_SUPPORTED_PAGE'
  | 'RETRY_NOW'
  | 'REPORT_ISSUE';

export interface TypedInjectionError {
  code: InjectionErrorCode;
  message: string;
  suggestedAction: InjectionSuggestedAction;
  retryable: boolean;
  cause?: unknown;
}

export interface InjectionUiState {
  selectedPromptId: string | null;
  searchQuery: string;
  listScrollOffset: number;
}

export type InjectionMode = 'replace-selection' | 'insert-at-caret';

export interface InjectionSuccessResult {
  ok: true;
  mode: InjectionMode;
  attempts: number;
  autoRetried: boolean;
  didAutoSend: false;
  contextState: InjectionUiState;
}

export interface InjectionFailureResult {
  ok: false;
  attempts: number;
  autoRetried: boolean;
  shouldAutoRetry: boolean;
  canManualRetry: boolean;
  didAutoSend: false;
  error: TypedInjectionError;
  contextState: InjectionUiState;
}

export type InjectionResult = InjectionSuccessResult | InjectionFailureResult;

export type InjectionTrigger = 'initial' | 'manual';
