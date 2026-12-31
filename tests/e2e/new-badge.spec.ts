import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';

// 同じビルド結果を、違う日付で開く。NEW の判定がビルド時に固定されていると、8 日後にも NEW が残って失敗する
const contributors: { joinedAt: string }[] = JSON.parse(
  readFileSync(path.join(process.cwd(), 'data', 'contributors.json'), 'utf-8'),
);
const latest = contributors.map((c) => c.joinedAt).sort().at(-1)!;

function noonAfter(days: number): Date {
  const d = new Date(`${latest}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

// アバター（外部の画像）の読み込みの失敗は、このテストの対象ではない
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text());
  });
  return errors;
}

test.describe('NEW の表示は、ページを開いた日で決まる', () => {
  test('最新の参加日に開くと NEW が出て、件数がバッジの数と一致する', async ({ page }) => {
    const errors = collectErrors(page);
    await page.clock.setFixedTime(noonAfter(0));
    await page.goto('/');

    const badges = page.getByTestId('contributor-card').getByText('NEW', { exact: true });
    await expect(badges).not.toHaveCount(0);
    const count = await badges.count();
    await expect(page.getByRole('button', { name: `今週の新顔 ${count}`, exact: true })).toBeVisible();
    await expect(page.getByText(`今週 +${count} 人`)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('最新の参加日の 8 日後に開くと、NEW がすべて消える', async ({ page }) => {
    const errors = collectErrors(page);
    await page.clock.setFixedTime(noonAfter(8));
    await page.goto('/');

    await expect(page.getByRole('button', { name: '今週の新顔 0', exact: true })).toBeVisible();
    await expect(page.getByTestId('contributor-card').getByText('NEW', { exact: true })).toHaveCount(0);
    await expect(page.getByText(/今週 \+/)).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
