// ========================================
// Data Models — Redesigned from actual requirements
// ========================================

// ---- Roles (6 roles, legal split by department) ----
export type Role =
  | 'PRESIDENT'
  | 'COMMITTEE'
  | 'COMMANDER'
  | 'ADMIN_FO'
  | 'SUPERVISOR'
  | 'LEGAL_COMPLAINT'
  | 'LEGAL_APPEAL';

export const ROLE_LABELS: Record<Role, string> = {
  PRESIDENT: 'ประธาน ก.พ.ค.ตร.',
  COMMITTEE: 'กรรมการ ก.พ.ค.ตร.',
  COMMANDER: 'ผู้บังคับบัญชา (ผบก.)',
  ADMIN_FO: 'ฝ่ายอำนวยการ (ฝอ.)',
  SUPERVISOR: 'ผกก.กลุ่มงาน',
  LEGAL_COMPLAINT: 'นิติกร กองร้องทุกข์',
  LEGAL_APPEAL: 'นิติกร กองอุทธรณ์',
};

export const ALL_ROLES: Role[] = [
  'PRESIDENT', 'COMMITTEE', 'COMMANDER', 'ADMIN_FO',
  'SUPERVISOR', 'LEGAL_COMPLAINT', 'LEGAL_APPEAL',
];

export function isLegalRole(role: Role): boolean {
  return role === 'LEGAL_COMPLAINT' || role === 'LEGAL_APPEAL';
}

export function getLegalRoleForModule(module: CaseModule): Role {
  return module === 'complaint' ? 'LEGAL_COMPLAINT' : 'LEGAL_APPEAL';
}

export interface User {
  id: string;
  name: string;
  role: Role;
  department?: string;
  avatarColor: string;
}

// ---- Module ----
export type CaseModule = 'complaint' | 'appeal';

// ============================================================
// COMPLAINT WORKFLOW (from ขั้นตอนการร้องทุกข์.pdf flowchart)
// ============================================================
export type ComplaintStatus =
  | 'SUBMITTED'              // ผู้ร้องยื่นคำร้องทุกข์
  | 'LEGAL_DUTY_CHECK'       // นิติกรเวรตรวจสอบ
  | 'FO_RECEIVED'            // ฝอ.รท.รับเรื่อง
  | 'BLACK_NO_ISSUED'        // ออกเลขดำ/ลงสารบบ
  | 'COMMANDER_ASSIGN_LEGAL' // ผบก.รท.กำหนดนิติกร
  | 'PRESIDENT_ASSIGN_COMMITTEE' // ประธานมอบหมายกรรมการ
  | 'FACT_FINDING'           // แสวงหาข้อเท็จจริง
  | 'DUE_DATE_SET'           // กำหนดวันสิ้นสุดการแสวงหาข้อเท็จจริง
  | 'AGENDA_REQUESTED'       // ขอเข้าประชุม/เสนอเรื่องเข้าประชุม
  | 'IN_MEETING'             // ประชุมวินิจฉัย
  | 'DRAFT_DECISION_REVIEW'  // ตรวจร่างคำวินิจฉัย
  | 'DECIDED'                // มีคำวินิจฉัย
  | 'NOTIFIED'               // แจ้งคำวินิจฉัย
  | 'CLOSED';                // ปิดเรื่อง

export const COMPLAINT_STATUS_LABELS: Record<ComplaintStatus, string> = {
  SUBMITTED: 'ผู้ร้องยื่นคำร้องทุกข์',
  LEGAL_DUTY_CHECK: 'นิติกรเวรตรวจสอบ',
  FO_RECEIVED: 'ฝอ.รับเรื่อง',
  BLACK_NO_ISSUED: 'ออกเลขดำ/ลงสารบบ',
  COMMANDER_ASSIGN_LEGAL: 'ผบก.กำหนดนิติกร',
  PRESIDENT_ASSIGN_COMMITTEE: 'ประธานมอบหมายกรรมการ',
  FACT_FINDING: 'แสวงหาข้อเท็จจริง',
  DUE_DATE_SET: 'กำหนดวันสิ้นสุด',
  AGENDA_REQUESTED: 'เสนอเรื่องเข้าประชุม',
  IN_MEETING: 'ประชุมวินิจฉัย',
  DRAFT_DECISION_REVIEW: 'ตรวจร่างคำวินิจฉัย',
  DECIDED: 'มีคำวินิจฉัย',
  NOTIFIED: 'แจ้งคำวินิจฉัย',
  CLOSED: 'ปิดเรื่อง',
};

export const COMPLAINT_STEPS: ComplaintStatus[] = [
  'SUBMITTED', 'LEGAL_DUTY_CHECK', 'FO_RECEIVED', 'BLACK_NO_ISSUED',
  'COMMANDER_ASSIGN_LEGAL', 'PRESIDENT_ASSIGN_COMMITTEE', 'FACT_FINDING',
  'DUE_DATE_SET', 'AGENDA_REQUESTED', 'IN_MEETING', 'DRAFT_DECISION_REVIEW',
  'DECIDED', 'NOTIFIED', 'CLOSED',
];

// ============================================================
// APPEAL WORKFLOW (from ขั้นตอนการอุทธรณ์.pdf with day counts)
// ============================================================
export type AppealStatus =
  | 'RECEIVED'                    // รับเรื่อง (1 วัน)
  | 'ASSIGN_LEGAL'                // กำหนดนิติกร (1 วัน)
  | 'PRESIDENT_DISTRIBUTE'        // ประธานจ่ายสำนวน (1 วัน)
  | 'COMMITTEE_ACCEPT'            // กรรมการรับสำนวน/ลงสมุดคุม (1 วัน)
  | 'LEGAL_OPINION'               // นิติกรมีความเห็น (2 วัน)
  | 'COMMITTEE_REVIEW'            // กรรมการพิจารณารับ/ไม่รับ (3 วัน)
  | 'ACCEPTANCE_DECIDED'          // รับ/ไม่รับอุทธรณ์
  | 'NOTIFY_PARTIES'              // ทำหนังสือแจ้งคู่กรณี (2 วัน)
  | 'COUNTERPART_RESPONSE'        // คู่กรณีแก้คำอุทธรณ์ (36/30 วัน)
  | 'LEGAL_REPORT'                // นิติกรรายงาน (2 วัน)
  | 'SEND_RESPONSE_TO_APPELLANT'  // ทำหนังสือคำแก้ให้ผู้อุทธรณ์ (2 วัน)
  | 'VERIFICATION'                // ตรวจสอบ (5 วัน)
  | 'CASE_SUMMARY'                // สรุปสำนวน (30 วัน)
  | 'DUE_DATE_SET'                // กำหนดวันสิ้นสุด (13 วัน)
  | 'AGENDA_APPROVAL'             // ขออนุมัติเข้าประชุม (7 วัน)
  | 'MEETING_NOTICE'              // แจ้งกำหนดประชุม (15 วัน)
  | 'IN_MEETING'                  // ประชุม
  | 'DRAFT_DECISION'              // จัดทำคำวินิจฉัย/สอบทาน
  | 'NOTIFIED'                    // แจ้งคำวินิจฉัย
  | 'CLOSED';                     // ปิดเรื่อง

export const APPEAL_STATUS_LABELS: Record<AppealStatus, string> = {
  RECEIVED: 'รับเรื่อง',
  ASSIGN_LEGAL: 'กำหนดนิติกร',
  PRESIDENT_DISTRIBUTE: 'ประธานจ่ายสำนวน',
  COMMITTEE_ACCEPT: 'กรรมการรับสำนวน',
  LEGAL_OPINION: 'นิติกรมีความเห็น',
  COMMITTEE_REVIEW: 'กรรมการพิจารณา',
  ACCEPTANCE_DECIDED: 'รับ/ไม่รับอุทธรณ์',
  NOTIFY_PARTIES: 'แจ้งคู่กรณี',
  COUNTERPART_RESPONSE: 'คู่กรณีแก้คำอุทธรณ์',
  LEGAL_REPORT: 'นิติกรรายงาน',
  SEND_RESPONSE_TO_APPELLANT: 'ส่งคำแก้ให้ผู้อุทธรณ์',
  VERIFICATION: 'ตรวจสอบ',
  CASE_SUMMARY: 'สรุปสำนวน',
  DUE_DATE_SET: 'กำหนดวันสิ้นสุด',
  AGENDA_APPROVAL: 'ขออนุมัติเข้าประชุม',
  MEETING_NOTICE: 'แจ้งกำหนดประชุม',
  IN_MEETING: 'ประชุม',
  DRAFT_DECISION: 'จัดทำคำวินิจฉัย',
  NOTIFIED: 'แจ้งคำวินิจฉัย',
  CLOSED: 'ปิดเรื่อง',
};

/** Day-count SLA for each appeal step */
export const APPEAL_DAY_COUNTS: Partial<Record<AppealStatus, number>> = {
  RECEIVED: 1,
  ASSIGN_LEGAL: 1,
  PRESIDENT_DISTRIBUTE: 1,
  COMMITTEE_ACCEPT: 1,
  LEGAL_OPINION: 2,
  COMMITTEE_REVIEW: 3,
  NOTIFY_PARTIES: 2,
  COUNTERPART_RESPONSE: 36,
  LEGAL_REPORT: 2,
  SEND_RESPONSE_TO_APPELLANT: 2,
  VERIFICATION: 5,
  CASE_SUMMARY: 30,
  DUE_DATE_SET: 13,
  AGENDA_APPROVAL: 7,
  MEETING_NOTICE: 15,
};

export const APPEAL_STEPS: AppealStatus[] = [
  'RECEIVED', 'ASSIGN_LEGAL', 'PRESIDENT_DISTRIBUTE', 'COMMITTEE_ACCEPT',
  'LEGAL_OPINION', 'COMMITTEE_REVIEW', 'ACCEPTANCE_DECIDED', 'NOTIFY_PARTIES',
  'COUNTERPART_RESPONSE', 'LEGAL_REPORT', 'SEND_RESPONSE_TO_APPELLANT',
  'VERIFICATION', 'CASE_SUMMARY', 'DUE_DATE_SET', 'AGENDA_APPROVAL',
  'MEETING_NOTICE', 'IN_MEETING', 'DRAFT_DECISION', 'NOTIFIED', 'CLOSED',
];

export type CaseStatus = ComplaintStatus | AppealStatus;

// ---- Complaint Types (ประเภทการร้องทุกข์) ----
export const COMPLAINT_TYPES = [
  'แต่งตั้งโยกย้าย',
  'เลื่อนตำแหน่งสูงขึ้น',
  'จัดเรียงลำดับอาวุโส',
  'กฎไม่เป็นธรรม/ขัดหรือแย้ง',
  'อื่น ๆ',
] as const;

export type ComplaintType = typeof COMPLAINT_TYPES[number];

// ---- Appeal Types (ประเภทคำสั่งโทษ — กองอุทธรณ์) ----
export const APPEAL_TYPES = [
  'ไล่ออกจากราชการ',
  'ให้ออกจากราชการไว้ก่อน',
  'ปลดพ้นจากราชการ',
  'อื่นๆ',
] as const;

export type AppealType = typeof APPEAL_TYPES[number];

// ---- Receiving Channels (ช่องทางรับเรื่อง) ----
export const RECEIVING_CHANNELS = [
  'มาด้วยตนเอง',
  'ไปรษณีย์ลงทะเบียน',
  'อื่นๆ',
] as const;

export type ReceivingChannel = typeof RECEIVING_CHANNELS[number];

// ---- Decision options ----
// Normal decisions shown near end of complaint workflow
export const COMPLAINT_DECISION_OPTIONS = [
  'คำร้องทุกข์ฟังขึ้น',
  'ยกคำร้องทุกข์',
  'อื่นๆ',
];

// Quick-close decisions: bypass normal workflow and close case immediately
export const COMPLAINT_DECISION_QUICK_CLOSE = [
  'ถอนคำร้องทุกข์',   // from complainant — must be separate button
  'ไม่รับคำร้องทุกข์', // similar to withdraw — can skip to close directly
];

export const APPEAL_DECISION_OPTIONS = [
  'รับอุทธรณ์',
  'ไม่รับอุทธรณ์',
  'ให้แก้ไขคำสั่ง',
  'ยืนยันคำสั่ง',
  'ให้ดำเนินการใหม่',
];

export const BRANCH_EVENTS = [
  'ขอขยายเวลา',
  'ไม่ส่งคำชี้แจงภายในกำหนด',
  'เอกสารไม่ครบ/ต้องขอเพิ่ม',
  'เพิกถอนกระบวนพิจารณา',
];

// ---- Log ----
export interface TimelineLog {
  id: string;
  at: string; // ISO date
  actorUserId: string;
  action: string;
  fromStatus?: string;
  toStatus?: string;
  note?: string;
}

// ---- Case (expanded fields matching legacy system) ----
export interface Case {
  id: string;
  module: CaseModule;
  blackNo?: string;            // เลขดำ
  redNo?: string;              // เลขแดง
  title: string;               // เรื่อง
  complainant: string;         // ผู้ร้อง/ผู้อุทธรณ์ (ชื่อเต็ม)
  complainantFirstName?: string; // ชื่อ
  complainantLastName?: string;  // นามสกุล
  complainantRank?: string;    // ยศผู้ร้อง/ผู้อุทธรณ์
  complaintType?: string;      // ประเภทการร้องทุกข์
  complaintTypeOther?: string; // รายละเอียดกรณีอื่น ๆ
  appealType?: string;         // คำสั่งโทษ (เฉพาะกองอุทธรณ์)
  appealTypeOther?: string;    // รายละเอียดกรณีอื่นๆ (อุทธรณ์)
  receivingChannel?: string;   // ช่องทางรับเรื่อง
  receivingChannelOther?: string; // รายละเอียดช่องทางอื่นๆ
  respondent: string;          // ผู้ถูกร้อง/คู่กรณี
  respondentRank?: string;     // ยศผู้ถูกร้อง
  respondentPosition?: string; // ตำแหน่งผู้ถูกร้อง
  receivedAt: string;          // วันที่รับเรื่อง (ISO)
  status: CaseStatus;
  ownerCommitteeId?: string;   // กรรมการเจ้าของสำนวน
  legalOfficerId?: string;     // นิติกรผู้รับผิดชอบ
  supervisorId?: string;       // ผกก.กลุ่มงาน
  dueDate: string;             // วันครบกำหนด (ISO)
  factFindingEndDate?: string; // วันสิ้นสุดการแสวงหาข้อเท็จจริง
  meetingDate?: string;        // วันประชุม
  isNearDue: boolean;
  isOverdue: boolean;
  tags: string[];
  caseGroup?: string;          // กลุ่มสำนวน
  timelineLogs: TimelineLog[];
  documents: CaseDocument[];
  decision?: string;
  decisionDate?: string;       // วันวินิจฉัย
  acceptanceResult?: 'ACCEPTED' | 'REJECTED'; // สำหรับอุทธรณ์: รับ/ไม่รับ
}

// ---- Document Template ----
export interface TemplateField {
  key: string;
  label: string;
  type: 'text' | 'date' | 'textarea' | 'select';
  required: boolean;
  options?: string[];
}

export interface DocumentTemplate {
  id: string;
  name: string;
  shortName: string;            // ชื่อย่อ
  module: 'complaint' | 'appeal' | 'both';
  category: 'cover' | 'record' | 'report' | 'letter' | 'decision' | 'witness';
  fields: TemplateField[];
  renderTemplate: string;
}

// ---- Case Document ----
export interface CaseDocument {
  id: string;
  templateId: string;
  templateName: string;
  createdAt: string;
  createdBy: string;
  payload: Record<string, string>;
  fileName: string;
  stepStatus?: string;
}

// ---- Helpers ----
export function getStatusLabel(module: CaseModule, status: CaseStatus): string {
  if (module === 'complaint') {
    return COMPLAINT_STATUS_LABELS[status as ComplaintStatus] || status;
  }
  return APPEAL_STATUS_LABELS[status as AppealStatus] || status;
}

export function getSteps(module: CaseModule): CaseStatus[] {
  return module === 'complaint' ? COMPLAINT_STEPS : APPEAL_STEPS;
}

export function getDecisionOptions(module: CaseModule): string[] {
  return module === 'complaint' ? COMPLAINT_DECISION_OPTIONS : APPEAL_DECISION_OPTIONS;
}

// ---- Role-based Permissions (per กองอุทธรณ์.pdf spec) ----
export interface RolePermissions {
  canViewAll: boolean;
  canViewOwnOnly: boolean;
  canAssignCommittee: boolean;
  canAssignLegal: boolean;
  canChangeStatus: boolean;
  canManageUsers: boolean;
  canCreateDocuments: boolean;
  canEditDocuments: boolean;
}

export function getPermissions(
  role: Role,
  _module?: CaseModule,
  caseData?: { legalOfficerId?: string; ownerCommitteeId?: string },
  currentUserId?: string,
): RolePermissions {
  const isOwnCase = currentUserId != null && (
    caseData?.legalOfficerId === currentUserId ||
    caseData?.ownerCommitteeId === currentUserId
  );

  switch (role) {
    case 'ADMIN_FO':
      return {
        canViewAll: true,
        canViewOwnOnly: false,
        canAssignCommittee: true,
        canAssignLegal: true,
        canChangeStatus: true,
        canManageUsers: true,
        canCreateDocuments: true,
        canEditDocuments: true,
      };
    case 'PRESIDENT':
    case 'COMMITTEE':
    case 'COMMANDER':
    case 'SUPERVISOR':
      return {
        canViewAll: true,
        canViewOwnOnly: false,
        canAssignCommittee: false,
        canAssignLegal: false,
        canChangeStatus: false,
        canManageUsers: false,
        canCreateDocuments: false,
        canEditDocuments: false,
      };
    case 'LEGAL_COMPLAINT':
    case 'LEGAL_APPEAL':
      return {
        canViewAll: false,
        canViewOwnOnly: true,
        canAssignCommittee: false,
        canAssignLegal: false,
        canChangeStatus: false,
        canManageUsers: false,
        canCreateDocuments: false,
        canEditDocuments: false,
      };
    default:
      return {
        canViewAll: false,
        canViewOwnOnly: false,
        canAssignCommittee: false,
        canAssignLegal: false,
        canChangeStatus: false,
        canManageUsers: false,
        canCreateDocuments: false,
        canEditDocuments: false,
      };
  }
}

/** Tags pool */
export const TAGS_POOL = ['เร่งด่วน', 'คดีสำคัญ', 'ขอขยายเวลา', 'เอกสารครบ', 'รอคำชี้แจง', 'มติพิเศษ'];

/** Case groups (static fallback — runtime value comes from AppSettings in store) */
export const CASE_GROUPS = ['กลุ่มงาน 1', 'กลุ่มงาน 2', 'กลุ่มงาน 3', 'กลุ่มงาน 4'];

// ---- App Settings ----
export interface AppSettings {
  orgName: string;
  orgAddress: string;
  currentThaiYear: number;
  nearDueWarningDays: number;
  complaintSlaDays: number;
  appealSlaDays: number;
  caseGroups: string[];
}

export const DEFAULT_SETTINGS: AppSettings = {
  orgName: 'สำนักงานคณะกรรมการข้าราชการตำรวจ',
  orgAddress: 'ถนนพระราม 1 เขตปทุมวัน กรุงเทพมหานคร 10330',
  currentThaiYear: 2568,
  nearDueWarningDays: 15,
  complaintSlaDays: 90,
  appealSlaDays: 120,
  caseGroups: ['กลุ่มงาน 1', 'กลุ่มงาน 2', 'กลุ่มงาน 3', 'กลุ่มงาน 4'],
};

// ---- Meeting ----
export type MeetingStatus = 'UPCOMING' | 'DONE' | 'CANCELLED';

export const MEETING_STATUS_LABELS: Record<MeetingStatus, string> = {
  UPCOMING: 'กำหนดการ',
  DONE: 'เสร็จสิ้น',
  CANCELLED: 'ยกเลิก',
};

export interface MeetingAgendaItem {
  id: string;
  caseId: string;
  order: number;
  note?: string;
}

export interface Meeting {
  id: string;
  module: CaseModule;
  date: string;       // "YYYY-MM-DD"
  startTime: string;  // "HH:MM"
  endTime?: string;   // "HH:MM"
  location: string;
  notes?: string;
  status: MeetingStatus;
  agendaItems: MeetingAgendaItem[];
  createdAt: string;  // ISO
  createdBy: string;  // userId
}

// ---- Administrative Court Case (คดีปกครอง) ----
export interface AdministrativeCase {
  id: string;
  complaintCaseId: string;    // linked complaint case (must have decision = 'คำร้องทุกข์ฟังขึ้น' + redNo)
  blackCaseNo: string;        // หมายเลขคดีดำ
  redCaseNo: string;          // หมายเลขคดีแดง
  plaintiff: string;          // ผู้ฟ้องคดี
  defendant: string;          // ผู้ถูกฟ้องคดี
  responsiblePerson: string;  // ผู้รับผิดชอบคดี
  firstCourtResult?: string;  // ศาลชั้นต้น
  supremeCourtResult?: string; // ศาลสูงสุด
  createdAt: string;          // ISO date
  createdBy: string;          // userId
}
