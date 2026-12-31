const MS_PER_DAY = 86400000;

/** 参加日から何日後まで NEW を出すか */
const NEW_DAYS = 7;

/**
 * 参加日が何日先までなら NEW を出すか
 * 日本の午前 9 時までは、UTC ではまだ前日。その時間に当日の日付で参加した人は 1 日先になる
 */
const MAX_DAYS_AHEAD = 1;

/**
 * UTC の暦日（その日の 00:00:00 UTC）をミリ秒で返す
 */
export function utcDayStart(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * 基準日から何日経過したかを返す
 *
 * UTC の暦日を基準に数える。実行環境のタイムゾーンには依存しない。
 * 'YYYY-MM-DD' は UTC 0 時として解釈され、時刻やオフセット付きの値も UTC の暦日に正規化する。
 */
export function daysAgo(isoDate: string, now: Date): number {
  const d = new Date(isoDate);
  return Math.round((utcDayStart(now) - utcDayStart(d)) / MS_PER_DAY);
}

/**
 * NEW を出す参加者かどうかを返す
 *
 * ビルド時に呼ぶと、結果が HTML に固定されて次のデプロイまで NEW が消えない。
 * 画面では、開いた日を返す useToday() と組み合わせて使う。
 */
export function isNewContributor(joinedAt: string, now: Date): boolean {
  const days = daysAgo(joinedAt, now);
  return days >= -MAX_DAYS_AHEAD && days <= NEW_DAYS;
}
