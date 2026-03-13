import type { InjectionSuggestedAction, TypedInjectionError } from './types';

function inferSuggestedAction(code: TypedInjectionError['code']): InjectionSuggestedAction {
  switch (code) {
    case 'NO_FOCUSED_INPUT':
      return 'FOCUS_INPUT';
    case 'UNSUPPORTED_PAGE':
      return 'SWITCH_TO_SUPPORTED_PAGE';
    case 'INJECTION_FAILED':
      return 'RETRY_NOW';
    default:
      return 'REPORT_ISSUE';
  }
}

function defaultMessage(code: TypedInjectionError['code']): string {
  switch (code) {
    case 'NO_FOCUSED_INPUT':
      return '未检测到可编辑输入区，请先聚焦输入框后重试。';
    case 'UNSUPPORTED_PAGE':
      return '当前页面暂不支持注入，请切换到受支持页面。';
    case 'INJECTION_FAILED':
      return '注入失败，请稍后重试。';
    default:
      return '发生未知错误，请重试或反馈问题。';
  }
}

function normalizeErrorCode(raw: unknown): TypedInjectionError['code'] {
  if (raw === 'NO_FOCUSED_INPUT' || raw === 'UNSUPPORTED_PAGE' || raw === 'INJECTION_FAILED') {
    return raw;
  }

  if (typeof raw === 'object' && raw !== null && 'code' in raw) {
    const code = (raw as { code?: unknown }).code;
    if (code === 'NO_FOCUSED_INPUT' || code === 'UNSUPPORTED_PAGE' || code === 'INJECTION_FAILED') {
      return code;
    }
    if (code === 'UNKNOWN_ERROR') {
      return 'UNKNOWN_ERROR';
    }
  }

  if (raw instanceof Error) {
    if (/focus|active input/i.test(raw.message)) {
      return 'NO_FOCUSED_INPUT';
    }
    if (/unsupported/i.test(raw.message)) {
      return 'UNSUPPORTED_PAGE';
    }
    return 'INJECTION_FAILED';
  }

  return 'UNKNOWN_ERROR';
}

export function classifyInjectionError(input: {
  code?: TypedInjectionError['code'] | string;
  error?: unknown;
  message?: string;
}): TypedInjectionError {
  const code = normalizeErrorCode(input.code ?? input.error);
  return {
    code,
    message: input.message ?? defaultMessage(code),
    suggestedAction: inferSuggestedAction(code),
    retryable: code === 'INJECTION_FAILED' || code === 'UNKNOWN_ERROR',
    cause: input.error
  };
}
