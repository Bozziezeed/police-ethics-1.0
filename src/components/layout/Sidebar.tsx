'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/store/useAppStore';
import { isLegalRole } from '@/types';

const NAV_ITEMS_TOP = [
  { href: '/dashboard', label: 'Dashboard', icon: '📊' },
  { href: '/cases', label: 'สำนวนทั้งหมด', icon: '📁' },
  { href: '/meetings', label: 'การประชุม', icon: '📅' },
];

const NAV_ITEMS_BOTTOM = [
  { href: '/documents', label: 'เอกสาร', icon: '📄' },
  { href: '/admin/users', label: 'ผู้ใช้งาน', icon: '👥' },
  { href: '/settings', label: 'ตั้งค่า', icon: '⚙️' },
];

// Shown only for กองร้องทุกข์ module — inserted after การประชุม
const COMPLAINT_ONLY_NAV_ITEMS = [
  { href: '/admin-court-cases', label: 'คดีปกครอง', icon: '⚖️' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { activeModule, setActiveModule, currentRole } = useAppStore();
  const canSwitchModule = !isLegalRole(currentRole);

  const isComplaint = activeModule === 'complaint';
  const moduleLabel = isComplaint ? 'กองร้องทุกข์' : 'กองอุทธรณ์';
  const moduleColor = isComplaint ? 'orange' : 'purple';

  return (
    <aside className="w-56 bg-slate-900 text-white flex flex-col min-h-[calc(100vh-3.5rem)]">
      {/* Module badge (locked) */}
      <div className="p-3 border-b border-slate-700">
        <div className={`rounded-lg p-3 text-center ${
          isComplaint
            ? 'bg-gradient-to-r from-orange-600 to-orange-500'
            : 'bg-gradient-to-r from-purple-600 to-purple-500'
        }`}>
          <div className="text-2xl mb-1">{isComplaint ? '📋' : '📝'}</div>
          <div className="text-sm font-bold">{moduleLabel}</div>
          <div className="text-[10px] text-white/70 mt-0.5">
            {isComplaint ? 'Complaint Division' : 'Appeal Division'}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2">
        {[...NAV_ITEMS_TOP, ...(isComplaint ? COMPLAINT_ONLY_NAV_ITEMS : []), ...NAV_ITEMS_BOTTOM].map(item => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2 px-3 py-2 rounded text-sm mb-0.5 transition ${
                isActive
                  ? isComplaint ? 'bg-orange-600 text-white' : 'bg-purple-600 text-white'
                  : 'text-slate-300 hover:bg-slate-700 hover:text-white'
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Switch module + Logout */}
      <div className="p-3 border-t border-slate-700 space-y-2">
        {canSwitchModule && (
          <button
            onClick={() => {
              setActiveModule(isComplaint ? 'appeal' : 'complaint');
              router.push('/dashboard');
            }}
            className="flex items-center gap-2 text-xs text-slate-400 hover:text-white transition w-full"
          >
            <span>🔄</span>
            <span>สลับไป{isComplaint ? 'กองอุทธรณ์' : 'กองร้องทุกข์'}</span>
          </button>
        )}
        <button
          onClick={() => {
            setActiveModule(null);
            window.location.href = '/';
          }}
          className="flex items-center gap-2 text-xs text-slate-400 hover:text-white transition w-full"
        >
          <span>🚪</span>
          <span>ออกจากระบบ</span>
        </button>
      </div>
    </aside>
  );
}
