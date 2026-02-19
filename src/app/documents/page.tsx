'use client';

import AppShell from '@/components/layout/AppShell';
import DocumentCenterContent from '@/components/documents/DocumentCenterContent';
import { Suspense } from 'react';

export default function DocumentsPage() {
  return (
    <AppShell>
      <Suspense fallback={<div>Loading...</div>}>
        <DocumentCenterContent />
      </Suspense>
    </AppShell>
  );
}
