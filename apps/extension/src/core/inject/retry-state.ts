import type { InjectionUiState } from './types';

export interface RetryEvaluation {
  shouldAutoRetry: boolean;
  nextAttempt: number;
}

export interface RetrySnapshot {
  readonly selectedPromptId: string | null;
  readonly searchQuery: string;
  readonly listScrollOffset: number;
}

const AUTO_RETRY_LIMIT = 1;

export function shouldAutoRetry(attempt: number, retryable: boolean): RetryEvaluation {
  const nextAttempt = attempt + 1;
  return {
    shouldAutoRetry: retryable && attempt <= AUTO_RETRY_LIMIT,
    nextAttempt
  };
}

export function preserveRetryState(state: InjectionUiState): RetrySnapshot {
  return {
    selectedPromptId: state.selectedPromptId,
    searchQuery: state.searchQuery,
    listScrollOffset: state.listScrollOffset
  };
}

export function restoreRetryState(snapshot: RetrySnapshot): InjectionUiState {
  return {
    selectedPromptId: snapshot.selectedPromptId,
    searchQuery: snapshot.searchQuery,
    listScrollOffset: snapshot.listScrollOffset
  };
}
