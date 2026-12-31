import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';

// 同じビルド結果を、違う日付で開く。NEW の判定がビルド時に固定されていると、8 日後にも NEW が残って失敗する
const contributors: { joinedAt: string }[] = JSON.parse(
  readFileSync(path.join(process.cwd(), 'data', 'contributors.json'), 'utf-8'),
);

// 参加者が書いた値で、必須チェックのこのテストが落ちないようにする:
// - ありえない月日（2026-13-01 など）は検査（CV-06）を通るので、読める日付だけから選ぶ
// - 名前やメッセージに「NEW」「今週 +1 人」と書く人もいるので、文字ではなく data-testid で探す
const latest = contributors
  .map((c) => c.joinedAt)
  .filter((d) => !Number.isNaN(Date.parse(`${d}T12:00:00Z`)))
  .sort()
  .at(-1)!;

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

    const badges = page.getByTestId('new-badge');
    await expect(badges).not.toHaveCount(0);
    const count = await badges.count();
    await expect(page.getByRole('button', { name: `今週の新顔 ${count}`, exact: true })).toBeVisible();
    await expect(page.getByTestId('new-this-week')).toHaveText(`今週 +${count} 人`);
    expect(errors).toEqual([]);
  });

  test('最新の参加日の 8 日後に開くと、NEW がすべて消える', async ({ page }) => {
    const errors = collectErrors(page);
    await page.clock.setFixedTime(noonAfter(8));
    await page.goto('/');

    await expect(page.getByRole('button', { name: '今週の新顔 0', exact: true })).toBeVisible();
    await expect(page.getByTestId('new-badge')).toHaveCount(0);
    await expect(page.getByTestId('new-this-week')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
