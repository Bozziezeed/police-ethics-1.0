import {
  User, Case, ComplaintStatus, AppealStatus, TimelineLog,
  COMPLAINT_STEPS, APPEAL_STEPS, CASE_GROUPS, TAGS_POOL, COMPLAINT_TYPES, APPEAL_TYPES, RECEIVING_CHANNELS,
} from '@/types';
import { addDays, subDays } from 'date-fns';

// ---- Users (17 users across all roles) ----
const AVATAR_COLORS = [
  '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6',
  '#EC4899', '#06B6D4', '#F97316', '#6366F1', '#14B8A6',
  '#E11D48', '#84CC16', '#0EA5E9', '#A855F7', '#D946EF',
  '#059669', '#DC2626',
];

export const seedUsers: User[] = [
  // ประธาน ก.พ.ค.ตร.
  { id: 'u01', name: 'พล.ต.อ. สมชาย เดชาพร', role: 'PRESIDENT', department: 'สำนักงาน ก.พ.ค.ตร.', avatarColor: AVATAR_COLORS[0] },
  // กรรมการ ก.พ.ค.ตร.
  { id: 'u02', name: 'พล.ต.ท. วิชัย ธรรมรักษ์', role: 'COMMITTEE', department: 'คณะกรรมการ', avatarColor: AVATAR_COLORS[1] },
  { id: 'u03', name: 'พล.ต.ท. ประเสริฐ ยุติธรรม', role: 'COMMITTEE', department: 'คณะกรรมการ', avatarColor: AVATAR_COLORS[2] },
  { id: 'u04', name: 'พล.ต.ท. สุรเดช คุณธรรม', role: 'COMMITTEE', department: 'คณะกรรมการ', avatarColor: AVATAR_COLORS[3] },
  { id: 'u05', name: 'พล.ต.ท. อภิชาต ศรีสุข', role: 'COMMITTEE', department: 'คณะกรรมการ', avatarColor: AVATAR_COLORS[4] },
  // ผู้บังคับบัญชา (ผบก.)
  { id: 'u06', name: 'พ.ต.อ. ธนพล บุญส่ง', role: 'COMMANDER', department: 'ผบก. กองร้องทุกข์', avatarColor: AVATAR_COLORS[5] },
  { id: 'u07', name: 'พ.ต.อ. กิตติ ราชวงษ์', role: 'COMMANDER', department: 'ผบก. กองอุทธรณ์', avatarColor: AVATAR_COLORS[6] },
  // ฝ่ายอำนวยการ (ฝอ.)
  { id: 'u08', name: 'นางสาว พรทิพย์ แก้วมณี', role: 'ADMIN_FO', department: 'ฝอ.', avatarColor: AVATAR_COLORS[7] },
  { id: 'u09', name: 'นาง สุดา เรืองศรี', role: 'ADMIN_FO', department: 'ฝอ.', avatarColor: AVATAR_COLORS[8] },
  // ผกก.กลุ่มงาน
  { id: 'u10', name: 'พ.ต.อ. ศักดิ์ชัย พิทักษ์สันติ', role: 'SUPERVISOR', department: 'กลุ่มงาน 1', avatarColor: AVATAR_COLORS[9] },
  { id: 'u11', name: 'พ.ต.อ. ภูมิพัฒน์ ศรีวิลัย', role: 'SUPERVISOR', department: 'กลุ่มงาน 2', avatarColor: AVATAR_COLORS[10] },
  // นิติกร กองร้องทุกข์
  { id: 'u12', name: 'นาย ปรีชา นิติธรรม', role: 'LEGAL_COMPLAINT', department: 'กองร้องทุกข์', avatarColor: AVATAR_COLORS[11] },
  { id: 'u13', name: 'นางสาว กัญญา วิจิตร', role: 'LEGAL_COMPLAINT', department: 'กองร้องทุกข์', avatarColor: AVATAR_COLORS[12] },
  { id: 'u14', name: 'นาย วรพล สุขสันต์', role: 'LEGAL_COMPLAINT', department: 'กองร้องทุกข์', avatarColor: AVATAR_COLORS[13] },
  // นิติกร กองอุทธรณ์
  { id: 'u15', name: 'นางสาว อรุณี ชัยยศ', role: 'LEGAL_APPEAL', department: 'กองอุทธรณ์', avatarColor: AVATAR_COLORS[14] },
  { id: 'u16', name: 'นาย ธีรพงษ์ รัตนโชติ', role: 'LEGAL_APPEAL', department: 'กองอุทธรณ์', avatarColor: AVATAR_COLORS[15] },
  { id: 'u17', name: 'นางสาว ศิริพร ทองประเสริฐ', role: 'LEGAL_APPEAL', department: 'กองอุทธรณ์', avatarColor: AVATAR_COLORS[16] },
];

// ---- Helpers ----
const committeeIds = seedUsers.filter(u => u.role === 'COMMITTEE').map(u => u.id);
const legalComplaintIds = seedUsers.filter(u => u.role === 'LEGAL_COMPLAINT').map(u => u.id);
const legalAppealIds = seedUsers.filter(u => u.role === 'LEGAL_APPEAL').map(u => u.id);
const supervisorIds = seedUsers.filter(u => u.role === 'SUPERVISOR').map(u => u.id);
const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const pickOptional = <T>(arr: T[]): T | undefined => Math.random() > 0.3 ? pick(arr) : undefined;
let logCounter = 0;

function generateLogs(
  caseModule: 'complaint' | 'appeal',
  status: string,
  receivedAt: Date,
): TimelineLog[] {
  const steps = caseModule === 'complaint' ? COMPLAINT_STEPS : APPEAL_STEPS;
  const legalIds = caseModule === 'complaint' ? legalComplaintIds : legalAppealIds;
  const idx = steps.indexOf(status as ComplaintStatus & AppealStatus);
  const logs: TimelineLog[] = [];

  for (let i = 0; i <= Math.min(idx, steps.length - 1); i++) {
    const d = addDays(receivedAt, i * 2 + Math.floor(Math.random() * 3));
    logs.push({
      id: `log-${++logCounter}`,
      at: d.toISOString(),
      actorUserId: pick([...committeeIds, ...legalIds, 'u01', 'u08']),
      action: `เปลี่ยนสถานะเป็น ${steps[i]}`,
      fromStatus: i > 0 ? steps[i - 1] : undefined,
      toStatus: steps[i],
      note: i === 0 ? 'รับเรื่องเข้าระบบ' : undefined,
    });
  }
  return logs;
}

// ---- Name pools ----

// ---- Complainant/Appellant name pools (split for table display) ----
const COMPLAINANT_RANKS = ['ด.ต.', 'ร.ต.อ.', 'ส.ต.อ.', 'ส.ต.ท.', 'พ.ต.ต.', 'ร.ต.ต.', 'ส.ต.ต.', 'พ.ต.ท.'];
const COMPLAINANT_FIRST_NAMES = [
  'สมศักดิ์', 'สุภาพร', 'วิทยา', 'มาลี', 'ประสิทธิ์', 'อรุณ',
  'ทวีศักดิ์', 'จินดา', 'พิชัย', 'กมลา', 'ชัยวัฒน์', 'นิตยา',
  'อุทัย', 'ลำดวน', 'สุวิทย์', 'วรพล', 'จุฑาพรรณ', 'ประพัฒน์',
  'เกษม', 'บัณฑิต', 'ประสาร', 'หนึ่ง', 'ณัฐฐพล',
];
const COMPLAINANT_LAST_NAMES = [
  'บุญมาก', 'ดีงาม', 'รักสุข', 'สดใส', 'กล้าหาญ', 'เจริญสุข',
  'มั่นคง', 'สว่างดี', 'ศรีทอง', 'เจริญศรี', 'พิทักษ์', 'สุขสวัสดิ์',
  'จันทร์เพ็ญ', 'ศรีสมร', 'ธรรมดี', 'วายนต์', 'ศรีวรรณ', 'พันธุ์บุญเลิศ',
  'มามะ', 'หรือ ศิรวัณห์', 'รอดผล', 'นาคกร', 'บริพัตรสกุล',
];
const APPEAL_TYPE_OTHER_EXAMPLES = ['ลดขั้นเงินเดือน', 'ตัดเงินเดือน', 'ภาคทัณฑ์'];

const RESPONDENT_NAMES = [
  'ร.ต.อ. สมบูรณ์ รักษ์ราชการ', 'ด.ต. ประเสริฐ มานะ', 'พ.ต.ท. วิเชียร บุญเรือง',
  'ร.ต.อ. ชาญชัย กิจเจริญ', 'ส.ต.อ. มนตรี สุขสำราญ', 'ด.ต. สุชาติ อินทร์แก้ว',
  'พ.ต.ต. อนุสรณ์ มงคล', 'ร.ต.อ. ธวัชชัย ดำรงค์', 'ด.ต. วีระ ไกรสร',
  'ส.ต.อ. นิรันดร์ ขวัญดี',
];

const RESPONDENT_POSITIONS = [
  'สว.สส.สน.บางรัก', 'รอง ผกก.สส.สน.พญาไท', 'ผบ.หมู่ สน.ลาดพร้าว',
  'สว.จร.สน.ทุ่งมหาเมฆ', 'รอง สว.สอบสวน สน.ยานนาวา',
];

const COMPLAINT_SUBJECTS = [
  'ร้องเรียนพฤติกรรมไม่เหมาะสมในการปฏิบัติหน้าที่',
  'ร้องเรียนการใช้อำนาจเกินขอบเขต',
  'ร้องเรียนการเลือกปฏิบัติในการบังคับใช้กฎหมาย',
  'ร้องเรียนการละเลยไม่ปฏิบัติหน้าที่',
  'ร้องเรียนการกระทำโดยมิชอบ',
  'ร้องเรียนการเรียกรับผลประโยชน์',
  'ร้องเรียนพฤติกรรมข่มขู่คุกคาม',
  'ร้องเรียนการปฏิบัติหน้าที่ล่าช้า',
  'ร้องเรียนการไม่รับแจ้งความ',
  'ร้องเรียนการยึดทรัพย์โดยไม่ชอบ',
];

const APPEAL_SUBJECTS = [
  'อุทธรณ์คำสั่งลงโทษทางวินัย',
  'อุทธรณ์คำวินิจฉัยคณะกรรมการ',
  'อุทธรณ์คำสั่งให้ออกจากราชการ',
  'อุทธรณ์คำสั่งลดขั้นเงินเดือน',
  'อุทธรณ์คำสั่งตัดเงินเดือน',
  'อุทธรณ์คำสั่งภาคทัณฑ์',
  'อุทธรณ์คำสั่งไล่ออก',
  'อุทธรณ์คำสั่งปลดออก',
  'อุทธรณ์ผลการพิจารณาร้องทุกข์',
  'อุทธรณ์คำสั่งย้าย',
];

// ---- Generate seed cases ----
export function generateSeedCases(): Case[] {
  const cases: Case[] = [];
  const now = new Date();

  // Generate 25 complaint cases
  for (let i = 1; i <= 25; i++) {
    const receivedAt = subDays(now, Math.floor(Math.random() * 180) + 10);
    const statusIdx = Math.floor(Math.random() * COMPLAINT_STEPS.length);
    const status = COMPLAINT_STEPS[statusIdx];
    const dueDate = addDays(receivedAt, 90);
    const daysLeft = Math.floor((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    const ownerId = statusIdx >= 5 ? pick(committeeIds) : pickOptional(committeeIds);
    const legalId = statusIdx >= 4 ? pick(legalComplaintIds) : pickOptional(legalComplaintIds);

    const respondentName = pick(RESPONDENT_NAMES);
    const cType = pick([...COMPLAINT_TYPES]);
    const cTypeOther = cType === 'อื่น ๆ' ? pick(['ร้องเรียนเงินเดือน', 'ร้องเรียนสวัสดิการ', 'ร้องเรียนการประเมิน']) : undefined;
    const cFirstName = pick(COMPLAINANT_FIRST_NAMES);
    const cLastName = pick(COMPLAINANT_LAST_NAMES);
    const cRank = pick(COMPLAINANT_RANKS);
    const cChannel = pick([...RECEIVING_CHANNELS]);
    const cChannelOther = cChannel === 'อื่นๆ' ? pick(['ระบบออนไลน์', 'แฟกซ์', 'อีเมล']) : undefined;

    cases.push({
      id: `C-${String(2568000 + i)}`,
      module: 'complaint',
      blackNo: statusIdx >= 3 ? `ดำ ${i}/${2568}` : undefined,
      redNo: statusIdx >= 11 ? `แดง ${i}/${2568}` : undefined,
      title: pick(COMPLAINT_SUBJECTS),
      complainant: `${cRank} ${cFirstName} ${cLastName}`,
      complainantFirstName: cFirstName,
      complainantLastName: cLastName,
      complainantRank: cRank,
      complaintType: cType,
      complaintTypeOther: cTypeOther,
      receivingChannel: cChannel,
      receivingChannelOther: cChannelOther,
      respondent: respondentName,
      respondentRank: respondentName.split(' ')[0],
      respondentPosition: pick(RESPONDENT_POSITIONS),
      receivedAt: receivedAt.toISOString(),
      status,
      ownerCommitteeId: ownerId,
      legalOfficerId: legalId,
      supervisorId: pickOptional(supervisorIds),
      dueDate: dueDate.toISOString(),
      factFindingEndDate: statusIdx >= 7 ? addDays(receivedAt, 60).toISOString() : undefined,
      meetingDate: statusIdx >= 9 ? addDays(receivedAt, 70).toISOString() : undefined,
      isNearDue: daysLeft <= 15 && daysLeft > 0 && status !== 'CLOSED',
      isOverdue: daysLeft <= 0 && status !== 'CLOSED',
      tags: Array.from({ length: Math.floor(Math.random() * 3) }, () => pick(TAGS_POOL)).filter((v, idx, a) => a.indexOf(v) === idx),
      caseGroup: pick(CASE_GROUPS),
      timelineLogs: generateLogs('complaint', status, receivedAt),
      documents: [],
      decision: status === 'DECIDED' || status === 'NOTIFIED' || status === 'CLOSED'
        ? pick(['รับเรื่อง/ให้ดำเนินการต่อ', 'ไม่รับเรื่อง', 'ยกคำร้อง', 'เพิกถอนกระบวนพิจารณา'])
        : undefined,
      decisionDate: status === 'DECIDED' || status === 'NOTIFIED' || status === 'CLOSED'
        ? addDays(receivedAt, 75).toISOString()
        : undefined,
    });
  }

  // Generate 20 appeal cases
  for (let i = 1; i <= 20; i++) {
    const receivedAt = subDays(now, Math.floor(Math.random() * 180) + 10);
    const statusIdx = Math.floor(Math.random() * APPEAL_STEPS.length);
    const status = APPEAL_STEPS[statusIdx];
    const dueDate = addDays(receivedAt, 120);
    const daysLeft = Math.floor((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    const ownerId = statusIdx >= 3 ? pick(committeeIds) : pickOptional(committeeIds);
    const legalId = statusIdx >= 1 ? pick(legalAppealIds) : pickOptional(legalAppealIds);

    const respondentName = pick(RESPONDENT_NAMES);
    const aFirstName = pick(COMPLAINANT_FIRST_NAMES);
    const aLastName = pick(COMPLAINANT_LAST_NAMES);
    const aRank = pick(COMPLAINANT_RANKS);
    const aType = pick([...APPEAL_TYPES]);
    const aTypeOther = aType === 'อื่นๆ' ? pick(APPEAL_TYPE_OTHER_EXAMPLES) : undefined;
    const aChannel = pick([...RECEIVING_CHANNELS]);
    const aChannelOther = aChannel === 'อื่นๆ' ? pick(['ระบบออนไลน์', 'แฟกซ์', 'อีเมล']) : undefined;

    cases.push({
      id: `A-${String(2568000 + i)}`,
      module: 'appeal',
      blackNo: statusIdx >= 2 ? `${i}/${2568}` : undefined,
      redNo: statusIdx >= 17 ? `${i}/${2568}` : undefined,
      title: pick(APPEAL_SUBJECTS),
      complainant: `${aRank} ${aFirstName} ${aLastName}`,
      complainantFirstName: aFirstName,
      complainantLastName: aLastName,
      complainantRank: aRank,
      appealType: aType,
      appealTypeOther: aTypeOther,
      receivingChannel: aChannel,
      receivingChannelOther: aChannelOther,
      respondent: respondentName,
      respondentRank: respondentName.split(' ')[0],
      respondentPosition: pick(RESPONDENT_POSITIONS),
      receivedAt: receivedAt.toISOString(),
      status,
      ownerCommitteeId: ownerId,
      legalOfficerId: legalId,
      supervisorId: pickOptional(supervisorIds),
      dueDate: dueDate.toISOString(),
      meetingDate: statusIdx >= 16 ? addDays(receivedAt, 100).toISOString() : undefined,
      isNearDue: daysLeft <= 15 && daysLeft > 0 && status !== 'CLOSED',
      isOverdue: daysLeft <= 0 && status !== 'CLOSED',
      tags: Array.from({ length: Math.floor(Math.random() * 3) }, () => pick(TAGS_POOL)).filter((v, idx, a) => a.indexOf(v) === idx),
      caseGroup: pick(CASE_GROUPS),
      timelineLogs: generateLogs('appeal', status, receivedAt),
      documents: [],
      decision: status === 'NOTIFIED' || status === 'CLOSED'
        ? pick(['รับอุทธรณ์', 'ไม่รับอุทธรณ์', 'ให้แก้ไขคำสั่ง', 'ยืนยันคำสั่ง'])
        : undefined,
      decisionDate: status === 'NOTIFIED' || status === 'CLOSED'
        ? addDays(receivedAt, 110).toISOString()
        : undefined,
      acceptanceResult: statusIdx >= 6 ? (Math.random() > 0.3 ? 'ACCEPTED' : 'REJECTED') : undefined,
    });
  }

  return cases;
}
