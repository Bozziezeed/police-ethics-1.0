'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { ROLE_LABELS, isLegalRole, getPermissions } from '@/types';
import { format, differenceInDays } from 'date-fns';
import Link from 'next/link';

function NotificationBell({ isComplaint }: { isComplaint: boolean }) {
  const { cases, activeModule, currentRole, currentUserId } = useAppStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const permissions = getPermissions(currentRole);

  // Filter to only cases this role is allowed to see
  let moduleCases = cases.filter(c => c.module === activeModule && c.status !== 'CLOSED');
  if (permissions.canViewOwnOnly && isLegalRole(currentRole)) {
    moduleCases = moduleCases.filter(c => c.legalOfficerId === currentUserId);
  } else if (!permissions.canViewAll) {
    moduleCases = [];
  }
  const overdue = moduleCases.filter(c => c.isOverdue);
  const nearDue = moduleCases.filter(c => c.isNearDue && !c.isOverdue);
  const total = overdue.length + nearDue.length;

  const accentColor = isComplaint ? 'orange' : 'purple';
  const ringColor = isComplaint ? 'ring-orange-200' : 'ring-purple-200';

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(v => !v)}
        className={`relative w-9 h-9 flex items-center justify-center rounded-full hover:bg-black/5 transition ${open ? 'bg-black/5' : ''}`}
        title="การแจ้งเตือน"
      >
        <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {total > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-0.5">
            {total > 99 ? '99+' : total}
          </span>
        )}
      </button>

      {open && (
        <div className={`absolute right-0 top-11 w-80 bg-white rounded-xl shadow-xl border z-50 overflow-hidden ring-1 ${ringColor}`}>
          <div className={`px-4 py-2.5 border-b flex items-center justify-between ${isComplaint ? 'bg-orange-50' : 'bg-purple-50'}`}>
            <span className="text-sm font-semibold text-gray-700">การแจ้งเตือน</span>
            {total > 0 && (
              <span className="text-xs text-gray-500">{total} รายการ</span>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y">
            {total === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-gray-400">ไม่มีการแจ้งเตือน</div>
            ) : (
              <>
                {overdue.map(c => {
                  const daysOver = differenceInDays(new Date(), new Date(c.dueDate));
                  return (
                    <Link
                      key={c.id}
                      href={`/cases/${c.id}`}
                      onClick={() => setOpen(false)}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-red-50 transition"
                    >
                      <div className="mt-0.5 w-2 h-2 rounded-full bg-red-500 shrink-0 mt-1.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-red-700 truncate">{c.id} — {c.complainant}</p>
                        <p className="text-[11px] text-red-500 mt-0.5">เลยกำหนด {daysOver} วัน</p>
                        <p className="text-[11px] text-gray-400">ครบ {format(new Date(c.dueDate), 'dd/MM/yyyy')}</p>
                      </div>
                    </Link>
                  );
                })}
                {nearDue.map(c => {
                  const daysLeft = differenceInDays(new Date(c.dueDate), new Date());
                  return (
                    <Link
                      key={c.id}
                      href={`/cases/${c.id}`}
                      onClick={() => setOpen(false)}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-yellow-50 transition"
                    >
                      <div className="mt-0.5 w-2 h-2 rounded-full bg-yellow-400 shrink-0 mt-1.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-yellow-800 truncate">{c.id} — {c.complainant}</p>
                        <p className="text-[11px] text-yellow-600 mt-0.5">ใกล้ครบกำหนด เหลือ {daysLeft} วัน</p>
                        <p className="text-[11px] text-gray-400">ครบ {format(new Date(c.dueDate), 'dd/MM/yyyy')}</p>
                      </div>
                    </Link>
                  );
                })}
              </>
            )}
          </div>

          {total > 0 && (
            <div className="px-4 py-2 border-t bg-gray-50">
              <Link
                href="/cases?filter=due"
                onClick={() => setOpen(false)}
                className="text-xs text-blue-600 hover:underline"
              >
                ดูทั้งหมด →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Topbar() {
  const router = useRouter();
  const { currentRole, users, currentUserId, activeModule, setActiveModule } = useAppStore();
  const currentUser = users.find(u => u.id === currentUserId);

  const isComplaint = activeModule === 'complaint';
  const canSwitchModule = !isLegalRole(currentRole);

  const handleLogout = () => {
    setActiveModule(null);
    router.push('/');
  };

  return (
    <header className={`h-14 border-b flex items-center justify-between px-4 z-50 sticky top-0 ${
      isComplaint ? 'bg-orange-50 border-orange-200' : 'bg-purple-50 border-purple-200'
    }`}>
      <div className="flex items-center gap-3">
        <div className={`text-lg font-bold ${isComplaint ? 'text-orange-800' : 'text-purple-800'}`}>
          {isComplaint ? '📋 กองร้องทุกข์' : '📝 กองอุทธรณ์'}
        </div>
      </div>
      <div className="flex items-center gap-3">
        {canSwitchModule && (
          <button
            onClick={() => {
              setActiveModule(isComplaint ? 'appeal' : 'complaint');
              router.push('/dashboard');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition ${
              isComplaint
                ? 'text-purple-700 border-purple-300 hover:bg-purple-50'
                : 'text-orange-700 border-orange-300 hover:bg-orange-50'
            }`}
          >
            สลับไป{isComplaint ? 'กองอุทธรณ์' : 'กองร้องทุกข์'}
          </button>
        )}
        <NotificationBell isComplaint={isComplaint} />
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
            style={{ backgroundColor: currentUser?.avatarColor || '#666' }}
          >
            {currentUser?.name?.charAt(0) || '?'}
          </div>
          <div className="text-sm">
            <div className="font-medium leading-tight">{currentUser?.name}</div>
            <div className="text-xs text-gray-500">{ROLE_LABELS[currentRole]}</div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="ml-2 px-3 py-1.5 text-xs font-medium text-red-600 border border-red-300 rounded-lg hover:bg-red-50 transition"
        >
          ออกจากระบบ
        </button>
      </div>
    </header>
  );
}
