'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/store/useAppStore';
import { ALL_ROLES, ROLE_LABELS, Role } from '@/types';

/** Icon + color config per role */
const ROLE_CONFIG: Record<Role, { icon: string; color: string }> = {
  PRESIDENT:       { icon: '👑', color: 'from-amber-500/20 to-amber-600/10 border-amber-400/30 hover:border-amber-400/60' },
  COMMITTEE:       { icon: '🏛️', color: 'from-blue-500/20 to-blue-600/10 border-blue-400/30 hover:border-blue-400/60' },
  COMMANDER:       { icon: '⭐', color: 'from-emerald-500/20 to-emerald-600/10 border-emerald-400/30 hover:border-emerald-400/60' },
  ADMIN_FO:        { icon: '📂', color: 'from-cyan-500/20 to-cyan-600/10 border-cyan-400/30 hover:border-cyan-400/60' },
  SUPERVISOR:      { icon: '📋', color: 'from-teal-500/20 to-teal-600/10 border-teal-400/30 hover:border-teal-400/60' },
  LEGAL_COMPLAINT: { icon: '⚖️', color: 'from-orange-500/20 to-orange-600/10 border-orange-400/30 hover:border-orange-400/60' },
  LEGAL_APPEAL:    { icon: '📝', color: 'from-purple-500/20 to-purple-600/10 border-purple-400/30 hover:border-purple-400/60' },
};

export default function LandingPage() {
  const router = useRouter();
  const { users, setCurrentRole, setActiveModule } = useAppStore();
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);

  const handleRoleSelect = (role: Role) => {
    setCurrentRole(role);

    if (role === 'LEGAL_COMPLAINT') {
      setActiveModule('complaint');
      router.push('/dashboard');
      return;
    }
    if (role === 'LEGAL_APPEAL') {
      setActiveModule('appeal');
      router.push('/dashboard');
      return;
    }

    // Other roles → show module selection (step 2)
    setSelectedRole(role);
  };

  const handleModuleSelect = (module: 'complaint' | 'appeal') => {
    setActiveModule(module);
    router.push('/dashboard');
  };

  const handleBack = () => {
    setSelectedRole(null);
  };

  // ─── Step 2: Module selection ───
  if (selectedRole) {
    const roleUsers = users.filter(u => u.role === selectedRole);
    const currentUser = roleUsers[0];

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex flex-col items-center justify-center p-6">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">{ROLE_CONFIG[selectedRole].icon}</div>
          <h1 className="text-3xl font-bold text-white mb-1">เข้าสู่ระบบในฐานะ</h1>
          <p className="text-blue-200 text-lg">{ROLE_LABELS[selectedRole]}</p>
          {currentUser && (
            <p className="text-blue-300/70 text-sm mt-1">{currentUser.name}</p>
          )}
          <button
            onClick={handleBack}
            className="mt-3 text-sm text-blue-400 hover:text-blue-200 transition underline underline-offset-4"
          >
            ← เปลี่ยนผู้ใช้
          </button>
        </div>

        <p className="text-blue-300 text-sm mb-6">เลือกระบบที่ต้องการเข้าใช้งาน</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl w-full">
          {/* ร้องทุกข์ */}
          <button
            onClick={() => handleModuleSelect('complaint')}
            className="group bg-gradient-to-br from-orange-500/20 to-orange-600/10 backdrop-blur border-2 border-orange-400/30 rounded-2xl p-8 text-center hover:border-orange-400/60 transition-all hover:scale-[1.02]"
          >
            <div className="w-20 h-20 bg-orange-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-4xl">📋</span>
            </div>
            <h2 className="text-2xl font-bold text-white mb-1">กองร้องทุกข์</h2>
            <p className="text-orange-200 text-sm mb-3">Complaint Division</p>
            <div className="text-blue-200/70 text-xs space-y-1">
              <p>รับเรื่องร้องทุกข์ &middot; นิติกรเวรตรวจสอบ &middot; ออกเลขดำ</p>
              <p>มอบหมายนิติกร/กรรมการ &middot; แสวงหาข้อเท็จจริง</p>
              <p>ประชุมวินิจฉัย &middot; แจ้งคำวินิจฉัย</p>
            </div>
            <div className="mt-5 inline-flex items-center gap-2 bg-orange-500 text-white px-5 py-2 rounded-lg text-sm font-medium group-hover:bg-orange-600 transition">
              เข้าสู่ระบบร้องทุกข์
              <span>&rarr;</span>
            </div>
          </button>

          {/* อุทธรณ์ */}
          <button
            onClick={() => handleModuleSelect('appeal')}
            className="group bg-gradient-to-br from-purple-500/20 to-purple-600/10 backdrop-blur border-2 border-purple-400/30 rounded-2xl p-8 text-center hover:border-purple-400/60 transition-all hover:scale-[1.02]"
          >
            <div className="w-20 h-20 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-4xl">📝</span>
            </div>
            <h2 className="text-2xl font-bold text-white mb-1">กองอุทธรณ์</h2>
            <p className="text-purple-200 text-sm mb-3">Appeal Division</p>
            <div className="text-blue-200/70 text-xs space-y-1">
              <p>รับอุทธรณ์ &middot; กำหนดนิติกร &middot; จ่ายสำนวน</p>
              <p>นิติกรมีความเห็น &middot; คู่กรณีแก้คำอุทธรณ์</p>
              <p>สรุปสำนวน &middot; ประชุม &middot; จัดทำคำวินิจฉัย</p>
            </div>
            <div className="mt-5 inline-flex items-center gap-2 bg-purple-500 text-white px-5 py-2 rounded-lg text-sm font-medium group-hover:bg-purple-600 transition">
              เข้าสู่ระบบอุทธรณ์
              <span>&rarr;</span>
            </div>
          </button>
        </div>
      </div>
    );
  }

  // ─── Step 1: Role selection ───
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex flex-col items-center justify-center p-6">
      <div className="text-center mb-10">
        <div className="text-6xl mb-4">&#9878;&#65039;</div>
        <h1 className="text-4xl font-bold text-white mb-2">ระบบบริหารจัดการเรื่องร้องทุกข์และอุทธรณ์</h1>
        <p className="text-blue-200 text-lg">สำนักงานคณะกรรมการข้าราชการตำรวจ</p>
      </div>

      <p className="text-blue-300 text-sm mb-6">เลือกบทบาทเพื่อเข้าสู่ระบบ</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-w-6xl w-full">
        {ALL_ROLES.map(role => {
          const config = ROLE_CONFIG[role];
          const roleUsers = users.filter(u => u.role === role);

          return (
            <button
              key={role}
              onClick={() => handleRoleSelect(role)}
              className={`group bg-gradient-to-br ${config.color} backdrop-blur border-2 rounded-2xl p-6 text-center transition-all hover:scale-[1.02] cursor-pointer`}
            >
              <div className="text-4xl mb-3">{config.icon}</div>
              <h2 className="text-lg font-bold text-white mb-1">{ROLE_LABELS[role]}</h2>
              <div className="text-blue-200/60 text-xs space-y-0.5 mt-2">
                {roleUsers.map(u => (
                  <p key={u.id}>{u.name}</p>
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
