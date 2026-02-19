'use client';

import { useAppStore } from '@/store/useAppStore';
import { useState } from 'react';
import { format } from 'date-fns';
import {
  getStatusLabel, getSteps, getDecisionOptions, CaseStatus,
  BRANCH_EVENTS, APPEAL_DAY_COUNTS, AppealStatus,
  getLegalRoleForModule, ROLE_LABELS, getPermissions, CaseDocument,
  COMPLAINT_DECISION_QUICK_CLOSE, Case, AdministrativeCase,
} from '@/types';
import Link from 'next/link';

export default function CaseDetailContent({ caseId }: { caseId: string }) {
  const {
    cases, users, currentRole, currentUserId, templates,
    assignOwnerCommittee, assignLegalOfficer, administrativeCases, updateCaseFields,
  } = useAppStore();

  // useState must be before any early returns (Rules of Hooks)
  const [selectedStep, setSelectedStep] = useState<string | null>(null);

  const caseData = cases.find(c => c.id === caseId);

  if (!caseData) {
    return <div className="text-center py-20 text-gray-400">ไม่พบสำนวน {caseId}</div>;
  }

  const steps = getSteps(caseData.module);
  const currentStepIdx = steps.indexOf(caseData.status as CaseStatus);
  const committeeUsers = users.filter(u => u.role === 'COMMITTEE');
  const matchingLegalRole = getLegalRoleForModule(caseData.module);
  const legalUsers = users.filter(u => u.role === matchingLegalRole);

  const permissions = getPermissions(currentRole, caseData.module, caseData, currentUserId);
  const canAssignOwner = permissions.canAssignCommittee;
  const canAssignLegal = permissions.canAssignLegal;  // ฝอ. เท่านั้น (ลบ COMMANDER ออก)
  const canChangeStatus = permissions.canChangeStatus; // นิติกร (เฉพาะสำนวนตน) + ฝอ., ลบ PRESIDENT ออก

  const getUserName = (id?: string) => {
    if (!id) return '-';
    return users.find(u => u.id === id)?.name || id;
  };

  const isAppeal = caseData.module === 'appeal';
  const canAddAdminCourtCase = !isAppeal && (currentRole === 'ADMIN_FO' || currentRole === 'LEGAL_COMPLAINT');

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-4">
        <Link href="/cases" className="text-blue-600 hover:underline text-sm">← กลับรายการ</Link>
        <span className="text-gray-300">/</span>
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
          caseData.module === 'complaint' ? 'bg-orange-100 text-orange-700' : 'bg-purple-100 text-purple-700'
        }`}>
          {caseData.module === 'complaint' ? 'ร้องทุกข์' : 'อุทธรณ์'}
        </span>
        <span className="text-sm font-mono text-gray-600">{caseData.id}</span>
      </div>

      {/* Stepper */}
      <div className="bg-white rounded-xl border p-4 mb-4 overflow-x-auto">
        <h3 className="font-semibold text-sm mb-3">
          ขั้นตอนการดำเนินงาน
          {isAppeal && <span className="text-xs text-gray-400 ml-2">(แสดงจำนวนวัน SLA)</span>}
        </h3>
        <div className="flex gap-0.5 min-w-max">
          {steps.map((step, idx) => {
            const isPast = idx < currentStepIdx;
            const isCurrent = idx === currentStepIdx;
            const isClickable = isPast || isCurrent;
            const isSelected = selectedStep === step;
            const dayCount = isAppeal ? APPEAL_DAY_COUNTS[step as AppealStatus] : undefined;
            return (
              <div key={step} className="flex items-center">
                {isClickable ? (
                  <button
                    onClick={() => setSelectedStep(isSelected ? null : step)}
                    className={`relative px-2 py-1.5 rounded-lg border text-center min-w-[70px] transition cursor-pointer ${
                      isCurrent ? 'bg-blue-600 text-white border-blue-600 shadow-md hover:bg-blue-700' :
                      'bg-green-100 text-green-700 border-green-300 hover:bg-green-200'
                    } ${isSelected ? 'ring-2 ring-offset-1 ring-blue-400' : ''}`}
                  >
                    <div className="text-[9px] leading-tight font-medium">
                      {getStatusLabel(caseData.module, step)}
                    </div>
                    {dayCount && (
                      <div className={`text-[8px] mt-0.5 ${isCurrent ? 'text-blue-200' : 'text-green-500'}`}>
                        ({dayCount} วัน)
                      </div>
                    )}
                    {isCurrent && (
                      <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-blue-400 rounded-full animate-pulse" />
                    )}
                  </button>
                ) : (
                  <div className={`relative px-2 py-1.5 rounded-lg border text-center min-w-[70px] bg-gray-50 text-gray-400 border-gray-200`}>
                    <div className="text-[9px] leading-tight font-medium">
                      {getStatusLabel(caseData.module, step)}
                    </div>
                    {dayCount && (
                      <div className="text-[8px] mt-0.5 text-gray-300">
                        ({dayCount} วัน)
                      </div>
                    )}
                  </div>
                )}
                {idx < steps.length - 1 && (
                  <div className={`w-4 h-0.5 ${isPast ? 'bg-green-300' : 'bg-gray-200'}`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Step Detail Panel */}
        {selectedStep && (
          <StepDetailPanel
            step={selectedStep}
            module={caseData.module}
            timelineLogs={caseData.timelineLogs}
            documents={caseData.documents}
            templates={templates}
            getUserName={getUserName}
            onClose={() => setSelectedStep(null)}
          />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Case Info */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-xl border p-4">
            <h3 className="font-semibold text-sm mb-3">ข้อมูลสำนวน</h3>
            <dl className="space-y-2 text-sm">
              <InfoRow label="เลขสำนวน" value={caseData.id} mono />
              {caseData.blackNo && (
                <EditableField
                  label="เลขดำ"
                  value={caseData.blackNo}
                  canEdit={canChangeStatus}
                  onSave={v => updateCaseFields(caseData.id, { blackNo: v })}
                />
              )}
              {caseData.redNo && (
                <EditableField
                  label="เลขแดง"
                  value={caseData.redNo}
                  canEdit={canChangeStatus}
                  valueClassName="text-red-600 font-medium"
                  onSave={v => updateCaseFields(caseData.id, { redNo: v })}
                />
              )}
              <InfoRow label="เรื่อง" value={caseData.title} />
              {(caseData.complainantRank || caseData.complainantFirstName) && (
                <div>
                  <dt className="text-gray-500 text-xs">{caseData.module === 'appeal' ? 'ผู้อุทธรณ์' : 'ผู้ร้อง'}</dt>
                  <dd className="text-sm font-medium">
                    {[caseData.complainantRank, caseData.complainantFirstName, caseData.complainantLastName].filter(Boolean).join(' ')}
                  </dd>
                </div>
              )}
              {!caseData.complainantFirstName && (
                <InfoRow label="ผู้ร้อง/ผู้อุทธรณ์" value={caseData.complainant} />
              )}
              {caseData.complaintType && (
                <InfoRow
                  label="ประเภทการร้องทุกข์"
                  value={caseData.complaintType === 'อื่น ๆ' && caseData.complaintTypeOther
                    ? `อื่น ๆ (${caseData.complaintTypeOther})`
                    : caseData.complaintType}
                />
              )}
              {caseData.appealType && (
                <InfoRow
                  label="คำสั่งโทษ"
                  value={caseData.appealType === 'อื่นๆ' && caseData.appealTypeOther
                    ? `อื่นๆ (${caseData.appealTypeOther})`
                    : caseData.appealType}
                />
              )}
              <InfoRow label="ผู้ถูกร้อง/คู่กรณี" value={caseData.respondent} />
              {caseData.respondentRank && <InfoRow label="ยศ" value={caseData.respondentRank} />}
              {caseData.respondentPosition && <InfoRow label="ตำแหน่ง" value={caseData.respondentPosition} />}
              {caseData.receivingChannel && (
                <InfoRow
                  label="ช่องทางรับเรื่อง"
                  value={caseData.receivingChannel === 'อื่นๆ' && caseData.receivingChannelOther
                    ? `อื่นๆ (${caseData.receivingChannelOther})`
                    : caseData.receivingChannel}
                />
              )}
              <InfoRow label="วันที่รับเรื่อง" value={format(new Date(caseData.receivedAt), 'dd/MM/yyyy')} />
              {caseData.caseGroup && <InfoRow label="กลุ่มสำนวน" value={caseData.caseGroup} />}
              <div>
                <dt className="text-gray-500 text-xs">Tags</dt>
                <dd className="flex flex-wrap gap-1 mt-0.5">
                  {caseData.tags.map(t => <span key={t} className="text-[10px] px-1.5 py-0.5 bg-gray-100 rounded">{t}</span>)}
                  {caseData.tags.length === 0 && <span className="text-gray-300">-</span>}
                </dd>
              </div>
            </dl>
          </div>

          {/* Decision result */}
          {caseData.decision && (
            <div className="bg-yellow-50 rounded-xl border border-yellow-200 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-sm mb-1">ผลวินิจฉัย</h3>
                  <div className="text-sm font-medium">{caseData.decision}</div>
                  {caseData.decisionDate && (
                    <div className="text-xs text-gray-500 mt-1">
                      วันที่: {format(new Date(caseData.decisionDate), 'dd/MM/yyyy')}
                    </div>
                  )}
                </div>
                {canChangeStatus && (
                  <button
                    onClick={() => updateCaseFields(caseData.id, { decision: undefined, decisionDate: undefined, redNo: undefined })}
                    className="text-[10px] text-orange-500 hover:text-orange-700 border border-orange-300 rounded px-1.5 py-0.5 whitespace-nowrap hover:bg-orange-50 transition"
                  >
                    แก้ไข
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Appeal acceptance */}
          {isAppeal && caseData.acceptanceResult && (
            <div className={`rounded-xl border p-4 ${
              caseData.acceptanceResult === 'ACCEPTED' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
            }`}>
              <h3 className="font-semibold text-sm mb-1">ผลการรับ/ไม่รับอุทธรณ์</h3>
              <div className={`text-sm font-bold ${
                caseData.acceptanceResult === 'ACCEPTED' ? 'text-green-700' : 'text-red-700'
              }`}>
                {caseData.acceptanceResult === 'ACCEPTED' ? 'รับอุทธรณ์' : 'ไม่รับอุทธรณ์'}
              </div>
            </div>
          )}
        </div>

        {/* Center: Actions + Timeline + Documents */}
        <div className="lg:col-span-6 space-y-4">
          {/* Change Status */}
          {canChangeStatus && (
            <ChangeStatusSection caseData={caseData} steps={steps} currentStepIdx={currentStepIdx} />
          )}

          {/* Quick Close: ถอนคำร้องทุกข์ / ไม่รับคำร้องทุกข์ — complaint only, any step */}
          {!isAppeal && canChangeStatus && !caseData.decision && caseData.status !== 'CLOSED' && (
            <QuickCloseSection caseId={caseData.id} />
          )}

          {/* Normal Decision (near end of complaint/appeal workflow) */}
          {!caseData.decision && canChangeStatus &&
            currentStepIdx >= steps.length - 4 && currentStepIdx > 0 && (
            <div className="bg-white rounded-xl border p-4">
              <h3 className="font-semibold text-sm mb-3">ลงผลวินิจฉัย</h3>
              <DecisionSection caseId={caseData.id} module={caseData.module} />
            </div>
          )}

          {/* Administrative Court Cases — shown when complaint is upheld */}
          {!isAppeal && caseData.decision === 'คำร้องทุกข์ฟังขึ้น' && (
            <AdminCourtSection
              caseData={caseData}
              canAdd={canAddAdminCourtCase}
              linkedCases={administrativeCases.filter(ac => ac.complaintCaseId === caseData.id)}
            />
          )}

          {/* Branch Events */}
          <BranchEventSection caseId={caseData.id} />

          {/* Timeline */}
          <div className="bg-white rounded-xl border p-4">
            <h3 className="font-semibold text-sm mb-3">Timeline ({caseData.timelineLogs.length})</h3>
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {[...caseData.timelineLogs].reverse().map(log => (
                <div key={log.id} className="flex gap-3 text-sm border-l-2 border-blue-200 pl-3">
                  <div className="flex-1">
                    <div className="font-medium text-xs">{log.action}</div>
                    {log.note && <div className="text-gray-500 text-xs">{log.note}</div>}
                    <div className="text-gray-400 text-[10px] mt-0.5">
                      {format(new Date(log.at), 'dd/MM/yyyy HH:mm')} — {getUserName(log.actorUserId)}
                    </div>
                  </div>
                </div>
              ))}
              {caseData.timelineLogs.length === 0 && <div className="text-gray-300 text-sm">ยังไม่มี log</div>}
            </div>
          </div>

          {/* Documents */}
          <div className="bg-white rounded-xl border p-4">
            <h3 className="font-semibold text-sm mb-3">เอกสารในสำนวน ({caseData.documents.length})</h3>
            {caseData.documents.length > 0 ? (
              <div className="space-y-2">
                {caseData.documents.map(doc => (
                  <div key={doc.id} className="flex items-center justify-between bg-gray-50 rounded p-2 text-sm">
                    <div>
                      <div className="font-medium text-xs flex items-center gap-1.5">
                        {doc.templateName}
                        {doc.stepStatus && (
                          <span className="text-[9px] px-1.5 py-0.5 bg-blue-50 text-blue-600 border border-blue-200 rounded-full">
                            {getStatusLabel(caseData.module, doc.stepStatus as CaseStatus)}
                          </span>
                        )}
                      </div>
                      <div className="text-gray-400 text-[10px]">{doc.fileName} · {format(new Date(doc.createdAt), 'dd/MM/yyyy')}</div>
                    </div>
                    <button onClick={() => downloadDoc(doc, templates)} className="text-xs text-blue-600 hover:underline">
                      Download
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-gray-300 text-sm">ยังไม่มีเอกสาร</div>
            )}
            {permissions.canCreateDocuments && (
              <Link href={`/documents?caseId=${caseData.id}`} className="text-xs text-blue-600 hover:underline mt-2 inline-block">
                + สร้างเอกสารใหม่
              </Link>
            )}
          </div>
        </div>

        {/* Right: Status + Assignments */}
        <div className="lg:col-span-3 space-y-4">
          {/* Status */}
          <div className="bg-white rounded-xl border p-4">
            <h3 className="font-semibold text-sm mb-3">สถานะปัจจุบัน</h3>
            <div className="text-center">
              <span className="inline-block text-sm px-3 py-1.5 rounded-full bg-blue-100 text-blue-800 font-medium">
                {getStatusLabel(caseData.module, caseData.status)}
              </span>
              <div className="text-[10px] text-gray-400 mt-1">
                ขั้นที่ {currentStepIdx + 1} / {steps.length}
              </div>
            </div>
          </div>

          {/* Due Date */}
          <div className="bg-white rounded-xl border p-4">
            <h3 className="font-semibold text-sm mb-2">กำหนดเวลา</h3>
            <div className="text-center">
              <div className="text-lg font-bold">{format(new Date(caseData.dueDate), 'dd/MM/yyyy')}</div>
              {caseData.isOverdue && (
                <span className="inline-block mt-1 text-xs px-2 py-0.5 bg-red-100 text-red-600 rounded-full font-bold animate-pulse">OVERDUE</span>
              )}
              {caseData.isNearDue && !caseData.isOverdue && (
                <span className="inline-block mt-1 text-xs px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full font-bold">NEAR DUE</span>
              )}
              {!caseData.isOverdue && !caseData.isNearDue && caseData.status !== 'CLOSED' && (
                <span className="inline-block mt-1 text-xs text-green-600">ยังไม่ถึงกำหนด</span>
              )}
            </div>
            {caseData.factFindingEndDate && (
              <div className="mt-3 pt-3 border-t text-xs text-gray-500">
                <div>วันสิ้นสุดแสวงหาข้อเท็จจริง:</div>
                <div className="font-medium text-gray-700">{format(new Date(caseData.factFindingEndDate), 'dd/MM/yyyy')}</div>
              </div>
            )}
            {caseData.meetingDate && (
              <div className="mt-2 text-xs text-gray-500">
                <div>วันประชุม:</div>
                <div className="font-medium text-gray-700">{format(new Date(caseData.meetingDate), 'dd/MM/yyyy')}</div>
              </div>
            )}
          </div>

          {/* Assign Owner (ประธาน) */}
          <div className="bg-white rounded-xl border p-4">
            <h3 className="font-semibold text-sm mb-2">กรรมการเจ้าของสำนวน</h3>
            <div className="text-sm mb-2 font-medium">{getUserName(caseData.ownerCommitteeId)}</div>
            {canAssignOwner && (
              <AssignSelect
                options={committeeUsers}
                currentValue={caseData.ownerCommitteeId}
                onAssign={(userId) => assignOwnerCommittee(caseData.id, userId, currentUserId)}
                label="มอบหมาย"
              />
            )}
            {!canAssignOwner && <div className="text-[10px] text-gray-400">เฉพาะ ประธานฯ</div>}
          </div>

          {/* Assign Legal (ผบก./ฝอ.) */}
          <div className="bg-white rounded-xl border p-4">
            <h3 className="font-semibold text-sm mb-1">นิติกรผู้รับผิดชอบ</h3>
            <div className="text-[10px] text-gray-400 mb-2">({ROLE_LABELS[matchingLegalRole]})</div>
            <div className="text-sm mb-2 font-medium">{getUserName(caseData.legalOfficerId)}</div>
            {canAssignLegal && (
              <AssignSelect
                options={legalUsers}
                currentValue={caseData.legalOfficerId}
                onAssign={(userId) => assignLegalOfficer(caseData.id, userId, currentUserId)}
                label="มอบหมาย"
              />
            )}
            {!canAssignLegal && <div className="text-[10px] text-gray-400">เฉพาะ ฝอ.</div>}
          </div>

          {/* ผกก.กลุ่มงาน */}
          <div className="bg-white rounded-xl border p-4">
            <h3 className="font-semibold text-sm mb-2">ผกก.กลุ่มงาน</h3>
            <div className="text-sm mb-2 font-medium">{getUserName(caseData.supervisorId)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value, mono, className }: { label: string; value: string; mono?: boolean; className?: string }) {
  return (
    <div>
      <dt className="text-gray-500 text-xs">{label}</dt>
      <dd className={`${mono ? 'font-mono' : ''} ${className || ''}`}>{value}</dd>
    </div>
  );
}

function EditableField({ label, value, canEdit, onSave, valueClassName }: {
  label: string;
  value?: string;
  canEdit: boolean;
  onSave: (v: string) => void;
  valueClassName?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(value || '');

  const handleSave = () => {
    if (!text.trim()) return;
    onSave(text.trim());
    setEditing(false);
  };

  if (editing) {
    return (
      <div>
        <dt className="text-gray-500 text-xs">{label}</dt>
        <dd className="flex gap-1 mt-0.5 items-center">
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') setEditing(false); }}
            autoFocus
            className="border rounded px-1.5 py-0.5 text-sm flex-1 focus:outline-none focus:ring-1 focus:ring-blue-300"
          />
          <button onClick={handleSave} disabled={!text.trim()} className="text-[10px] text-blue-600 hover:underline disabled:text-gray-300">บันทึก</button>
          <button onClick={() => { setText(value || ''); setEditing(false); }} className="text-[10px] text-gray-400 hover:underline">ยกเลิก</button>
        </dd>
      </div>
    );
  }

  return (
    <div>
      <dt className="text-gray-500 text-xs">{label}</dt>
      <dd className={`flex items-center gap-1 ${valueClassName || ''}`}>
        <span>{value || '-'}</span>
        {canEdit && (
          <button onClick={() => { setText(value || ''); setEditing(true); }} className="text-[10px] text-gray-400 hover:text-blue-600" title="แก้ไข">
            ✎
          </button>
        )}
      </dd>
    </div>
  );
}

function ChangeStatusSection({ caseData, steps, currentStepIdx }: {
  caseData: { id: string; module: string; status: string; blackNo?: string; redNo?: string; decision?: string };
  steps: CaseStatus[];
  currentStepIdx: number;
}) {
  const { updateCaseStatus, currentUserId } = useAppStore();
  const [note, setNote] = useState('');
  const [blackNo, setBlackNo] = useState('');

  const nextStep = currentStepIdx < steps.length - 1 ? steps[currentStepIdx + 1] : null;
  const prevStep = currentStepIdx > 0 ? steps[currentStepIdx - 1] : null;

  const needsBlackNo = nextStep === 'BLACK_NO_ISSUED' && !caseData.blackNo;
  const needsDecision = nextStep === 'DECIDED' && !caseData.redNo;
  const canAdvance = (!needsBlackNo || blackNo.trim() !== '') && !needsDecision;

  const handleAdvance = () => {
    if (!nextStep || !canAdvance) return;
    updateCaseStatus(caseData.id, nextStep, currentUserId, note || undefined, needsBlackNo ? blackNo.trim() : undefined);
    setNote('');
    setBlackNo('');
  };

  return (
    <div className="bg-white rounded-xl border p-4">
      <h3 className="font-semibold text-sm mb-3">เปลี่ยนสถานะ</h3>
      <div className="space-y-2">
        {needsBlackNo && (
          <div>
            <label className="text-xs text-red-600 font-medium block mb-1">เลขดำ <span className="text-red-500">*</span> (บังคับกรอกก่อนดำเนินการต่อ)</label>
            <input
              value={blackNo}
              onChange={e => setBlackNo(e.target.value)}
              placeholder="เช่น ดำ 14/2568"
              className="border rounded px-2 py-1.5 text-sm w-full focus:outline-none focus:ring-1 focus:ring-blue-300"
            />
          </div>
        )}
        {needsDecision && (
          <div className="text-xs text-red-600 font-medium bg-red-50 border border-red-200 rounded px-3 py-2">
            ต้องลงผลวินิจฉัยและเลขแดงก่อน จึงจะดำเนินการต่อได้
          </div>
        )}
        <div className="flex gap-2 items-end flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <label className="text-xs text-gray-500 block mb-1">หมายเหตุ (optional)</label>
            <input value={note} onChange={e => setNote(e.target.value)} placeholder="เหตุผล..." className="border rounded px-2 py-1.5 text-sm w-full" />
          </div>
          {prevStep && (
            <button
              onClick={() => { updateCaseStatus(caseData.id, prevStep, currentUserId, note || undefined); setNote(''); }}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50"
            >
              ← ย้อนกลับ
            </button>
          )}
          {nextStep && (
            <button
              onClick={handleAdvance}
              disabled={!canAdvance}
              className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              {getStatusLabel(caseData.module as 'complaint' | 'appeal', nextStep)} →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function RedNoForm({ redNo, onRedNoChange, onConfirm, onCancel }: {
  redNo: string;
  onRedNoChange: (v: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="mt-3 p-3 bg-gray-50 border rounded-lg space-y-2">
      <div>
        <label className="text-xs text-red-600 font-medium block mb-0.5">เลขแดง <span className="text-red-500">*</span> (บังคับ)</label>
        <input
          autoFocus
          value={redNo}
          onChange={e => onRedNoChange(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') onConfirm(); if (e.key === 'Escape') onCancel(); }}
          placeholder="เช่น แดง 14/2568"
          className="w-full border rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-300"
        />
      </div>
      <div className="flex gap-2">
        <button
          onClick={onConfirm}
          disabled={!redNo.trim()}
          className="px-3 py-1.5 text-xs bg-blue-600 text-white rounded disabled:bg-gray-300 hover:bg-blue-700 transition"
        >
          ยืนยันบันทึก
        </button>
        <button onClick={onCancel} className="px-3 py-1.5 text-xs border rounded hover:bg-gray-100 transition">
          ยกเลิก
        </button>
      </div>
    </div>
  );
}

function DecisionSection({ caseId, module }: { caseId: string; module: 'complaint' | 'appeal' }) {
  const { setCaseDecision } = useAppStore();
  const [pendingDecision, setPendingDecision] = useState<string | null>(null);
  const [redNo, setRedNo] = useState('');
  const [otherText, setOtherText] = useState('');

  const handleSelectDecision = (decision: string) => {
    setPendingDecision(decision);
    setRedNo('');
  };

  const handleConfirm = () => {
    if (!pendingDecision || !redNo.trim()) return;
    setCaseDecision(caseId, pendingDecision, redNo.trim());
    setPendingDecision(null);
    setRedNo('');
  };

  const handleCancel = () => {
    setPendingDecision(null);
    setRedNo('');
    setOtherText('');
  };

  if (module === 'complaint') {
    const mainOptions = ['คำร้องทุกข์ฟังขึ้น', 'ยกคำร้องทุกข์'];
    return (
      <div className="space-y-2">
        {mainOptions.map(opt => (
          <div key={opt}>
            <button
              onClick={() => handleSelectDecision(opt)}
              className={`block w-full text-left text-sm px-3 py-2 border rounded transition ${
                pendingDecision === opt
                  ? 'bg-blue-50 border-blue-400 font-medium'
                  : opt === 'คำร้องทุกข์ฟังขึ้น'
                  ? 'border-green-300 hover:bg-green-50 text-green-700'
                  : 'hover:bg-blue-50'
              }`}
            >
              {opt}
            </button>
            {pendingDecision === opt && (
              <RedNoForm
                redNo={redNo}
                onRedNoChange={setRedNo}
                onConfirm={handleConfirm}
                onCancel={handleCancel}
              />
            )}
          </div>
        ))}
        <div className="border rounded p-3">
          <div className="text-sm text-gray-600 font-medium mb-1.5">อื่นๆ</div>
          <textarea
            value={otherText}
            onChange={e => setOtherText(e.target.value)}
            className="w-full border rounded px-2 py-1.5 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-blue-300"
            placeholder="ระบุรายละเอียด..."
            rows={2}
          />
          {otherText.trim() && !pendingDecision?.startsWith('อื่นๆ:') && (
            <button
              onClick={() => handleSelectDecision(`อื่นๆ: ${otherText.trim()}`)}
              className="mt-2 px-3 py-1 text-xs bg-gray-600 text-white rounded hover:bg-gray-700 transition"
            >
              ถัดไป →
            </button>
          )}
          {pendingDecision?.startsWith('อื่นๆ:') && (
            <RedNoForm
              redNo={redNo}
              onRedNoChange={setRedNo}
              onConfirm={handleConfirm}
              onCancel={handleCancel}
            />
          )}
        </div>
      </div>
    );
  }

  // Appeal module
  const options = getDecisionOptions(module);
  return (
    <div className="space-y-2">
      {options.map(opt => (
        <div key={opt}>
          <button
            onClick={() => handleSelectDecision(opt)}
            className={`block w-full text-left text-sm px-3 py-2 border rounded transition ${
              pendingDecision === opt ? 'bg-blue-50 border-blue-400 font-medium' : 'hover:bg-blue-50'
            }`}
          >
            {opt}
          </button>
          {pendingDecision === opt && (
            <RedNoForm
              redNo={redNo}
              onRedNoChange={setRedNo}
              onConfirm={handleConfirm}
              onCancel={handleCancel}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function BranchEventSection({ caseId }: { caseId: string }) {
  const { addTimelineLog, currentUserId } = useAppStore();
  const [open, setOpen] = useState(false);

  const handleEvent = (event: string) => {
    addTimelineLog(caseId, {
      id: `log-${crypto.randomUUID()}`,
      at: new Date().toISOString(),
      actorUserId: currentUserId,
      action: `เหตุการณ์: ${event}`,
      note: event,
    });
    setOpen(false);
  };

  return (
    <div className="bg-white rounded-xl border p-4">
      <h3 className="font-semibold text-sm mb-2">เหตุการณ์พิเศษ</h3>
      {!open ? (
        <button onClick={() => setOpen(true)} className="text-sm text-blue-600 hover:underline">+ บันทึกเหตุการณ์</button>
      ) : (
        <div className="space-y-1">
          {BRANCH_EVENTS.map(ev => (
            <button key={ev} onClick={() => handleEvent(ev)} className="block w-full text-left text-sm px-3 py-1.5 border rounded hover:bg-yellow-50 transition">
              {ev}
            </button>
          ))}
          <button onClick={() => setOpen(false)} className="text-xs text-gray-400 hover:underline mt-1">ยกเลิก</button>
        </div>
      )}
    </div>
  );
}

function QuickCloseSection({ caseId }: { caseId: string }) {
  const { setCaseDecisionAndClose, currentUserId } = useAppStore();
  const [pendingConfirm, setPendingConfirm] = useState<string | null>(null);

  const handleClick = (option: string) => {
    if (pendingConfirm === option) {
      setCaseDecisionAndClose(caseId, option, currentUserId);
      setPendingConfirm(null);
    } else {
      setPendingConfirm(option);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-orange-200 p-4">
      <h3 className="font-semibold text-sm mb-1 text-orange-700">ปิดคำร้องทุกข์ (กรณีพิเศษ)</h3>
      <p className="text-xs text-gray-500 mb-3">ตัวเลือกด้านล่างจะปิดสำนวนทันที ข้ามขั้นตอนที่เหลือทั้งหมด</p>
      <div className="space-y-2">
        {COMPLAINT_DECISION_QUICK_CLOSE.map(opt => (
          <button
            key={opt}
            onClick={() => handleClick(opt)}
            className={`block w-full text-left text-sm px-3 py-2 border rounded transition ${
              pendingConfirm === opt
                ? 'bg-red-100 border-red-400 text-red-700 font-medium'
                : 'border-orange-300 hover:bg-orange-50 text-orange-700'
            }`}
          >
            {pendingConfirm === opt ? `ยืนยัน: ${opt} — กดอีกครั้งเพื่อยืนยัน` : opt}
          </button>
        ))}
        {pendingConfirm && (
          <button
            onClick={() => setPendingConfirm(null)}
            className="text-xs text-gray-400 hover:underline"
          >
            ยกเลิก
          </button>
        )}
      </div>
    </div>
  );
}

function AdminCourtSection({
  caseData, canAdd, linkedCases,
}: {
  caseData: Case;
  canAdd: boolean;
  linkedCases: AdministrativeCase[];
}) {
  const { addAdministrativeCase, currentUserId } = useAppStore();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    blackCaseNo: caseData.blackNo || '',
    redCaseNo: caseData.redNo || '',
    plaintiff: caseData.complainant || '',
    defendant: caseData.respondent || '',
    responsiblePerson: '',
    firstCourtResult: '',
    supremeCourtResult: '',
  });

  const handleSubmit = () => {
    if (!form.blackCaseNo.trim() || !form.plaintiff.trim() || !form.defendant.trim() || !form.responsiblePerson.trim()) return;
    addAdministrativeCase({
      id: `ac-${crypto.randomUUID()}`,
      complaintCaseId: caseData.id,
      blackCaseNo: form.blackCaseNo.trim(),
      redCaseNo: form.redCaseNo.trim(),
      plaintiff: form.plaintiff.trim(),
      defendant: form.defendant.trim(),
      responsiblePerson: form.responsiblePerson.trim(),
      firstCourtResult: form.firstCourtResult.trim() || undefined,
      supremeCourtResult: form.supremeCourtResult.trim() || undefined,
      createdAt: new Date().toISOString(),
      createdBy: currentUserId,
    });
    setShowForm(false);
    setForm({ blackCaseNo: caseData.blackNo || '', redCaseNo: caseData.redNo || '', plaintiff: caseData.complainant || '', defendant: caseData.respondent || '', responsiblePerson: '', firstCourtResult: '', supremeCourtResult: '' });
  };

  const formFields: { key: keyof typeof form; label: string; required?: boolean }[] = [
    { key: 'blackCaseNo', label: 'หมายเลขคดีดำ', required: true },
    { key: 'redCaseNo', label: 'หมายเลขคดีแดง', required: true },
    { key: 'plaintiff', label: 'ผู้ฟ้องคดี', required: true },
    { key: 'defendant', label: 'ผู้ถูกฟ้องคดี', required: true },
    { key: 'responsiblePerson', label: 'ผู้รับผิดชอบคดี', required: true },
    { key: 'firstCourtResult', label: 'ศาลชั้นต้น' },
    { key: 'supremeCourtResult', label: 'ศาลสูงสุด' },
  ];

  return (
    <div className="bg-white rounded-xl border border-blue-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-sm text-blue-700">คดีปกครอง ({linkedCases.length})</h3>
        {canAdd && !showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="text-xs px-2 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
          >
            + เพิ่มคดีปกครอง
          </button>
        )}
      </div>

      {showForm && (
        <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <div className="grid grid-cols-2 gap-2 mb-3">
            {formFields.map(({ key, label, required }) => (
              <div key={key}>
                <label className="text-xs text-gray-600 block mb-0.5">
                  {label}{required && <span className="text-red-500 ml-0.5">*</span>}
                </label>
                <input
                  value={form[key]}
                  onChange={e => setForm(prev => ({ ...prev, [key]: e.target.value }))}
                  className="w-full border rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-300"
                  placeholder={label}
                />
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleSubmit}
              className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition"
            >
              บันทึก
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="px-3 py-1 text-xs border rounded hover:bg-gray-50 transition"
            >
              ยกเลิก
            </button>
          </div>
        </div>
      )}

      {linkedCases.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b bg-gray-50">
                {['คดีดำ', 'คดีแดง', 'ผู้ฟ้องคดี', 'ผู้ถูกฟ้องคดี', 'ผู้รับผิดชอบ', 'ศาลชั้นต้น', 'ศาลสูงสุด'].map(h => (
                  <th key={h} className="text-left px-2 py-1.5 font-medium text-gray-600 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {linkedCases.map(ac => (
                <tr key={ac.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="px-2 py-1.5 font-mono">{ac.blackCaseNo}</td>
                  <td className="px-2 py-1.5 font-mono text-red-600 font-medium">{ac.redCaseNo}</td>
                  <td className="px-2 py-1.5">{ac.plaintiff}</td>
                  <td className="px-2 py-1.5">{ac.defendant}</td>
                  <td className="px-2 py-1.5">{ac.responsiblePerson}</td>
                  <td className="px-2 py-1.5">{ac.firstCourtResult || '-'}</td>
                  <td className="px-2 py-1.5">{ac.supremeCourtResult || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-xs text-gray-400 italic">ยังไม่มีคดีปกครองที่เชื่อมโยง</div>
      )}
    </div>
  );
}

function AssignSelect({ options, currentValue, onAssign, label }: {
  options: { id: string; name: string }[];
  currentValue?: string;
  onAssign: (userId: string) => void;
  label: string;
}) {
  const [value, setValue] = useState(currentValue || '');
  return (
    <div className="flex gap-1">
      <select value={value} onChange={e => setValue(e.target.value)} className="border rounded px-2 py-1 text-xs flex-1">
        <option value="">เลือก...</option>
        {options.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
      </select>
      <button
        onClick={() => value && onAssign(value)}
        disabled={!value}
        className="px-2 py-1 text-xs bg-blue-600 text-white rounded disabled:bg-gray-300"
      >
        {label}
      </button>
    </div>
  );
}

function StepDetailPanel({
  step, module, timelineLogs, documents, templates, getUserName, onClose,
}: {
  step: string;
  module: 'complaint' | 'appeal';
  timelineLogs: { id: string; at: string; actorUserId: string; action: string; toStatus?: string; note?: string }[];
  documents: CaseDocument[];
  templates: { id: string; renderTemplate: string; name: string }[];
  getUserName: (id?: string) => string;
  onClose: () => void;
}) {
  const stepLogs = timelineLogs.filter(log => log.toStatus === step);
  const stepDocs = documents.filter(d => d.stepStatus === step);

  return (
    <div className="mt-3 border border-blue-200 bg-blue-50/50 rounded-lg p-4 relative">
      <button
        onClick={onClose}
        className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 text-lg leading-none"
      >
        ✕
      </button>
      <h4 className="font-semibold text-sm mb-3">
        {getStatusLabel(module, step as CaseStatus)}
      </h4>

      {/* Timeline logs for this step */}
      {stepLogs.length > 0 && (
        <div className="mb-3">
          <div className="text-xs text-gray-500 font-medium mb-1.5">ประวัติการดำเนินงาน</div>
          <div className="space-y-1.5">
            {stepLogs.map(log => (
              <div key={log.id} className="text-xs bg-white rounded p-2 border border-blue-100">
                <div className="font-medium">{log.action}</div>
                {log.note && <div className="text-gray-500">{log.note}</div>}
                <div className="text-gray-400 text-[10px] mt-0.5">
                  {format(new Date(log.at), 'dd/MM/yyyy HH:mm')} — {getUserName(log.actorUserId)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Documents for this step */}
      <div>
        <div className="text-xs text-gray-500 font-medium mb-1.5">เอกสารในขั้นตอนนี้</div>
        {stepDocs.length > 0 ? (
          <div className="space-y-1.5">
            {stepDocs.map(doc => (
              <div key={doc.id} className="flex items-center justify-between bg-white rounded p-2 border border-blue-100 text-xs">
                <div>
                  <div className="font-medium">{doc.templateName}</div>
                  <div className="text-gray-400 text-[10px]">{doc.fileName} · {format(new Date(doc.createdAt), 'dd/MM/yyyy')}</div>
                </div>
                <button onClick={() => downloadDoc(doc, templates)} className="text-blue-600 hover:underline">
                  Download
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-xs text-gray-400 italic">ยังไม่มีเอกสารในขั้นตอนนี้</div>
        )}
      </div>
    </div>
  );
}

function downloadDoc(doc: CaseDocument, templates: { id: string; renderTemplate: string; name: string }[]) {
  const tpl = templates.find(t => t.id === doc.templateId);

  let bodyHtml: string;
  if (tpl) {
    // Render the template with payload values
    let rendered = tpl.renderTemplate;
    Object.entries(doc.payload).forEach(([key, value]) => {
      rendered = rendered.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value || `[${key}]`);
    });
    rendered = rendered.replace(/\{\{(\w+)\}\}/g, '[$1]');
    bodyHtml = rendered;
  } else {
    // Fallback: plain text table
    const rows = Object.entries(doc.payload).map(([k, v]) => `<tr><td><b>${k}</b></td><td>${v}</td></tr>`).join('');
    bodyHtml = `<h2>${doc.templateName}</h2><table border="1" cellpadding="4">${rows}</table>`;
  }

  const wordDoc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8">
<style>
  @page { size: A4; margin: 2.5cm 2cm; }
  body { font-family: 'TH Sarabun New', 'Angsana New', serif; font-size: 16pt; line-height: 1.6; }
</style>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->
</head>
<body>
${bodyHtml}
</body>
</html>`;
  const blob = new Blob(['\ufeff', wordDoc], { type: 'application/vnd.ms-word' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = doc.fileName;
  a.click();
  URL.revokeObjectURL(url);
}
