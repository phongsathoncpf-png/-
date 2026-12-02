import { Calendar, CheckCircle2, ClipboardCheck, Clock } from 'lucide-react';
import {
  STATUS_FILTER_ALL,
  STATUS_FILTER_COMBINED,
  STATUS_FILTER_COMPLETED,
  type ColumnMapping,
  type FormulaDirection,
  type ThresholdKey,
} from '../types/backlog';
import { formatThaiShortDate, isCompletedStatus } from '../utils/excelParser';

export type QuarterKey = 'Q1' | 'Q2' | 'Q3' | 'Q4';

interface HeaderBannerProps {
  threshold: ThresholdKey;
  statusFilter: string;
  referenceDate: Date;
  mapping: ColumnMapping;
  formulaDirection: FormulaDirection;
  isSampleData?: boolean;
  selectedYear?: number | 'all';
  selectedQuarter?: QuarterKey | 'all';
}

export function getThresholdDisplay(threshold: ThresholdKey): {
  titleHighlight: string;
  criteriaText: string;
  shortLabel: string;
} {
  switch (threshold) {
    case '30':
      return {
        titleHighlight: 'เกิน 30 วัน',
        criteriaText: 'เกิน 30 วัน',
        shortLabel: 'เกิน 30 วัน',
      };
    case '60':
      return {
        titleHighlight: 'เกิน 60 วัน',
        criteriaText: 'เกิน 60 วัน',
        shortLabel: 'เกิน 60 วัน',
      };
    case '90':
      return {
        titleHighlight: 'เกิน 90 วัน',
        criteriaText: 'เกิน 90 วัน',
        shortLabel: 'เกิน 90 วัน',
      };
    case '120':
      return {
        titleHighlight: 'เกิน 120 วัน',
        criteriaText: 'เกิน 120 วัน',
        shortLabel: 'เกิน 120 วัน',
      };
    case 'all':
      return {
        titleHighlight: 'ทั้งหมด',
        criteriaText: 'ทั้งหมด (ไม่จำกัดวันค้าง)',
        shortLabel: 'ทั้งหมด',
      };
  }
}

export function getStatusDisplayLabel(statusFilter: string): string {
  if (statusFilter === STATUS_FILTER_COMBINED) {
    return 'มอบหมายงาน + กำลังดำเนินการ';
  }
  if (statusFilter === STATUS_FILTER_COMPLETED || isCompletedStatus(statusFilter)) {
    return 'เสร็จสิ้น / เสร็จสิน';
  }
  if (statusFilter === STATUS_FILTER_ALL) {
    return 'ทุกสถานะทั้งหมด';
  }
  return statusFilter;
}

export function getPeriodDisplayLabel(
  isSampleData?: boolean,
  selectedYear?: number | 'all',
  selectedQuarter?: QuarterKey | 'all'
): string | null {
  if (isSampleData) return null;
  if (selectedYear === 'all' && selectedQuarter === 'all') {
    return 'ทุกปีรวมกัน (Q1–Q4)';
  }
  if (selectedYear !== 'all' && selectedYear !== undefined && selectedQuarter === 'all') {
    return `ทั้งปี ${selectedYear} (Q1–Q4)`;
  }
  if (selectedYear === 'all' && selectedQuarter && selectedQuarter !== 'all') {
    return `${selectedQuarter} (ทุกปี)`;
  }
  if (selectedYear !== 'all' && selectedYear !== undefined && selectedQuarter && selectedQuarter !== 'all') {
    return `${selectedQuarter}/${selectedYear}`;
  }
  return null;
}

export function HeaderBanner({
  threshold,
  statusFilter,
  referenceDate,
  mapping,
  formulaDirection,
  isSampleData,
  selectedYear = 'all',
  selectedQuarter = 'all',
}: HeaderBannerProps) {
  const { titleHighlight, criteriaText } = getThresholdDisplay(threshold);
  const statusDisplay = getStatusDisplayLabel(statusFilter);
  const periodLabel = getPeriodDisplayLabel(
    isSampleData,
    selectedYear,
    selectedQuarter
  );
  const formulaLabel =
    formulaDirection === 'refMinusDue'
      ? `จากวันที่กำหนดการดำเนินงาน – COL: ${mapping.dueDateCol}`
      : `COL: ${mapping.dueDateCol} – วันปัจจุบัน`;

  const isCompletedView =
    statusFilter === STATUS_FILTER_COMPLETED || isCompletedStatus(statusFilter);

  return (
    <header className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#0B1C36] via-[#102648] to-[#0E2240] px-6 py-5 text-white border border-[#1E3A63]">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start sm:items-center gap-4">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/10 border border-white/15">
            <ClipboardCheck className="h-7 w-7 text-white" strokeWidth={1.75} />
            <span
              className={`absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#0B1C36] ${
                isCompletedView ? 'bg-[#10B981]' : 'bg-[#EF4444]'
              }`}
            >
              {isCompletedView ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
              ) : (
                <Clock className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
              )}
            </span>
          </div>

          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
              <span>{isCompletedView ? 'สรุปงานเสร็จสิ้น' : 'สรุปงานคงค้าง'}</span>
              <span
                className={`mx-1.5 ${
                  isCompletedView ? 'text-[#34D399]' : 'text-[#FF5A5F]'
                }`}
              >
                {titleHighlight}
              </span>
              <span>รายบุคคล</span>
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-300 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span>สถานะ: {statusDisplay}</span>
              {periodLabel && (
                <>
                  <span aria-hidden="true" className="text-slate-500">
                    |
                  </span>
                  <span className="font-medium text-sky-200">
                    รอบข้อมูล: {periodLabel}
                  </span>
                </>
              )}
              <span className="no-png-export inline-flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span>(COL: {mapping.statusCol})</span>
                <span aria-hidden="true" className="text-slate-500">
                  |
                </span>
                <span>
                  เกณฑ์: {criteriaText} ({formulaLabel})
                </span>
                <span aria-hidden="true" className="text-slate-500">
                  |
                </span>
                <span>
                  นับผู้รับผิดชอบ: COL: {mapping.operatorCol} (ช่าง) ก่อน COL: {mapping.assigneeCol}
                </span>
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start lg:self-auto rounded-lg bg-[#162D52] px-4 py-2.5 border border-[#284775] shrink-0">
          <Calendar className="h-6 w-6 text-sky-300 shrink-0" strokeWidth={1.75} />
          <div>
            <div className="text-[11px] font-medium text-slate-300 leading-none">
              ข้อมูล ณ วันที่
            </div>
            <div className="mt-1 text-lg sm:text-xl font-bold text-white leading-none tabular-nums">
              {formatThaiShortDate(referenceDate)}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
