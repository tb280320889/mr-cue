import type { InjectionFailureResult, InjectionSuccessResult, TypedInjectionError } from '../../core/inject/types';

export const LAUNCHER_SUCCESS_MESSAGE = '已注入 Prompt，可继续编辑后手动发送。';
export const LAUNCHER_RETRY_ACTION_LABEL = '立即重试';

const ACTION_HINT: Record<TypedInjectionError['suggestedAction'], string> = {
  FOCUS_INPUT: '请先聚焦输入区后再试。',
  SWITCH_TO_SUPPORTED_PAGE: '请切换到 ChatGPT、Gemini 或 Claude 页面。',
  RETRY_NOW: '你可以立即重试。',
  REPORT_ISSUE: '如持续失败，请反馈问题。'
};

export function toInlineErrorText(result: InjectionFailureResult): string {
  const hint = ACTION_HINT[result.error.suggestedAction];
  return `${result.error.message} ${hint}`.trim();
}

export function toToastErrorText(result: InjectionFailureResult): string {
  return `注入失败：${result.error.message}`;
}

export function toSuccessToastText(result: InjectionSuccessResult): string {
  const modeText = result.mode === 'replace-selection' ? '替换选中内容' : '插入到光标位置';
  return `${LAUNCHER_SUCCESS_MESSAGE}（${modeText}）`;
}
