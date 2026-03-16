import path from 'node:path';

import { chromium, expect, test } from '@playwright/test';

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
      await expect(input).toHaveValue(/请先复述我的问题/);

      await page.keyboard.press('Control+Shift+K');
      await expect(page.getByRole('button', { name: '一键注入' })).toBeVisible();
      await page.keyboard.press('Escape');

      await expect(page.getByRole('button', { name: '一键注入' })).toBeHidden();
      await expect(input).toBeFocused();
    } finally {
      await context.close();
    }
  });
});
