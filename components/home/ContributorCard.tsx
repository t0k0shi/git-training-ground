'use client';

import type { ContributorWithDerived } from '@/lib/types';
import { Avatar } from './Avatar';

interface ContributorCardProps {
  contributor: ContributorWithDerived;
  isNew?: boolean;
}

function formatJoinedAt(iso: string): string {
  // "2026-04-24" → "2026/04/24"
  return iso.replace(/-/g, '/');
}

export function ContributorCard({ contributor, isNew = false }: ContributorCardProps) {
  const { name, favoriteEmoji, favoriteColor, message, avatarUrl, joinedAt } = contributor;

  // グローの色だけをインラインで渡し、hover 時の濃さ・広がりは globals.css の
  // .contributor-card:hover が CSS 変数を切り替えて表現する（JS 未ロードでも hover が効く）
  const cardStyle = {
    background: 'var(--paper)',
    borderColor: favoriteColor,
    '--glow-color': favoriteColor,
  } as React.CSSProperties;

  return (
    <article
      data-testid="contributor-card"
      className="contributor-card relative flex flex-col gap-2 p-4 rounded-xl border-2 hover:-translate-y-0.5"
      style={cardStyle}
    >
      {isNew && (
        <span
          data-testid="new-badge"
          className="absolute -top-2 -right-2 px-2 py-0.5 rounded-pill bg-accent text-paper font-mono text-[10px] font-bold tracking-wider"
        >
          NEW
        </span>
      )}

      <div className="flex items-start justify-between">
        <span className="text-3xl leading-none" aria-hidden="true">
          {favoriteEmoji}
        </span>
        <Avatar src={avatarUrl} alt={name} size={40} className="rounded-full border border-line" />
      </div>

      <p className="text-sm font-semibold text-ink truncate">
        {name}
      </p>

      <p className="text-xs text-ink-2 leading-snug line-clamp-2">
        「{message}」
      </p>

      <p className="font-mono text-[10px] text-muted mt-auto">
        {formatJoinedAt(joinedAt)}
      </p>
    </article>
  );
}
