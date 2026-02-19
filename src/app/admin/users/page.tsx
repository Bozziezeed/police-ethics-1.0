'use client';

import AppShell from '@/components/layout/AppShell';
import { useAppStore } from '@/store/useAppStore';
import { useState } from 'react';
import { Role, ROLE_LABELS, ALL_ROLES, User } from '@/types';
const COLORS = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#F97316'];

export default function AdminUsersPage() {
  const { users, currentRole, addUser, updateUser, deleteUser } = useAppStore();
  const isAdmin = currentRole === 'ADMIN_FO';

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<Role>('LEGAL_COMPLAINT');
  const [newDept, setNewDept] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<Role>('LEGAL_COMPLAINT');

  const handleAdd = () => {
    if (!newName.trim()) return;
    const user: User = {
      id: `u-${Date.now()}`,
      name: newName.trim(),
      role: newRole,
      department: newDept || undefined,
      avatarColor: COLORS[Math.floor(Math.random() * COLORS.length)],
    };
    addUser(user);
    setNewName('');
    setNewDept('');
    setShowAdd(false);
  };

  const handleUpdateRole = (userId: string) => {
    updateUser(userId, { role: editRole });
    setEditId(null);
  };

  return (
    <AppShell>
      <h1 className="text-2xl font-bold mb-1">ผู้ใช้งาน / Role Mapping</h1>
      <p className="text-sm text-gray-500 mb-6">จัดการผู้ใช้งานและ role</p>

      {!isAdmin && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 text-sm p-3 rounded mb-4">
          เฉพาะ ฝอ. (ADMIN_FO) เท่านั้นที่สามารถแก้ไขได้ — สลับ role เป็น ฝอ. เพื่อทดสอบ
        </div>
      )}

      {isAdmin && (
        <div className="mb-4">
          {!showAdd ? (
            <button onClick={() => setShowAdd(true)} className="text-sm bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
              + เพิ่มผู้ใช้
            </button>
          ) : (
            <div className="bg-white rounded-xl border p-4 inline-flex gap-2 items-end flex-wrap">
              <div>
                <label className="text-xs text-gray-500 block mb-1">ชื่อ</label>
                <input value={newName} onChange={e => setNewName(e.target.value)} className="border rounded px-2 py-1.5 text-sm" placeholder="ชื่อผู้ใช้" />
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Role</label>
                <select value={newRole} onChange={e => setNewRole(e.target.value as Role)} className="border rounded px-2 py-1.5 text-sm">
                  {ALL_ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">หน่วยงาน</label>
                <input value={newDept} onChange={e => setNewDept(e.target.value)} className="border rounded px-2 py-1.5 text-sm" placeholder="optional" />
              </div>
              <button onClick={handleAdd} className="px-3 py-1.5 text-sm bg-green-600 text-white rounded hover:bg-green-700">บันทึก</button>
              <button onClick={() => setShowAdd(false)} className="px-3 py-1.5 text-sm border rounded hover:bg-gray-50">ยกเลิก</button>
            </div>
          )}
        </div>
      )}

      <div className="bg-white rounded-xl border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-3 py-2 text-left font-medium">Avatar</th>
              <th className="px-3 py-2 text-left font-medium">ID</th>
              <th className="px-3 py-2 text-left font-medium">ชื่อ</th>
              <th className="px-3 py-2 text-left font-medium">Role</th>
              <th className="px-3 py-2 text-left font-medium">หน่วยงาน</th>
              {isAdmin && <th className="px-3 py-2 text-center font-medium">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className="border-b hover:bg-blue-50/50">
                <td className="px-3 py-2">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: u.avatarColor }}>
                    {u.name.charAt(0)}
                  </div>
                </td>
                <td className="px-3 py-2 font-mono text-xs">{u.id}</td>
                <td className="px-3 py-2">{u.name}</td>
                <td className="px-3 py-2">
                  {editId === u.id ? (
                    <div className="flex gap-1">
                      <select value={editRole} onChange={e => setEditRole(e.target.value as Role)} className="border rounded px-1 py-0.5 text-xs">
                        {ALL_ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                      </select>
                      <button onClick={() => handleUpdateRole(u.id)} className="text-xs text-blue-600 hover:underline">บันทึก</button>
                      <button onClick={() => setEditId(null)} className="text-xs text-gray-400 hover:underline">ยกเลิก</button>
                    </div>
                  ) : (
                    <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-700">{ROLE_LABELS[u.role]}</span>
                  )}
                </td>
                <td className="px-3 py-2 text-xs text-gray-500">{u.department || '-'}</td>
                {isAdmin && (
                  <td className="px-3 py-2 text-center">
                    <button onClick={() => { setEditId(u.id); setEditRole(u.role); }} className="text-xs text-blue-600 hover:underline mr-2">แก้ role</button>
                    <button onClick={() => deleteUser(u.id)} className="text-xs text-red-600 hover:underline">ลบ</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
