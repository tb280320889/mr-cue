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

test.describe('prompt assets workspace', () => {
  test('官方浏览、预览、搜索与 personal CRUD 在 options 页面形成闭环', async ({}, testInfo) => {
    test.setTimeout(60_000);

    const extensionPath = path.resolve(process.cwd(), '.output/chrome-mv3');
    const userDataDir = path.resolve(process.cwd(), '.tmp', `prompt-assets-user-data-${Date.now()}`);

    const context = await chromium.launchPersistentContext(userDataDir, {
      headless: process.env.CI ? true : false,
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
    });

    try {
      const page = await context.newPage();
      await page.goto(await getOptionsPageUrl(context));

      await expect(page.getByRole('heading', { name: /在一个 options 工作区里完成官方浏览、统一搜索、全文预览与 personal CRUD/i })).toBeVisible();
      await expect(page.getByRole('heading', { name: '官方 Prompt 按 Pack / Level 浏览' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Understand', exact: true })).toBeVisible();
      await page.getByRole('button', { name: /Understand · Lite · Understand · Lite/i }).click();
      await expect(page.getByRole('heading', { name: 'Understand · Lite' })).toBeVisible();
      await expect(page.getByText('你现在是我的 Understand 助手。')).toBeVisible();

      const searchInput = page.getByLabel('搜索 Prompt 资产');
      await searchInput.fill('understand');
      await expect(page.getByRole('button', { name: /Understand · Lite · Understand · Lite/i })).toBeVisible();
      await expect(page.getByRole('button', { name: /Design · Lite · Design · Lite/i })).toHaveCount(0);

      await searchInput.fill('no-such-prompt');
      await expect(page.getByRole('heading', { name: '没有找到匹配的 Prompt 资产' })).toBeVisible();
      await page.getByRole('button', { name: '清空搜索并恢复全部结果' }).click();
      await expect(page.getByRole('button', { name: /Understand · Lite · Understand · Lite/i })).toBeVisible();

      await page.getByRole('button', { name: '新建个人 Prompt' }).first().click();
      await page.getByLabel('标题').fill('Root Cause Drilldown');
      await page.getByLabel('触发词').fill('/root-cause');
      await page.getByRole('combobox', { name: 'Pack' }).selectOption('diagnose');
      await page.getByRole('combobox', { name: 'Level' }).selectOption('full');
      await page.getByLabel('标签').fill('diagnose, root cause');
      await page.getByLabel('摘要说明').fill('帮助定位复杂系统问题。');
      await page.getByLabel('Prompt 正文').fill('请先拆解症状，再列出可能根因与验证步骤。');
      await page.getByLabel('Alias（可选）').fill('/rca');
      await page.getByRole('button', { name: '创建个人 Prompt' }).click();

      await expect(page.getByRole('button', { name: /Root Cause Drilldown/i })).toBeVisible();
      await expect(page.getByText('请先拆解症状，再列出可能根因与验证步骤。')).toBeVisible();
      await expect(page.getByRole('heading', { name: '个人 Prompt 按 Pack / Level 浏览' })).toBeVisible();

      await page.getByRole('button', { name: '编辑当前 Personal Prompt' }).click();
      await page.getByLabel('标题').fill('Root Cause Deep Dive');
      await page.getByLabel('Prompt 正文').fill('请先整理症状，再分层验证最可能的根因。');
      await page.getByRole('button', { name: '保存个人 Prompt' }).click();

      await expect(page.getByRole('button', { name: /Root Cause Deep Dive/i })).toBeVisible();
      await expect(page.getByText('请先整理症状，再分层验证最可能的根因。')).toBeVisible();

      await searchInput.fill('understand');
      await page.getByRole('button', { name: /Understand · Lite · Understand · Lite/i }).click();
      await expect(page.getByText('你现在是我的 Understand 助手。')).toBeVisible();

      await searchInput.fill('root cause');
      await expect(page.getByRole('button', { name: /Root Cause Deep Dive/i })).toBeVisible();

      await page.getByRole('button', { name: '删除当前 Personal Prompt' }).click();
      await page.getByRole('button', { name: '确认删除' }).click();

      await expect(page.getByRole('heading', { name: '没有找到匹配的 Prompt 资产' })).toBeVisible();
      await expect(page.getByRole('button', { name: /Root Cause Deep Dive/i })).toHaveCount(0);
    } finally {
      await context.close().catch(() => undefined);
    }
  });
});
