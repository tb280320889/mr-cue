export type PromptLevel = 'lite' | 'full' | 'pro';

export interface PromptAsset {
  id: string;
  title: string;
  level: PromptLevel;
  lang: 'zh-CN' | 'en';
}
