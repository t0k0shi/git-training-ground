import { describe, it, expect } from 'vitest';
import { daysAgo, isNewContributor } from '@/lib/new-contributor';

describe('daysAgo', () => {
  it('今日（0日前）は 0 を返す', () => {
    const today = new Date('2026-04-24T12:00:00Z');
    expect(daysAgo('2026-04-24', today)).toBe(0);
  });

  it('昨日（1日前）は 1 を返す', () => {
    const today = new Date('2026-04-25T12:00:00Z');
    expect(daysAgo('2026-04-24', today)).toBe(1);
  });

  it('7日前は 7 を返す', () => {
    const today = new Date('2026-05-01T12:00:00Z');
    expect(daysAgo('2026-04-24', today)).toBe(7);
  });

  it('8日前は 8 を返す', () => {
    const today = new Date('2026-05-02T12:00:00Z');
    expect(daysAgo('2026-04-24', today)).toBe(8);
  });

  describe('UTC 暦日基準（タイムゾーンに依存しない）', () => {
    it('UTC 日付が変わる直前（23:59:59.999Z）はまだ 0 日前', () => {
      const now = new Date('2026-04-24T23:59:59.999Z');
      expect(daysAgo('2026-04-24', now)).toBe(0);
    });

    it('UTC 日付が変わった直後（00:00:00Z）は 1 日前', () => {
      const now = new Date('2026-04-25T00:00:00.000Z');
      expect(daysAgo('2026-04-24', now)).toBe(1);
    });

    it('時刻付きの日付でも UTC の暦日で数える（23:00Z 参加の 2 時間後は翌日で 1 日前）', () => {
      const now = new Date('2026-04-25T01:00:00.000Z');
      expect(daysAgo('2026-04-24T23:00:00Z', now)).toBe(1);
    });

    it('UTC+9 の深夜表記でも UTC の暦日に正規化する（+09:00 の 04-25 08:00 は UTC の 04-24）', () => {
      const now = new Date('2026-04-25T00:00:00.000Z');
      expect(daysAgo('2026-04-25T08:00:00+09:00', now)).toBe(1);
    });

    it('未来の日付は負の値を返す', () => {
      const now = new Date('2026-04-24T12:00:00.000Z');
      expect(daysAgo('2026-04-26', now)).toBe(-2);
    });
  });
});

describe('isNewContributor', () => {
  it.each([
    ['参加した当日', '2026-10-16T12:00:00Z', true],
    ['7 日後の終わり（まだ NEW）', '2026-10-23T23:59:59.999Z', true],
    ['8 日後の始まり（NEW が消える）', '2026-10-24T00:00:00.000Z', false],
    ['2 か月後', '2026-12-31T12:00:00Z', false],
    // 日本の朝 9 時までは、UTC ではまだ前日
    ['UTC でまだ前日（日本の早朝に参加した人）', '2026-10-15T23:00:00Z', true],
    ['2 日以上先の日付（書き間違い）', '2026-10-14T12:00:00Z', false],
  ])('%s', (_label, now, expected) => {
    expect(isNewContributor('2026-10-16', new Date(now))).toBe(expected);
  });

  // 検査（CV-06）は桁の形だけを見るので、ありえない月日も届く
  it.each(['', '2026-13-01', '2026-31-12'])('日付として読めない値（"%s"）は NEW にしない', (joinedAt) => {
    expect(isNewContributor(joinedAt, new Date('2026-10-16T12:00:00Z'))).toBe(false);
  });
});
