import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { HeroSection } from '@/components/home/HeroSection';
import type { ContributorWithDerived } from '@/lib/types';

// 泡のアニメーションと人数のカウントアップは、ここでは確かめない
vi.mock('@/components/home/FloatingBubbles', () => ({ FloatingBubbles: () => null }));
vi.mock('@/components/home/LiveCounter', () => ({ LiveCounter: () => null }));

const contributors: ContributorWithDerived[] = ['2026-04-24', '2026-10-15', '2026-10-16'].map((joinedAt, i) => ({
  name: `user${i}`,
  favoriteColor: '#123456',
  favoriteEmoji: '🎉',
  message: 'hi',
  joinedAt,
  id: `entry-${i}`,
  avatarUrl: null,
}));

describe('HeroSection の「今週 +N 人」', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('開いた日から見て 7 日以内に参加した人の数を出す', () => {
    vi.setSystemTime(new Date('2026-10-16T12:00:00Z'));
    render(<HeroSection contributors={contributors} />);
    expect(screen.getByText('+2')).toBeInTheDocument();
  });

  it('0 人なら、行ごと出さない', () => {
    vi.setSystemTime(new Date('2026-12-31T12:00:00Z'));
    render(<HeroSection contributors={contributors} />);
    expect(screen.queryByText(/今週/)).not.toBeInTheDocument();
  });

  it('ビルド時の HTML には「今週」の行を書き込まない（ブラウザで開いたときに決める）', () => {
    vi.setSystemTime(new Date('2026-10-16T12:00:00Z'));
    const html = renderToString(<HeroSection contributors={contributors} />);
    expect(html).toContain('はじめての PR を、');
    expect(html).not.toContain('今週');
  });
});
