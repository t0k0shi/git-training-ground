'use client';

import { useSyncExternalStore } from 'react';
import { utcDayStart } from './new-contributor';

// 日付が変わっても、自分からは再描画しない（再描画されたときは新しい日付になる）。次に読み込んだときに反映されればよい
const subscribe = () => () => {};

const getToday = () => utcDayStart(new Date());

// ビルドした日が HTML に残らないように、ビルド時は「まだわからない」にする
const getTodayOnServer = () => null;

/**
 * ページを開いた日（UTC の暦日の 0 時、ミリ秒）を返す
 * ビルド時とハイドレーション中は null を返す
 */
export function useToday(): number | null {
  return useSyncExternalStore(subscribe, getToday, getTodayOnServer);
}
