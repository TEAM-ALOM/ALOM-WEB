'use client';

import { useApiResource } from '@/common/lib/useApiResource';
import { ResourceBoundary } from '@/common/ui/ResourceBoundary';

import type { MemberPageData } from '../lib/content';
import { MEMBER_EMPTY, MEMBER_PATH } from '../lib/content';

export function MemberList() {
  const state = useApiResource<MemberPageData>(MEMBER_PATH);

  return (
    <ResourceBoundary state={state} isEmpty={(data) => data.members.length === 0} emptyMessage={MEMBER_EMPTY}>
      {(data) => (
        <ul className="rule-list">
          {data.members.map((member) => (
            <li key={member.name} className="flex justify-between gap-4 rule-row">
              <span>{member.name}</span>
              <span className="text-dim">{member.role}</span>
            </li>
          ))}
        </ul>
      )}
    </ResourceBoundary>
  );
}
