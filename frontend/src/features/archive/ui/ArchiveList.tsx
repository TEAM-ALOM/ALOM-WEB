'use client';

import { useApiResource } from '@/common/lib/useApiResource';
import { ResourceBoundary } from '@/common/ui/ResourceBoundary';

import type { ArchivePageData } from '../lib/content';
import { ARCHIVE_EMPTY, ARCHIVE_PATH } from '../lib/content';

export function ArchiveList() {
  const state = useApiResource<ArchivePageData>(ARCHIVE_PATH);

  return (
    <ResourceBoundary state={state} isEmpty={(data) => data.items.length === 0} emptyMessage={ARCHIVE_EMPTY}>
      {(data) => (
        <ul className="rule-list">
          {data.items.map((item) => (
            <li key={item.url} className="rule-row">
              <a href={item.url} className="underline decoration-dim underline-offset-4">
                {item.title}
              </a>
            </li>
          ))}
        </ul>
      )}
    </ResourceBoundary>
  );
}
