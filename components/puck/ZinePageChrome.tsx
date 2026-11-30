// components/puck/ZinePageChrome.tsx
'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { ContrastMode, SeasonTheme } from '@/types/archive';
import {
  createBoundaryNavHandler,
  useAdminMemoryToken,
} from '@/lib/dal/adminClientSession';
import {
  useContrastPreference,
  useThemePalette,
} from '@/lib/theme/useContrastPreference';

interface ZinePageChromeProps {
  title: string;
  slug: string;
  seasonTheme: SeasonTheme;
  defaultContrast: ContrastMode;
  isAdminAuthenticated: boolean;
  children: React.ReactNode;
}

export default function ZinePageChrome({
  title,
  slug,
  defaultContrast,
  isAdminAuthenticated,
  children,
}: ZinePageChromeProps) {
  const [contrast, toggleContrast] = useContrastPreference(defaultContrast);
  const [palette, togglePalette] = useThemePalette('tea-carbon');
  const memoryToken = useAdminMemoryToken();
  const canEdit = isAdminAuthenticated || Boolean(memoryToken);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="masthead">
        <div className="brand-wrap min-w-0">
          <Link
            href="/"
            prefetch={false}
            onClick={createBoundaryNavHandler('/')}
            className="typo-action shrink-0"
            aria-label="Back to Archive"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Archive</span>
          </Link>
          <span
            className="text-[var(--mute)] font-mono text-xs hidden sm:inline"
            aria-hidden="true"
          >
            /
          </span>
          <h1 className="brand-title truncate">{title}</h1>
        </div>

        <div className="top-bar-actions shrink-0">
          {canEdit && (
            <Link
              href={`/admin/editor/${encodeURIComponent(slug)}`}
              prefetch={false}
              onClick={createBoundaryNavHandler(
                `/admin/editor/${encodeURIComponent(slug)}`
              )}
              className="typo-action typo-action-accent"
            >
              <span>Edit in Puck</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          )}
          <button
            type="button"
            className="btn-mechanical whitespace-nowrap shrink-0"
            onClick={togglePalette}
            title="Compare Tea & Carbon prototype against previous Obsidian palette"
          >
            {palette === 'tea-carbon' ? '[ TEA & CARBON ]' : '[ OBSIDIAN ]'}
          </button>
          <button
            type="button"
            className="btn-mechanical whitespace-nowrap shrink-0"
            onClick={toggleContrast}
          >
            {palette === 'tea-carbon'
              ? contrast === 'dark'
                ? '[ TEA LIGHT ]'
                : '[ CARBON DARK ]'
              : contrast === 'dark'
              ? '[ LIGHT MODE ]'
              : '[ OBSIDIAN MODE ]'}
          </button>
        </div>
      </header>

      <main className="workspace max-w-5xl w-full mx-auto flex-1">
        {children}
      </main>
    </div>
  );
}
