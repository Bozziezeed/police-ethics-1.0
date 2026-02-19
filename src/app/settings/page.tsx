'use client';

import AppShell from '@/components/layout/AppShell';
import { useAppStore } from '@/store/useAppStore';
import { useState } from 'react';

// ---- Reusable field row ----
function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-4 py-3 border-b last:border-b-0">
      <label className="text-sm text-gray-600 w-44 pt-1.5 shrink-0">{label}</label>
      <div className="flex-1">{children}</div>
    </div>
  );
}

function TextInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
    />
  );
}

function NumberInput({ value, onChange, min, max }: { value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  return (
    <input
      type="number"
      value={value}
      min={min}
      max={max}
      onChange={e => onChange(parseInt(e.target.value, 10) || 0)}
      className="w-28 border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
    />
  );
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border p-4">
      <h3 className="font-semibold text-sm mb-3 text-gray-800">{title}</h3>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const { resetData, cases, users, settings, updateSettings } = useAppStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  // local copies for editing
  const [orgName, setOrgName] = useState(settings.orgName);
  const [orgAddress, setOrgAddress] = useState(settings.orgAddress);
  const [currentThaiYear, setCurrentThaiYear] = useState(settings.currentThaiYear);
  const [nearDueDays, setNearDueDays] = useState(settings.nearDueWarningDays);
  const [complaintSla, setComplaintSla] = useState(settings.complaintSlaDays);
  const [appealSla, setAppealSla] = useState(settings.appealSlaDays);
  const [caseGroups, setCaseGroups] = useState<string[]>(settings.caseGroups);
  const [newGroupName, setNewGroupName] = useState('');

  const handleSave = () => {
    updateSettings({
      orgName: orgName.trim() || settings.orgName,
      orgAddress: orgAddress.trim() || settings.orgAddress,
      currentThaiYear,
      nearDueWarningDays: nearDueDays,
      complaintSlaDays: complaintSla,
      appealSlaDays: appealSla,
      caseGroups,
    });
    setSavedMsg('บันทึกแล้ว');
    setTimeout(() => setSavedMsg(''), 2000);
  };

  const handleAddGroup = () => {
    const name = newGroupName.trim();
    if (!name || caseGroups.includes(name)) return;
    setCaseGroups([...caseGroups, name]);
    setNewGroupName('');
  };

  const handleRemoveGroup = (g: string) => {
    setCaseGroups(caseGroups.filter(x => x !== g));
  };

  const handleReset = () => {
    resetData();
    setConfirmReset(false);
    window.location.reload();
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-bold">ตั้งค่า</h1>
        {savedMsg && <span className="text-sm text-green-600 font-medium">{savedMsg}</span>}
      </div>
      <p className="text-sm text-gray-500 mb-6">Settings</p>

      <div className="max-w-xl space-y-6">

        {/* 1. Organization */}
        <SectionCard title="ข้อมูลองค์กร">
          <FieldRow label="ชื่อสำนักงาน">
            <TextInput value={orgName} onChange={setOrgName} placeholder="ชื่อสำนักงาน" />
          </FieldRow>
          <FieldRow label="ที่อยู่">
            <textarea
              value={orgAddress}
              onChange={e => setOrgAddress(e.target.value)}
              rows={2}
              className="w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 resize-none"
            />
          </FieldRow>
          <FieldRow label="ปี พ.ศ. ปัจจุบัน">
            <NumberInput value={currentThaiYear} onChange={setCurrentThaiYear} min={2500} max={2600} />
            <p className="text-xs text-gray-400 mt-1">ใช้ประกอบเลขดำ/เลขแดง</p>
          </FieldRow>
        </SectionCard>

        {/* 2. SLA & Near-due warning */}
        <SectionCard title="ระยะเวลา SLA และการแจ้งเตือน">
          <FieldRow label="SLA กองร้องทุกข์ (วัน)">
            <NumberInput value={complaintSla} onChange={setComplaintSla} min={1} max={365} />
          </FieldRow>
          <FieldRow label="SLA กองอุทธรณ์ (วัน)">
            <NumberInput value={appealSla} onChange={setAppealSla} min={1} max={365} />
          </FieldRow>
          <FieldRow label="เตือนใกล้ครบกำหนด (วัน)">
            <NumberInput value={nearDueDays} onChange={setNearDueDays} min={1} max={90} />
            <p className="text-xs text-gray-400 mt-1">แสดง badge ใกล้ครบ เมื่อเหลือไม่ถึง {nearDueDays} วัน</p>
          </FieldRow>
        </SectionCard>

        {/* 3. Case groups */}
        <SectionCard title="กลุ่มสำนวน">
          <div className="space-y-1.5 mb-3">
            {caseGroups.map(g => (
              <div key={g} className="flex items-center gap-2 text-sm">
                <span className="flex-1 px-2 py-1 bg-gray-50 border rounded">{g}</span>
                <button
                  onClick={() => handleRemoveGroup(g)}
                  className="text-red-500 hover:text-red-700 text-xs px-2 py-1 rounded hover:bg-red-50"
                >
                  ลบ
                </button>
              </div>
            ))}
            {caseGroups.length === 0 && (
              <p className="text-xs text-gray-400">ยังไม่มีกลุ่มสำนวน</p>
            )}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newGroupName}
              onChange={e => setNewGroupName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddGroup()}
              placeholder="ชื่อกลุ่มใหม่"
              className="flex-1 border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
            <button
              onClick={handleAddGroup}
              className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
            >
              + เพิ่ม
            </button>
          </div>
        </SectionCard>

        {/* Save button */}
        <button
          onClick={handleSave}
          className="w-full py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition"
        >
          บันทึกการตั้งค่า
        </button>

        {/* 4. Data summary */}
        <SectionCard title="ข้อมูลปัจจุบัน">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">สำนวนทั้งหมด</dt><dd className="font-bold">{cases.length}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">ร้องทุกข์</dt><dd>{cases.filter(c => c.module === 'complaint').length}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">อุทธรณ์</dt><dd>{cases.filter(c => c.module === 'appeal').length}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">ผู้ใช้งาน</dt><dd>{users.length}</dd></div>
          </dl>
        </SectionCard>

        {/* 5. Reset — bottom */}
        <div className="bg-white rounded-xl border border-red-100 p-4">
          <h3 className="font-semibold text-sm mb-3 text-red-700">Reset ข้อมูล</h3>
          <p className="text-xs text-gray-400 mb-3">ล้างข้อมูลทั้งหมดและสร้าง seed ใหม่ (localStorage)</p>
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2 bg-red-600 text-white rounded text-sm font-medium hover:bg-red-700"
            >
              Reset ข้อมูล
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={handleReset}
                className="px-4 py-2 bg-red-600 text-white rounded text-sm font-medium hover:bg-red-700"
              >
                ยืนยัน Reset
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="px-4 py-2 border rounded text-sm hover:bg-gray-50"
              >
                ยกเลิก
              </button>
            </div>
          )}
        </div>

      </div>
    </AppShell>
  );
}
