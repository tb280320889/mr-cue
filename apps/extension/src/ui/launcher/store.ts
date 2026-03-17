import { writable } from 'svelte/store';

import type { InjectionFailureResult, InjectionSuccessResult, InjectionUiState } from '../../core/inject/types';
import { toInlineErrorText, toSuccessToastText, toToastErrorText } from './messages';

export interface LauncherNotice {
  key: string;
  message: string;
}

export interface LauncherPersistentState {
  selectedPromptId: string | null;
  searchQuery: string;
  listScrollOffset: number;
}

export interface LauncherToastState {
  visible: boolean;
  kind: 'success' | 'error' | 'info';
  message: string;
}

export interface LauncherState extends LauncherPersistentState {
  isOpen: boolean;
  inlineError: string | null;
  canManualRetry: boolean;
  notices: LauncherNotice[];
  toast: LauncherToastState;
}

const INITIAL_STATE: LauncherState = {
  isOpen: false,
  selectedPromptId: null,
  searchQuery: '',
  listScrollOffset: 0,
  inlineError: null,
  canManualRetry: false,
  notices: [],
  toast: {
    visible: false,
    kind: 'info',
    message: ''
  }
};

function clonePersistent(state: LauncherState): LauncherPersistentState {
  return {
    selectedPromptId: state.selectedPromptId,
    searchQuery: state.searchQuery,
    listScrollOffset: state.listScrollOffset
  };
}

function createLauncherStore() {
  const { subscribe, update, set } = writable<LauncherState>(INITIAL_STATE);

  return {
    subscribe,
    reset() {
      set(INITIAL_STATE);
    },
    open() {
      update((state) => ({ ...state, isOpen: true, inlineError: null, canManualRetry: false }));
    },
    close() {
      update((state) => ({ ...state, isOpen: false, inlineError: null, canManualRetry: false }));
    },
    setSelectedPromptId(selectedPromptId: string | null) {
      update((state) => ({ ...state, selectedPromptId }));
    },
    setSearchQuery(searchQuery: string) {
      update((state) => ({ ...state, searchQuery }));
    },
    setListScrollOffset(listScrollOffset: number) {
      update((state) => ({ ...state, listScrollOffset }));
    },
    setInlineError(inlineError: string, canManualRetry: boolean) {
      update((state) => ({ ...state, inlineError, canManualRetry }));
    },
    clearInlineError() {
      update((state) => ({ ...state, inlineError: null, canManualRetry: false }));
    },
    addNotice(notice: LauncherNotice) {
      update((state) => {
        if (state.notices.some((item) => item.key === notice.key)) {
          return state;
        }
        return {
          ...state,
          notices: [...state.notices, notice],
        };
      });
    },
    removeNotice(key: string) {
      update((state) => ({
        ...state,
        notices: state.notices.filter((item) => item.key !== key),
      }));
    },
    clearNotices() {
      update((state) => ({ ...state, notices: [] }));
    },
    showToast(kind: LauncherToastState['kind'], message: string) {
      update((state) => ({
        ...state,
        toast: {
          visible: true,
          kind,
          message
        }
      }));
    },
    hideToast() {
      update((state) => ({
        ...state,
        toast: {
          ...state.toast,
          visible: false
        }
      }));
    },
    applyPersistentState(persistent: InjectionUiState) {
      update((state) => ({
        ...state,
        selectedPromptId: persistent.selectedPromptId,
        searchQuery: persistent.searchQuery,
        listScrollOffset: persistent.listScrollOffset
      }));
    },
    applyInjectionSuccess(result: InjectionSuccessResult) {
      update((state) => ({
        ...state,
        isOpen: false,
        selectedPromptId: result.contextState.selectedPromptId,
        searchQuery: result.contextState.searchQuery,
        listScrollOffset: result.contextState.listScrollOffset,
        inlineError: null,
        canManualRetry: false,
        toast: {
          visible: true,
          kind: 'success',
          message: toSuccessToastText(result)
        }
      }));
    },
    applyInjectionFailure(result: InjectionFailureResult) {
      update((state) => ({
        ...state,
        isOpen: true,
        selectedPromptId: result.contextState.selectedPromptId,
        searchQuery: result.contextState.searchQuery,
        listScrollOffset: result.contextState.listScrollOffset,
        inlineError: toInlineErrorText(result),
        canManualRetry: result.canManualRetry,
        toast: {
          visible: true,
          kind: 'error',
          message: toToastErrorText(result)
        }
      }));
    },
    snapshotPersistent(currentState: LauncherState): LauncherPersistentState {
      return clonePersistent(currentState);
    }
  };
}

export const launcherStore = createLauncherStore();
export type LauncherStore = typeof launcherStore;
