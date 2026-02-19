'use client';

import AppShell from '@/components/layout/AppShell';
import CaseDetailContent from '@/components/cases/CaseDetailContent';
import { use } from 'react';

export default function CaseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <AppShell>
      <CaseDetailContent caseId={decodeURIComponent(id)} />
    </AppShell>
  );
}
