import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  LayoutGrid,
  Lightbulb,
  Wrench,
} from 'lucide-react';
import type {
  ColumnMapping,
  FormulaDirection,
  ReportSummary,
  ThresholdKey,
} from '../types/backlog';
import { formatSlashDate, isCompletedStatus } from '../utils/excelParser';
import { getStatusDisplayLabel, getThresholdDisplay } from './HeaderBanner';

interface OverviewSummaryCardProps {
  summary: ReportSummary;
  threshold: ThresholdKey;
  statusFilter: string;
  referenceDate: Date;
  mapping: ColumnMapping;
  formulaDirection: FormulaDirection;
}

export function OverviewSummaryCard({
  summary,
  threshold,
  statusFilter,
  referenceDate,
  mapping,
  formulaDirection,
}: OverviewSummaryCardProps) {
  const { shortLabel } = getThresholdDisplay(threshold);
  const statusDisplay = getStatusDisplayLabel(statusFilter);

  const assignedStats = summary.statusBreakdown.find(
    (s) => s.status === 'มอบหมายงาน'
  );
  const inProgressStats = summary.statusBreakdown.find(
    (s) => s.status === 'กำลังดำเนินการ'
  );
  const completedStatsList = summary.statusBreakdown.filter((s) =>
    isCompletedStatus(s.status)
  );
  const completedStats =
    completedStatsList.length > 0
      ? completedStatsList.reduce(
          (acc, cur) => ({
            originalCount: acc.originalCount + cur.originalCount,
            instanceCount: acc.instanceCount + cur.instanceCount,
            fromAb: acc.fromAb + cur.fromAb,
            fromAc: acc.fromAc + cur.fromAc,
          }),
          { originalCount: 0, instanceCount: 0, fromAb: 0, fromAc: 0 }
        )
      : null;

  const otherStats = summary.statusBreakdown.filter(
    (s) =>
      s.status !== 'มอบหมายงาน' &&
      s.status !== 'กำลังดำเนินการ' &&
      !isCompletedStatus(s.status)
  );

  return (
    <div className="flex flex-col rounded-xl bg-white border border-slate-200 p-5 h-full print-avoid-break">
      <div className="flex items-center justify-between gap-2 pb-4">
        <div className="flex items-center gap-2.5">
          <LayoutGrid className="h-5 w-5 text-[#0F213E] shrink-0" strokeWidth={2} />
          <h2 className="text-base sm:text-lg font-bold text-[#0F213E]">
            สถานะและภาพรวม (แยกประเภท)
          </h2>
        </div>
        <span className="text-[11px] font-medium text-slate-500 font-mono-num">
          COL {mapping.assigneeCol}: {summary.totalFromAb} · COL {mapping.operatorCol}:{' '}
          {summary.totalFromAc}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 flex-1">
        {/* Left: Separated Status Cards */}
        <div className="md:col-span-6 flex flex-col">
          <div className="text-xs font-bold text-slate-700 mb-2">
            แยกตามประเภทงาน ({shortLabel})
          </div>
          <div
            className={`flex-1 grid grid-cols-1 gap-2.5 ${
              completedStats ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
            }`}
          >
            {/* มอบหมายงาน */}
            <div className="flex flex-col justify-between rounded-xl bg-rose-50/80 border border-rose-200/80 p-3.5">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-[#E11D48] shrink-0" />
                <span className="text-xs font-bold text-[#BE123C]">มอบหมายงาน</span>
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-[#DC2626] font-mono-num leading-none">
                  {(assignedStats?.instanceCount ?? 0).toLocaleString('en-US')}
                </span>
                <span className="text-[11px] font-semibold text-[#DC2626]">รายการ</span>
              </div>
              <div className="mt-1.5 text-[11px] text-rose-700/90 font-mono-num">
                ต้นฉบับ {assignedStats?.originalCount ?? 0} · จาก COL:{' '}
                {mapping.assigneeCol} ({assignedStats?.fromAb ?? 0})
              </div>
            </div>

            {/* กำลังดำเนินการ */}
            <div className="flex flex-col justify-between rounded-xl bg-sky-50/80 border border-sky-200/80 p-3.5">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-[#0284C7] shrink-0" />
                <span className="text-xs font-bold text-[#0369A1]">กำลังดำเนินการ</span>
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-[#0369A1] font-mono-num leading-none">
                  {(inProgressStats?.instanceCount ?? 0).toLocaleString('en-US')}
                </span>
                <span className="text-[11px] font-semibold text-[#0369A1]">รายการ</span>
              </div>
              <div className="mt-1.5 text-[11px] text-sky-800/90 font-mono-num">
                ต้นฉบับ {inProgressStats?.originalCount ?? 0} · ช่าง COL:{' '}
                {mapping.operatorCol} ({inProgressStats?.fromAc ?? 0})
              </div>
            </div>

            {/* เสร็จสิ้น */}
            {completedStats && (
              <div className="flex flex-col justify-between rounded-xl bg-emerald-50/85 border border-emerald-200/80 p-3.5">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#059669] shrink-0" />
                  <span className="text-xs font-bold text-[#047857]">เสร็จสิ้น</span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold text-[#059669] font-mono-num leading-none">
                    {completedStats.instanceCount.toLocaleString('en-US')}
                  </span>
                  <span className="text-[11px] font-semibold text-[#059669]">รายการ</span>
                </div>
                <div className="mt-1.5 text-[11px] text-emerald-800/90 font-mono-num">
                  ต้นฉบับ {completedStats.originalCount} · ช่าง AC (
                  {completedStats.fromAc}) / AB ({completedStats.fromAb})
                </div>
              </div>
            )}
          </div>

          {otherStats.length > 0 && (
            <div className="mt-2 text-[11px] text-slate-600 flex flex-wrap gap-x-3 gap-y-1">
              {otherStats.map((st) => (
                <span key={st.status} className="font-mono-num">
                  {st.status}: <strong>{st.instanceCount}</strong> รายการ
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right: Aging Min / Avg / Max */}
        <div className="md:col-span-6 flex flex-col">
          <div className="text-xs font-bold text-slate-700 mb-2">อายุงาน (วัน)</div>
          <div className="flex-1 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 border border-slate-200/80 p-2.5">
            <div className="flex flex-col items-center justify-center rounded-lg bg-white border border-slate-200/80 px-2 py-3 text-center">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                <Calendar className="h-3.5 w-3.5 text-amber-500" />
                <span>น้อยสุด</span>
              </div>
              <div className="mt-1 text-2xl font-bold text-amber-500 font-mono-num leading-none">
                {summary.minDays}
              </div>
              <div className="mt-1 text-[11px] font-medium text-slate-600">วัน</div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-lg bg-white border border-slate-200/80 px-2 py-3 text-center">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                <Calendar className="h-3.5 w-3.5 text-red-500" />
                <span>เฉลี่ย</span>
              </div>
              <div className="mt-1 text-2xl font-bold text-red-600 font-mono-num leading-none">
                {summary.avgDays}
              </div>
              <div className="mt-1 text-[11px] font-medium text-slate-600">วัน</div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-lg bg-white border border-slate-200/80 px-2 py-3 text-center">
              <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                <Calendar className="h-3.5 w-3.5 text-rose-700" />
                <span>มากสุด</span>
              </div>
              <div className="mt-1 text-2xl font-bold text-rose-800 font-mono-num leading-none">
                {summary.maxDays}
              </div>
              <div className="mt-1 text-[11px] font-medium text-slate-600">วัน</div>
            </div>
          </div>
        </div>
      </div>

      {/* Notes (hidden on PNG / Print export) */}
      <div className="no-png-export no-print mt-4 flex items-start gap-3 rounded-xl bg-amber-50/70 border border-amber-200/70 px-4 py-3 text-xs text-slate-700">
        <Lightbulb className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" strokeWidth={2} />
        <div className="space-y-0.5 leading-relaxed">
          <div className="font-bold text-slate-800">หมายเหตุหลักเกณฑ์การนับ</div>
          <div>
            1. <strong>COL: {mapping.assigneeCol}</strong> (ผู้ได้รับมอบหมายงาน) — นับรายชื่อเมื่อยังไม่มีผู้ดำเนินการ/ช่างใน{' '}
            <strong>COL: {mapping.operatorCol}</strong>
          </div>
          <div>
            2. <strong>COL: {mapping.operatorCol}</strong> (ผู้ดำเนินการ/ช่าง) — หากมีรายชื่อแล้ว ให้นับ{' '}
            <strong>COL: {mapping.operatorCol}</strong> โดยไม่นับซ้ำคนใน{' '}
            <strong>COL: {mapping.assigneeCol}</strong>
          </div>
          <div>
            3. กรองสถานะ {statusDisplay} (COL: {mapping.statusCol}) · เกณฑ์ {shortLabel}{' '}
            ({formulaDirection === 'refMinusDue'
              ? `ถึงวันที่ ${formatSlashDate(referenceDate)}`
              : `COL: ${mapping.dueDateCol} − ${formatSlashDate(referenceDate)}`})
          </div>
        </div>
      </div>
    </div>
  );
}
