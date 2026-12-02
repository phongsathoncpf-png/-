import { CalendarClock, FileText, UserCheck, Users } from 'lucide-react';
import type { ReportSummary, ThresholdKey } from '../types/backlog';
import { getThresholdDisplay } from './HeaderBanner';

interface KpiStripProps {
  summary: ReportSummary;
  threshold: ThresholdKey;
}

export function KpiStrip({ summary, threshold }: KpiStripProps) {
  const { shortLabel } = getThresholdDisplay(threshold);

  const cards = [
    {
      label: 'จำนวนงาน (รายการต้นฉบับ)',
      value: summary.originalTaskCount.toLocaleString('en-US'),
      unit: 'รายการ',
      icon: FileText,
      iconBg: 'bg-sky-50 border-sky-100',
      iconColor: 'text-[#1D4ED8]',
      valueColor: 'text-[#103A7E]',
    },
    {
      label: 'รวมงานตามผู้รับผิดชอบ (นับแยกรายบุคคล)',
      value: summary.totalAssigneeInstances.toLocaleString('en-US'),
      unit: 'รายการ',
      icon: Users,
      iconBg: 'bg-emerald-50 border-emerald-100',
      iconColor: 'text-[#059669]',
      valueColor: 'text-[#047857]',
    },
    {
      label: `เฉลี่ยงาน${shortLabel} ต่อคน`,
      value: summary.avgPerPerson.toFixed(1),
      unit: 'รายการ/คน',
      icon: CalendarClock,
      iconBg: 'bg-rose-50 border-rose-100',
      iconColor: 'text-[#E11D48]',
      valueColor: 'text-[#E11D48]',
    },
    {
      label: `จำนวนผู้รับผิดชอบที่มีงาน${shortLabel}`,
      value: summary.personCount.toLocaleString('en-US'),
      unit: 'คน',
      icon: UserCheck,
      iconBg: 'bg-violet-50 border-violet-100',
      iconColor: 'text-[#6D28D9]',
      valueColor: 'text-[#5B21B6]',
    },
  ];

  return (
    <section
      aria-label="ตัวชี้วัดภาพรวม"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 print-avoid-break"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="flex items-center gap-4 rounded-xl bg-white border border-slate-200 px-5 py-4"
          >
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${card.iconBg}`}
            >
              <Icon className={`h-6 w-6 ${card.iconColor}`} strokeWidth={1.85} />
            </div>

            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-600 leading-snug">
                {card.label}
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span
                  className={`text-3xl font-bold tracking-tight leading-none font-mono-num ${card.valueColor}`}
                >
                  {card.value}
                </span>
                <span className={`text-xs font-semibold ${card.valueColor}`}>
                  {card.unit}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
