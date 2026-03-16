/// <reference types="svelte" />

interface ImportMetaEnv {
  readonly WXT_PUBLIC_SENTRY_DSN?: string;
  readonly WXT_PUBLIC_APP_VERSION?: string;
  readonly WXT_PUBLIC_USE_MSW?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
