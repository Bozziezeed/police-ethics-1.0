'use client';

import AppShell from '@/components/layout/AppShell';
import AdminCourtCasesContent from '@/components/admin-court-cases/AdminCourtCasesContent';

export default function AdminCourtCasesPage() {
  return (
    <AppShell>
      <AdminCourtCasesContent />
    </AppShell>
  );
}
