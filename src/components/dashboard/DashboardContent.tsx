'use client';

import { useAppStore } from '@/store/useAppStore';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { getStatusLabel, isLegalRole, getLegalRoleForModule, getPermissions } from '@/types';
import Link from 'next/link';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

const PIE_COLORS = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#F97316', '#6366F1', '#14B8A6'];

export default function DashboardContent() {
  const { cases, users, activeModule, currentRole, currentUserId, settings } = useAppStore();
  const router = useRouter();

  // ---- Filter state ----
  const [committeeFilter, setCommitteeFilter] = useState('');
  const [legalFilter, setLegalFilter] = useState('');
  const [groupFilter, setGroupFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');

  const committeeUsers = users.filter(u => u.role === 'COMMITTEE');
  const legalUsers = useMemo(() => {
    if (!activeModule) return [];
    return users.filter(u => u.role === getLegalRoleForModule(activeModule));
  }, [users, activeModule]);

  const allYears = useMemo(() => {
    const moduleCases = cases.filter(c => c.module === activeModule);
    const set = new Set(moduleCases.map(c => new Date(c.receivedAt).getFullYear() + 543));
    return Array.from(set).sort((a, b) => b - a);
  }, [cases, activeModule]);

  const permissions = getPermissions(currentRole);

  // Status options built from unfiltered module cases so dropdown doesn't empty out when filtering
  const statusOptions = useMemo(() => {
    let base = cases.filter(c => c.module === activeModule);
    if (permissions.canViewOwnOnly && isLegalRole(currentRole)) {
      base = base.filter(c => c.legalOfficerId === currentUserId);
    }
    const map: Record<string, string> = {};
    base.forEach(c => { map[c.status] = getStatusLabel(c.module, c.status); });
    return Object.entries(map).map(([code, label]) => ({ value: code, label }));
  }, [cases, activeModule, permissions.canViewOwnOnly, currentRole, currentUserId]);

  // ---- Filtered cases ----
  // Hard-filter: only cases for the active module + role-based visibility
  const filteredCases = useMemo(() => {
    let result = cases.filter(c => c.module === activeModule);
    // นิติกร: เห็นเฉพาะสำนวนที่ตนรับผิดชอบ
    if (permissions.canViewOwnOnly && isLegalRole(currentRole)) {
      result = result.filter(c => c.legalOfficerId === currentUserId);
    }
    if (committeeFilter) result = result.filter(c => c.ownerCommitteeId === committeeFilter);
    if (legalFilter) result = result.filter(c => c.legalOfficerId === legalFilter);
    if (groupFilter) result = result.filter(c => c.caseGroup === groupFilter);
    if (statusFilter) result = result.filter(c => c.status === statusFilter);
    if (yearFilter) result = result.filter(c => (new Date(c.receivedAt).getFullYear() + 543).toString() === yearFilter);
    return result;
  }, [cases, activeModule, permissions.canViewOwnOnly, currentRole, currentUserId, committeeFilter, legalFilter, groupFilter, statusFilter, yearFilter]);

  // กรรมการ: สำนวนของฉัน
  const myCases = useMemo(() => {
    if (currentRole !== 'COMMITTEE') return [];
    return cases.filter(c => c.module === activeModule && c.ownerCommitteeId === currentUserId);
  }, [cases, activeModule, currentRole, currentUserId]);

  // ---- Stats ----
  const stats = useMemo(() => {
    const total = filteredCases.length;
    const withBlack = filteredCases.filter(c => c.blackNo).length;
    const withRed = filteredCases.filter(c => c.redNo).length;
    const nearDue = filteredCases.filter(c => c.isNearDue).length;
    const overdue = filteredCases.filter(c => c.isOverdue).length;
    return { total, withBlack, withRed, nearDue, overdue };
  }, [filteredCases]);

  // ---- Pie chart data: สำนวนของกรรมการ ----
  const byOwner = useMemo(() => {
    const map: Record<string, number> = {};
    filteredCases.forEach(c => {
      if (c.ownerCommitteeId) {
        const user = users.find(u => u.id === c.ownerCommitteeId);
        const name = user?.name || 'N/A';
        map[name] = (map[name] || 0) + 1;
      } else {
        map['ยังไม่มอบหมาย'] = (map['ยังไม่มอบหมาย'] || 0) + 1;
      }
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [filteredCases, users]);

  // ---- Bar chart data: สำนวนของนิติกร (เรื่องดำ / เรื่องแดง) ----
  const byLegal = useMemo(() => {
    const map: Record<string, { name: string; black: number; red: number }> = {};
    filteredCases.forEach(c => {
      if (c.legalOfficerId) {
        const user = users.find(u => u.id === c.legalOfficerId);
        const name = user?.name || c.legalOfficerId;
        if (!map[name]) map[name] = { name, black: 0, red: 0 };
        if (c.blackNo) map[name].black += 1;
        if (c.redNo) map[name].red += 1;
      }
    });
    return Object.values(map);
  }, [filteredCases, users]);

  // ---- Horizontal bar: สถานะสำนวน ----
  const byStatus = useMemo(() => {
    const map: Record<string, number> = {};
    filteredCases.forEach(c => {
      const label = getStatusLabel(c.module, c.status);
      map[label] = (map[label] || 0) + 1;
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredCases]);

  const navigateWithFilter = (filter: string) => {
    const params = new URLSearchParams();
    if (activeModule) params.set('module', activeModule);
    if (filter) params.set('filter', filter);
    router.push(`/cases?${params.toString()}`);
  };

  const getUserName = (id?: string) => {
    if (!id) return '-';
    return users.find(u => u.id === id)?.name || id;
  };

  const moduleLabel = activeModule === 'complaint' ? 'กองร้องทุกข์' : 'กองอุทธรณ์';

  return (
    <div>
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-800 to-blue-600 text-white rounded-xl p-4 mb-6">
        <h1 className="text-xl font-bold">ระบบสารบัญสำนวน {moduleLabel}</h1>
        <p className="text-sm text-blue-100 mt-1">
          {permissions.canViewOwnOnly ? 'Dashboard — สำนวนที่รับผิดชอบ' : 'Dashboard ภาพรวม'}
        </p>
      </div>

      {/* กรรมการ: section สำนวนของฉัน */}
      {currentRole === 'COMMITTEE' && myCases.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
          <h3 className="font-semibold text-sm mb-3 text-yellow-800">สำนวนของฉัน ({myCases.length} รายการ)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {myCases.map(c => (
              <Link key={c.id} href={`/cases/${c.id}`} className="bg-white rounded-lg border border-yellow-300 p-3 hover:shadow transition block">
                <div className="font-mono text-xs text-gray-500">{c.blackNo || c.id}</div>
                <div className="text-sm font-medium truncate">{c.title}</div>
                <div className="text-xs mt-1">
                  <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800">{getStatusLabel(c.module, c.status)}</span>
                  {c.isOverdue && <span className="ml-1 text-[10px] px-1 py-0.5 bg-red-100 text-red-600 rounded font-bold">OVERDUE</span>}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Filters + Summary Cards row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-6">
        {/* Filters */}
        <div className="lg:col-span-4 space-y-2">
          <FilterDropdown
            label="กรรมการเจ้าของสำนวน"
            value={committeeFilter}
            onChange={setCommitteeFilter}
            options={committeeUsers.map(u => ({ value: u.id, label: u.name }))}
          />
          <FilterDropdown
            label="นิติกรผู้รับผิดชอบ"
            value={legalFilter}
            onChange={setLegalFilter}
            options={legalUsers.map(u => ({ value: u.id, label: u.name }))}
          />
          {activeModule === 'complaint' && (
            <FilterDropdown
              label="กลุ่มสำนวน"
              value={groupFilter}
              onChange={setGroupFilter}
              options={settings.caseGroups.map(g => ({ value: g, label: g }))}
            />
          )}
          <FilterDropdown
            label="สถานะ"
            value={statusFilter}
            onChange={setStatusFilter}
            options={statusOptions}
          />
          <FilterDropdown
            label="ปีพ.ศ."
            value={yearFilter}
            onChange={setYearFilter}
            options={allYears.map(y => ({ value: y.toString(), label: y.toString() }))}
          />
          <button
            onClick={() => { setCommitteeFilter(''); setLegalFilter(''); setGroupFilter(''); setStatusFilter(''); setYearFilter(''); }}
            className="text-xs text-blue-600 hover:underline mt-1"
          >
            ล้างตัวกรองทั้งหมด
          </button>
        </div>

        {/* Summary Cards */}
        <div className="lg:col-span-3 flex flex-col gap-3">
          <div className="bg-white rounded-xl border p-4 text-center">
            <div className="text-xs text-gray-500">จำนวนสำนวนรวม</div>
            <div className="text-4xl font-bold text-blue-700 mt-1">{stats.total}</div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <SummaryCard label="เรื่องดำ ที่" value={stats.withBlack} color="text-gray-800" bg="bg-gray-50" onClick={() => navigateWithFilter('')} />
            <SummaryCard label="เรื่องแดง ที่" value={stats.withRed} color="text-red-600" bg="bg-red-50" onClick={() => navigateWithFilter('')} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <SummaryCard label="ใกล้ครบกำหนด" value={stats.nearDue} color="text-yellow-700" bg="bg-yellow-50" onClick={() => navigateWithFilter('neardue')} />
            <SummaryCard label="เลยกำหนด" value={stats.overdue} color="text-red-700" bg="bg-red-50" onClick={() => navigateWithFilter('overdue')} />
          </div>
        </div>

        {/* Pie chart: กรรมการ ก.พ.ค.ตร. */}
        <div className="lg:col-span-5 bg-white rounded-xl border p-4">
          <h3 className="font-semibold text-sm mb-2">จำนวนสำนวนของกรรมการ ก.พ.ค.ตร.</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={byOwner}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={90}
                innerRadius={40}
                label={({ value }) => value}
              >
                {byOwner.map((_, idx) => (
                  <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend
                layout="vertical"
                align="right"
                verticalAlign="middle"
                wrapperStyle={{ fontSize: 11 }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Bar: นิติกร (เรื่องดำ/แดง) */}
        <div className="bg-white rounded-xl border p-4">
          <h3 className="font-semibold text-sm mb-3">จำนวนสำนวนของนิติกร {moduleLabel}</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byLegal}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={80} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="black" name="เรื่องดำ ที่" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="red" name="เรื่องแดง ที่" fill="#EF4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Horizontal bar: สถานะ */}
        <div className="bg-white rounded-xl border p-4">
          <h3 className="font-semibold text-sm mb-3">สถานะของสำนวน</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byStatus} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="name" type="category" width={160} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="value" name="เรื่องดำ ที่" fill="#3B82F6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Case table */}
      <div className="bg-white rounded-xl border overflow-x-auto">
        <div className="px-4 py-3 border-b bg-gray-50 flex items-center justify-between">
          <h3 className="font-semibold text-sm">รายการสำนวน ({filteredCases.length} รายการ)</h3>
          <Link href="/cases" className="text-xs text-blue-600 hover:underline">ดูทั้งหมด →</Link>
        </div>
        <table className="w-full text-sm">
          {activeModule === 'appeal' ? (
            <>
              <thead className="bg-purple-50 border-b">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-xs">เรื่องดำที่ อธ.</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">วันที่รับอุทธรณ์</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">ยศ (ผู้อุทธรณ์)</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">ชื่อ</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">ชื่อสกุล</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">คำสั่งโทษ</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">นิติกรผู้รับผิดชอบสำนวน</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">กรรมการเจ้าของสำนวน</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">เรื่องแดงที่</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">สถานะ</th>
                  <th className="px-3 py-2 text-center font-medium text-xs">ดู</th>
                </tr>
              </thead>
              <tbody>
                {filteredCases.slice(0, 15).map(c => (
                  <tr key={c.id} className="border-b hover:bg-purple-50/40 transition">
                    <td className="px-3 py-2 font-mono text-xs">
                      <div>{c.blackNo || '-'}</div>
                      <div className="text-gray-400 text-[10px]">{c.id}</div>
                    </td>
                    <td className="px-3 py-2 text-xs">{format(new Date(c.receivedAt), 'dd/MM/yyyy')}</td>
                    <td className="px-3 py-2 text-xs font-medium">{c.complainantRank || '-'}</td>
                    <td className="px-3 py-2 text-xs">{c.complainantFirstName || '-'}</td>
                    <td className="px-3 py-2 text-xs">{c.complainantLastName || '-'}</td>
                    <td className="px-3 py-2 text-xs">
                      {c.appealType ? (
                        <span className="px-1.5 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded text-[10px]">
                          {c.appealType === 'อื่นๆ' && c.appealTypeOther ? `อื่นๆ: ${c.appealTypeOther}` : c.appealType}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-3 py-2 text-xs">{getUserName(c.legalOfficerId)}</td>
                    <td className="px-3 py-2 text-xs">{getUserName(c.ownerCommitteeId)}</td>
                    <td className="px-3 py-2 font-mono text-xs text-red-600">{c.redNo || '-'}</td>
                    <td className="px-3 py-2">
                      <span className="text-xs px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                        {getStatusLabel(c.module, c.status)}
                      </span>
                      {c.isOverdue && <div className="text-[10px] text-red-600 font-bold">เลยกำหนด</div>}
                      {c.isNearDue && !c.isOverdue && <div className="text-[10px] text-yellow-600 font-bold">ใกล้ครบ</div>}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <Link href={`/cases/${c.id}`} className="text-blue-600 hover:underline text-xs">ดู</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </>
          ) : (
            <>
              <thead className="bg-orange-50 border-b">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-xs">เรื่องดำที่</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">วันที่รับเรื่อง</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">ยศ</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">ชื่อ</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">สกุล</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">เรื่องร้องทุกข์</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">นิติกรผู้รับผิดชอบสำนวน</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">กลุ่มสำนวน</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">กรรมการเจ้าของสำนวน</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">เรื่องแดงที่</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">สถานะ</th>
                  <th className="px-3 py-2 text-center font-medium text-xs">ดู</th>
                </tr>
              </thead>
              <tbody>
                {filteredCases.slice(0, 15).map(c => (
                  <tr key={c.id} className="border-b hover:bg-orange-50/40 transition">
                    <td className="px-3 py-2 font-mono text-xs">
                      <div>{c.blackNo || '-'}</div>
                      <div className="text-gray-400 text-[10px]">{c.id}</div>
                    </td>
                    <td className="px-3 py-2 text-xs">{format(new Date(c.receivedAt), 'dd/MM/yyyy')}</td>
                    <td className="px-3 py-2 text-xs font-medium">{c.complainantRank || '-'}</td>
                    <td className="px-3 py-2 text-xs">{c.complainantFirstName || '-'}</td>
                    <td className="px-3 py-2 text-xs">{c.complainantLastName || '-'}</td>
                    <td className="px-3 py-2 text-xs">
                      {c.complaintType ? (
                        <span className="px-1.5 py-0.5 bg-orange-50 text-orange-700 border border-orange-200 rounded text-[10px]">
                          {c.complaintType === 'อื่น ๆ' && c.complaintTypeOther ? `อื่นๆ: ${c.complaintTypeOther}` : c.complaintType}
                        </span>
                      ) : <span className="text-gray-400 text-[10px]">{c.title}</span>}
                    </td>
                    <td className="px-3 py-2 text-xs">{getUserName(c.legalOfficerId)}</td>
                    <td className="px-3 py-2 text-xs">{c.caseGroup || '-'}</td>
                    <td className="px-3 py-2 text-xs">{getUserName(c.ownerCommitteeId)}</td>
                    <td className="px-3 py-2 font-mono text-xs text-red-600">{c.redNo || '-'}</td>
                    <td className="px-3 py-2">
                      <span className="text-xs px-2 py-0.5 rounded bg-orange-100 text-orange-800">
                        {getStatusLabel(c.module, c.status)}
                      </span>
                      {c.isOverdue && <div className="text-[10px] text-red-600 font-bold">เลยกำหนด</div>}
                      {c.isNearDue && !c.isOverdue && <div className="text-[10px] text-yellow-600 font-bold">ใกล้ครบ</div>}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <Link href={`/cases/${c.id}`} className="text-blue-600 hover:underline text-xs">ดู</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </>
          )}
        </table>
        {filteredCases.length === 0 && (
          <div className="text-center py-8 text-gray-400 text-sm">ไม่พบสำนวน</div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ label, value, color, bg, onClick }: {
  label: string; value: number; color: string; bg: string; onClick: () => void;
}) {
  return (
    <button onClick={onClick} className={`${bg} rounded-xl border p-3 text-center hover:shadow transition cursor-pointer`}>
      <div className="text-[10px] text-gray-500">{label}</div>
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
    </button>
  );
}

function FilterDropdown({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="bg-amber-50 rounded-lg border border-amber-200 px-3 py-2">
      <label className="text-xs text-gray-600 block mb-1 font-medium">{label}</label>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full border rounded px-2 py-1 text-sm bg-white"
      >
        <option value="">ทั้งหมด</option>
        {options.map(o => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}
