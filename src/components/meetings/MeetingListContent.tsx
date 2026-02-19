'use client';

import React, { useMemo, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { format } from 'date-fns';
import {
  Case, Meeting, MeetingAgendaItem, MeetingStatus, MEETING_STATUS_LABELS,
  COMPLAINT_STEPS, APPEAL_STEPS, ComplaintStatus, AppealStatus, getStatusLabel,
} from '@/types';

function isCaseEligibleForMeeting(c: Case): boolean {
  if (c.status === 'CLOSED') return false;
  if (c.module === 'complaint') {
    const idx = COMPLAINT_STEPS.indexOf(c.status as ComplaintStatus);
    const dueIdx = COMPLAINT_STEPS.indexOf('DUE_DATE_SET');
    return idx >= dueIdx && dueIdx >= 0;
  } else {
    const idx = APPEAL_STEPS.indexOf(c.status as AppealStatus);
    const dueIdx = APPEAL_STEPS.indexOf('DUE_DATE_SET');
    return idx >= dueIdx && dueIdx >= 0;
  }
}

export default function MeetingListContent() {
  const { meetings, cases, users, activeModule, currentUserId, addMeeting } = useAppStore();
  const [showCreate, setShowCreate] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const moduleMeetings = useMemo(
    () => (meetings || [])
      .filter(m => m.module === activeModule)
      .sort((a, b) => b.date.localeCompare(a.date)),
    [meetings, activeModule]
  );

  const isComplaint = activeModule === 'complaint';
  const moduleLabel = isComplaint ? 'ร้องทุกข์' : 'อุทธรณ์';
  const headerClass = isComplaint ? 'bg-orange-50' : 'bg-purple-50';

  const getUserName = (id?: string) => users.find(u => u.id === id)?.name || '-';

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-bold">การประชุม{moduleLabel}</h1>
        {activeModule && (
          <button
            onClick={() => setShowCreate(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition"
          >
            + สร้างการประชุมใหม่
          </button>
        )}
      </div>
      <p className="text-sm text-gray-500 mb-4">พบ {moduleMeetings.length} รายการ</p>

      <div className="bg-white rounded-xl border overflow-x-auto">
        {moduleMeetings.length === 0 ? (
          <div className="text-center py-16 text-gray-400 text-sm">ยังไม่มีการประชุม</div>
        ) : (
          <table className="w-full text-sm">
            <thead className={`border-b ${headerClass}`}>
              <tr>
                <th className="px-3 py-2 text-left font-medium text-xs">ลำดับ</th>
                <th className="px-3 py-2 text-left font-medium text-xs">วันที่ประชุม</th>
                <th className="px-3 py-2 text-left font-medium text-xs">เวลา</th>
                <th className="px-3 py-2 text-left font-medium text-xs">สถานที่</th>
                <th className="px-3 py-2 text-left font-medium text-xs">จำนวนวาระ</th>
                <th className="px-3 py-2 text-left font-medium text-xs">สถานะ</th>
                <th className="px-3 py-2 text-center font-medium text-xs">รายละเอียด</th>
              </tr>
            </thead>
            <tbody>
              {moduleMeetings.map((m, idx) => (
                <React.Fragment key={m.id}>
                  <tr className="border-b hover:bg-gray-50 transition">
                    <td className="px-3 py-2 text-xs text-gray-500">{idx + 1}</td>
                    <td className="px-3 py-2 text-xs font-medium">
                      {format(new Date(m.date + 'T00:00:00'), 'dd/MM/yyyy')}
                    </td>
                    <td className="px-3 py-2 text-xs">
                      {m.startTime}{m.endTime ? ` – ${m.endTime}` : ''}
                    </td>
                    <td className="px-3 py-2 text-xs max-w-[220px] truncate">{m.location}</td>
                    <td className="px-3 py-2 text-xs text-center">{m.agendaItems.length} เรื่อง</td>
                    <td className="px-3 py-2">
                      <MeetingStatusBadge status={m.status} />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <button
                        onClick={() => setExpandedId(expandedId === m.id ? null : m.id)}
                        className="text-blue-600 hover:underline text-xs"
                      >
                        {expandedId === m.id ? 'ซ่อน ▲' : 'ดูวาระ ▼'}
                      </button>
                    </td>
                  </tr>
                  {expandedId === m.id && (
                    <tr>
                      <td colSpan={7} className="px-4 py-4 bg-gray-50 border-b">
                        {m.notes && (
                          <div className="text-xs text-gray-700 mb-3 p-3 bg-white rounded border">
                            <span className="font-semibold">หมายเหตุ/วาระ: </span>{m.notes}
                          </div>
                        )}
                        {m.agendaItems.length === 0 ? (
                          <div className="text-xs text-gray-400 py-4 text-center">ยังไม่มีคดีในวาระประชุม</div>
                        ) : (
                          <table className="w-full text-xs border rounded overflow-hidden bg-white">
                            <thead className={`border-b ${headerClass}`}>
                              <tr>
                                <th className="px-3 py-2 text-left font-medium">ลำดับ</th>
                                <th className="px-3 py-2 text-left font-medium">เลขดำ</th>
                                <th className="px-3 py-2 text-left font-medium">ยศ ชื่อ สกุล</th>
                                <th className="px-3 py-2 text-left font-medium">นิติกร</th>
                                <th className="px-3 py-2 text-left font-medium">สถานะ</th>
                                <th className="px-3 py-2 text-left font-medium">หมายเหตุ</th>
                              </tr>
                            </thead>
                            <tbody>
                              {m.agendaItems.map(item => {
                                const c = cases.find(x => x.id === item.caseId);
                                return (
                                  <tr key={item.id} className="border-b last:border-0">
                                    <td className="px-3 py-1.5">{item.order}</td>
                                    <td className="px-3 py-1.5 font-mono">{c?.blackNo || item.caseId}</td>
                                    <td className="px-3 py-1.5">
                                      {c
                                        ? `${c.complainantRank || ''} ${c.complainantFirstName || ''} ${c.complainantLastName || ''}`.trim() || '-'
                                        : '-'}
                                    </td>
                                    <td className="px-3 py-1.5">{getUserName(c?.legalOfficerId)}</td>
                                    <td className="px-3 py-1.5">
                                      {c ? getStatusLabel(c.module, c.status) : '-'}
                                    </td>
                                    <td className="px-3 py-1.5 text-gray-500">{item.note || '-'}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showCreate && activeModule && (
        <CreateMeetingDialog
          module={activeModule}
          cases={cases}
          meetings={meetings || []}
          currentUserId={currentUserId}
          onSave={m => { addMeeting(m); setShowCreate(false); }}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  );
}

// ---- Status Badge ----
function MeetingStatusBadge({ status }: { status: MeetingStatus }) {
  const colorMap: Record<MeetingStatus, string> = {
    UPCOMING: 'bg-blue-100 text-blue-800',
    DONE: 'bg-green-100 text-green-800',
    CANCELLED: 'bg-red-100 text-red-600',
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded ${colorMap[status]}`}>
      {MEETING_STATUS_LABELS[status]}
    </span>
  );
}

// ---- Create Meeting Dialog ----
function CreateMeetingDialog({
  module, cases, meetings, currentUserId, onSave, onClose,
}: {
  module: 'complaint' | 'appeal';
  cases: Case[];
  meetings: Meeting[];
  currentUserId: string;
  onSave: (m: Meeting) => void;
  onClose: () => void;
}) {
  const today = format(new Date(), 'yyyy-MM-dd');

  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<MeetingStatus>('UPCOMING');
  const [agendaItems, setAgendaItems] = useState<MeetingAgendaItem[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState('');

  const isComplaint = module === 'complaint';
  const moduleLabel = isComplaint ? 'ร้องทุกข์' : 'อุทธรณ์';

  // Only cases that have reached DUE_DATE_SET (กำหนดวันสิ้นสุดแล้ว) and not CLOSED
  const eligibleCases = useMemo(
    () => cases.filter(c => c.module === module && isCaseEligibleForMeeting(c)),
    [cases, module]
  );

  // Don't show cases already in this draft's agenda
  const availableCases = useMemo(
    () => eligibleCases.filter(c => !agendaItems.some(a => a.caseId === c.id)),
    [eligibleCases, agendaItems]
  );

  const handleAddCase = () => {
    if (!selectedCaseId) return;
    const newItem: MeetingAgendaItem = {
      id: `agenda-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      caseId: selectedCaseId,
      order: agendaItems.length + 1,
    };
    setAgendaItems(prev => [...prev, newItem]);
    setSelectedCaseId('');
  };

  const handleRemoveCase = (itemId: string) => {
    setAgendaItems(prev => {
      const updated = prev.filter(a => a.id !== itemId);
      return updated.map((a, idx) => ({ ...a, order: idx + 1 }));
    });
  };

  const canSubmit = date.trim() !== '' && startTime.trim() !== '' && location.trim() !== '';

  const handleSubmit = () => {
    if (!canSubmit) return;
    const prefix = isComplaint ? 'MTG-C' : 'MTG-A';
    const maxNum = meetings
      .filter(m => m.module === module)
      .map(m => parseInt(m.id.replace(/\D/g, ''), 10))
      .reduce((max, n) => Math.max(max, n), 0);
    const newId = `${prefix}-${maxNum + 1}`;

    onSave({
      id: newId,
      module,
      date,
      startTime,
      endTime: endTime.trim() || undefined,
      location: location.trim(),
      notes: notes.trim() || undefined,
      status,
      agendaItems,
      createdAt: new Date().toISOString(),
      createdBy: currentUserId,
    });
  };

  const getCaseLabel = (c: Case) =>
    `${c.blackNo || c.id} — ${[c.complainantRank, c.complainantFirstName, c.complainantLastName].filter(Boolean).join(' ')}`;

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-2xl my-8"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-bold text-gray-800">
            สร้างการประชุมใหม่ ({moduleLabel})
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {/* Date + Status */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-600 block mb-1">วันที่ <span className="text-red-500">*</span></label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
            </div>
            <div>
              <label className="text-sm text-gray-600 block mb-1">สถานะ</label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as MeetingStatus)}
                className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              >
                {(Object.keys(MEETING_STATUS_LABELS) as MeetingStatus[]).map(s => (
                  <option key={s} value={s}>{MEETING_STATUS_LABELS[s]}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Start time + End time */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-600 block mb-1">เวลาเริ่ม <span className="text-red-500">*</span></label>
              <input
                type="time"
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
                className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
            </div>
            <div>
              <label className="text-sm text-gray-600 block mb-1">เวลาสิ้นสุด</label>
              <input
                type="time"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
                className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="text-sm text-gray-600 block mb-1">สถานที่ <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="เช่น ห้องประชุมคณะกรรมการจริยธรรมตำรวจ"
              className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="text-sm text-gray-600 block mb-1">หมายเหตุ / วาระการประชุม</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="ระบุวาระการประชุมหรือหมายเหตุ"
              rows={4}
              className="w-full border rounded px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>

          {/* Add cases to agenda */}
          <div className="border-t pt-4">
            <h3 className="text-blue-600 font-semibold text-sm mb-3">เพิ่มคดีในวาระการประชุม</h3>
            <div>
              <label className="text-sm text-gray-600 block mb-1">เลือกคดี</label>
              <div className="flex gap-2">
                <select
                  value={selectedCaseId}
                  onChange={e => setSelectedCaseId(e.target.value)}
                  className="flex-1 border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                >
                  <option value="">-- เลือกคดี --</option>
                  {availableCases.map(c => (
                    <option key={c.id} value={c.id}>{getCaseLabel(c)}</option>
                  ))}
                </select>
                <button
                  onClick={handleAddCase}
                  disabled={!selectedCaseId}
                  className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
                >
                  เพิ่มคดี
                </button>
              </div>
              {eligibleCases.length === 0 && (
                <p className="text-xs text-amber-600 mt-1">
                  ไม่มีคดีที่ผ่านขั้นตอน &ldquo;กำหนดวันสิ้นสุด&rdquo; (สำนวนต้องถึงสถานะ DUE_DATE_SET ขึ้นไป)
                </p>
              )}
            </div>

            {/* Agenda items table */}
            <div className="border rounded mt-3 min-h-[72px]">
              {agendaItems.length === 0 ? (
                <div className="text-center py-6 text-sm text-gray-400">ยังไม่มีคดีในวาระการประชุม</div>
              ) : (
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-3 py-2 text-left font-medium">ลำดับ</th>
                      <th className="px-3 py-2 text-left font-medium">เลขดำ</th>
                      <th className="px-3 py-2 text-left font-medium">ยศ ชื่อ สกุล</th>
                      <th className="px-3 py-2 text-left font-medium">สถานะปัจจุบัน</th>
                      <th className="px-3 py-2 text-center font-medium">ลบ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {agendaItems.map(item => {
                      const c = cases.find(x => x.id === item.caseId);
                      return (
                        <tr key={item.id} className="border-b last:border-0">
                          <td className="px-3 py-2">{item.order}</td>
                          <td className="px-3 py-2 font-mono">{c?.blackNo || item.caseId}</td>
                          <td className="px-3 py-2">
                            {c
                              ? [c.complainantRank, c.complainantFirstName, c.complainantLastName].filter(Boolean).join(' ') || '-'
                              : '-'}
                          </td>
                          <td className="px-3 py-2 text-gray-600">
                            {c ? getStatusLabel(c.module, c.status) : '-'}
                          </td>
                          <td className="px-3 py-2 text-center">
                            <button
                              onClick={() => handleRemoveCase(item.id)}
                              className="text-red-500 hover:text-red-700 font-bold text-sm leading-none"
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-2 px-6 pb-6">
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
          >
            สร้างการประชุม
          </button>
          <button
            onClick={onClose}
            className="px-6 py-2 border rounded-lg text-sm hover:bg-gray-50 transition"
          >
            ยกเลิก
          </button>
        </div>
      </div>
    </div>
  );
}
