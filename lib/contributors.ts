import fs from 'fs/promises';
import path from 'path';
import { AvatarEntry, Contributor, ContributorWithDerived } from './types';

/**
 * 生成ファイル（data/avatars.generated.json）から、エントリの位置ごとのアバターの URL を作る
 * ファイルがない・読めない・件数が合わないときは、全員アバターなし（古いファイルを使わない）
 */
async function readAvatarUrls(count: number): Promise<(string | null)[]> {
  const none = new Array<string | null>(count).fill(null);
  let entries: AvatarEntry[];
  try {
    const content = await fs.readFile(path.join(process.cwd(), 'data', 'avatars.generated.json'), 'utf-8');
    entries = JSON.parse(content).entries;
  } catch {
    return none;
  }
  if (!Array.isArray(entries) || entries.length !== count) return none;
  return entries.map((e) => (e.id ? `https://avatars.githubusercontent.com/u/${e.id}?s=80` : null));
}

/**
 * contributors.json を読み込み、派生フィールドを付与して返す
 * Server Component からのみ呼び出す（fs を使用するため）
 *
 * github 欄は返さない。GitHub のユーザー名がページに出ないように、表示に渡すデータから外す（ADR-0016）
 * NEW かどうかも返さない。ビルド時に決めると、次のデプロイまで変わらないため（lib/new-contributor.ts）
 */
export async function getContributors(): Promise<ContributorWithDerived[]> {
  const filePath = path.join(process.cwd(), 'data', 'contributors.json');
  const content = await fs.readFile(filePath, 'utf-8');
  const raw: Contributor[] = JSON.parse(content);
  const avatarUrls = await readAvatarUrls(raw.length);

  return raw.map((c, index) => ({
    name: c.name,
    favoriteColor: c.favoriteColor,
    favoriteEmoji: c.favoriteEmoji,
    message: c.message,
    joinedAt: c.joinedAt,
    id: `entry-${index}`,
    avatarUrl: avatarUrls[index],
  }));
}
