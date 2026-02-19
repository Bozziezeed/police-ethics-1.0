'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/store/useAppStore';
import Topbar from './Topbar';
import Sidebar from './Sidebar';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { activeModule } = useAppStore();
  const router = useRouter();

  // Redirect to landing if no module selected
  useEffect(() => {
    if (!activeModule) {
      router.replace('/');
    }
  }, [activeModule, router]);

  if (!activeModule) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-400 text-sm">กำลังกลับหน้าแรก...</div>
      </div>
    );
  }

  const isComplaint = activeModule === 'complaint';

  return (
    <div className="min-h-screen bg-gray-50">
      <Topbar />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6 overflow-auto">
          <div className="relative z-10">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
