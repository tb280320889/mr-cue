import path from 'node:path';

import { chromium, expect, test } from '@playwright/test';

async function getOptionsPageUrl(context: Awaited<ReturnType<typeof chromium.launchPersistentContext>>): Promise<string> {
  const existingServiceWorker = context.serviceWorkers()[0];
  if (existingServiceWorker) {
    const extensionId = existingServiceWorker.url().split('/')[2];
    return `chrome-extension://${extensionId}/options.html`;
  }

  const serviceWorker = await context.waitForEvent('serviceworker', {
    timeout: 15_000,
  });
  const extensionId = serviceWorker.url().split('/')[2];

  return `chrome-extension://${extensionId}/options.html`;
}

test.describe('content launcher smoke', () => {
  test('快捷键触发不会卡死，并出现 launcher 按钮', async () => {
    test.setTimeout(45_000);
    const extensionPath = path.resolve(process.cwd(), '.output/chrome-mv3');
    const userDataDir = path.resolve(process.cwd(), '.tmp/e2e-user-data');

    const context = await chromium.launchPersistentContext(userDataDir, {
      headless: process.env.CI ? true : false,
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`]
    });

    try {
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:4173/content-host.html');

      const input = page.getByLabel('chat-input');
      await input.click();

      await page.keyboard.press('Control+Shift+K');
      await expect(page.getByRole('button', { name: '一键注入' })).toBeVisible();

      await page.keyboard.press('Escape');
      await expect(page.getByRole('button', { name: '一键注入' })).toBeHidden();
    } finally {
      await context.close();
    }
  });

  test('/cue 完整 token 可打开 launcher，且子串不应触发', async () => {
    test.setTimeout(45_000);
    const extensionPath = path.resolve(process.cwd(), '.output/chrome-mv3');
    const userDataDir = path.resolve(process.cwd(), '.tmp/e2e-user-data');

    const context = await chromium.launchPersistentContext(userDataDir, {
      headless: process.env.CI ? true : false,
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`]
    });

    try {
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:4173/content-host.html');

      const input = page.getByLabel('chat-input');
      await input.click();
      await input.fill('/cue');
      await expect(page.getByRole('button', { name: '一键注入' })).toBeVisible();

      await page.keyboard.press('Escape');
      await expect(page.getByRole('button', { name: '一键注入' })).toBeHidden();

      await input.fill('/cueing');
      await page.waitForTimeout(300);
      await expect(page.getByRole('button', { name: '一键注入' })).toBeHidden();
    } finally {
      await context.close();
    }
  });

  test('注入成功不会自动发送，Esc 后焦点恢复', async () => {
    test.setTimeout(45_000);
    const extensionPath = path.resolve(process.cwd(), '.output/chrome-mv3');
    const userDataDir = path.resolve(process.cwd(), '.tmp/e2e-user-data');

    const context = await chromium.launchPersistentContext(userDataDir, {
      headless: process.env.CI ? true : false,
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`]
    });

    try {
      const page = await context.newPage();
      await page.goto('http://127.0.0.1:4173/content-host.html');

      const input = page.getByLabel('chat-input');
      await input.click();
      await page.keyboard.press('Control+Shift+K');
      await expect(page.getByRole('button', { name: '一键注入' })).toBeVisible();

      await page.getByRole('button', { name: '一键注入' }).click();
      await expect(input).toHaveValue(/你现在是我的 Understand 助手/);

      await page.keyboard.press('Control+Shift+K');
      await expect(page.getByRole('button', { name: '一键注入' })).toBeVisible();
      await page.keyboard.press('Escape');

      await expect(page.getByRole('button', { name: '一键注入' })).toBeHidden();
      await expect(input).toBeFocused();
    } finally {
      await context.close();
    }
  });

  test('默认版本为 My Copy 时注入 My Copy，缺失后回退 Official 并提示一次', async () => {
    test.setTimeout(60_000);
    const extensionPath = path.resolve(process.cwd(), '.output/chrome-mv3');
    const userDataDir = path.resolve(process.cwd(), '.tmp/e2e-user-data');

    const context = await chromium.launchPersistentContext(userDataDir, {
      headless: process.env.CI ? true : false,
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`]
    });

    try {
      const optionsPage = await context.newPage();
      await optionsPage.goto(await getOptionsPageUrl(context));

      await optionsPage.getByRole('button', { name: /Understand · Lite · Understand · Lite/i }).first().click();
      await optionsPage.getByRole('button', { name: '编辑当前 Prompt' }).click();
      await optionsPage.getByLabel('Prompt 正文').fill('MY COPY BODY - SHOULD INJECT');
      await optionsPage.getByRole('button', { name: '保存个人 Prompt' }).click();
      await optionsPage.getByRole('button', { name: 'My Copy', exact: true }).click();

      const page = await context.newPage();
      await page.goto('http://127.0.0.1:4173/content-host.html');

      const input = page.getByLabel('chat-input');
      await input.click();
      await page.keyboard.press('Control+Shift+K');
      await page.getByRole('button', { name: '一键注入' }).click();
      await expect(input).toHaveValue(/MY COPY BODY - SHOULD INJECT/);

      await optionsPage.getByRole('button', { name: '删除当前 Personal Prompt' }).click();
      await optionsPage.getByRole('button', { name: '确认删除' }).click();
      await expect(optionsPage.getByRole('button', { name: 'My Copy', exact: true })).toBeDisabled();

      await input.fill('');
      await page.keyboard.press('Control+Shift+K');
      await page.getByRole('button', { name: '一键注入' }).click();

      await expect(input).toHaveValue(/你现在是我的 Understand 助手/);

      await input.fill('');
      await page.keyboard.press('Control+Shift+K');
      await page.getByRole('button', { name: '一键注入' }).click();
      await expect(input).toHaveValue(/你现在是我的 Understand 助手/);
    } finally {
      await context.close();
    }
  });
});
