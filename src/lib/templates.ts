import { DocumentTemplate } from '@/types';

// Common fields reused across templates
const caseRefFields = [
  { key: 'caseId', label: 'เลขที่สำนวน', type: 'text' as const, required: true },
  { key: 'blackNo', label: 'เลขดำ (รท.)', type: 'text' as const, required: false },
];

const partyFields = [
  { key: 'complainant', label: 'ผู้ร้องทุกข์', type: 'text' as const, required: true },
  { key: 'respondent1', label: 'คู่กรณี ที่ ๑', type: 'text' as const, required: true },
  { key: 'respondent2', label: 'คู่กรณี ที่ ๒ (ถ้ามี)', type: 'text' as const, required: false },
];

const letterFields = [
  { key: 'docNo', label: 'เลขที่หนังสือ (ตช ๐๐๘๓(รท)/)', type: 'text' as const, required: true },
  { key: 'date', label: 'วันที่', type: 'date' as const, required: true },
  { key: 'senderName', label: 'ชื่อ ผบก. ลงนาม', type: 'text' as const, required: true },
  { key: 'senderRank', label: 'ยศ ผบก.', type: 'text' as const, required: false },
];

// ======================================================================
// HTML Template Helpers — Matching real กพค.ตร. document format
// ======================================================================

const docStyles = `
<style>
  .doc { font-family: 'TH Sarabun New', 'Sarabun', 'Angsana New', serif; font-size: 16pt; line-height: 1.8; color: #000; }
  .doc .rt { text-align: right; }
  .doc .ct { text-align: center; }
  .doc .jt { text-align: justify; }
  .doc .org { text-align: center; font-size: 18pt; font-weight: bold; text-decoration: underline; margin: 8px 0; }
  .doc .date-line { text-align: center; margin: 6px 0 12px; }
  /* Party section with bracket */
  .doc .party-block { margin: 16px 0; position: relative; }
  .doc .party-complainant { display: flex; align-items: baseline; margin-bottom: 2px; }
  .doc .party-complainant .dots-fill { flex: 1; border-bottom: 1px dotted #000; margin: 0 8px; min-width: 80px; }
  .doc .party-complainant .role-label { white-space: nowrap; }
  .doc .party-between { margin: 4px 0; }
  .doc .party-respondent { padding-left: 100px; display: flex; align-items: baseline; margin: 2px 0; }
  .doc .party-respondent .dots-fill { flex: 1; border-bottom: 1px dotted #000; margin: 0 8px; min-width: 60px; }
  .doc .party-respondent .role-label { white-space: nowrap; }
  /* Field with dotted fill */
  .doc .field-row { margin: 4px 0; display: flex; align-items: baseline; }
  .doc .field-row .field-label { white-space: nowrap; font-weight: bold; }
  .doc .field-row .field-value { flex: 1; border-bottom: 1px dotted #000; min-height: 1.2em; padding: 0 4px; margin-left: 4px; }
  .doc .field-inline { display: inline; }
  .doc .dots-line { border-bottom: 1px dotted #000; display: block; margin: 6px 0; min-height: 1.4em; }
  .doc .body-text { text-indent: 80px; text-align: justify; margin: 4px 0; }
  .doc .no-indent { text-indent: 0; }
  .doc .sig { margin-top: 30px; }
  .doc .sig-right { text-align: right; margin-right: 40px; }
  .doc .sig-line { margin-top: 20px; }
  /* Letterhead */
  .doc .lh { margin-bottom: 12px; }
  .doc .lh-row { display: flex; align-items: flex-start; }
  .doc .lh-left { width: 42%; }
  .doc .lh-right { width: 58%; text-align: right; }
  .doc .lh-addr { text-align: right; font-size: 15pt; }
  .doc .meta-row { margin: 2px 0; }
  .doc .meta-label { font-weight: bold; }
  .doc .closing { text-align: center; margin-top: 24px; }
  .doc .footer { margin-top: 60px; font-size: 14pt; }
  .doc .section-title { font-weight: bold; text-decoration: underline; margin: 12px 0 4px; }
  .doc .committee-list { margin: 8px 0; }
  .doc .committee-item { margin: 12px 0; }
  .doc .warn-title { text-align: center; font-weight: bold; text-decoration: underline; margin-top: 30px; }
  .doc .warn-text { text-indent: 40px; text-align: justify; margin: 4px 0; }
  /* Garuda placeholder */
  .doc .garuda { text-align: center; margin: 0 0 4px; font-size: 40pt; color: #8B6914; }
</style>`;

/** Garuda emblem placeholder */
const garuda = `<div class="garuda">&#3585;&#3619;&#3640;&#3601;</div>`;
// Use a simple Thai-style ornament since we can't embed images
const garudaSymbol = `<div style="text-align:center; font-size:36pt; color:#8B6914; margin-bottom:4px;">&#x0E4F;</div>`;

/** Standard case number header (เรื่องดำ/เรื่องแดง) for internal docs */
function caseNoHeader(showRedNo = true) {
  return `
  ${garudaSymbol}
  <div class="rt" style="font-size:15pt;">เรื่องดำ ที่ รท.{{blackNo}}/๒๕..</div>
  ${showRedNo ? '<div class="rt" style="font-size:15pt;">เรื่องแดง ที่ รท.{{redNo}}/ปี พ.ศ</div>' : ''}`;
}

/** Organization name centered (bold + underlined) */
const orgName = `<div class="org">คณะกรรมการพิทักษ์ระบบคุณธรรมข้าราชการตำรวจ</div>`;

/** Date line */
const dateLine = `<div class="date-line">วันที่..............เดือน.......................พุทธศักราช ๒๕..</div>`;

/** Standard party section — matching real document layout with dotted fills */
const partySection = `
<div class="party-block">
  <div class="party-complainant">
    <span class="dots-fill" style="text-align:center;">{{complainant}}</span>
    <span class="role-label">&nbsp;&nbsp;&nbsp;&nbsp;ผู้ร้องทุกข์</span>
  </div>
  <div class="party-between" style="margin:4px 0;">ระหว่าง</div>
  <div class="party-respondent">
    <span class="dots-fill" style="text-align:center;">{{respondent1}}</span>
    <span>&nbsp;ที่ ๑</span>
  </div>
  <div class="party-respondent">
    <span class="dots-fill" style="text-align:center;">{{respondent2}}</span>
    <span>&nbsp;ที่ ๒</span>
    <span class="role-label">&nbsp;&nbsp;&nbsp;&nbsp;คู่กรณีในการร้องทุกข์</span>
  </div>
</div>`;

/** Letterhead for official correspondence */
const officialLetterhead = `
${garudaSymbol}
<div class="lh">
  <div class="lh-row">
    <div class="lh-left">ที่ ตช ๐๐๘๓(รท)/{{docNo}}</div>
    <div class="lh-right">คณะกรรมการพิทักษ์ระบบคุณธรรมข้าราชการตำรวจ</div>
  </div>
  <div class="lh-addr">อาคาร ๑ ชั้น ๑๙ สำนักงานตำรวจแห่งชาติ</div>
  <div class="lh-addr">แขวง/เขตปทุมวัน กรุงเทพมหานคร ๑๐๓๓๐</div>
  <div class="lh-addr">{{date}}</div>
</div>`;

/** Letter meta fields (using // separator like real docs) */
function letterMetaBlock(opts: { subject: string; attachment?: string }) {
  return `
<div class="meta-row"><span class="meta-label">เรื่อง</span>&nbsp;&nbsp;${opts.subject}</div>
<div class="meta-row"><span class="meta-label">เรียน</span>&nbsp;&nbsp;{{recipientName}}</div>
${opts.attachment ? `<div class="meta-row"><span class="meta-label">สิ่งที่ส่งมาด้วย</span>&nbsp;&nbsp;${opts.attachment}</div>` : ''}
<div style="height:8px;"></div>`;
}

/** Letter closing + ผบก. signature — matching real docs */
const letterClosing = `
<div class="closing">
  <p>ขอแสดงความนับถือ</p>
  <div class="sig-line" style="margin-top:24px;">
    <div>{{senderRank}}</div>
    <div style="margin-top:16px;">({{senderName}})</div>
    <div>ผู้บังคับการ กองร้องทุกข์</div>
  </div>
</div>
<div class="footer" style="margin-top:80px;">
  <div>กองร้องทุกข์</div>
  <div>โทร. ๐ ๒๒๐๕ ๓๘๗๐</div>
  <div>โทรสาร ๐ ๒๒๕๒ ๖๔๔๔</div>
</div>`;

/** Signature block for กรรมการเจ้าของสำนวน */
function committeeOwnerSig(nameField: string) {
  return `
<div style="margin-top:30px; text-align:right; margin-right:20px;">
  <div style="display:inline-block; text-align:center;">
    <div style="border-bottom:1px dotted #000; min-width:200px; padding:0 8px;">{{${nameField}}}</div>
    <div style="margin-top:4px;">กรรมการเจ้าของสำนวน</div>
    <div>กรรมการ ก.พ.ค.ตร.</div>
  </div>
</div>`;
}

/** Chairman approval block */
function chairmanSig() {
  return `
<div style="margin-top:24px;">
  <div>- ให้ ก.พ.ค.ตร. พิจารณาเรื่องนี้</div>
  <div>&nbsp;&nbsp;&nbsp;ในการประชุมครั้งที่ {{meetingNo}}/{{meetingYear}}</div>
  <div style="margin-top:20px;">
    <div style="border-bottom:1px dotted #000; display:inline-block; min-width:200px; padding:0 8px;">{{chairmanName}}</div>
  </div>
  <div style="margin-top:4px;">ประธานกรรมการ ก.พ.ค.ตร.</div>
</div>`;
}

/** All 7 commissioners signature block — matching real docs layout */
const fullCommitteeSigs = `
<div class="committee-list" style="margin-top:24px;">
  <div class="committee-item">
    <div style="border-bottom:1px dotted #000; display:inline-block; min-width:250px; padding:0 8px;">{{chairman}}</div>
    <div>ประธานกรรมการ ก.พ.ค.ตร.</div>
  </div>
  <div class="committee-item">
    <div style="border-bottom:1px dotted #000; display:inline-block; min-width:250px; padding:0 8px;">{{committee2}}</div>
    <div>กรรมการ ก.พ.ค.ตร.</div>
  </div>
  <div class="committee-item">
    <div style="border-bottom:1px dotted #000; display:inline-block; min-width:250px; padding:0 8px;">{{committee3}}</div>
    <div>กรรมการ ก.พ.ค.ตร.</div>
  </div>
  <div class="committee-item">
    <div style="border-bottom:1px dotted #000; display:inline-block; min-width:250px; padding:0 8px;">{{committee4}}</div>
    <div>กรรมการ ก.พ.ค.ตร.</div>
  </div>
  <div class="committee-item">
    <div style="border-bottom:1px dotted #000; display:inline-block; min-width:250px; padding:0 8px;">{{committee5}}</div>
    <div>กรรมการ ก.พ.ค.ตร.</div>
  </div>
  <div class="committee-item">
    <div style="border-bottom:1px dotted #000; display:inline-block; min-width:250px; padding:0 8px;">{{committee6}}</div>
    <div>กรรมการ ก.พ.ค.ตร.</div>
  </div>
  <div class="committee-item">
    <div style="border-bottom:1px dotted #000; display:inline-block; min-width:250px; padding:0 8px;">{{committee7}}</div>
    <div>เลขานุการและกรรมการ ก.พ.ค.ตร.</div>
  </div>
</div>`;

const committeeNameFields = [
  { key: 'chairman', label: 'ประธาน ก.พ.ค.ตร.', type: 'text' as const, required: true },
  { key: 'committee2', label: 'กรรมการ ก.พ.ค.ตร. คนที่ ๒', type: 'text' as const, required: false },
  { key: 'committee3', label: 'กรรมการ ก.พ.ค.ตร. คนที่ ๓', type: 'text' as const, required: false },
  { key: 'committee4', label: 'กรรมการ ก.พ.ค.ตร. คนที่ ๔', type: 'text' as const, required: false },
  { key: 'committee5', label: 'กรรมการ ก.พ.ค.ตร. คนที่ ๕', type: 'text' as const, required: false },
  { key: 'committee6', label: 'กรรมการ ก.พ.ค.ตร. คนที่ ๖', type: 'text' as const, required: false },
  { key: 'committee7', label: 'เลขานุการและกรรมการ ก.พ.ค.ตร.', type: 'text' as const, required: false },
];

// ======================================================================
// 20 Complaint Templates + 6 Appeal Templates
// ======================================================================
export const documentTemplates: DocumentTemplate[] = [
  // ──────── COMPLAINT TEMPLATES ────────

  // 1. ปกสำนวนร้องทุกข์
  {
    id: 'c-01',
    name: '1. ปกสำนวนร้องทุกข์',
    shortName: 'ปกสำนวน',
    module: 'complaint',
    category: 'cover',
    fields: [
      ...caseRefFields,
      { key: 'redNo', label: 'เลขแดง (รท.)', type: 'text', required: false },
      { key: 'title', label: 'เรื่อง', type: 'text', required: true },
      { key: 'complaintType', label: 'ร้องทุกข์กรณี', type: 'select', required: true, options: ['แต่งตั้งโยกย้าย', 'เลื่อนตำแหน่งสูงขึ้น', 'จัดเรียงลำดับอาวุโส', 'กฎไม่เป็นธรรม/ขัดหรือแย้ง', 'อื่น ๆ'] },
      ...partyFields,
      { key: 'orderDate', label: 'วันที่มีคำสั่ง', type: 'date', required: false },
      { key: 'owner', label: 'กรรมการเจ้าของสำนวน', type: 'text', required: false },
      { key: 'legalOfficer', label: 'นิติกรที่ได้รับมอบหมาย', type: 'text', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  <div class="ct" style="margin-bottom:4px;">&#9675; ปกสำนวนร้องทุกข์</div>
  ${garudaSymbol}
  <div class="rt" style="font-size:15pt;">เรื่องดำที่ รท.{{blackNo}}/๒๕๖๙</div>
  <div class="rt" style="font-size:15pt;">เรื่องแดงที่ รท.{{redNo}}/ปี พ.ศ</div>
  ${orgName}
  ${partySection}
  <div class="section-title">คู่กรณีในการร้องทุกข์</div>
  <div class="field-row"><span class="field-label">เรื่อง</span><span class="field-value">{{title}}</span></div>
  <div class="field-row"><span class="field-label">ร้องทุกข์กรณี</span><span class="field-value">{{complaintType}}</span></div>
  <div class="field-row"><span class="field-label">คู่กรณีในการร้องทุกข์</span><span class="field-value">{{respondent1}}</span></div>
  <div class="field-row"><span class="field-label">มีคำสั่งวันที่</span><span class="field-value">{{orderDate}}</span></div>
  <div class="field-row"><span class="field-label">กรรมการเจ้าของสำนวน</span><span class="field-value">{{owner}}</span></div>
  <div class="field-row"><span class="field-label">นิติกรที่ได้รับมอบหมาย</span><span class="field-value">{{legalOfficer}}</span></div>
  <div class="ct section-title" style="margin-top:24px;">บันทึกการดำเนินการ</div>
  <div class="dots-line">&nbsp;</div>
  <div class="dots-line">&nbsp;</div>
  <div class="dots-line">&nbsp;</div>
  <div class="dots-line">&nbsp;</div>
  <div class="dots-line">&nbsp;</div>
  <div class="dots-line">&nbsp;</div>
  <div class="dots-line">&nbsp;</div>
  <div class="dots-line">&nbsp;</div>
  <div style="margin-top:24px; font-size:14pt;">
    <b>ข้อแนะนำ</b>&nbsp;&nbsp;คู่กรณีในการร้องทุกข์ จะเป็นผู้กำหนดหลักเกณฑ์หรือผู้ออกคำสั่ง และหากมีคำบังคับจะบังคับกับคู่กรณีในการร้องทุกข์
  </div>
</div>`,
  },

  // 2. หน้าสำนวนร้องทุกข์
  {
    id: 'c-02',
    name: '2. หน้าสำนวนร้องทุกข์',
    shortName: 'หน้าสำนวน',
    module: 'complaint',
    category: 'cover',
    fields: [
      ...caseRefFields,
      { key: 'redNo', label: 'เลขแดง (รท.)', type: 'text', required: false },
      { key: 'title', label: 'เรื่อง', type: 'text', required: true },
      { key: 'complaintType', label: 'ร้องทุกข์กรณี', type: 'select', required: true, options: ['แต่งตั้งโยกย้าย', 'เลื่อนตำแหน่งสูงขึ้น', 'จัดเรียงลำดับอาวุโส', 'กฎไม่เป็นธรรม/ขัดหรือแย้ง', 'อื่น ๆ'] },
      ...partyFields,
      { key: 'filedDate', label: 'วันยื่นคำร้องทุกข์', type: 'date', required: true },
      { key: 'receivedDate', label: 'วันรับคำร้องทุกข์', type: 'date', required: true },
      { key: 'deadline30', label: 'ครบกำหนด ๓๐ วัน', type: 'date', required: false },
      { key: 'deadline120', label: 'ครบกำหนด ๑๒๐ วัน', type: 'date', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${caseNoHeader()}
  ${orgName}
  ${partySection}
  <div class="field-row"><span class="field-label">เรื่อง</span><span class="field-value">{{title}}</span></div>
  <div class="field-row"><span class="field-label">ร้องทุกข์กรณี</span><span class="field-value">{{complaintType}}</span></div>
  <div class="field-row"><span class="field-label">คู่กรณีในการร้องทุกข์</span><span class="field-value">{{respondent1}}</span></div>
  <div style="margin:6px 0;">ยื่นคำร้องทุกข์ลงวันที่ <span style="border-bottom:1px dotted #000; padding:0 8px;">{{filedDate}}</span> &nbsp;&nbsp; ได้รับคำร้องทุกข์วันที่ <span style="border-bottom:1px dotted #000; padding:0 8px;">{{receivedDate}}</span></div>
  <div class="ct section-title" style="margin-top:16px;">ขั้นตอนการดำเนินการ</div>
  <div class="ct" style="font-weight:bold;">กรอบระยะเวลาดำเนินการ</div>
  <div class="ct">-ครบกำหนด ๓๐ วัน เมื่อ <span style="border-bottom:1px dotted #000; padding:0 20px;">{{deadline30}}</span></div>
  <div class="ct">-ครบกำหนด ๑๒๐ วัน เมื่อ <span style="border-bottom:1px dotted #000; padding:0 20px;">{{deadline120}}</span></div>
  <table style="width:100%; border-collapse:collapse; margin-top:12px; font-size:14pt;" border="1">
    <tr style="background:#f5f5f5;">
      <th style="padding:6px; width:15%;">วัน/เดือน/ปี</th>
      <th style="padding:6px; width:15%;">ผู้ปฏิบัติ</th>
      <th style="padding:6px; width:35%;">การดำเนินการ</th>
      <th style="padding:6px; width:15%;">ดำเนินการแล้วเสร็จ</th>
      <th style="padding:6px; width:20%;">หมายเหตุ</th>
    </tr>
    <tr><td style="padding:6px; height:30px;">&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
    <tr><td style="padding:6px; height:30px;">&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
    <tr><td style="padding:6px; height:30px;">&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
    <tr><td style="padding:6px; height:30px;">&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
    <tr><td style="padding:6px; height:30px;">&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
    <tr><td style="padding:6px; height:30px;">&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
    <tr><td style="padding:6px; height:30px;">&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
    <tr><td style="padding:6px; height:30px;">&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
    <tr><td style="padding:6px; height:30px;">&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
    <tr><td style="padding:6px; height:30px;">&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>
  </table>
</div>`,
  },

  // 3. บันทึกเจ้าหน้าที่
  {
    id: 'c-03',
    name: '3. บันทึกเจ้าหน้าที่',
    shortName: 'บันทึก จนท.',
    module: 'complaint',
    category: 'record',
    fields: [
      ...caseRefFields,
      ...partyFields,
      { key: 'date', label: 'วันที่', type: 'date', required: true },
      { key: 'officerName', label: 'ชื่อเจ้าหน้าที่', type: 'text', required: true },
      { key: 'position', label: 'ตำแหน่ง', type: 'text', required: false },
      { key: 'content', label: 'เนื้อหาบันทึก', type: 'textarea', required: true },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${caseNoHeader(false)}
  ${orgName}
  ${dateLine}
  ${partySection}
  <div class="body-text">ข้าพเจ้า {{officerName}} ตำแหน่ง {{position}} ขอเสนอบันทึกต่อกรรมการ ก.พ.ค.ตร. ดังต่อไปนี้</div>
  <div class="body-text">{{content}}</div>
</div>`,
  },

  // 4. บันทึกเจ้าหน้าที่ (การครบกำหนด)
  {
    id: 'c-04',
    name: '4. บันทึกเจ้าหน้าที่ (การครบกำหนด)',
    shortName: 'บันทึก ครบกำหนด',
    module: 'complaint',
    category: 'record',
    fields: [
      ...caseRefFields,
      ...partyFields,
      { key: 'date', label: 'วันที่', type: 'date', required: true },
      { key: 'officerName', label: 'ชื่อเจ้าหน้าที่', type: 'text', required: true },
      { key: 'position', label: 'ตำแหน่ง', type: 'text', required: false },
      { key: 'orderedAction', label: 'คำสั่งให้ดำเนินการ', type: 'textarea', required: true },
      { key: 'dueDate', label: 'วันครบกำหนด', type: 'date', required: true },
      { key: 'status', label: 'ผลการดำเนินการ', type: 'textarea', required: true },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${caseNoHeader(false)}
  ${orgName}
  ${dateLine}
  ${partySection}
  <div class="body-text">ข้าพเจ้า {{officerName}} ตำแหน่ง {{position}} ขอเสนอบันทึกต่อกรรมการ ก.พ.ค.ตร. ดังต่อไปนี้</div>
  <div class="body-text">ตามที่กรรมการ ก.พ.ค.ตร. มีคำสั่งให้ {{orderedAction}} ซึ่งครบกำหนดวันที่ {{dueDate}}</div>
  <div class="body-text">บัดนี้ ได้ล่วงพ้นกำหนดระยะเวลาดังกล่าวแล้ว ปรากฏว่า {{status}}</div>
  <div class="body-text">จึงเรียนมาเพื่อโปรดทราบ</div>
  <div class="sig sig-right">
    <div class="sig-line">
      <div>(ลงชื่อ)</div>
      <div>({{officerName}})</div>
    </div>
  </div>
</div>`,
  },

  // 5. บันทึกเจ้าหน้าที่ (การส่งหนังสือ)
  {
    id: 'c-05',
    name: '5. บันทึกเจ้าหน้าที่ (การส่งหนังสือ)',
    shortName: 'บันทึก ส่งหนังสือ',
    module: 'complaint',
    category: 'record',
    fields: [
      ...caseRefFields,
      ...partyFields,
      { key: 'date', label: 'วันที่', type: 'date', required: true },
      { key: 'officerName', label: 'ชื่อเจ้าหน้าที่', type: 'text', required: true },
      { key: 'position', label: 'ตำแหน่ง', type: 'text', required: false },
      { key: 'deliveryDate', label: 'วันที่นำส่ง', type: 'date', required: true },
      { key: 'documentDesc', label: 'หนังสือ/เอกสารที่นำส่ง', type: 'textarea', required: true },
      { key: 'recipientName', label: 'ผู้รับ', type: 'text', required: true },
      { key: 'deliveryResult', label: 'ผลการส่ง', type: 'select', required: true, options: ['ผู้รับ รับไว้ด้วยตนเอง', 'บุคคลอื่นรับไว้แทน', 'วางหนังสือไว้ในที่เห็นได้ง่าย (ไม่ยอมรับ)', 'ปิดหนังสือไว้ในที่เห็นได้ง่าย (ไม่พบผู้รับ)', 'ส่งไม่ได้'] },
      { key: 'details', label: 'รายละเอียดเพิ่มเติม', type: 'textarea', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${caseNoHeader(false)}
  ${orgName}
  ${dateLine}
  ${partySection}
  <div class="body-text">ข้าพเจ้า {{officerName}} ตำแหน่ง {{position}} ขอเสนอบันทึกต่อกรรมการ ก.พ.ค.ตร. ดังต่อไปนี้</div>
  <div class="body-text">เมื่อวันที่ {{deliveryDate}} ข้าพเจ้าได้นำ {{documentDesc}} ของกรรมการ ก.พ.ค.ตร. ไปส่งให้แก่ {{recipientName}} ซึ่งมีภูมิลำเนาหรือที่อยู่ตามที่ระบุในหนังสือหรือเอกสารแล้ว ปรากฏว่า</div>
  <div class="body-text no-indent" style="padding-left:100px;">ส่งได้โดย {{deliveryResult}}</div>
  <div class="body-text">{{details}}</div>
  <div class="body-text">จึงเรียนมาเพื่อโปรดทราบ</div>
  <div class="sig sig-right">
    <div class="sig-line">
      <div>(ลงชื่อ)</div>
      <div>({{officerName}})</div>
    </div>
  </div>
</div>`,
  },

  // 6. บันทึกการส่งหนังสือหรือเอกสาร
  {
    id: 'c-06',
    name: '6. บันทึกการส่งหนังสือหรือเอกสาร',
    shortName: 'บันทึกส่งเอกสาร',
    module: 'complaint',
    category: 'record',
    fields: [
      ...caseRefFields,
      ...partyFields,
      { key: 'date', label: 'วันที่', type: 'date', required: true },
      { key: 'senderOfficer', label: 'ชื่อผู้ส่ง', type: 'text', required: true },
      { key: 'senderPosition', label: 'ตำแหน่งผู้ส่ง', type: 'text', required: false },
      { key: 'documentDesc', label: 'หนังสือ/เอกสารที่นำส่ง', type: 'textarea', required: true },
      { key: 'recipientName', label: 'ผู้รับ', type: 'text', required: true },
      { key: 'deliveryResult', label: 'ผลการส่ง', type: 'textarea', required: true },
      { key: 'witnessName', label: 'พยาน', type: 'text', required: false },
      { key: 'witnessPosition', label: 'ตำแหน่งพยาน', type: 'text', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${caseNoHeader(false)}
  ${orgName}
  ${dateLine}
  ${partySection}
  <div class="body-text">วันนี้ เวลา............นาฬิกา ข้าพเจ้า {{senderOfficer}} ตำแหน่ง {{senderPosition}} ได้นำ {{documentDesc}} ไปส่งให้แก่ {{recipientName}} ตามภูมิลำเนา/ที่อยู่ที่ระบุในหนังสือหรือเอกสารแล้ว ปรากฏว่า {{deliveryResult}}</div>
  <div class="sig sig-right">
    <div class="sig-line">
      <div>(ลงชื่อ)</div>
      <div>({{senderOfficer}})</div>
      <div>ผู้ส่ง</div>
    </div>
  </div>
  <div class="sig sig-right">
    <div class="sig-line">
      <div>(ลงชื่อ)</div>
      <div>({{witnessName}})</div>
      <div>พยาน</div>
    </div>
  </div>
</div>`,
  },

  // 7. รายงานกระบวนพิจารณา (รับคำร้องทุกข์)
  {
    id: 'c-07',
    name: '7. รายงานกระบวนพิจารณา (รับคำร้องทุกข์)',
    shortName: 'รายงาน รับเรื่อง',
    module: 'complaint',
    category: 'report',
    fields: [
      ...caseRefFields,
      ...partyFields,
      { key: 'date', label: 'วันที่', type: 'date', required: true },
      { key: 'summary', label: 'สรุปคำร้องทุกข์', type: 'textarea', required: true },
      { key: 'request', label: 'คำขอของผู้ร้องทุกข์', type: 'textarea', required: true },
      { key: 'consideration', label: 'ข้อพิจารณา', type: 'textarea', required: true },
      { key: 'evidenceDocs', label: 'เอกสารหลักฐานที่ให้ส่ง', type: 'textarea', required: false },
      { key: 'daysToRespond', label: 'กำหนดให้ส่งภายใน (วัน)', type: 'text', required: false },
      { key: 'committeeName', label: 'กรรมการเจ้าของสำนวน', type: 'text', required: true },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${caseNoHeader(false)}
  ${orgName}
  ${dateLine}
  ${partySection}
  <div class="body-text">วันนี้ กรรมการเจ้าของสำนวนได้พิจารณาคำร้องทุกข์ของผู้ร้องทุกข์แล้วเห็นว่า ผู้ร้องทุกข์ร้องทุกข์สรุปได้ความว่า {{summary}}</div>
  <div class="body-text">ขอให้ {{request}}</div>
  <div class="body-text">{{consideration}}</div>
  <div class="body-text">จึงมีคำสั่งให้รับคำร้องทุกข์ไว้พิจารณาและให้ส่งสำเนาคำร้องทุกข์และสำเนาพยานหลักฐานให้คู่กรณีในร้องทุกข์ทำคำแก้คำร้องทุกข์พร้อมสำเนาพยานหลักฐานที่เกี่ยวข้องยื่นต่อ ก.พ.ค.ตร. ภายใน {{daysToRespond}} วัน นับแต่วันที่ได้รับคำสั่ง โดยให้ส่งเอกสารหลักฐานดังต่อไปนี้มาพร้อมคำแก้คำร้องทุกข์ด้วย</div>
  <div class="body-text no-indent">{{evidenceDocs}}</div>
  <div>ให้แจ้งคำสั่งนี้ให้คู่กรณีในร้องทุกข์ทราบ</div>
  ${committeeOwnerSig('committeeName')}
</div>`,
  },

  // 8. รายงานกระบวนพิจารณา (ไม่รับ+คำวินิจฉัย)
  {
    id: 'c-08',
    name: '8. รายงานกระบวนพิจารณา (ไม่รับ+คำวินิจฉัย)',
    shortName: 'รายงาน ไม่รับ',
    module: 'complaint',
    category: 'report',
    fields: [
      ...caseRefFields,
      { key: 'redNo', label: 'เลขแดง (รท.)', type: 'text', required: false },
      ...partyFields,
      { key: 'date', label: 'วันที่', type: 'date', required: true },
      { key: 'summary', label: 'สรุปคำร้องทุกข์', type: 'textarea', required: true },
      { key: 'request', label: 'คำขอ', type: 'textarea', required: true },
      { key: 'reason', label: 'เหตุผลที่ไม่รับ', type: 'textarea', required: true },
      { key: 'committeeName', label: 'กรรมการเจ้าของสำนวน', type: 'text', required: true },
      { key: 'decisionText', label: 'คำวินิจฉัย (ส่วนที่ ๒)', type: 'textarea', required: true },
      ...committeeNameFields,
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  <!-- ส่วนที่ ๑: รายงานกระบวนพิจารณา -->
  ${caseNoHeader()}
  ${orgName}
  ${dateLine}
  ${partySection}
  <div class="body-text">วันนี้ กรรมการเจ้าของสำนวนได้พิจารณาคำร้องทุกข์ของผู้ร้องทุกข์แล้วเห็นว่า ผู้ร้องทุกข์ร้องทุกข์สรุปความได้ว่า {{summary}}</div>
  <div class="body-text">ขอให้ {{request}}</div>
  <div class="body-text">{{reason}}</div>
  <div class="body-text">จึงเสนอ ก.พ.ค.ตร. เพื่อมีคำวินิจฉัยไม่รับเรื่องร้องทุกข์นี้ไว้พิจารณา</div>
  ${committeeOwnerSig('committeeName')}

  <!-- ส่วนที่ ๒: คำวินิจฉัย -->
  <div style="page-break-before: always;"></div>
  ${caseNoHeader()}
  ${orgName}
  ${dateLine}
  ${partySection}
  <div class="body-text">{{decisionText}}</div>
  <div class="body-text">จึงวินิจฉัยไม่รับคำร้องทุกข์นี้ไว้พิจารณา และให้จำหน่ายออกจากสารบบ</div>
  ${fullCommitteeSigs}
</div>`,
  },

  // 9. บันทึกสรุปสำนวนของกรรมการเจ้าของสำนวน
  {
    id: 'c-09',
    name: '9. บันทึกสรุปสำนวนของกรรมการเจ้าของสำนวน',
    shortName: 'สรุปสำนวน กก.',
    module: 'complaint',
    category: 'report',
    fields: [
      ...caseRefFields,
      ...partyFields,
      { key: 'committeeName', label: 'กรรมการเจ้าของสำนวน', type: 'text', required: true },
      { key: 'complainantPosition', label: 'ตำแหน่งผู้ร้องทุกข์', type: 'text', required: false },
      { key: 'complaintSummary', label: 'สรุปคำร้องทุกข์', type: 'textarea', required: true },
      { key: 'defenseSummary', label: 'สรุปคำแก้คำร้องทุกข์', type: 'textarea', required: true },
      { key: 'factFinding', label: 'การแสวงหาข้อเท็จจริง', type: 'textarea', required: true },
      { key: 'endDate', label: 'วันสิ้นสุดการแสวงหาข้อเท็จจริง', type: 'date', required: false },
      { key: 'legalBasis', label: 'บทกฎหมายที่เกี่ยวข้อง', type: 'textarea', required: true },
      { key: 'authorityIssue', label: 'ประเด็นอำนาจ ก.พ.ค.ตร.', type: 'textarea', required: true },
      { key: 'conditionIssue', label: 'ประเด็นเงื่อนไขการร้องทุกข์', type: 'textarea', required: true },
      { key: 'substantiveIssue', label: 'ประเด็นเนื้อหาร้องทุกข์', type: 'textarea', required: true },
      { key: 'opinion', label: 'ความเห็นกรรมการ', type: 'textarea', required: true },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  <div style="margin-bottom:8px;">
    <div>บันทึกสรุปสำนวนของ</div>
    <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;กรรมการเจ้าของสำนวน &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; เรื่องดำที่ รท. {{blackNo}}</div>
  </div>
  ${orgName}
  <div style="margin:8px 0;">
    <div>ผู้ร้องทุกข์ {{complainant}}</div>
    <div>คู่กรณีในการร้องทุกข์ {{respondent1}}</div>
  </div>
  <div class="body-text">กรรมการเจ้าของสำนวน {{committeeName}} ได้แสวงหาข้อเท็จจริงในเรื่องร้องทุกข์นี้เพียงพอต่อการพิจารณาวินิจฉัยแล้ว จึงจัดทำบันทึกสรุปสำนวนของกรรมการเจ้าของสำนวนเสนอต่อ ก.พ.ค.ตร. เพื่อพิจารณา ดังนี้</div>
  <div class="body-text">ผู้ร้องทุกข์ ดำรงตำแหน่ง {{complainantPosition}} ร้องทุกข์ต่อ ก.พ.ค.ตร. สรุปความได้ว่า {{complaintSummary}}</div>
  <div class="body-text">คู่กรณีในการร้องทุกข์ จัดทำคำแก้คำร้องทุกข์ สรุปความได้ว่า {{defenseSummary}}</div>
  <div class="body-text">{{factFinding}}</div>
  <div class="body-text">กรรมการเจ้าของสำนวนได้กำหนดให้วันที่ {{endDate}} เป็นวันสิ้นสุดการแสวงหาข้อเท็จจริง</div>
  <div class="section-title">กรรมการเจ้าของสำนวนได้พิจารณาบทกฎหมายที่เกี่ยวข้อง ดังนี้</div>
  <div class="body-text no-indent">{{legalBasis}}</div>
  <div class="section-title">ประเด็นเกี่ยวกับอำนาจของ ก.พ.ค.ตร.</div>
  <div class="body-text">{{authorityIssue}}</div>
  <div class="section-title">ประเด็นเกี่ยวกับเงื่อนไขการร้องทุกข์</div>
  <div class="body-text">{{conditionIssue}}</div>
  <div class="section-title">ประเด็นที่เป็นเนื้อหาของเรื่องร้องทุกข์</div>
  <div class="body-text">{{substantiveIssue}}</div>
  <div class="body-text">{{opinion}}</div>
  <div class="body-text">จึงเสนอบันทึกสรุปสำนวนของกรรมการเจ้าของสำนวนต่อ ก.พ.ค.ตร. เพื่อโปรดพิจารณา</div>
  ${committeeOwnerSig('committeeName')}
</div>`,
  },

  // 10. บันทึกเสนอเรื่องเข้าประชุม (เร่งด่วน)
  {
    id: 'c-10',
    name: '10. บันทึกเสนอเรื่องเข้าประชุม (เร่งด่วน)',
    shortName: 'เสนอประชุม เร่งด่วน',
    module: 'complaint',
    category: 'report',
    fields: [
      ...caseRefFields,
      ...partyFields,
      { key: 'date', label: 'วันที่', type: 'date', required: true },
      { key: 'endDate', label: 'วันสิ้นสุดแสวงหาข้อเท็จจริง', type: 'date', required: true },
      { key: 'content', label: 'เนื้อหา', type: 'textarea', required: true },
      { key: 'committeeName', label: 'กรรมการเจ้าของสำนวน', type: 'text', required: true },
      { key: 'meetingNo', label: 'ครั้งที่ประชุม', type: 'text', required: false },
      { key: 'meetingYear', label: 'ปี (พ.ศ.)', type: 'text', required: false },
      { key: 'chairmanName', label: 'ประธาน ก.พ.ค.ตร.', type: 'text', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${caseNoHeader(false)}
  ${orgName}
  ${dateLine}
  ${partySection}
  <div class="body-text">ตามที่ได้รับมอบหมายให้เป็นกรรมการเจ้าของสำนวนคำร้องทุกข์ เรื่องดำที่ รท. {{blackNo}} บัดนี้ ได้พิจารณาข้อเท็จจริงจากคำร้องทุกข์ และคำแก้คำร้องทุกข์ เห็นว่ามีข้อเท็จจริงเพียงพอต่อการพิจารณาวินิจฉัยแล้ว ซึ่งกรรมการเจ้าของสำนวนจะต้องแจ้งกำหนดวันสิ้นสุดแสวงหาข้อเท็จจริงให้คู่กรณีทราบล่วงหน้าไม่น้อยกว่าเจ็ดวัน ตาม กฎ ก.พ.ค.ตร.ว่าด้วยการร้องทุกข์และการพิจารณาวินิจฉัยเรื่องร้องทุกข์ พ.ศ.๒๕๖๗ ข้อ ๖๕ จึงกำหนดให้วันที่ {{endDate}} เป็นวันสิ้นสุดแสวงหาข้อเท็จจริง และเสนอให้ ก.พ.ค.ตร. กำหนดวันนัดประชุมพิจารณาวินิจฉัย เพื่อแจ้งให้คู่กรณีทั้งสองฝ่ายทราบไปพร้อมกัน จึงเสนอมาเพื่อกำหนดวันประชุมต่อไป</div>
  <div class="body-text">{{content}}</div>
  ${committeeOwnerSig('committeeName')}
  ${chairmanSig()}
</div>`,
  },

  // 11. บันทึกเสนอเรื่องเข้าประชุม (ทั่วไป)
  {
    id: 'c-11',
    name: '11. บันทึกเสนอเรื่องเข้าประชุม (ทั่วไป)',
    shortName: 'เสนอประชุม ทั่วไป',
    module: 'complaint',
    category: 'report',
    fields: [
      ...caseRefFields,
      ...partyFields,
      { key: 'date', label: 'วันที่', type: 'date', required: true },
      { key: 'committeeName', label: 'กรรมการเจ้าของสำนวน', type: 'text', required: true },
      { key: 'chairmanName', label: 'ประธาน ก.พ.ค.ตร.', type: 'text', required: false },
      { key: 'legalOfficer', label: 'นิติกรผู้รับผิดชอบสำนวน', type: 'text', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${caseNoHeader(false)}
  ${orgName}
  <div class="date-line">วันที่ {{date}}</div>
  ${partySection}
  <div class="body-text">ตามที่ได้รับมอบหมายให้เป็นกรรมการเจ้าของสำนวนคำร้องทุกข์ เรื่องดำที่ รท. {{blackNo}} นั้น</div>
  <div class="body-text">บัดนี้ ได้ดำเนินการเสร็จสิ้นแล้ว จึงขอให้พิจารณาอนุมัติให้นำเรื่องเข้าที่ประชุม ก.พ.ค.ตร. ต่อไป</div>
  ${committeeOwnerSig('committeeName')}
  <div class="sig">
    <div>- อนุมัติ</div>
    <div class="sig-line" style="margin-top:16px;">
      <div>({{chairmanName}})</div>
      <div>ประธานกรรมการ ก.พ.ค.ตร.</div>
    </div>
  </div>
  <div class="sig">
    <div class="sig-line" style="margin-top:20px;">
      <div>({{legalOfficer}})</div>
      <div>นิติกรผู้รับผิดชอบสำนวน</div>
    </div>
  </div>
</div>`,
  },

  // 12. คำวินิจฉัย
  {
    id: 'c-12',
    name: '12. คำวินิจฉัย',
    shortName: 'คำวินิจฉัย',
    module: 'complaint',
    category: 'decision',
    fields: [
      ...caseRefFields,
      { key: 'redNo', label: 'เลขแดง (รท.)', type: 'text', required: true },
      ...partyFields,
      { key: 'date', label: 'วันที่', type: 'date', required: true },
      { key: 'complaintType', label: 'เรื่อง ร้องทุกข์กรณี', type: 'select', required: true, options: ['แต่งตั้งโยกย้าย', 'เลื่อนตำแหน่งสูงขึ้น', 'จัดเรียงลำดับอาวุโส', 'กฎไม่เป็นธรรม/ขัดหรือแย้ง', 'อื่น ๆ'] },
      { key: 'complainantPosition', label: 'ตำแหน่งผู้ร้องทุกข์', type: 'text', required: false },
      { key: 'complainantUnit', label: 'สังกัด', type: 'text', required: false },
      { key: 'factSummary', label: 'สรุปข้อเท็จจริง', type: 'textarea', required: true },
      { key: 'defenseSummary', label: 'คำแก้คำร้องทุกข์', type: 'textarea', required: true },
      { key: 'meetingNo', label: 'ครั้งที่ประชุม', type: 'text', required: true },
      { key: 'meetingYear', label: 'ปี พ.ศ.', type: 'text', required: false },
      { key: 'conditionIssue', label: 'ประเด็นเงื่อนไข', type: 'textarea', required: true },
      { key: 'substantiveIssue', label: 'ประเด็นเนื้อหา', type: 'textarea', required: true },
      { key: 'conclusion', label: 'คำวินิจฉัย (ยกคำร้องทุกข์/เยียวยา)', type: 'textarea', required: true },
      ...committeeNameFields,
      { key: 'dissentName', label: 'ผู้ทำความเห็นแย้ง (ถ้ามี)', type: 'text', required: false },
      { key: 'dissentContent', label: 'ความเห็นแย้ง', type: 'textarea', required: false },
      { key: 'caseOwner', label: 'กรรมการเจ้าของสำนวน', type: 'text', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${caseNoHeader()}
  ${orgName}
  ${dateLine}
  ${partySection}
  <div class="jt">เรื่อง ร้องทุกข์กรณี {{complaintType}}</div>
  <div class="body-text">ผู้ร้องทุกข์ดำรงตำแหน่ง {{complainantPosition}} สังกัด {{complainantUnit}} ร้องทุกข์ สรุปความได้ว่า {{factSummary}}</div>
  <div class="body-text">คู่กรณีในการร้องทุกข์แก้คำร้องทุกข์ ดังนี้ {{defenseSummary}}</div>
  <div class="body-text">คณะกรรมการพิทักษ์ระบบคุณธรรมข้าราชการตำรวจ (ก.พ.ค.ตร.) ได้พิจารณาวินิจฉัยเรื่องร้องทุกข์นี้ ในการประชุมครั้งที่ {{meetingNo}}/{{meetingYear}}</div>
  <div class="section-title">ประเด็นที่จะต้องวินิจฉัยเกี่ยวกับเงื่อนไขในการร้องทุกข์</div>
  <div class="body-text">{{conditionIssue}}</div>
  <div class="section-title">ประเด็นที่จะต้องวินิจฉัยเกี่ยวกับเนื้อหาของเรื่องร้องทุกข์</div>
  <div class="body-text">{{substantiveIssue}}</div>
  <div class="body-text" style="font-weight:bold;">{{conclusion}}</div>
  <div class="body-text">ทั้งนี้ หากผู้ร้องทุกข์ไม่พอใจในผลการพิจารณาของ ก.พ.ค.ตร. มีสิทธิอุทธรณ์ต่อศาลปกครองสูงสุด โดยวิธีการยื่นฟ้องต่อพนักงานเจ้าหน้าที่ของศาลหรือยื่นฟ้องโดยส่งทางไปรษณีย์ลงทะเบียนภายในเก้าสิบวันนับแต่วันที่ได้รับแจ้งผลการพิจารณาของ ก.พ.ค.ตร.</div>
  ${fullCommitteeSigs}
  <div style="margin-top:30px;">
    <div style="font-weight:bold;">ความเห็นแย้ง &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; เรื่องดำที่ {{blackNo}}</div>
    <div class="body-text">ข้าพเจ้า {{dissentName}} กรรมการ ก.พ.ค.ตร. ไม่เห็นพ้องด้วยกับความเห็นของ ก.พ.ค.ตร. เสียงข้างมาก จึงขอทำความเห็นแย้งไว้ ดังนี้ {{dissentContent}}</div>
  </div>
  ${committeeOwnerSig('caseOwner')}
</div>`,
  },

  // 13. รายงานกระบวนการนัดไต่สวน
  {
    id: 'c-13',
    name: '13. รายงานกระบวนการนัดไต่สวน',
    shortName: 'รายงานนัดไต่สวน',
    module: 'complaint',
    category: 'report',
    fields: [
      ...caseRefFields,
      ...partyFields,
      { key: 'date', label: 'วันที่', type: 'date', required: true },
      { key: 'hearingTime', label: 'เวลาเริ่ม', type: 'text', required: true },
      { key: 'hearingEndTime', label: 'เวลาเสร็จสิ้น', type: 'text', required: false },
      { key: 'hearingSubject', label: 'ผู้ถูกไต่สวน (ผู้ร้อง/คู่กรณี/บุคคลที่เกี่ยวข้อง)', type: 'text', required: true },
      { key: 'summary', label: 'สรุปการไต่สวน', type: 'textarea', required: true },
      { key: 'committeeName', label: 'กรรมการเจ้าของสำนวน', type: 'text', required: true },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${caseNoHeader()}
  ${orgName}
  <div class="date-line">วันที่ {{date}}</div>
  ${partySection}
  <div class="body-text">วันนี้ เวลา {{hearingTime}} นาฬิกา กรรมการเจ้าของสำนวนได้นัดไต่สวน ({{hearingSubject}}) โดยได้บันทึกถ้อยคำไว้ตามแบบบันทึกถ้อยคำพยาน ให้ส่งสำเนาบันทึกถ้อยคำพยานนี้ให้คู่กรณีอีกฝ่ายหนึ่งทราบด้วย หากผู้ให้ถ้อยคำประสงค์จะขอคัดถ้อยคำนี้ อนุญาตให้คัดได้</div>
  <div class="body-text">{{summary}}</div>
  <div class="body-text">เสร็จสิ้นการไต่สวน เวลา {{hearingEndTime}} นาฬิกา</div>
  ${committeeOwnerSig('committeeName')}
</div>`,
  },

  // 14. บันทึกถ้อยคำพยาน (ไต่สวน)
  {
    id: 'c-14',
    name: '14. บันทึกถ้อยคำพยาน (ไต่สวน)',
    shortName: 'ถ้อยคำพยาน',
    module: 'complaint',
    category: 'witness',
    fields: [
      ...caseRefFields,
      { key: 'redNo', label: 'เลขแดง (รท.)', type: 'text', required: false },
      ...partyFields,
      { key: 'date', label: 'วันที่', type: 'date', required: true },
      { key: 'witnessName', label: '๑. ชื่อพยาน', type: 'text', required: true },
      { key: 'witnessDOB', label: '๒. เกิดวันที่', type: 'text', required: false },
      { key: 'witnessAge', label: 'อายุ (ปี)', type: 'text', required: false },
      { key: 'witnessPosition', label: '๓. ตำแหน่งหรืออาชีพ', type: 'text', required: false },
      { key: 'witnessAddress', label: '๔. ที่อยู่', type: 'text', required: false },
      { key: 'witnessRelation', label: '๕. เกี่ยวพันกับคู่กรณี', type: 'text', required: false },
      { key: 'testimony', label: 'ถ้อยคำ', type: 'textarea', required: true },
      { key: 'committeeName', label: 'กรรมการเจ้าของสำนวน', type: 'text', required: false },
      { key: 'recorderName', label: 'นิติกรผู้บันทึก/อ่าน', type: 'text', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${caseNoHeader()}
  ${orgName}
  ${dateLine}
  ${partySection}
  <div class="body-text">ข้าพเจ้าขอรับรองว่า จะให้ถ้อยคำด้วยความสัตย์จริง</div>
  <div style="margin:8px 0; padding-left:60px;">
    <div>๑. ข้าพเจ้าชื่อ {{witnessName}}</div>
    <div>๒. เกิดวันที่ {{witnessDOB}} อายุ {{witnessAge}} ปี</div>
    <div>๓. ตำแหน่งหรืออาชีพ {{witnessPosition}}</div>
    <div>๔. ตั้งบ้านเรือนอยู่ที่ {{witnessAddress}}</div>
    <div>๕. เกี่ยวพันกับคู่กรณี {{witnessRelation}}</div>
  </div>
  <div class="body-text">และขอให้ถ้อยคำว่า {{testimony}}</div>
  <div class="body-text">ข้าพเจ้าได้ตรวจดูบันทึกการให้ถ้อยคำนี้โดยละเอียดแล้ว ขอรับรองว่าถูกต้องตามที่ให้ถ้อยคำไว้ จึงลงลายมือชื่อไว้เป็นหลักฐาน</div>
  <div style="margin-top:24px;">
    <div>ลายมือชื่อ ........................... ผู้ให้ถ้อยคำ</div>
    <div style="padding-left:120px;">({{witnessName}})</div>
  </div>
  <div style="margin-top:16px;">
    <div>ลายมือชื่อ ........................... กรรมการเจ้าของสำนวน</div>
    <div style="padding-left:120px;">({{committeeName}})</div>
  </div>
  <div style="margin-top:16px;">
    <div>ลายมือชื่อ ........................... นิติกรผู้บันทึก/อ่าน</div>
    <div style="padding-left:120px;">({{recorderName}})</div>
  </div>
</div>`,
  },

  // 15. หนังสือให้ทำการแก้คำร้องทุกข์
  {
    id: 'c-15',
    name: '15. หนังสือให้ทำคำแก้คำร้องทุกข์',
    shortName: 'แก้คำร้องทุกข์',
    module: 'complaint',
    category: 'letter',
    fields: [
      ...letterFields,
      { key: 'recipientName', label: 'เรียน (คู่กรณีในการร้องทุกข์)', type: 'text', required: true },
      { key: 'complainantInfo', label: 'ชื่อ/ตำแหน่ง/สังกัด ผู้ร้องทุกข์', type: 'textarea', required: true },
      { key: 'complaintReason', label: 'เหตุที่ร้องทุกข์ (สรุป)', type: 'textarea', required: true },
      { key: 'blackNoRef', label: 'เรื่องดำที่', type: 'text', required: true },
      { key: 'attachmentCount', label: 'สิ่งที่ส่งมาด้วย (จำนวน...แผ่น)', type: 'text', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${officialLetterhead}
  ${letterMetaBlock({
    subject: 'ให้จัดทำคำแก้คำร้องทุกข์ (เรื่องดำที่ {{blackNoRef}})',
    attachment: 'สำเนาคำร้องทุกข์และเอกสารที่เกี่ยวข้องของผู้ร้องทุกข์ จำนวน {{attachmentCount}} แผ่น'
  })}
  <div class="body-text">ด้วย {{complainantInfo}} ได้ร้องทุกข์ต่อ ก.พ.ค.ตร. เนื่องจาก {{complaintReason}} รายละเอียดปรากฏตามสิ่งที่ส่งมาด้วย</div>
  <div class="body-text">กรรมการเจ้าของสำนวนได้มีคำสั่งรับคำร้องทุกข์และมีคำสั่งให้คู่กรณีในการร้องทุกข์จัดทำคำแก้คำร้องทุกข์โดยชัดแจ้ง ตามที่ปรากฏในคำร้องทุกข์และคำขอท้ายคำร้องทุกข์ พร้อมส่งเอกสารหลักฐานที่เกี่ยวข้อง จำนวน ๑ ชุด และสำเนาที่รับรองถูกต้องอีก ๑ ชุด แล้วจัดส่งไปยังที่ทำการของ ก.พ.ค.ตร. ภายใน ๗ วัน นับแต่วันได้รับหนังสือนี้ เพื่อประกอบการพิจารณาของ ก.พ.ค.ตร. ต่อไป</div>
  <div class="body-text">จึงเรียนมาเพื่อโปรดพิจารณา</div>
  ${letterClosing}
</div>`,
  },

  // 16. หนังสือส่งคำแก้คำร้องทุกข์
  {
    id: 'c-16',
    name: '16. หนังสือส่งคำแก้คำร้องทุกข์',
    shortName: 'ส่งคำแก้',
    module: 'complaint',
    category: 'letter',
    fields: [
      ...letterFields,
      { key: 'recipientName', label: 'เรียน (ผู้ร้องทุกข์)', type: 'text', required: true },
      { key: 'blackNoRef', label: 'เรื่องดำที่ รท.', type: 'text', required: true },
      { key: 'content', label: 'เนื้อหา', type: 'textarea', required: true },
      { key: 'attachmentCount', label: 'สิ่งที่ส่งมาด้วย (จำนวน...แผ่น)', type: 'text', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${officialLetterhead}
  ${letterMetaBlock({
    subject: 'ส่งสำเนาคำแก้คำร้องทุกข์ (เรื่องดำที่ รท. {{blackNoRef}})',
    attachment: 'สำเนาคำแก้คำร้องทุกข์ จำนวน {{attachmentCount}} แผ่น'
  })}
  <div class="body-text">ด้วยเรื่องร้องทุกข์นี้ {{content}} คู่กรณีในการร้องทุกข์ ได้ทำคำแก้คำร้องทุกข์ และกรรมการเจ้าของสำนวนมีคำสั่งรับไว้แล้ว กรรมการเจ้าของสำนวนมีคำสั่งให้ส่งสำเนาคำแก้คำร้องทุกข์พร้อมทั้งสำเนาพยานหลักฐานให้ผู้ร้องทุกข์ทราบ รายละเอียดตามสิ่งที่ส่งมาด้วย</div>
  <div class="body-text">จึงแจ้งมาเพื่อทราบ</div>
  ${letterClosing}
</div>`,
  },

  // 17. หนังสือแจ้งวันสิ้นสุดการแสวงหาข้อเท็จจริง
  {
    id: 'c-17',
    name: '17. หนังสือแจ้งวันสิ้นสุดการแสวงหาข้อเท็จจริง',
    shortName: 'แจ้งวันสิ้นสุด',
    module: 'complaint',
    category: 'letter',
    fields: [
      ...letterFields,
      { key: 'recipientName', label: 'เรียน (ผู้ร้องทุกข์/คู่กรณี)', type: 'text', required: true },
      { key: 'blackNoRef', label: 'เรื่องดำที่ รท.', type: 'text', required: true },
      { key: 'complainantInfo', label: 'ชื่อผู้ร้องทุกข์', type: 'text', required: true },
      { key: 'endDate', label: 'วันสิ้นสุดการแสวงหาข้อเท็จจริง', type: 'date', required: true },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${officialLetterhead}
  ${letterMetaBlock({
    subject: 'แจ้งกำหนดวันสิ้นสุดการแสวงหาข้อเท็จจริง (เรื่องดำที่ รท. {{blackNoRef}})'
  })}
  <div class="body-text">ตามที่ {{complainantInfo}} ได้ร้องทุกข์ต่อ ก.พ.ค.ตร. กรณีไม่ได้รับความเป็นธรรม นั้น</div>
  <div class="body-text">บัดนี้ กรรมการเจ้าของสำนวนได้กำหนดวันสิ้นสุดการแสวงหาข้อเท็จจริงเรื่องร้องทุกข์ดังกล่าว ในวันที่ {{endDate}}</div>
  <div class="body-text">จึงเรียนมาเพื่อโปรดทราบ</div>
  ${letterClosing}
  <div class="warn-title">คำเตือน</div>
  <div class="warn-text">บรรดาคำร้องทุกข์เพิ่มเติม คำแก้คำร้องทุกข์ คำชี้แจง รวมทั้งพยานหลักฐานอื่น ๆ ที่ยื่นหลังวันสิ้นสุดการแสวงหาข้อเท็จจริง กรรมการเจ้าของสำนวนจะไม่รับไว้เป็นส่วนหนึ่งของสำนวนร้องทุกข์</div>
  <div class="warn-text">หลังวันสิ้นสุดการแสวงหาข้อเท็จจริง ก.พ.ค.ตร. จะประชุมเพื่อพิจารณาวินิจฉัยเรื่องร้องทุกข์ต่อไป โดยกรรมการเจ้าของสำนวนจะแจ้งกำหนดวันประชุมให้คู่กรณีทราบล่วงหน้าไม่น้อยกว่าเจ็ดวัน</div>
</div>`,
  },

  // 18. หนังสือแจ้งวันประชุมพิจารณาวินิจฉัย
  {
    id: 'c-18',
    name: '18. หนังสือแจ้งวันประชุมพิจารณาวินิจฉัย',
    shortName: 'แจ้งวันประชุม',
    module: 'complaint',
    category: 'letter',
    fields: [
      ...letterFields,
      { key: 'recipientName', label: 'เรียน (ผู้ร้องทุกข์/คู่กรณี)', type: 'text', required: true },
      { key: 'blackNoRef', label: 'เรื่องดำที่ รท.', type: 'text', required: true },
      { key: 'complainantInfo', label: 'ชื่อผู้ร้องทุกข์', type: 'text', required: true },
      { key: 'meetingDate', label: 'วันประชุม', type: 'date', required: true },
      { key: 'meetingTime', label: 'เวลา', type: 'text', required: true },
      { key: 'meetingPlace', label: 'สถานที่', type: 'text', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${officialLetterhead}
  ${letterMetaBlock({
    subject: 'แจ้งวันประชุมพิจารณาวินิจฉัยเรื่องร้องทุกข์ (เรื่องดำที่ รท. {{blackNoRef}})'
  })}
  <div class="body-text">ตามที่ {{complainantInfo}} ได้ร้องทุกข์ต่อ ก.พ.ค.ตร. กรณีไม่ได้รับความเป็นธรรม นั้น</div>
  <div class="body-text">บัดนี้ ก.พ.ค.ตร. ได้กำหนดนัดวันประชุมพิจารณาวินิจฉัยเรื่องร้องทุกข์ ในวันที่ {{meetingDate}} เวลา {{meetingTime}} ณ {{meetingPlace}}</div>
  <div class="body-text">จึงเรียนมาเพื่อโปรดทราบ</div>
  ${letterClosing}
  <div class="warn-title">คำเตือน</div>
  <div class="warn-text">๑. คู่กรณีจะไม่มาในวันประชุมพิจารณาวินิจฉัยก็ได้</div>
  <div class="warn-text">๒. คู่กรณีมีสิทธิยื่นคำแถลงเป็นหนังสือต่อ ก.พ.ค.ตร. ก่อนที่จะพิจารณาวินิจฉัยหรือมีมติ หรือมาแถลงต่อ ก.พ.ค.ตร. ในการประชุมพิจารณาวินิจฉัยก็ได้</div>
  <div class="warn-text">๓. คำแถลงเป็นหนังสือที่ยื่นต่อ ก.พ.ค.ตร. หรือการแถลงด้วยวาจาต่อ ก.พ.ค.ตร. คู่กรณีจะยกข้อเท็จจริงที่ไม่เคยได้ยกขึ้นอ้างไว้แล้วไม่ได้ เว้นแต่เป็นข้อเท็จจริงที่เป็นประเด็นสำคัญซึ่งคู่กรณีสามารถพิสูจน์ได้ว่า มีเหตุจำเป็นหรือพฤติการณ์พิเศษ</div>
</div>`,
  },

  // 19. หนังสือแจ้งวันสิ้นสุดและวันประชุม
  {
    id: 'c-19',
    name: '19. หนังสือแจ้งวันสิ้นสุดและวันประชุม',
    shortName: 'แจ้งสิ้นสุด+ประชุม',
    module: 'complaint',
    category: 'letter',
    fields: [
      ...letterFields,
      { key: 'recipientName', label: 'เรียน (ผู้ร้องทุกข์/คู่กรณี)', type: 'text', required: true },
      { key: 'blackNoRef', label: 'เรื่องดำที่ รท.', type: 'text', required: true },
      { key: 'complainantInfo', label: 'ชื่อผู้ร้องทุกข์', type: 'text', required: true },
      { key: 'endDate', label: 'วันสิ้นสุดแสวงหาข้อเท็จจริง', type: 'date', required: true },
      { key: 'meetingDate', label: 'วันประชุม', type: 'date', required: true },
      { key: 'meetingTime', label: 'เวลา', type: 'text', required: true },
      { key: 'meetingPlace', label: 'สถานที่', type: 'text', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${officialLetterhead}
  ${letterMetaBlock({
    subject: 'แจ้งกำหนดวันสิ้นสุดการแสวงหาข้อเท็จจริง และวันประชุมพิจารณาวินิจฉัยเรื่องร้องทุกข์ กรณีพิจารณาวินิจฉัยโดยเร่งด่วน (เรื่องดำที่ รท. {{blackNoRef}})'
  })}
  <div class="body-text">ตามที่ {{complainantInfo}} ได้ร้องทุกข์ต่อ ก.พ.ค.ตร. กรณีไม่ได้รับความเป็นธรรม นั้น</div>
  <div class="body-text">กรรมการเจ้าของสำนวนพิจารณาแล้วเห็นว่า เรื่องร้องทุกข์นี้ต้องพิจารณาวินิจฉัยโดยเร่งด่วน และมีข้อเท็จจริงเพียงพอต่อการพิจารณาวินิจฉัยแล้ว ตามข้อ ๖๓ และข้อ ๖๕ ของ กฎ ก.พ.ค.ตร.ว่าด้วยการร้องทุกข์และการพิจารณาวินิจฉัยเรื่องร้องทุกข์ พ.ศ.๒๕๖๗ และได้กำหนดวันสิ้นสุดการแสวงหาข้อเท็จจริง ในวันที่ {{endDate}} โดย ก.พ.ค.ตร. ได้กำหนดวันประชุมพิจารณาวินิจฉัยเรื่องร้องทุกข์ ในวันที่ {{meetingDate}} เวลา {{meetingTime}} ณ {{meetingPlace}}</div>
  <div class="body-text">จึงเรียนมาเพื่อโปรดทราบ</div>
  ${letterClosing}
  <div class="warn-title">คำเตือน</div>
  <div class="warn-text">๑. บรรดาคำร้องทุกข์เพิ่มเติม คำแก้คำร้องทุกข์ คำชี้แจง รวมทั้งพยานหลักฐานอื่น ๆ ที่ยื่นหลังวันสิ้นสุดการแสวงหาข้อเท็จจริง กรรมการเจ้าของสำนวนจะไม่รับไว้เป็นส่วนหนึ่งของสำนวนร้องทุกข์</div>
  <div class="warn-text">๒. คู่กรณีจะไม่มาในวันประชุมพิจารณาวินิจฉัยก็ได้</div>
  <div class="warn-text">๓. คู่กรณีมีสิทธิยื่นคำแถลงเป็นหนังสือต่อ ก.พ.ค.ตร. ก่อนที่จะพิจารณาวินิจฉัยหรือมีมติ หรือมาแถลงต่อ ก.พ.ค.ตร. ในการประชุมพิจารณาวินิจฉัยก็ได้</div>
  <div class="warn-text">๔. คำแถลงเป็นหนังสือที่ยื่นต่อ ก.พ.ค.ตร. หรือการแถลงด้วยวาจาต่อ ก.พ.ค.ตร. คู่กรณีจะยกข้อเท็จจริงที่ไม่เคยได้ยกขึ้นอ้างไว้แล้วไม่ได้ เว้นแต่เป็นข้อเท็จจริงที่เป็นประเด็นสำคัญ</div>
</div>`,
  },

  // 20. หนังสือแจ้งคำวินิจฉัย
  {
    id: 'c-20',
    name: '20. หนังสือแจ้งคำวินิจฉัย',
    shortName: 'แจ้งคำวินิจฉัย',
    module: 'complaint',
    category: 'letter',
    fields: [
      ...letterFields,
      { key: 'recipientName', label: 'เรียน (ผู้ร้องทุกข์/คู่กรณี)', type: 'text', required: true },
      { key: 'blackNoRef', label: 'เรื่องดำที่', type: 'text', required: true },
      { key: 'redNoRef', label: 'เรื่องแดงที่', type: 'text', required: false },
      { key: 'complainantInfo', label: 'ชื่อผู้ร้องทุกข์', type: 'text', required: true },
      { key: 'attachmentCount', label: 'สิ่งที่ส่งมาด้วย (จำนวน...แผ่น)', type: 'text', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${officialLetterhead}
  ${letterMetaBlock({
    subject: 'แจ้งคำวินิจฉัยเรื่องร้องทุกข์ของ ก.พ.ค.ตร. เรื่องดำที่ {{blackNoRef}} เรื่องแดงที่ {{redNoRef}}',
    attachment: 'สำเนาคำวินิจฉัยเรื่องร้องทุกข์ของ ก.พ.ค.ตร. จำนวน {{attachmentCount}} แผ่น'
  })}
  <div class="body-text">ตามที่ {{complainantInfo}} ได้ยื่นหนังสือร้องทุกข์ต่อ ก.พ.ค.ตร. กรณีไม่ได้รับความเป็นธรรม นั้น</div>
  <div class="body-text">บัดนี้ ก.พ.ค.ตร. ได้พิจารณาวินิจฉัยเรื่องร้องทุกข์ดังกล่าวและมีคำวินิจฉัยแล้ว จึงขอแจ้งคำวินิจฉัยให้ผู้ร้องทุกข์ทราบ รายละเอียดปรากฏตามสิ่งที่ส่งมาด้วย</div>
  <div class="body-text">จึงเรียนมาเพื่อโปรดทราบ</div>
  ${letterClosing}
</div>`,
  },

  // ──────── APPEAL TEMPLATES ────────

  {
    id: 'a-01',
    name: 'ปกสำนวนอุทธรณ์',
    shortName: 'ปกสำนวน อท.',
    module: 'appeal',
    category: 'cover',
    fields: [
      ...caseRefFields,
      { key: 'redNo', label: 'เลขแดง', type: 'text', required: false },
      { key: 'title', label: 'เรื่อง', type: 'text', required: true },
      ...partyFields,
      { key: 'owner', label: 'กรรมการเจ้าของสำนวน', type: 'text', required: false },
      { key: 'legalOfficer', label: 'นิติกรผู้รับผิดชอบ', type: 'text', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${garudaSymbol}
  ${orgName}
  <div class="ct" style="font-weight:bold; font-size:18pt; margin:12px 0; text-decoration:underline;">สำนวนอุทธรณ์</div>
  <div class="rt" style="font-size:15pt;">เรื่องดำ ที่ อท.{{blackNo}}/๒๕..</div>
  <div class="rt" style="font-size:15pt;">เรื่องแดง ที่ อท.{{redNo}}/ปี พ.ศ</div>
  ${partySection}
  <div class="field-row"><span class="field-label">เรื่อง</span><span class="field-value">{{title}}</span></div>
  <div class="field-row"><span class="field-label">กรรมการเจ้าของสำนวน</span><span class="field-value">{{owner}}</span></div>
  <div class="field-row"><span class="field-label">นิติกรผู้รับผิดชอบ</span><span class="field-value">{{legalOfficer}}</span></div>
</div>`,
  },
  {
    id: 'a-02',
    name: 'หนังสือแจ้งคู่กรณีให้แก้คำอุทธรณ์',
    shortName: 'แจ้งแก้คำอุทธรณ์',
    module: 'appeal',
    category: 'letter',
    fields: [
      ...letterFields,
      { key: 'recipientName', label: 'เรียน (คู่กรณี)', type: 'text', required: true },
      { key: 'blackNoRef', label: 'เรื่องดำที่', type: 'text', required: true },
      { key: 'content', label: 'เนื้อหา', type: 'textarea', required: true },
      { key: 'deadline', label: 'กำหนดส่งคำแก้ภายใน', type: 'date', required: true },
      { key: 'attachmentCount', label: 'สิ่งที่ส่งมาด้วย (จำนวน...แผ่น)', type: 'text', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${officialLetterhead}
  ${letterMetaBlock({
    subject: 'ให้จัดทำคำแก้คำอุทธรณ์ (เรื่องดำที่ {{blackNoRef}})',
    attachment: 'สำเนาคำอุทธรณ์และเอกสารที่เกี่ยวข้อง จำนวน {{attachmentCount}} แผ่น'
  })}
  <div class="body-text">{{content}}</div>
  <div class="body-text">จึงขอให้ท่านจัดส่งคำแก้อุทธรณ์ภายในวันที่ {{deadline}} หากพ้นกำหนดจะถือว่าท่านไม่ประสงค์จะยื่นคำแก้</div>
  ${letterClosing}
</div>`,
  },
  {
    id: 'a-03',
    name: 'หนังสือส่งคำแก้ให้ผู้อุทธรณ์',
    shortName: 'ส่งคำแก้ อท.',
    module: 'appeal',
    category: 'letter',
    fields: [
      ...letterFields,
      { key: 'recipientName', label: 'เรียน (ผู้อุทธรณ์)', type: 'text', required: true },
      { key: 'blackNoRef', label: 'เรื่องดำที่', type: 'text', required: true },
      { key: 'content', label: 'เนื้อหา', type: 'textarea', required: true },
      { key: 'attachmentCount', label: 'สิ่งที่ส่งมาด้วย (จำนวน...แผ่น)', type: 'text', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${officialLetterhead}
  ${letterMetaBlock({
    subject: 'ส่งสำเนาคำแก้อุทธรณ์ (เรื่องดำที่ {{blackNoRef}})',
    attachment: 'สำเนาคำแก้อุทธรณ์ จำนวน {{attachmentCount}} แผ่น'
  })}
  <div class="body-text">{{content}}</div>
  <div class="body-text">จึงแจ้งมาเพื่อทราบ</div>
  ${letterClosing}
</div>`,
  },
  {
    id: 'a-04',
    name: 'บันทึกสรุปสำนวนอุทธรณ์',
    shortName: 'สรุปสำนวน อท.',
    module: 'appeal',
    category: 'report',
    fields: [
      ...caseRefFields,
      { key: 'title', label: 'เรื่อง', type: 'text', required: true },
      ...partyFields,
      { key: 'committeeName', label: 'กรรมการเจ้าของสำนวน', type: 'text', required: true },
      { key: 'legalOpinion', label: 'ความเห็นนิติกร', type: 'textarea', required: true },
      { key: 'factSummary', label: 'สรุปข้อเท็จจริง', type: 'textarea', required: true },
      { key: 'recommendation', label: 'ข้อเสนอแนะ', type: 'textarea', required: true },
      { key: 'date', label: 'วันที่', type: 'date', required: true },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  <div style="margin-bottom:8px;">
    <div>บันทึกสรุปสำนวนอุทธรณ์ของ</div>
    <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;กรรมการเจ้าของสำนวน &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; เรื่องดำที่ อท. {{blackNo}}</div>
  </div>
  ${orgName}
  <div style="margin:8px 0;">
    <div>ผู้อุทธรณ์ {{complainant}}</div>
    <div>คู่กรณี {{respondent1}}</div>
    <div>เรื่อง {{title}}</div>
    <div>วันที่ {{date}}</div>
  </div>
  <div class="section-title">ความเห็นนิติกร</div>
  <div class="body-text">{{legalOpinion}}</div>
  <div class="section-title">สรุปข้อเท็จจริง</div>
  <div class="body-text">{{factSummary}}</div>
  <div class="section-title">ข้อเสนอแนะ</div>
  <div class="body-text">{{recommendation}}</div>
  ${committeeOwnerSig('committeeName')}
</div>`,
  },
  {
    id: 'a-05',
    name: 'คำวินิจฉัยอุทธรณ์',
    shortName: 'คำวินิจฉัย อท.',
    module: 'appeal',
    category: 'decision',
    fields: [
      ...caseRefFields,
      { key: 'redNo', label: 'เลขแดง', type: 'text', required: true },
      { key: 'title', label: 'เรื่อง', type: 'text', required: true },
      ...partyFields,
      { key: 'date', label: 'วันที่', type: 'date', required: true },
      { key: 'facts', label: 'ข้อเท็จจริง', type: 'textarea', required: true },
      { key: 'issues', label: 'ประเด็นวินิจฉัย', type: 'textarea', required: true },
      { key: 'reasoning', label: 'เหตุผลและข้อวินิจฉัย', type: 'textarea', required: true },
      { key: 'conclusion', label: 'คำวินิจฉัย (ผลสรุป)', type: 'textarea', required: true },
      ...committeeNameFields,
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  <div class="rt" style="font-size:15pt;">เรื่องดำ ที่ อท. {{blackNo}}</div>
  <div class="rt" style="font-size:15pt;">เรื่องแดง ที่ อท. {{redNo}}</div>
  ${orgName}
  ${dateLine}
  ${partySection}
  <div class="jt">เรื่อง {{title}}</div>
  <div class="section-title">ข้อเท็จจริง</div>
  <div class="body-text">{{facts}}</div>
  <div class="section-title">ประเด็นวินิจฉัย</div>
  <div class="body-text">{{issues}}</div>
  <div class="section-title">เหตุผลและข้อวินิจฉัย</div>
  <div class="body-text">{{reasoning}}</div>
  <div class="section-title">คำวินิจฉัย</div>
  <div class="body-text" style="font-weight:bold;">{{conclusion}}</div>
  ${fullCommitteeSigs}
</div>`,
  },
  {
    id: 'a-06',
    name: 'หนังสือแจ้งคำวินิจฉัยอุทธรณ์',
    shortName: 'แจ้งคำวินิจฉัย อท.',
    module: 'appeal',
    category: 'letter',
    fields: [
      ...letterFields,
      { key: 'recipientName', label: 'เรียน', type: 'text', required: true },
      { key: 'blackNoRef', label: 'เรื่องดำที่', type: 'text', required: true },
      { key: 'redNoRef', label: 'เรื่องแดงที่', type: 'text', required: false },
      { key: 'complainantInfo', label: 'ชื่อผู้อุทธรณ์', type: 'text', required: true },
      { key: 'attachmentCount', label: 'สิ่งที่ส่งมาด้วย (จำนวน...แผ่น)', type: 'text', required: false },
    ],
    renderTemplate: `${docStyles}
<div class="doc">
  ${officialLetterhead}
  ${letterMetaBlock({
    subject: 'แจ้งคำวินิจฉัยอุทธรณ์ของ ก.พ.ค.ตร. เรื่องดำที่ {{blackNoRef}} เรื่องแดงที่ {{redNoRef}}',
    attachment: 'สำเนาคำวินิจฉัยอุทธรณ์ของ ก.พ.ค.ตร. จำนวน {{attachmentCount}} แผ่น'
  })}
  <div class="body-text">ตามที่ {{complainantInfo}} ได้ยื่นอุทธรณ์ต่อ ก.พ.ค.ตร. นั้น</div>
  <div class="body-text">บัดนี้ ก.พ.ค.ตร. ได้พิจารณาวินิจฉัยเรื่องอุทธรณ์ดังกล่าวและมีคำวินิจฉัยแล้ว จึงขอแจ้งคำวินิจฉัยให้ท่านทราบ รายละเอียดปรากฏตามสิ่งที่ส่งมาด้วย</div>
  <div class="body-text">จึงเรียนมาเพื่อโปรดทราบ</div>
  ${letterClosing}
</div>`,
  },
];
