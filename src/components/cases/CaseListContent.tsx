'use client';

import { useAppStore } from '@/store/useAppStore';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import {
  getStatusLabel, getLegalRoleForModule, getPermissions, isLegalRole,
  COMPLAINT_TYPES, APPEAL_TYPES, Case, COMPLAINT_STEPS, APPEAL_STEPS, User, RECEIVING_CHANNELS,
} from '@/types';
import Link from 'next/link';
import { addDays } from 'date-fns';

export default function CaseListContent() {
  const { cases, users, activeModule, currentRole, currentUserId, addCase } = useAppStore();
  const searchParams = useSearchParams();

  const initialFilter = searchParams.get('filter') || '';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [legalFilter, setLegalFilter] = useState('');
  const [specialFilter, setSpecialFilter] = useState(initialFilter);
  const [complaintTypeFilter, setComplaintTypeFilter] = useState('');
  const [appealTypeFilter, setAppealTypeFilter] = useState('');
  const [rankFilter, setRankFilter] = useState('');
  const [caseGroupFilter, setCaseGroupFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [sortBy, setSortBy] = useState<'receivedAt' | 'dueDate' | 'status'>('receivedAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [showCreate, setShowCreate] = useState(false);

  const committeeUsers = users.filter(u => u.role === 'COMMITTEE');
  // Only show legal users for the active module
  const legalUsers = useMemo(() => {
    if (!activeModule) return [];
    return users.filter(u => u.role === getLegalRoleForModule(activeModule));
  }, [users, activeModule]);

  const permissions = getPermissions(currentRole);

  // Hard-filter by module first, then by role-based visibility
  const moduleCases = useMemo(() => {
    let result = cases.filter(c => c.module === activeModule);
    // นิติกร: เห็นเฉพาะสำนวนที่ตนรับผิดชอบ
    if (permissions.canViewOwnOnly && isLegalRole(currentRole)) {
      result = result.filter(c => c.legalOfficerId === currentUserId);
    }
    return result;
  }, [cases, activeModule, permissions.canViewOwnOnly, currentRole, currentUserId]);

  // Get unique statuses, ranks, and case groups from this module's cases
  const allStatuses = useMemo(() => {
    const set = new Set(moduleCases.map(c => c.status));
    return Array.from(set).sort();
  }, [moduleCases]);

  const allRanks = useMemo(() => {
    const set = new Set(moduleCases.map(c => c.complainantRank).filter(Boolean) as string[]);
    return Array.from(set).sort();
  }, [moduleCases]);

  const allCaseGroups = useMemo(() => {
    const set = new Set(moduleCases.map(c => c.caseGroup).filter(Boolean) as string[]);
    return Array.from(set).sort();
  }, [moduleCases]);

  const allYears = useMemo(() => {
    const set = new Set(moduleCases.map(c => new Date(c.receivedAt).getFullYear() + 543));
    return Array.from(set).sort((a, b) => b - a);
  }, [moduleCases]);

  const filtered = useMemo(() => {
    let result = [...moduleCases];

    // Special filter from dashboard
    if (specialFilter === 'neardue') result = result.filter(c => c.isNearDue);
    if (specialFilter === 'overdue') result = result.filter(c => c.isOverdue);
    if (specialFilter === 'closed') result = result.filter(c => c.status === 'CLOSED');
    if (specialFilter === 'inprogress') result = result.filter(c => c.status !== 'CLOSED');

    // Status
    if (statusFilter) result = result.filter(c => c.status === statusFilter);

    // Owner
    if (ownerFilter) result = result.filter(c => c.ownerCommitteeId === ownerFilter);

    // Legal
    if (legalFilter) result = result.filter(c => c.legalOfficerId === legalFilter);

    // Complaint type (กองร้องทุกข์)
    if (complaintTypeFilter) result = result.filter(c => c.complaintType === complaintTypeFilter);

    // Appeal type (กองอุทธรณ์)
    if (appealTypeFilter) result = result.filter(c => c.appealType === appealTypeFilter);

    // ยศ
    if (rankFilter) result = result.filter(c => c.complainantRank === rankFilter);

    // กลุ่มสำนวน
    if (caseGroupFilter) result = result.filter(c => c.caseGroup === caseGroupFilter);

    // ปีพ.ศ.
    if (yearFilter) result = result.filter(c => (new Date(c.receivedAt).getFullYear() + 543).toString() === yearFilter);

    // Search (ครอบ id, ชื่อ, สกุล, เลขดำ, เลขแดง)
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(c =>
        c.id.toLowerCase().includes(s) ||
        c.title.toLowerCase().includes(s) ||
        c.complainant.toLowerCase().includes(s) ||
        (c.complainantFirstName || '').toLowerCase().includes(s) ||
        (c.complainantLastName || '').toLowerCase().includes(s) ||
        c.respondent.toLowerCase().includes(s) ||
        (c.blackNo || '').toLowerCase().includes(s) ||
        (c.redNo || '').toLowerCase().includes(s)
      );
    }

    // Sort
    result.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'receivedAt') cmp = new Date(a.receivedAt).getTime() - new Date(b.receivedAt).getTime();
      else if (sortBy === 'dueDate') cmp = new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      else cmp = a.status.localeCompare(b.status);
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return result;
  }, [moduleCases, specialFilter, statusFilter, ownerFilter, legalFilter, complaintTypeFilter, appealTypeFilter, rankFilter, caseGroupFilter, yearFilter, search, sortBy, sortDir]);

  const getUserName = (id?: string) => {
    if (!id) return '-';
    return users.find(u => u.id === id)?.name || id;
  };

  const toggleSort = (col: 'receivedAt' | 'dueDate' | 'status') => {
    if (sortBy === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortBy(col); setSortDir('desc'); }
  };

  const moduleLabel = activeModule === 'complaint' ? 'ร้องทุกข์' : 'อุทธรณ์';
  const canCreate = currentRole === 'ADMIN_FO';

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-bold">
          {permissions.canViewOwnOnly ? 'สำนวนที่รับผิดชอบ' : `สำนวน${moduleLabel}ทั้งหมด`}
        </h1>
        {canCreate && activeModule && (
          <button
            onClick={() => setShowCreate(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition"
          >
            + สร้างสำนวนใหม่
          </button>
        )}
      </div>
      <p className="text-sm text-gray-500 mb-4">พบ {filtered.length} รายการ</p>
      {permissions.canViewOwnOnly && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-2 mb-4 text-sm text-blue-700">
          แสดงเฉพาะสำนวนที่ท่านรับผิดชอบ
        </div>
      )}
      {currentRole === 'COMMITTEE' && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-2 mb-4 text-sm text-yellow-700">
          สำนวนที่ท่านเป็นเจ้าของจะแสดงด้วยแถบสีเหลือง
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border p-4 mb-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="text-xs text-gray-500 block mb-1">ค้นหา</label>
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="เลขสำนวน, ชื่อ, สกุล..."
              className="border rounded px-3 py-1.5 text-sm w-52"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">ยศ</label>
            <select value={rankFilter} onChange={e => setRankFilter(e.target.value)} className="border rounded px-2 py-1.5 text-sm">
              <option value="">ทั้งหมด</option>
              {allRanks.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">สถานะ</label>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border rounded px-2 py-1.5 text-sm">
              <option value="">ทั้งหมด</option>
              {allStatuses.map(s => (
                <option key={s} value={s}>{getStatusLabel(activeModule || 'complaint', s)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">กรรมการ</label>
            <select value={ownerFilter} onChange={e => setOwnerFilter(e.target.value)} className="border rounded px-2 py-1.5 text-sm">
              <option value="">ทั้งหมด</option>
              {committeeUsers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">นิติกร</label>
            <select value={legalFilter} onChange={e => setLegalFilter(e.target.value)} className="border rounded px-2 py-1.5 text-sm">
              <option value="">ทั้งหมด</option>
              {legalUsers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
          {activeModule === 'complaint' && (
            <>
              <div>
                <label className="text-xs text-gray-500 block mb-1">ประเภทร้องทุกข์</label>
                <select value={complaintTypeFilter} onChange={e => setComplaintTypeFilter(e.target.value)} className="border rounded px-2 py-1.5 text-sm">
                  <option value="">ทั้งหมด</option>
                  {COMPLAINT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">กลุ่มสำนวน</label>
                <select value={caseGroupFilter} onChange={e => setCaseGroupFilter(e.target.value)} className="border rounded px-2 py-1.5 text-sm">
                  <option value="">ทั้งหมด</option>
                  {allCaseGroups.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </>
          )}
          {activeModule === 'appeal' && (
            <div>
              <label className="text-xs text-gray-500 block mb-1">คำสั่งโทษ</label>
              <select value={appealTypeFilter} onChange={e => setAppealTypeFilter(e.target.value)} className="border rounded px-2 py-1.5 text-sm">
                <option value="">ทั้งหมด</option>
                {APPEAL_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="text-xs text-gray-500 block mb-1">ปีพ.ศ.</label>
            <select value={yearFilter} onChange={e => setYearFilter(e.target.value)} className="border rounded px-2 py-1.5 text-sm">
              <option value="">ทั้งหมด</option>
              {allYears.map(y => <option key={y} value={y.toString()}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">พิเศษ</label>
            <select value={specialFilter} onChange={e => setSpecialFilter(e.target.value)} className="border rounded px-2 py-1.5 text-sm">
              <option value="">ไม่กรอง</option>
              <option value="neardue">ใกล้ครบกำหนด</option>
              <option value="overdue">เลยกำหนด</option>
              <option value="inprogress">กำลังดำเนินการ</option>
              <option value="closed">ปิดเรื่องแล้ว</option>
            </select>
          </div>
          <button
            onClick={() => {
              setSearch(''); setStatusFilter(''); setOwnerFilter(''); setLegalFilter('');
              setSpecialFilter(''); setComplaintTypeFilter(''); setAppealTypeFilter('');
              setRankFilter(''); setCaseGroupFilter(''); setYearFilter('');
            }}
            className="text-sm text-blue-600 hover:underline py-1.5"
          >
            ล้างตัวกรอง
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          {activeModule === 'appeal' ? (
            <>
              <thead className="bg-purple-50 border-b">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-xs">เรื่องดำที่ อธ.</th>
                  <th className="px-3 py-2 text-left font-medium text-xs cursor-pointer select-none" onClick={() => toggleSort('receivedAt')}>
                    วันที่รับอุทธรณ์ {sortBy === 'receivedAt' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-xs">ยศ (ผู้อุทธรณ์)</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">ชื่อ</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">ชื่อสกุล</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">คำสั่งโทษ</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">นิติกรผู้รับผิดชอบสำนวน</th>
                  <th className="px-3 py-2 text-left font-medium text-xs cursor-pointer select-none" onClick={() => toggleSort('status')}>
                    สถานะ {sortBy === 'status' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-xs">เรื่องแดงที่</th>
                  <th className="px-3 py-2 text-center font-medium text-xs">ดู</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => {
                  const isMyCase = currentRole === 'COMMITTEE' && c.ownerCommitteeId === currentUserId;
                  return (
                    <tr key={c.id} className={`border-b hover:bg-purple-50/50 transition ${isMyCase ? 'bg-yellow-50 border-l-4 border-l-yellow-400' : ''}`}>
                      <td className="px-3 py-2 font-mono text-xs">{c.blackNo || '-'}</td>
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
                      <td className="px-3 py-2">
                        <span className="text-xs px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                          {getStatusLabel(c.module, c.status)}
                        </span>
                        {c.isOverdue && <div className="text-[10px] text-red-600 font-bold mt-0.5">เลยกำหนด</div>}
                        {c.isNearDue && !c.isOverdue && <div className="text-[10px] text-yellow-600 font-bold mt-0.5">ใกล้ครบ</div>}
                      </td>
                      <td className="px-3 py-2 font-mono text-xs text-red-600">{c.redNo || '-'}</td>
                      <td className="px-3 py-2 text-center">
                        <Link href={`/cases/${c.id}`} className="text-blue-600 hover:underline text-xs font-medium">ดู</Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </>
          ) : (
            <>
              <thead className="bg-orange-50 border-b">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-xs">เรื่องดำที่</th>
                  <th className="px-3 py-2 text-left font-medium text-xs cursor-pointer select-none" onClick={() => toggleSort('receivedAt')}>
                    วันที่รับเรื่อง {sortBy === 'receivedAt' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-xs">ยศ</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">ชื่อ</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">สกุล</th>
                  <th className="px-3 py-2 text-left font-medium text-xs max-w-[160px]">เรื่องร้องทุกข์</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">นิติกรผู้รับผิดชอบสำนวน</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">กลุ่มสำนวน</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">กรรมการเจ้าของสำนวน</th>
                  <th className="px-3 py-2 text-left font-medium text-xs">เรื่องแดงที่</th>
                  <th className="px-3 py-2 text-left font-medium text-xs cursor-pointer select-none" onClick={() => toggleSort('status')}>
                    สถานะ {sortBy === 'status' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                  </th>
                  <th className="px-3 py-2 text-center font-medium text-xs">ดู</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => {
                  const isMyCase = currentRole === 'COMMITTEE' && c.ownerCommitteeId === currentUserId;
                  return (
                    <tr key={c.id} className={`border-b hover:bg-orange-50/50 transition ${isMyCase ? 'bg-yellow-50 border-l-4 border-l-yellow-400' : ''}`}>
                      <td className="px-3 py-2 font-mono text-xs">{c.blackNo || '-'}</td>
                      <td className="px-3 py-2 text-xs">{format(new Date(c.receivedAt), 'dd/MM/yyyy')}</td>
                      <td className="px-3 py-2 text-xs font-medium">{c.complainantRank || '-'}</td>
                      <td className="px-3 py-2 text-xs">{c.complainantFirstName || '-'}</td>
                      <td className="px-3 py-2 text-xs">{c.complainantLastName || '-'}</td>
                      <td className="px-3 py-2 text-xs max-w-[160px] truncate">
                        {c.complaintType ? (
                          <span className="px-1.5 py-0.5 bg-orange-50 text-orange-700 border border-orange-200 rounded text-[10px]">
                            {c.complaintType === 'อื่น ๆ' && c.complaintTypeOther ? `อื่นๆ: ${c.complaintTypeOther}` : c.complaintType}
                          </span>
                        ) : <span className="text-gray-400 text-[10px] truncate block">{c.title}</span>}
                      </td>
                      <td className="px-3 py-2 text-xs">{getUserName(c.legalOfficerId)}</td>
                      <td className="px-3 py-2 text-xs">{c.caseGroup || '-'}</td>
                      <td className="px-3 py-2 text-xs">{getUserName(c.ownerCommitteeId)}</td>
                      <td className="px-3 py-2 font-mono text-xs text-red-600">{c.redNo || '-'}</td>
                      <td className="px-3 py-2">
                        <span className="text-xs px-2 py-0.5 rounded bg-orange-100 text-orange-800">
                          {getStatusLabel(c.module, c.status)}
                        </span>
                        {c.isOverdue && <div className="text-[10px] text-red-600 font-bold mt-0.5">เลยกำหนด</div>}
                        {c.isNearDue && !c.isOverdue && <div className="text-[10px] text-yellow-600 font-bold mt-0.5">ใกล้ครบ</div>}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <Link href={`/cases/${c.id}`} className="text-blue-600 hover:underline text-xs font-medium">ดู</Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </>
          )}
        </table>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-gray-400">ไม่พบสำนวนที่ค้นหา</div>
        )}
      </div>

      {/* Create Case Dialog */}
      {showCreate && activeModule && (
        <CreateCaseDialog
          module={activeModule}
          cases={cases}
          users={users}
          currentUserId={currentUserId}
          onSave={(newCase) => { addCase(newCase); setShowCreate(false); }}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  );
}

// ---- Create Case Dialog ----
function CreateCaseDialog({
  module, cases, users, currentUserId, onSave, onClose,
}: {
  module: 'complaint' | 'appeal';
  cases: Case[];
  users: User[];
  currentUserId: string;
  onSave: (c: Case) => void;
  onClose: () => void;
}) {
  const { settings } = useAppStore();
  const defaultDays = module === 'complaint' ? settings.complaintSlaDays : settings.appealSlaDays;

  const [title, setTitle] = useState('');
  const [complainantFirstName, setComplainantFirstName] = useState('');
  const [complainantLastName, setComplainantLastName] = useState('');
  const [complainantRank, setComplainantRank] = useState('');
  const [respondent, setRespondent] = useState('');
  const [respondentRank, setRespondentRank] = useState('');
  const [respondentPosition, setRespondentPosition] = useState('');
  const [complaintType, setComplaintType] = useState('');
  const [complaintTypeOther, setComplaintTypeOther] = useState('');
  const [appealType, setAppealType] = useState('');
  const [appealTypeOther, setAppealTypeOther] = useState('');
  const [legalOfficerId, setLegalOfficerId] = useState('');
  const [receivingChannel, setReceivingChannel] = useState('');
  const [receivingChannelOther, setReceivingChannelOther] = useState('');
  const [receivedAt, setReceivedAt] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [dueDays, setDueDays] = useState(String(defaultDays));

  const isComplaint = module === 'complaint';
  const moduleLabel = isComplaint ? 'ร้องทุกข์' : 'อุทธรณ์';
  const legalRole = getLegalRoleForModule(module);
  const legalUsers = users.filter(u => u.role === legalRole);

  const canSubmit = complainantFirstName.trim() && complainantLastName.trim() && respondent.trim()
    && receivingChannel !== ''
    && (receivingChannel === 'อื่นๆ' ? receivingChannelOther.trim() !== '' : true)
    && (isComplaint ? complaintType !== '' : appealType !== '')
    && (complaintType === 'อื่น ๆ' ? complaintTypeOther.trim() !== '' : true)
    && (appealType === 'อื่นๆ' ? appealTypeOther.trim() !== '' : true);

  const handleSubmit = () => {
    if (!canSubmit) return;

    const prefix = isComplaint ? 'C' : 'A';
    const maxNum = cases
      .filter(c => c.module === module)
      .map(c => parseInt(c.id.replace(/\D/g, ''), 10))
      .reduce((max, n) => Math.max(max, n), 0);
    const newId = `${prefix}-${maxNum + 1}`;

    const received = new Date(receivedAt);
    const dueDate = addDays(received, parseInt(dueDays, 10) || (isComplaint ? 90 : 120));
    const now = new Date();
    const daysLeft = Math.floor((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    const firstStatus = isComplaint ? COMPLAINT_STEPS[0] : APPEAL_STEPS[0];
    const fullName = `${complainantRank} ${complainantFirstName} ${complainantLastName}`.trim();

    const newCase: Case = {
      id: newId,
      module,
      title: title.trim() || (isComplaint ? `ร้องทุกข์ — ${fullName}` : `อุทธรณ์ — ${fullName}`),
      complainant: fullName,
      complainantFirstName: complainantFirstName.trim(),
      complainantLastName: complainantLastName.trim(),
      complainantRank: complainantRank.trim() || undefined,
      complaintType: isComplaint ? complaintType : undefined,
      complaintTypeOther: complaintType === 'อื่น ๆ' ? complaintTypeOther.trim() : undefined,
      appealType: !isComplaint ? appealType : undefined,
      appealTypeOther: appealType === 'อื่นๆ' ? appealTypeOther.trim() : undefined,
      receivingChannel,
      receivingChannelOther: receivingChannel === 'อื่นๆ' ? receivingChannelOther.trim() : undefined,
      respondent: respondent.trim(),
      respondentRank: respondentRank.trim() || undefined,
      respondentPosition: respondentPosition.trim() || undefined,
      receivedAt: received.toISOString(),
      status: firstStatus,
      legalOfficerId: legalOfficerId || undefined,
      dueDate: dueDate.toISOString(),
      isNearDue: daysLeft <= 15 && daysLeft > 0,
      isOverdue: daysLeft <= 0,
      tags: [],
      timelineLogs: [{
        id: `log-${Date.now()}`,
        at: new Date().toISOString(),
        actorUserId: currentUserId,
        action: `รับเรื่องเข้าระบบ`,
        toStatus: firstStatus,
        note: 'สร้างสำนวนใหม่',
      }],
      documents: [],
    };

    onSave(newCase);
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-bold">สร้างสำนวน{moduleLabel}ใหม่</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>
        <div className="p-4 space-y-3">
          {/* ผู้ร้อง/ผู้อุทธรณ์ */}
          <div>
            <label className="text-xs text-gray-500 block mb-1">ยศ {isComplaint ? 'ผู้ร้อง' : 'ผู้อุทธรณ์'}</label>
            <input value={complainantRank} onChange={e => setComplainantRank(e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm" placeholder="เช่น ร.ต.อ., ด.ต." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500 block mb-1">ชื่อ <span className="text-red-500">*</span></label>
              <input value={complainantFirstName} onChange={e => setComplainantFirstName(e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm" placeholder="ชื่อ" />
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">นามสกุล <span className="text-red-500">*</span></label>
              <input value={complainantLastName} onChange={e => setComplainantLastName(e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm" placeholder="นามสกุล" />
            </div>
          </div>

          {/* ช่องทางรับเรื่อง */}
          <div>
            <label className="text-xs text-gray-500 block mb-1">ช่องทางรับเรื่อง <span className="text-red-500">*</span></label>
            <select value={receivingChannel} onChange={e => setReceivingChannel(e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm">
              <option value="">เลือกช่องทาง...</option>
              {RECEIVING_CHANNELS.map(ch => <option key={ch} value={ch}>{ch}</option>)}
            </select>
            {receivingChannel === 'อื่นๆ' && (
              <input
                value={receivingChannelOther}
                onChange={e => setReceivingChannelOther(e.target.value)}
                className="w-full border rounded px-3 py-1.5 text-sm mt-2"
                placeholder="ระบุช่องทาง..."
              />
            )}
          </div>

          {/* ประเภทการร้องทุกข์ — เฉพาะร้องทุกข์ */}
          {isComplaint && (
            <div>
              <label className="text-xs text-gray-500 block mb-1">ประเภทการร้องทุกข์ <span className="text-red-500">*</span></label>
              <select value={complaintType} onChange={e => setComplaintType(e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm">
                <option value="">เลือกประเภท...</option>
                {COMPLAINT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              {complaintType === 'อื่น ๆ' && (
                <input
                  value={complaintTypeOther}
                  onChange={e => setComplaintTypeOther(e.target.value)}
                  className="w-full border rounded px-3 py-1.5 text-sm mt-2"
                  placeholder="ระบุรายละเอียด..."
                />
              )}
            </div>
          )}

          {/* คำสั่งโทษ — เฉพาะอุทธรณ์ */}
          {!isComplaint && (
            <div>
              <label className="text-xs text-gray-500 block mb-1">คำสั่งโทษ <span className="text-red-500">*</span></label>
              <select value={appealType} onChange={e => setAppealType(e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm">
                <option value="">เลือกประเภทโทษ...</option>
                {APPEAL_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              {appealType === 'อื่นๆ' && (
                <input
                  value={appealTypeOther}
                  onChange={e => setAppealTypeOther(e.target.value)}
                  className="w-full border rounded px-3 py-1.5 text-sm mt-2"
                  placeholder="ระบุรายละเอียด..."
                />
              )}
            </div>
          )}

          {/* เรื่อง (optional — auto-generated if empty) */}
          <div>
            <label className="text-xs text-gray-500 block mb-1">เรื่อง (ไม่บังคับ — ระบบจะสร้างให้อัตโนมัติ)</label>
            <input value={title} onChange={e => setTitle(e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm" placeholder={isComplaint ? 'ร้องเรียนเรื่อง...' : 'อุทธรณ์คำสั่ง...'} />
          </div>

          {/* ผู้ถูกร้อง */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500 block mb-1">ผู้ถูกร้อง/คู่กรณี <span className="text-red-500">*</span></label>
              <input value={respondent} onChange={e => setRespondent(e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm" placeholder="ชื่อ-นามสกุล" />
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">ยศ/คำนำหน้า</label>
              <input value={respondentRank} onChange={e => setRespondentRank(e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm" placeholder="เช่น ด.ต." />
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">ตำแหน่งผู้ถูกร้อง</label>
            <input value={respondentPosition} onChange={e => setRespondentPosition(e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm" placeholder="เช่น สว.สส.สน.บางรัก" />
          </div>

          {/* นิติกร */}
          <div>
            <label className="text-xs text-gray-500 block mb-1">นิติกรผู้รับผิดชอบ ({isComplaint ? 'กองร้องทุกข์' : 'กองอุทธรณ์'})</label>
            <select value={legalOfficerId} onChange={e => setLegalOfficerId(e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm">
              <option value="">ยังไม่ระบุ</option>
              {legalUsers.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>

          {/* วันที่ + กำหนด */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-500 block mb-1">วันที่รับเรื่อง</label>
              <input type="date" value={receivedAt} onChange={e => setReceivedAt(e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm" />
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">กำหนดเวลา (วัน)</label>
              <input type="number" value={dueDays} onChange={e => setDueDays(e.target.value)} className="w-full border rounded px-3 py-1.5 text-sm" min="1" />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 p-4 border-t">
          <button onClick={onClose} className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50">ยกเลิก</button>
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            สร้างสำนวน
          </button>
        </div>
      </div>
    </div>
  );
}
