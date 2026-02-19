'use client';

import AppShell from '@/components/layout/AppShell';
import MeetingListContent from '@/components/meetings/MeetingListContent';

export default function MeetingsPage() {
  return (
    <AppShell>
      <MeetingListContent />
    </AppShell>
  );
}
