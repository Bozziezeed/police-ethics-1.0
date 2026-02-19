'use client';

import { useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { format } from 'date-fns';
import Link from 'next/link';

export default function AdminCourtCasesContent() {
  const { administrativeCases, cases, users, currentRole } = useAppStore();
  const [search, setSearch] = useState('');

  const canAdd = currentRole === 'ADMIN_FO' || currentRole === 'LEGAL_COMPLAINT';

  const getCase = (id: string) => cases.find(c => c.id === id);
  const getUserName = (id: string) => users.find(u => u.id === id)?.name || id;

  const filtered = administrativeCases.filter(ac => {
    if (!search.trim()) return true;
    const s = search.toLowerCase();
    return (
      ac.blackCaseNo.toLowerCase().includes(s) ||
      ac.redCaseNo.toLowerCase().includes(s) ||
      ac.plaintiff.toLowerCase().includes(s) ||
      ac.defendant.toLowerCase().includes(s) ||
      ac.responsiblePerson.toLowerCase().includes(s) ||
      ac.complaintCaseId.toLowerCase().includes(s)
    );
  });

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-800">คดีปกครอง</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            รายการคดีปกครองทั้งหมดจากคำร้องทุกข์ที่ฟังขึ้น
          </p>
        </div>
        <div className="text-sm text-gray-400">
          ทั้งหมด {administrativeCases.length} รายการ
        </div>
      </div>

      {/* Note for eligible roles */}
      {canAdd && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4 text-xs text-blue-700">
          หากต้องการเพิ่มคดีปกครอง ให้ไปที่สำนวนร้องทุกข์ที่มีผลวินิจฉัย <strong>คำร้องทุกข์ฟังขึ้น</strong> และมีเลขแดงแล้ว จากนั้นกด <strong>+ เพิ่มคดีปกครอง</strong> ในหน้าสำนวน
        </div>
      )}

      {/* Search */}
      <div className="bg-white rounded-xl border p-4 mb-4">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="ค้นหา หมายเลขคดี ผู้ฟ้องคดี ผู้ถูกฟ้อง ผู้รับผิดชอบ..."
          className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-300"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border overflow-hidden">
        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">หมายเลขคดีดำ</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">หมายเลขคดีแดง</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">ผู้ฟ้องคดี</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">ผู้ถูกฟ้องคดี</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">ผู้รับผิดชอบคดี</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">ศาลชั้นต้น</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">ศาลสูงสุด</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">สำนวนร้องทุกข์</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">วันที่เพิ่ม</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(ac => {
                  const complaintCase = getCase(ac.complaintCaseId);
                  return (
                    <tr key={ac.id} className="border-b last:border-0 hover:bg-gray-50 transition">
                      <td className="px-4 py-3 font-mono font-medium">{ac.blackCaseNo}</td>
                      <td className="px-4 py-3 font-mono text-red-600 font-medium">{ac.redCaseNo}</td>
                      <td className="px-4 py-3">{ac.plaintiff}</td>
                      <td className="px-4 py-3">{ac.defendant}</td>
                      <td className="px-4 py-3">{ac.responsiblePerson}</td>
                      <td className="px-4 py-3 text-gray-600">{ac.firstCourtResult || <span className="text-gray-300">-</span>}</td>
                      <td className="px-4 py-3 text-gray-600">{ac.supremeCourtResult || <span className="text-gray-300">-</span>}</td>
                      <td className="px-4 py-3">
                        {complaintCase ? (
                          <Link
                            href={`/cases/${ac.complaintCaseId}`}
                            className="text-blue-600 hover:underline font-mono text-xs"
                          >
                            {ac.complaintCaseId}
                          </Link>
                        ) : (
                          <span className="font-mono text-xs text-gray-400">{ac.complaintCaseId}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                        {format(new Date(ac.createdAt), 'dd/MM/yyyy')}
                        <div className="text-gray-300">{getUserName(ac.createdBy)}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-16 text-gray-400">
            <div className="text-4xl mb-3">⚖️</div>
            {search ? (
              <div className="text-sm">ไม่พบรายการที่ตรงกับคำค้นหา</div>
            ) : (
              <div>
                <div className="text-sm font-medium mb-1">ยังไม่มีคดีปกครอง</div>
                <div className="text-xs">
                  คดีปกครองจะปรากฏที่นี่เมื่อมีการเพิ่มจากสำนวนร้องทุกข์ที่ <strong>คำร้องทุกข์ฟังขึ้น</strong>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
