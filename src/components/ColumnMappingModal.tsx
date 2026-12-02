import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type {
  ColumnMapping,
  ExcelWorkbookData,
  FormulaDirection,
} from '../types/backlog';
import {
  buildSheetDataFromMatrix,
  formatSlashDate,
  parseFlexibleDate,
  resolveEffectiveAssignees,
} from '../utils/excelParser';

interface ColumnMappingModalProps {
  isOpen: boolean;
  onClose: () => void;
  workbook: ExcelWorkbookData;
  activeSheet: string;
  mapping: ColumnMapping;
  formulaDirection: FormulaDirection;
  onApply: (
    nextSheet: string,
    nextHeaderRow: number,
    nextMapping: ColumnMapping,
    nextDirection: FormulaDirection
  ) => void;
}

export function ColumnMappingModal({
  isOpen,
  onClose,
  workbook,
  activeSheet,
  mapping,
  formulaDirection,
  onApply,
}: ColumnMappingModalProps) {
  const [sheet, setSheet] = useState(activeSheet);
  const initialSheetObj = workbook.sheets[activeSheet] ?? workbook.sheets[workbook.sheetNames[0]];
  const [headerRowNumber, setHeaderRowNumber] = useState<number>(
    initialSheetObj?.headerRowNumber ?? 1
  );
  const [draftMapping, setDraftMapping] = useState<ColumnMapping>(mapping);
  const [direction, setDirection] = useState<FormulaDirection>(formulaDirection);

  const previewSheetData = useMemo(() => {
    const target = workbook.sheets[sheet] ?? workbook.sheets[workbook.sheetNames[0]];
    if (!target) return null;
    if (target.rawMatrix.length > 0 && headerRowNumber !== target.headerRowNumber) {
      return buildSheetDataFromMatrix(target.rawMatrix, headerRowNumber);
    }
    return target;
  }, [workbook, sheet, headerRowNumber]);

  if (!isOpen) return null;

  const headers = previewSheetData?.headers ?? [];
  const previewRows = (previewSheetData?.rows ?? []).slice(0, 3);
  const maxHeaderRowOptions = Math.min(previewSheetData?.rawMatrix.length || 1, 12);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onApply(sheet, headerRowNumber, draftMapping, direction);
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="ตั้งค่าชีตและคอลัมน์ Excel"
    >
      <div
        className="w-full max-w-2xl rounded-xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-[#0F213E] px-6 py-4 text-white">
          <div>
            <h2 className="text-base font-bold">ตั้งค่าคอลัมน์ Excel และสูตรคำนวณวันค้าง</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              ค่ามาตรฐาน: วันที่ = V · ผู้รับมอบหมาย = AB · ผู้ดำเนินการ/ช่าง = AC · สถานะ = AF
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Sheet & Header Row selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                เลือกชีต (Worksheet)
              </label>
              <select
                value={sheet}
                onChange={(e) => {
                  const next = e.target.value;
                  setSheet(next);
                  setHeaderRowNumber(workbook.sheets[next]?.headerRowNumber ?? 1);
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
              >
                {workbook.sheetNames.map((name) => (
                  <option key={name} value={name}>
                    {name} ({workbook.sheets[name]?.rows.length ?? 0} แถว)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                แถวหัวตาราง (Header Row)
              </label>
              <select
                value={headerRowNumber}
                onChange={(e) => setHeaderRowNumber(Number(e.target.value))}
                disabled={(previewSheetData?.rawMatrix.length ?? 0) === 0}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none disabled:opacity-50 font-mono-num"
              >
                {Array.from({ length: maxHeaderRowOptions }, (_, i) => i + 1).map((rowNum) => (
                  <option key={rowNum} value={rowNum}>
                    แถวที่ {rowNum}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Core Column Mappings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                คอลัมน์วันที่กำหนด (ค่าเริ่มต้น: V)
              </label>
              <select
                value={draftMapping.dueDateCol}
                onChange={(e) =>
                  setDraftMapping((m) => ({ ...m, dueDateCol: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
              >
                {headers.map((h) => (
                  <option key={h.colLetter} value={h.colLetter}>
                    COL: {h.colLetter} — {h.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                คอลัมน์สถานะงาน (ค่าเริ่มต้น: AF)
              </label>
              <select
                value={draftMapping.statusCol}
                onChange={(e) =>
                  setDraftMapping((m) => ({ ...m, statusCol: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
              >
                {headers.map((h) => (
                  <option key={h.colLetter} value={h.colLetter}>
                    COL: {h.colLetter} — {h.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                คอลัมน์ผู้ได้รับมอบหมายงาน (ค่าเริ่มต้น: AB)
              </label>
              <select
                value={draftMapping.assigneeCol}
                onChange={(e) =>
                  setDraftMapping((m) => ({ ...m, assigneeCol: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
              >
                {headers.map((h) => (
                  <option key={h.colLetter} value={h.colLetter}>
                    COL: {h.colLetter} — {h.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                คอลัมน์ผู้ดำเนินการ / ช่าง (ค่าเริ่มต้น: AC)
              </label>
              <select
                value={draftMapping.operatorCol}
                onChange={(e) =>
                  setDraftMapping((m) => ({ ...m, operatorCol: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
              >
                {headers.map((h) => (
                  <option key={h.colLetter} value={h.colLetter}>
                    COL: {h.colLetter} — {h.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                คอลัมน์ชื่อแผน (ค่าเริ่มต้น: M)
              </label>
              <select
                value={draftMapping.planNameCol}
                onChange={(e) =>
                  setDraftMapping((m) => ({ ...m, planNameCol: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
              >
                {headers.map((h) => (
                  <option key={h.colLetter} value={h.colLetter}>
                    COL: {h.colLetter} — {h.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                คอลัมน์เลขที่ใบงาน (ตรวจข้อมูลซ้ำ เช่น PM26002450)
              </label>
              <select
                value={draftMapping.workOrderCol}
                onChange={(e) =>
                  setDraftMapping((m) => ({ ...m, workOrderCol: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
              >
                {headers.map((h) => (
                  <option key={h.colLetter} value={h.colLetter}>
                    COL: {h.colLetter} — {h.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                คอลัมน์ชื่องาน / เลขที่แผน (สำหรับหน้าต่างเจาะดูงาน)
              </label>
              <select
                value={draftMapping.titleCol}
                onChange={(e) =>
                  setDraftMapping((m) => ({ ...m, titleCol: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-sky-500 focus:outline-none"
              >
                {headers.map((h) => (
                  <option key={h.colLetter} value={h.colLetter}>
                    COL: {h.colLetter} — {h.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Formula Direction */}
          <div>
            <span className="block text-xs font-bold text-slate-700 mb-2">
              ทิศทางการคำนวณจำนวนวัน (COL: {draftMapping.dueDateCol} กับ วันปัจจุบัน)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label
                className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs cursor-pointer ${
                  direction === 'refMinusDue'
                    ? 'border-sky-500 bg-sky-50/70'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="direction"
                  checked={direction === 'refMinusDue'}
                  onChange={() => setDirection('refMinusDue')}
                  className="mt-0.5"
                />
                <div>
                  <div className="font-bold text-slate-800">
                    วันปัจจุบัน − COL: {draftMapping.dueDateCol} (แนะนำ)
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    นับจำนวนวันที่เลยกำหนดมาแล้ว (วันกำหนดในอดีตจะได้ค่าบวก)
                  </div>
                </div>
              </label>

              <label
                className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs cursor-pointer ${
                  direction === 'dueMinusRef'
                    ? 'border-sky-500 bg-sky-50/70'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="direction"
                  checked={direction === 'dueMinusRef'}
                  onChange={() => setDirection('dueMinusRef')}
                  className="mt-0.5"
                />
                <div>
                  <div className="font-bold text-slate-800">
                    COL: {draftMapping.dueDateCol} − วันปัจจุบัน
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    ใช้เมื่อวันที่ในคอลัมน์ V มีค่ามากกว่าวันปัจจุบัน
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Live Preview */}
          {previewRows.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="text-xs font-bold text-slate-700 mb-2">
                ตัวอย่างการอ่านข้อมูล 3 แถวแรก (แถวหัวตาราง: {headerRowNumber}, เกณฑ์ AC ก่อน AB)
              </div>
              <div className="space-y-1.5 text-xs">
                {previewRows.map((row) => {
                  const parsed = parseFlexibleDate(
                    row.cellsByCol[draftMapping.dueDateCol]
                  );
                  const resolved = resolveEffectiveAssignees(
                    row.cellsByCol[draftMapping.assigneeCol],
                    row.cellsByCol[draftMapping.operatorCol]
                  );
                  const st = String(
                    row.cellsByCol[draftMapping.statusCol] ?? ''
                  ).trim();
                  const wo = String(
                    row.cellsByCol[draftMapping.workOrderCol] ?? ''
                  ).trim();
                  return (
                    <div
                      key={row.rowNumber}
                      className="flex flex-wrap items-center gap-2 rounded bg-white border border-slate-200 px-2.5 py-1.5"
                    >
                      <span className="font-mono-num text-slate-400">
                        แถว {row.rowNumber}
                      </span>
                      <span className="text-slate-700">
                        ใบงาน: <strong className="font-mono-num">{wo || '-'}</strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-700">
                        วันที่:{' '}
                        <strong className="font-mono-num">
                          {parsed ? formatSlashDate(parsed) : 'อ่านไม่ได้'}
                        </strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-700">
                        สถานะ: <strong>{st || '-'}</strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-700">
                        นับจาก COL: <strong>{resolved.source}</strong> (
                        {resolved.assignees.join(', ') || '-'})
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0F213E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1A3560] cursor-pointer"
            >
              บันทึกการตั้งค่า
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
