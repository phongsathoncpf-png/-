import { useRef, useState } from 'react';
import {
  Database,
  Download,
  FileSpreadsheet,
  Image as ImageIcon,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import {
  STATUS_FILTER_ALL,
  STATUS_FILTER_COMBINED,
  STATUS_FILTER_COMPLETED,
  type ImportedFileRecord,
  type ThresholdKey,
} from '../types/backlog';
import { toIsoInputDate } from '../utils/excelParser';

interface ControlBarProps {
  fileName: string;
  isSampleData: boolean;
  savedAtText: string | null;
  importedFiles: ImportedFileRecord[];
  totalDatabaseRows: number;
  threshold: ThresholdKey;
  onThresholdChange: (t: ThresholdKey) => void;
  statusFilter: string;
  availableStatuses: string[];
  onStatusFilterChange: (s: string) => void;
  referenceDate: Date;
  onReferenceDateChange: (d: Date) => void;
  onFilesUpload: (files: File[]) => void;
  onDownloadSample: () => void;
  onResetSample: () => void;
  onOpenSettings: () => void;
  onExportPng: () => void;
  onPrintPdf: () => void;
  isExportingPng: boolean;
}

const THRESHOLD_OPTIONS: { key: ThresholdKey; label: string }[] = [
  { key: '30', label: 'เกิน 30 วัน' },
  { key: '60', label: 'เกิน 60 วัน' },
  { key: '90', label: 'เกิน 90 วัน' },
  { key: '120', label: 'เกิน 120 วัน' },
  { key: 'all', label: 'ทั้งหมด' },
];

export function ControlBar({
  fileName,
  isSampleData,
  savedAtText,
  importedFiles,
  totalDatabaseRows,
  threshold,
  onThresholdChange,
  statusFilter,
  availableStatuses,
  onStatusFilterChange,
  referenceDate,
  onReferenceDateChange,
  onFilesUpload,
  onDownloadSample,
  onResetSample,
  onOpenSettings,
  onExportPng,
  onPrintPdf,
  isExportingPng,
}: ControlBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showFileHistory, setShowFileHistory] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files ? Array.from(e.target.files) : [];
    if (fileList.length > 0) {
      onFilesUpload(fileList);
      e.target.value = '';
    }
  };

  const quickStatusTabs = [
    { key: STATUS_FILTER_COMBINED, label: 'มอบหมายงาน + กำลังดำเนินการ' },
    { key: 'มอบหมายงาน', label: 'มอบหมายงาน' },
    { key: 'กำลังดำเนินการ', label: 'กำลังดำเนินการ' },
    { key: STATUS_FILTER_COMPLETED, label: 'เสร็จสิ้น' },
  ];

  return (
    <section
      aria-label="เครื่องมือจัดการข้อมูลและตัวกรอง"
      className="no-print rounded-xl bg-white border border-slate-200 p-4 space-y-3"
    >
      {/* Top Row: Multi-File Input + Actions */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              fileInputRef.current?.click();
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F213E] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#193561] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <Upload className="h-4 w-4" />
            <span>
              {isSampleData
                ? 'นำเข้าไฟล์ Excel (เลือกได้หลายไฟล์)'
                : 'เพิ่มไฟล์ Excel ต่อท้ายฐานข้อมูล'}
            </span>
          </button>

          <button
            type="button"
            onClick={onDownloadSample}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>ดาวน์โหลดไฟล์ตัวอย่าง</span>
          </button>

          {!isSampleData && !confirmReset && (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>ล้างฐานข้อมูล</span>
            </button>
          )}

          {!isSampleData && confirmReset && (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs">
              <span className="font-semibold text-rose-800">ยืนยันล้างข้อมูลทั้งหมด?</span>
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  setShowFileHistory(false);
                  onResetSample();
                }}
                className="rounded bg-rose-600 px-2 py-0.5 font-semibold text-white hover:bg-rose-700 cursor-pointer"
              >
                ยืนยัน
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded bg-white px-2 py-0.5 font-medium text-slate-600 border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                ยกเลิก
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 pl-1">
            {isSampleData ? (
              <>
                <FileSpreadsheet className="h-4 w-4 text-emerald-600 shrink-0" />
                <span className="truncate max-w-[240px] font-medium text-slate-700">
                  {fileName}
                </span>
                <span aria-hidden="true">·</span>
                <span>ชุดข้อมูลสาธิต</span>
              </>
            ) : (
              <>
                <Database className="h-4 w-4 text-emerald-600 shrink-0" />
                <button
                  type="button"
                  onClick={() => setShowFileHistory((v) => !v)}
                  className="font-semibold text-slate-800 hover:text-sky-700 hover:underline cursor-pointer"
                >
                  ฐานข้อมูลรวม {importedFiles.length} ไฟล์ ({totalDatabaseRows.toLocaleString('en-US')} แถว)
                </button>
                {savedAtText && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>บันทึกล่าสุด {savedAtText}</span>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
            <span>ตั้งค่าคอลัมน์ / สูตรคำนวณ</span>
          </button>

          <button
            type="button"
            onClick={onExportPng}
            disabled={isExportingPng}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImageIcon className="h-3.5 w-3.5 text-sky-600" />
            <span>{isExportingPng ? 'กำลังสร้างภาพ...' : 'ส่งออก PNG'}</span>
          </button>

          <button
            type="button"
            onClick={onPrintPdf}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 text-slate-600" />
            <span>พิมพ์ / PDF</span>
          </button>
        </div>
      </div>

      {/* Expandable Imported File History */}
      {!isSampleData && showFileHistory && importedFiles.length > 0 && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1.5">
          <div className="flex items-center justify-between font-bold text-slate-700">
            <span>ประวัติไฟล์ที่รวมอยู่ในฐานข้อมูลเดียวกัน ({importedFiles.length} ไฟล์)</span>
            <button
              type="button"
              onClick={() => setShowFileHistory(false)}
              className="text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              ซ่อน
            </button>
          </div>
          <div className="max-h-40 overflow-y-auto divide-y divide-slate-200/70">
            {importedFiles.map((item, idx) => (
              <div
                key={`${item.fileName}-${item.importedAt}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 py-1.5"
              >
                <span className="font-medium text-slate-800 truncate max-w-[380px]">
                  {idx + 1}. {item.fileName}
                </span>
                <span className="font-mono-num text-slate-600">
                  ทั้งหมด {item.totalRowsInFile} · เพิ่มใหม่{' '}
                  <strong className="text-emerald-700">+{item.addedRows}</strong> · ข้ามซ้ำ{' '}
                  <strong className="text-amber-700">{item.skippedDuplicates}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Middle Row: Status Category Switch (มอบหมายงาน vs กำลังดำเนินการ) + Other COL AF + Date */}
      <div className="flex flex-col gap-3 pt-3 border-t border-slate-100 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 mr-1">
            ประเภทงาน (COL: AF):
          </span>
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {quickStatusTabs.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => onStatusFilterChange(tab.key)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0F213E] text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <select
            aria-label="เลือกสถานะอื่นในคอลัมน์ AF"
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-sky-500 focus:outline-none cursor-pointer"
          >
            <option value={STATUS_FILTER_COMBINED}>
              มอบหมายงาน + กำลังดำเนินการ
            </option>
            <option value={STATUS_FILTER_COMPLETED}>
              เสร็จสิ้น / เสร็จสิน (ดูความสำเร็จ)
            </option>
            <option value={STATUS_FILTER_ALL}>ทุกสถานะทั้งหมดในไฟล์</option>
            {availableStatuses.map((st) => (
              <option key={st} value={st}>
                เฉพาะ: {st}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {THRESHOLD_OPTIONS.map((opt) => {
              const active = threshold === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onThresholdChange(opt.key)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#0F213E] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <label className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-600 whitespace-nowrap">
              ณ วันที่:
            </span>
            <input
              type="date"
              value={toIsoInputDate(referenceDate)}
              onChange={(e) => {
                if (!e.target.value) return;
                const [y, m, d] = e.target.value.split('-').map(Number);
                if (y && m && d) {
                  onReferenceDateChange(new Date(y, m - 1, d));
                }
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 font-mono-num focus:border-sky-500 focus:outline-none"
            />
          </label>
        </div>
      </div>
    </section>
  );
}
