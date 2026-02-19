'use client';

import AppShell from '@/components/layout/AppShell';
import CaseListContent from '@/components/cases/CaseListContent';
import { Suspense } from 'react';

export default function CasesPage() {
  return (
    <AppShell>
      <Suspense fallback={<div>Loading...</div>}>
        <CaseListContent />
      </Suspense>
    </AppShell>
  );
}
