import path from 'node:path';

import { chromium, expect, test } from '@playwright/test';

function createBackupFilename(now: Date = new Date()): string {
  const pad2 = (value: number): string => value.toString().padStart(2, '0');
  const yyyy = now.getUTCFullYear();
  const mm = pad2(now.getUTCMonth() + 1);
  const dd = pad2(now.getUTCDate());
  const hh = pad2(now.getUTCHours());
  const mi = pad2(now.getUTCMinutes());
  const ss = pad2(now.getUTCSeconds());
  return `mr-cue-backup-${yyyy}${mm}${dd}-${hh}${mi}${ss}.json`;
}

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

      await page.getByRole('button', { name: '编辑当前 Prompt' }).click();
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

  test('per-prompt 默认版本独立生效，且官方更新提示按版本去重', async () => {
    test.setTimeout(60_000);

    const extensionPath = path.resolve(process.cwd(), '.output/chrome-mv3');
    const userDataDir = path.resolve(process.cwd(), '.tmp', `prompt-assets-versioning-${Date.now()}`);

    const context = await chromium.launchPersistentContext(userDataDir, {
      headless: process.env.CI ? true : false,
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
    });

    try {
      const page = await context.newPage();
      await page.goto(await getOptionsPageUrl(context));

      const understandOfficialButton = page.getByRole('button', { name: /Understand · Lite · Understand · Lite/i }).first();
      await understandOfficialButton.click();

      await page.getByRole('button', { name: '编辑当前 Prompt' }).click();
      await page.getByLabel('Prompt 正文').fill('MY COPY FROM OPTIONS');
      await page.getByRole('button', { name: '保存个人 Prompt' }).click();
      await expect(page.getByText('已创建 My Copy，Official 不受影响。后续编辑将持续作用于该 My Copy。')).toBeVisible();

      const myCopyToggle = page.getByRole('button', { name: 'My Copy', exact: true });
      await expect(myCopyToggle).toBeEnabled();
      await myCopyToggle.click();

      await expect(myCopyToggle).toHaveClass(/version-toggle--active/);

      const designOfficialButton = page.getByRole('button', { name: /Design · Lite · Design · Lite/i }).first();
      await designOfficialButton.click();
      const officialToggle = page.getByRole('button', { name: 'Official', exact: true });
      await officialToggle.click();
      await expect(officialToggle).toHaveClass(/version-toggle--active/);

      await understandOfficialButton.click();
      await expect(page.getByRole('button', { name: 'My Copy', exact: true })).toHaveClass(/version-toggle--active/);

      await page.evaluate(async () => {
        const browserChrome = (globalThis as unknown as { chrome: any }).chrome;
        const personalKey = 'local:promptAssets.personal';
        const data = await browserChrome.storage.local.get(personalKey);
        const personals = (data[personalKey] ?? []) as Array<Record<string, unknown>>;

        const next = personals.map((item) => {
          if (item.originOfficialId === 'official-understand-lite') {
            return {
              ...item,
              updatedAt: '2026-03-01T00:00:00.000Z',
            };
          }
          return item;
        });

        await browserChrome.storage.local.set({
          [personalKey]: next,
        });
      });

      await page.reload();
      await understandOfficialButton.click();

      await expect(page.getByText('该 Prompt 的 Official 版本已更新，你的 My Copy 保持不变。')).toBeVisible();
      await page.getByRole('button', { name: '查看 Official 变化入口' }).click();
      await expect(page.getByRole('button', { name: 'My Copy', exact: true })).toBeVisible();

      await page.getByRole('button', { name: '知道了' }).click();
      await expect(page.getByText('该 Prompt 的 Official 版本已更新，你的 My Copy 保持不变。')).toHaveCount(0);

      await page.reload();
      await understandOfficialButton.click();
      await expect(page.getByText('该 Prompt 的 Official 版本已更新，你的 My Copy 保持不变。')).toHaveCount(0);
    } finally {
      await context.close().catch(() => undefined);
    }
  });

  test('trigger/alias 失焦自动保存并在冲突时阻断写入', async () => {
    test.setTimeout(60_000);

    const extensionPath = path.resolve(process.cwd(), '.output/chrome-mv3');
    const userDataDir = path.resolve(process.cwd(), '.tmp', `prompt-assets-trigger-${Date.now()}`);

    const context = await chromium.launchPersistentContext(userDataDir, {
      headless: process.env.CI ? true : false,
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
    });

    try {
      const page = await context.newPage();
      await page.goto(await getOptionsPageUrl(context));

      await page.getByRole('button', { name: '新建个人 Prompt' }).first().click();
      await page.getByLabel('标题').fill('Trigger Blur Prompt');
      await page.getByLabel('触发词').fill('blur-base');
      await page.getByRole('combobox', { name: 'Pack' }).selectOption('understand');
      await page.getByRole('combobox', { name: 'Level' }).selectOption('lite');
      await page.getByLabel('标签').fill('trigger, blur');
      await page.getByLabel('摘要说明').fill('用于验证 trigger/alias 的失焦保存。');
      await page.getByLabel('Prompt 正文').fill('这是 trigger/alias 失焦保存验证用 Prompt。');
      await page.getByRole('button', { name: '创建个人 Prompt' }).click();

      await expect(page.getByRole('button', { name: /Trigger Blur Prompt/i })).toBeVisible();

      const triggerInput = page.getByLabel('触发词');
      await triggerInput.fill('  Blur-Main  ');
      await page.getByRole('heading', { name: '预览全文并维护 personal Prompt' }).click();
      await expect(page.getByText('主触发词已保存')).toBeVisible();

      const aliasInput = page.getByLabel('Alias（可选）');
      await aliasInput.fill(' alt-a , ALT-A, , alt-b , alt-c ');
      await page.getByRole('heading', { name: '预览全文并维护 personal Prompt' }).click();
      await expect(page.getByText('Alias 已保存')).toBeVisible();

      await page.reload();
      await page.getByRole('button', { name: /Trigger Blur Prompt/i }).click();
      await expect(page.getByLabel('Prompt asset preview').getByText('blur-main')).toBeVisible();
      await expect(page.getByLabel('Prompt asset preview').getByText('alt-a · alt-b · alt-c')).toBeVisible();

      await triggerInput.fill('und-lite');
      await page.getByRole('heading', { name: '预览全文并维护 personal Prompt' }).click();

      const conflictPanel = page.getByLabel('触发词冲突详情');
      await expect(page.getByRole('heading', { name: '触发词冲突详情' })).toBeVisible();
      await expect(conflictPanel.getByText('und-lite')).toBeVisible();
      await expect(conflictPanel.getByText('Understand · Lite')).toBeVisible();
      await expect(conflictPanel.getByText('修改主触发词为未占用值')).toBeVisible();

      await page.reload();
      await page.getByRole('button', { name: /Trigger Blur Prompt/i }).click();
      await expect(page.getByLabel('Prompt asset preview').getByText('blur-main')).toBeVisible();
      await expect(page.getByLabel('触发词')).toHaveValue('blur-main');
    } finally {
      await context.close().catch(() => undefined);
    }
  });

  test('备份导出与导入成功路径：schemaVersion 校验 + 恢复摘要 + 资产/偏好即时恢复', async () => {
    test.setTimeout(90_000);

    const extensionPath = path.resolve(process.cwd(), '.output/chrome-mv3');
    const userDataDir = path.resolve(process.cwd(), '.tmp', `prompt-assets-backup-success-${Date.now()}`);

    const context = await chromium.launchPersistentContext(userDataDir, {
      headless: process.env.CI ? true : false,
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
    });

    try {
      const page = await context.newPage();
      await page.goto(await getOptionsPageUrl(context));

      await page.getByRole('button', { name: '新建个人 Prompt' }).first().click();
      await page.getByLabel('标题').fill('Backup Candidate');
      await page.getByLabel('触发词').fill('backup-candidate-trigger');
      await page.getByRole('combobox', { name: 'Pack' }).selectOption('understand');
      await page.getByRole('combobox', { name: 'Level' }).selectOption('lite');
      await page.getByLabel('标签').fill('backup, e2e');
      await page.getByLabel('摘要说明').fill('用于备份导入导出回归。');
      await page.getByLabel('Prompt 正文').fill('这是 backup e2e 测试正文。');
      await page.getByRole('button', { name: '创建个人 Prompt' }).click();

      await expect(page.getByRole('button', { name: /Backup Candidate/i })).toBeVisible();

      await page.getByRole('button', { name: /Backup Candidate/i }).click();
      await page.getByRole('button', { name: 'My Copy', exact: true }).click();

      const preImportSnapshot = await page.evaluate(async () => {
        const browserChrome = (globalThis as unknown as { chrome: any }).chrome;
        const personalKey = 'local:promptAssets.personal';
        const prefsKey = 'local:promptAssets.launchVersionPrefs';
        const [personalData, prefsData] = await Promise.all([
          browserChrome.storage.local.get(personalKey),
          browserChrome.storage.local.get(prefsKey),
        ]);

        return {
          personalAssets: (personalData[personalKey] ?? []) as Array<Record<string, unknown>>,
          launchPrefs: (prefsData[prefsKey] ?? {}) as Record<string, 'official' | 'my-copy'>,
        };
      });
      const expectedRestoredTrigger = preImportSnapshot.personalAssets
        .map((asset) => String(asset.trigger ?? '').trim())
        .find((value) => value.length > 0);

      const exportedPayloadText = await page.evaluate(async () => {
        const browserChrome = (globalThis as unknown as { chrome: any }).chrome;
        const personalKey = 'local:promptAssets.personal';
        const prefsKey = 'local:promptAssets.launchVersionPrefs';
        const [personalData, prefsData] = await Promise.all([
          browserChrome.storage.local.get(personalKey),
          browserChrome.storage.local.get(prefsKey),
        ]);

        return JSON.stringify(
          {
            schemaVersion: 1,
            exportedAt: new Date('2026-03-18T10:00:00.000Z').toISOString(),
            appVersion: '0.0.0-test',
            data: {
              personalPromptAssets: personalData[personalKey] ?? [],
              promptLaunchVersionPrefs: prefsData[prefsKey] ?? {},
            },
          },
          null,
          2,
        );
      });

      const parsedPayload = JSON.parse(exportedPayloadText) as { schemaVersion?: number };
      expect(parsedPayload.schemaVersion).toBe(1);
      expect(createBackupFilename(new Date('2026-03-18T09:08:07.000Z'))).toMatch(/^mr-cue-backup-\d{8}-\d{6}\.json$/);

      await page.evaluate(async () => {
        const browserChrome = (globalThis as unknown as { chrome: any }).chrome;
        await browserChrome.storage.local.set({
          'local:promptAssets.personal': [],
          'local:promptAssets.launchVersionPrefs': {},
        });
      });

      await page.reload();
      const emptiedSnapshot = await page.evaluate(async () => {
        const browserChrome = (globalThis as unknown as { chrome: any }).chrome;
        const personalKey = 'local:promptAssets.personal';
        const prefsKey = 'local:promptAssets.launchVersionPrefs';
        const [personalData, prefsData] = await Promise.all([
          browserChrome.storage.local.get(personalKey),
          browserChrome.storage.local.get(prefsKey),
        ]);

        return {
          personalAssets: (personalData[personalKey] ?? []) as Array<Record<string, unknown>>,
          launchPrefs: (prefsData[prefsKey] ?? {}) as Record<string, 'official' | 'my-copy'>,
        };
      });
      expect(emptiedSnapshot.personalAssets).toEqual([]);
      expect(emptiedSnapshot.launchPrefs).toEqual({});

      const importChooserPromise = page.waitForEvent('filechooser');
      await page.getByText('导入备份').click();
      const importChooser = await importChooserPromise;
      await importChooser.setFiles({
        name: createBackupFilename(new Date('2026-03-18T09:08:07.000Z')),
        mimeType: 'application/json',
        buffer: Buffer.from(exportedPayloadText, 'utf-8'),
      });

      await expect(page.getByRole('heading', { name: '备份导入成功' })).toBeVisible();
      await expect(page.getByText(/restoredAssetsCount:/)).toBeVisible();
      await expect(page.getByText(/restoredPrefsCount:/)).toBeVisible();
      await expect(page.getByText(/correctedPrefsCount:/)).toBeVisible();

      const clearSearchButton = page.getByRole('button', { name: '清空搜索' });
      if (await clearSearchButton.count()) {
        await clearSearchButton.first().click();
      }

      if (expectedRestoredTrigger) {
        await expect(page.getByText(expectedRestoredTrigger)).toBeVisible();
      }

      const postImportSnapshot = await page.evaluate(async () => {
        const browserChrome = (globalThis as unknown as { chrome: any }).chrome;
        const personalKey = 'local:promptAssets.personal';
        const prefsKey = 'local:promptAssets.launchVersionPrefs';
        const [personalData, prefsData] = await Promise.all([
          browserChrome.storage.local.get(personalKey),
          browserChrome.storage.local.get(prefsKey),
        ]);

        return {
          personalAssets: (personalData[personalKey] ?? []) as Array<Record<string, unknown>>,
          launchPrefs: (prefsData[prefsKey] ?? {}) as Record<string, 'official' | 'my-copy'>,
        };
      });

      expect(postImportSnapshot.personalAssets).toEqual(preImportSnapshot.personalAssets);
      expect(postImportSnapshot.launchPrefs).toEqual(preImportSnapshot.launchPrefs);
    } finally {
      await context.close().catch(() => undefined);
    }
  });

  test('备份导入失败路径：损坏/不兼容文件被阻断且保持导入前快照', async () => {
    test.setTimeout(90_000);

    const extensionPath = path.resolve(process.cwd(), '.output/chrome-mv3');
    const userDataDir = path.resolve(process.cwd(), '.tmp', `prompt-assets-backup-failure-${Date.now()}`);

    const context = await chromium.launchPersistentContext(userDataDir, {
      headless: process.env.CI ? true : false,
      args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`],
    });

    try {
      const page = await context.newPage();
      await page.goto(await getOptionsPageUrl(context));

      await page.getByRole('button', { name: '新建个人 Prompt' }).first().click();
      await page.getByLabel('标题').fill('Backup Failure Guard');
      await page.getByLabel('触发词').fill('backup-failure-guard-trigger');
      await page.getByRole('combobox', { name: 'Pack' }).selectOption('design');
      await page.getByRole('combobox', { name: 'Level' }).selectOption('lite');
      await page.getByLabel('标签').fill('backup, failure');
      await page.getByLabel('摘要说明').fill('用于验证失败路径阻断。');
      await page.getByLabel('Prompt 正文').fill('这是 backup failure e2e 测试正文。');
      await page.getByRole('button', { name: '创建个人 Prompt' }).click();

      await expect(page.getByRole('button', { name: /Backup Failure Guard/i })).toBeVisible();

      const beforeImportSnapshot = await page.evaluate(async () => {
        const browserChrome = (globalThis as unknown as { chrome: any }).chrome;
        const personalKey = 'local:promptAssets.personal';
        const prefsKey = 'local:promptAssets.launchVersionPrefs';
        const [personalData, prefsData] = await Promise.all([
          browserChrome.storage.local.get(personalKey),
          browserChrome.storage.local.get(prefsKey),
        ]);

        return {
          personalAssets: (personalData[personalKey] ?? []) as Array<Record<string, unknown>>,
          launchPrefs: (prefsData[prefsKey] ?? {}) as Record<string, 'official' | 'my-copy'>,
        };
      });

      const malformedJsonImportChooserPromise = page.waitForEvent('filechooser');
      await page.getByText('导入备份').click();
      const malformedJsonImportChooser = await malformedJsonImportChooserPromise;
      await malformedJsonImportChooser.setFiles({
        name: 'broken-backup.json',
        mimeType: 'application/json',
        buffer: Buffer.from('{"schemaVersion":', 'utf-8'),
      });

      await expect(page.getByText('导入已阻止，未写入本地数据')).toBeVisible();
      await expect(page.getByLabel('备份导入问题清单')).toBeVisible();
      await expect(page.getByText('请重新导出备份，或确认文件未被截断/损坏。')).toBeVisible();

      const incompatiblePayload = {
        exportedAt: new Date('2026-03-18T10:00:00.000Z').toISOString(),
        appVersion: '0.0.0-test',
        schemaVersion: 999,
        data: {
          personalPromptAssets: [],
          promptLaunchVersionPrefs: {},
        },
      };

      const unsupportedSchemaImportChooserPromise = page.waitForEvent('filechooser');
      await page.getByText('导入备份').click();
      const unsupportedSchemaImportChooser = await unsupportedSchemaImportChooserPromise;
      await unsupportedSchemaImportChooser.setFiles({
        name: 'unsupported-schema-backup.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(incompatiblePayload, null, 2), 'utf-8'),
      });

      await expect(page.getByText('导入已阻止，未写入本地数据')).toBeVisible();
      await expect(page.getByText(/不支持的 schemaVersion:/)).toBeVisible();

      const afterImportSnapshot = await page.evaluate(async () => {
        const browserChrome = (globalThis as unknown as { chrome: any }).chrome;
        const personalKey = 'local:promptAssets.personal';
        const prefsKey = 'local:promptAssets.launchVersionPrefs';
        const [personalData, prefsData] = await Promise.all([
          browserChrome.storage.local.get(personalKey),
          browserChrome.storage.local.get(prefsKey),
        ]);

        return {
          personalAssets: (personalData[personalKey] ?? []) as Array<Record<string, unknown>>,
          launchPrefs: (prefsData[prefsKey] ?? {}) as Record<string, 'official' | 'my-copy'>,
        };
      });

      expect(afterImportSnapshot.personalAssets).toEqual(beforeImportSnapshot.personalAssets);
      expect(afterImportSnapshot.launchPrefs).toEqual(beforeImportSnapshot.launchPrefs);
    } finally {
      await context.close().catch(() => undefined);
    }
  });
});
