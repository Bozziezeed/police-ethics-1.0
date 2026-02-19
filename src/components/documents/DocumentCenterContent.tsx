'use client';

import { useAppStore } from '@/store/useAppStore';
import { useSearchParams } from 'next/navigation';
import { useState, useMemo, useRef } from 'react';
import { DocumentTemplate, CaseDocument, getPermissions } from '@/types';

const CATEGORY_LABELS: Record<string, string> = {
  cover: 'ปก/หน้าสำนวน',
  record: 'บันทึก',
  report: 'รายงาน',
  letter: 'หนังสือ',
  decision: 'คำวินิจฉัย',
  witness: 'พยาน/ไต่สวน',
};

export default function DocumentCenterContent() {
  const { templates, cases, addCaseDocument, currentUserId, activeModule, currentRole } = useAppStore();
  const permissions = getPermissions(currentRole);
  const canCreate = permissions.canCreateDocuments;
  const searchParams = useSearchParams();
  const linkedCaseId = searchParams.get('caseId') || '';

  const [selectedTemplate, setSelectedTemplate] = useState<DocumentTemplate | null>(null);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<string | null>(null);
  const [targetCaseId, setTargetCaseId] = useState(linkedCaseId);
  const [saved, setSaved] = useState(false);
  const [catFilter, setCatFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  // no extra state needed for download
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Hard-filter: only templates for the active module
  const availableTemplates = useMemo(() => {
    let list = templates.filter(t => t.module === activeModule);
    if (catFilter) list = list.filter(t => t.category === catFilter);
    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      list = list.filter(t => t.name.toLowerCase().includes(s) || t.shortName.toLowerCase().includes(s));
    }
    return list;
  }, [templates, activeModule, catFilter, searchTerm]);

  const selectTemplate = (tpl: DocumentTemplate) => {
    setSelectedTemplate(tpl);
    setFormData({});
    setPreview(null);
    setSaved(false);
    setUploadedFiles([]);
  };

  const handleFieldChange = (key: string, value: string) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const generatePreview = () => {
    if (!selectedTemplate) return;
    let rendered = selectedTemplate.renderTemplate;
    Object.entries(formData).forEach(([key, value]) => {
      rendered = rendered.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value || `[${key}]`);
    });
    rendered = rendered.replace(/\{\{(\w+)\}\}/g, '[$1]');
    setPreview(rendered);
  };

  const buildFullHtml = () => {
    if (!preview || !selectedTemplate) return '';
    return `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <title>${selectedTemplate.name}</title>
  <style>
    @page { size: A4; margin: 25mm 20mm; }
    body { margin: 0; padding: 40px 50px; font-family: 'TH Sarabun New', 'Sarabun', 'Angsana New', serif; font-size: 16pt; }
  </style>
</head>
<body>
${preview}
</body>
</html>`;
  };

  const downloadDocx = () => {
    if (!preview || !selectedTemplate) return;
    const bodyHtml = buildFullHtml();
    // Word-compatible HTML with proper namespace declarations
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
    a.download = `${selectedTemplate.shortName.replace(/\s/g, '_')}_${Date.now()}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const pdfFiles = Array.from(files).filter(f => f.type === 'application/pdf');
    setUploadedFiles(prev => [...prev, ...pdfFiles]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const saveToCase = () => {
    if (!selectedTemplate || !targetCaseId) return;
    const targetCase = cases.find(c => c.id === targetCaseId);
    const doc: CaseDocument = {
      id: `doc-${Date.now()}`,
      templateId: selectedTemplate.id,
      templateName: selectedTemplate.name,
      createdAt: new Date().toISOString(),
      createdBy: currentUserId,
      payload: formData,
      fileName: `${selectedTemplate.shortName.replace(/\s/g, '_')}_${Date.now()}.doc`,
      stepStatus: targetCase?.status,
    };
    addCaseDocument(targetCaseId, doc);
    setSaved(true);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Document Center</h1>
      <p className="text-sm text-gray-500 mb-4">
        {canCreate
          ? 'เลือก template → กรอกข้อมูล → Preview → Download .docx / บันทึกลงสำนวน'
          : 'ดู template เอกสาร (View-only)'}
      </p>
      {!canCreate && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 mb-4 text-sm text-gray-600">
          สิทธิ์ของท่านสามารถดู template ได้อย่างเดียว ไม่สามารถสร้างหรือบันทึกเอกสารได้
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Template list */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-xl border p-4">
            <h3 className="font-semibold text-sm mb-3">เลือก Template ({availableTemplates.length})</h3>
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="ค้นหา..."
              className="w-full border rounded px-2 py-1.5 text-sm mb-2"
            />
            <div className="flex flex-wrap gap-1 mb-3">
              <button
                onClick={() => setCatFilter('')}
                className={`text-[10px] px-2 py-0.5 rounded-full border ${!catFilter ? 'bg-blue-100 text-blue-700 border-blue-300' : 'hover:bg-gray-50'}`}
              >
                ทั้งหมด
              </button>
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setCatFilter(key)}
                  className={`text-[10px] px-2 py-0.5 rounded-full border ${catFilter === key ? 'bg-blue-100 text-blue-700 border-blue-300' : 'hover:bg-gray-50'}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="space-y-1 max-h-[500px] overflow-y-auto">
              {availableTemplates.map(tpl => (
                <button
                  key={tpl.id}
                  onClick={() => selectTemplate(tpl)}
                  className={`w-full text-left text-sm px-3 py-2 rounded transition ${
                    selectedTemplate?.id === tpl.id ? 'bg-blue-100 text-blue-800 font-medium' : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="text-xs">{tpl.shortName}</div>
                  <div className="text-[10px] text-gray-400 flex gap-1">
                    <span className="px-1 py-0 bg-gray-100 rounded">{CATEGORY_LABELS[tpl.category] || tpl.category}</span>
                    <span>{tpl.module === 'complaint' ? 'ร้องทุกข์' : tpl.module === 'appeal' ? 'อุทธรณ์' : 'ทั้งหมด'}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="lg:col-span-4">
          {selectedTemplate ? (
            <div className="bg-white rounded-xl border p-4">
              <h3 className="font-semibold text-sm mb-1">{selectedTemplate.name}</h3>
              <div className="text-[10px] text-gray-400 mb-3">
                {CATEGORY_LABELS[selectedTemplate.category]} · {selectedTemplate.module === 'complaint' ? 'ร้องทุกข์' : selectedTemplate.module === 'appeal' ? 'อุทธรณ์' : 'ทั้งหมด'}
              </div>
              {canCreate ? (
                <div className="space-y-3">
                  {selectedTemplate.fields.map(field => (
                    <div key={field.key}>
                      <label className="text-xs text-gray-500 block mb-1">
                        {field.label} {field.required && <span className="text-red-500">*</span>}
                      </label>
                      {field.type === 'textarea' ? (
                        <textarea
                          value={formData[field.key] || ''}
                          onChange={e => handleFieldChange(field.key, e.target.value)}
                          className="w-full border rounded px-2 py-1.5 text-sm"
                          rows={3}
                        />
                      ) : field.type === 'select' ? (
                        <select
                          value={formData[field.key] || ''}
                          onChange={e => handleFieldChange(field.key, e.target.value)}
                          className="w-full border rounded px-2 py-1.5 text-sm"
                        >
                          <option value="">เลือก...</option>
                          {field.options?.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                      ) : (
                        <input
                          type={field.type === 'date' ? 'date' : 'text'}
                          value={formData[field.key] || ''}
                          onChange={e => handleFieldChange(field.key, e.target.value)}
                          className="w-full border rounded px-2 py-1.5 text-sm"
                        />
                      )}
                    </div>
                  ))}

                  {/* PDF Upload */}
                  <div className="border-t pt-3 mt-3">
                    <label className="text-xs text-gray-500 block mb-2 font-medium">
                      แนบเอกสาร PDF (เอกสารประกอบ)
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/pdf"
                      multiple
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full py-2 border-2 border-dashed border-gray-300 rounded text-sm text-gray-500 hover:border-blue-400 hover:text-blue-600 transition"
                    >
                      + เลือกไฟล์ PDF
                    </button>
                    {uploadedFiles.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {uploadedFiles.map((file, i) => (
                          <div key={i} className="flex items-center gap-2 bg-gray-50 rounded px-2 py-1 text-xs">
                            <span className="text-red-500">PDF</span>
                            <span className="flex-1 truncate">{file.name}</span>
                            <span className="text-gray-400">{(file.size / 1024).toFixed(0)} KB</span>
                            <button
                              onClick={() => removeFile(i)}
                              className="text-red-400 hover:text-red-600 text-xs"
                            >
                              ลบ
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="text-xs text-gray-500 block mb-1">ผูกกับสำนวน (optional)</label>
                    <select
                      value={targetCaseId}
                      onChange={e => setTargetCaseId(e.target.value)}
                      className="w-full border rounded px-2 py-1.5 text-sm"
                    >
                      <option value="">ไม่ผูก</option>
                      {cases.filter(c => c.module === activeModule).map(c => <option key={c.id} value={c.id}>{c.id} - {c.title.slice(0, 30)}</option>)}
                    </select>
                  </div>

                  <button
                    onClick={generatePreview}
                    className="w-full py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700"
                  >
                    Preview
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="text-xs text-gray-400 italic">View-only — ไม่สามารถกรอกข้อมูลได้</div>
                  {selectedTemplate.fields.map(field => (
                    <div key={field.key}>
                      <label className="text-xs text-gray-500 block mb-1">{field.label}</label>
                      <div className="w-full border rounded px-2 py-1.5 text-sm bg-gray-50 text-gray-400">-</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-xl border p-4 text-center text-gray-400 py-20">
              เลือก template จากด้านซ้าย
            </div>
          )}
        </div>

        {/* Preview */}
        <div className="lg:col-span-5">
          {preview && canCreate ? (
            <div className="bg-white rounded-xl border p-4">
              <h3 className="font-semibold text-sm mb-3">Preview</h3>
              <div
                className="bg-white border border-gray-300 shadow-md rounded max-h-[600px] overflow-y-auto"
                style={{ padding: '40px 50px', fontFamily: '"TH Sarabun New", "Sarabun", "Angsana New", serif', fontSize: '13pt', lineHeight: 1.5 }}
                dangerouslySetInnerHTML={{ __html: preview }}
              />
              {uploadedFiles.length > 0 && (
                <div className="mt-2 p-2 bg-gray-50 rounded text-xs text-gray-500">
                  เอกสารแนบ: {uploadedFiles.length} ไฟล์ ({uploadedFiles.map(f => f.name).join(', ')})
                </div>
              )}
              <div className="flex gap-2 mt-3">
                <button
                  onClick={downloadDocx}
                  className="px-4 py-2 bg-green-600 text-white rounded text-sm font-medium hover:bg-green-700"
                >
                  Download .doc
                </button>
                {targetCaseId && (
                  <button
                    onClick={saveToCase}
                    disabled={saved}
                    className="px-4 py-2 bg-purple-600 text-white rounded text-sm font-medium hover:bg-purple-700 disabled:bg-gray-300"
                  >
                    {saved ? 'บันทึกแล้ว' : 'บันทึกลงสำนวน'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border p-4 text-center text-gray-400 py-20">
              กรอกข้อมูลแล้วกด Preview
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
