import { useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Clock,
  Image as ImageIcon,
  Search,
  TrendingUp,
  Trophy,
  UserCheck,
} from 'lucide-react';
import type {
  ColumnMapping,
  CompletionPersonSummary,
  CompletionSummary,
  PersonSummary,
} from '../types/backlog';
import { formatThaiShortDate, toIsoInputDate } from '../utils/excelParser';
import { exportReportAsPng } from '../utils/exportPng';

interface CompletionDashboardProps {
  completion: CompletionSummary;
  mapping: ColumnMapping;
  referenceDate: Date;
  onSelectPerson: (person: PersonSummary) => void;
}

type CompletionSortKey =
  | 'completedCount'
  | 'backlogCount'
  | 'totalTrackedCount'
  | 'completionRate'
  | 'completedFromAc'
  | 'completedFromAb';

export function CompletionDashboard({
  completion,
  mapping,
  referenceDate,
  onSelectPerson,
}: CompletionDashboardProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [chartSortMode, setChartSortMode] = useState<'count' | 'rate'>('count');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<CompletionSortKey>('completedCount');
  const [sortDesc, setSortDesc] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const handleSort = (key: CompletionSortKey) => {
    if (sortKey === key) {
      setSortDesc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortDesc(true);
    }
  };

  const handleExportSectionPng = async () => {
    if (!sectionRef.current || isExporting) return;
    setIsExporting(true);
    try {
      await exportReportAsPng(
        sectionRef.current,
        `completion-dashboard-${toIsoInputDate(referenceDate)}.png`
      );
    } finally {
      setIsExporting(false);
    }
  };

  const chartPersons = useMemo(() => {
    const sorted = [...completion.personSummaries];
    if (chartSortMode === 'rate') {
      sorted.sort((a, b) => {
        if (b.completionRate !== a.completionRate) {
          return b.completionRate - a.completionRate;
        }
        if (b.completedCount !== a.completedCount) {
          return b.completedCount - a.completedCount;
        }
        return a.name.localeCompare(b.name, 'th');
      });
    } else {
      sorted.sort((a, b) => {
        if (b.completedCount !== a.completedCount) {
          return b.completedCount - a.completedCount;
        }
        if (b.completionRate !== a.completionRate) {
          return b.completionRate - a.completionRate;
        }
        return a.name.localeCompare(b.name, 'th');
      });
    }
    return sorted.slice(0, 14);
  }, [completion.personSummaries, chartSortMode]);

  const top5Achievers = useMemo(
    () =>
      [...completion.personSummaries]
        .filter((p) => p.completedCount > 0)
        .sort((a, b) => {
          if (b.completedCount !== a.completedCount) {
            return b.completedCount - a.completedCount;
          }
          return b.completionRate - a.completionRate;
        })
        .slice(0, 5),
    [completion.personSummaries]
  );

  const filteredAndSortedTable = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? completion.personSummaries.filter((p) =>
          p.name.toLowerCase().includes(q)
        )
      : completion.personSummaries;

    return [...list].sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      if (diff !== 0) return sortDesc ? -diff : diff;
      if (b.completedCount !== a.completedCount) {
        return b.completedCount - a.completedCount;
      }
      return a.name.localeCompare(b.name, 'th');
    });
  }, [completion.personSummaries, searchQuery, sortKey, sortDesc]);

  const maxChartTotal = useMemo(() => {
    if (chartSortMode === 'rate') return 100;
    return Math.max(...chartPersons.map((p) => p.totalTrackedCount), 10);
  }, [chartPersons, chartSortMode]);

  const kpiCards = [
    {
      label: 'งานเสร็จสิ้นทั้งหมด (ต้นฉบับ)',
      value: completion.completedOriginalCount.toLocaleString('en-US'),
      unit: 'รายการ',
      sub: `นับแยกรายบุคคล ${completion.completedInstances.toLocaleString('en-US')} รายการ`,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 border-emerald-200',
      iconColor: 'text-[#059669]',
      valueColor: 'text-[#047857]',
    },
    {
      label: 'งานที่ยังค้าง (มอบหมาย + ดำเนินการ)',
      value: completion.backlogOriginalCount.toLocaleString('en-US'),
      unit: 'รายการ',
      sub: `นับแยกรายบุคคล ${completion.backlogInstances.toLocaleString('en-US')} รายการ`,
      icon: Clock,
      iconBg: 'bg-amber-50 border-amber-200',
      iconColor: 'text-amber-600',
      valueColor: 'text-amber-700',
    },
    {
      label: 'อัตราความสำเร็จรวม (Success Rate)',
      value: `${completion.overallCompletionRate.toFixed(1)}%`,
      unit: '',
      sub: `ต้นฉบับเสร็จ ${completion.originalCompletionRate.toFixed(1)}% (${completion.completedOriginalCount}/${completion.totalTrackedOriginalCount})`,
      icon: TrendingUp,
      iconBg: 'bg-teal-50 border-teal-200',
      iconColor: 'text-teal-700',
      valueColor: 'text-teal-700',
      progress: completion.overallCompletionRate,
    },
    {
      label: 'ผู้รับผิดชอบที่ปิดงานสำเร็จ',
      value: completion.completedPersonCount.toLocaleString('en-US'),
      unit: 'คน',
      sub: `เฉลี่ยปิดงาน ${completion.avgCompletedPerPerson.toFixed(1)} รายการ/คน`,
      icon: UserCheck,
      iconBg: 'bg-sky-50 border-sky-200',
      iconColor: 'text-[#0284C7]',
      valueColor: 'text-[#0369A1]',
    },
  ];

  const handleRowClick = (item: CompletionPersonSummary) => {
    onSelectPerson(item.personSummary);
  };

  return (
    <section
      ref={sectionRef}
      aria-label="แดชบอร์ดความสำเร็จ สรุปงานเสร็จสิ้นรายบุคคล"
      className="space-y-4 pt-2"
    >
      {/* Achievement Banner */}
      <div className="rounded-xl bg-gradient-to-r from-[#064E3B] via-[#065F46] to-[#047857] px-6 py-4 text-white border border-emerald-800 print-avoid-break">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 border border-white/20">
              <Award className="h-6 w-6 text-emerald-200" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight leading-tight">
                แดชบอร์ดความสำเร็จ — สรุปงาน
                <span className="text-emerald-200 mx-1.5">เสร็จสิ้น</span>
                รายบุคคล
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-emerald-100/90 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>สถานะ: เสร็จสิ้น / เสร็จสิน (COL: {mapping.statusCol})</span>
                <span aria-hidden="true" className="text-emerald-400/60">
                  |
                </span>
                <span>
                  นับผู้รับผิดชอบ: COL: {mapping.operatorCol} (ช่าง) ก่อน COL:{' '}
                  {mapping.assigneeCol}
                </span>
                <span aria-hidden="true" className="text-emerald-400/60">
                  |
                </span>
                <span>ข้อมูลทั้งหมดในฐานข้อมูล ณ {formatThaiShortDate(referenceDate)}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
            <div className="rounded-lg bg-emerald-950/45 border border-emerald-400/30 px-3.5 py-2 text-right">
              <div className="text-[11px] text-emerald-200 leading-none">
                อัตราความสำเร็จรวม
              </div>
              <div className="mt-1 text-lg font-bold font-mono-num leading-none text-white">
                {completion.overallCompletionRate.toFixed(1)}%
                <span className="ml-1.5 text-xs font-normal text-emerald-200">
                  ({completion.completedInstances.toLocaleString('en-US')}/
                  {completion.totalTrackedInstances.toLocaleString('en-US')})
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportSectionPng}
              disabled={isExporting}
              className="no-print no-png-export inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 px-3 py-2 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>{isExporting ? 'กำลังสร้างภาพ...' : 'ส่งออก PNG ความสำเร็จ'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Achievement KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 print-avoid-break">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="flex flex-col justify-between rounded-xl bg-white border border-slate-200 px-5 py-4"
            >
              <div className="flex items-center gap-4">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${card.iconBg}`}
                >
                  <Icon className={`h-6 w-6 ${card.iconColor}`} strokeWidth={1.85} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-600 leading-snug">
                    {card.label}
                  </div>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span
                      className={`text-3xl font-bold tracking-tight leading-none font-mono-num ${card.valueColor}`}
                    >
                      {card.value}
                    </span>
                    {card.unit && (
                      <span className={`text-xs font-semibold ${card.valueColor}`}>
                        {card.unit}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 font-mono-num truncate">
                    {card.sub}
                  </div>
                </div>
              </div>

              {card.progress !== undefined && (
                <div className="mt-3 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#10B981] transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, card.progress))}%` }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Middle Row: Achievement Bar Chart + Top 5 Achievers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Completed vs Backlog Horizontal Bar Chart */}
        <div className="lg:col-span-7 flex flex-col rounded-xl bg-white border border-slate-200 p-5 print-avoid-break">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <BarChart3 className="h-5 w-5 text-[#047857] shrink-0" strokeWidth={2} />
              <h3 className="text-base sm:text-lg font-bold text-[#0F213E]">
                จำนวนงานเสร็จสิ้นและอัตราความสำเร็จ รายบุคคล
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#10B981]" />
                <span>เสร็จสิ้น</span>
              </span>
              {chartSortMode === 'count' && (
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-500">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#CBD5E1]" />
                  <span>คงค้าง</span>
                </span>
              )}

              <div className="no-print no-png-export inline-flex items-center rounded-lg bg-slate-100 p-0.5 ml-1">
                <button
                  type="button"
                  onClick={() => setChartSortMode('count')}
                  className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer ${
                    chartSortMode === 'count'
                      ? 'bg-white text-[#047857] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  เรียงตามงานเสร็จ
                </button>
                <button
                  type="button"
                  onClick={() => setChartSortMode('rate')}
                  className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer ${
                    chartSortMode === 'rate'
                      ? 'bg-white text-[#047857] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  เรียงตาม % สำเร็จ
                </button>
              </div>
            </div>
          </div>

          {chartPersons.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-12 text-sm text-slate-500">
              ยังไม่มีข้อมูลสถานะ &quot;เสร็จสิ้น&quot; หรือ &quot;เสร็จสิน&quot; ในไฟล์นี้
            </div>
          ) : (
            <div className="mt-4 flex-1 space-y-2.5">
              {chartPersons.map((p) => {
                const barWidthPct =
                  chartSortMode === 'rate'
                    ? Math.max(p.completionRate, p.completedCount > 0 ? 2 : 0)
                    : Math.max((p.totalTrackedCount / maxChartTotal) * 100, 2);

                const completedSegPct =
                  chartSortMode === 'rate'
                    ? 100
                    : p.totalTrackedCount > 0
                    ? (p.completedCount / p.totalTrackedCount) * 100
                    : 0;

                const backlogSegPct =
                  chartSortMode === 'rate' ? 0 : Math.max(0, 100 - completedSegPct);

                return (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => handleRowClick(p)}
                    title={`${p.name}: เสร็จสิ้น ${p.completedCount} / ทั้งหมด ${p.totalTrackedCount} งาน (${p.completionRate.toFixed(1)}%)`}
                    className="group w-full flex items-center gap-3 text-left rounded-md py-0.5 hover:bg-emerald-50/40 transition-colors cursor-pointer"
                  >
                    <span className="w-36 sm:w-40 shrink-0 text-right text-xs sm:text-sm font-medium text-slate-700 group-hover:text-[#047857] truncate">
                      {p.name}
                    </span>

                    <div className="relative flex-1 flex items-center h-6 min-w-0 pr-36">
                      <div
                        className="relative flex h-5 rounded-r-md overflow-hidden shrink-0 bg-slate-100"
                        style={{ width: `${barWidthPct}%` }}
                      >
                        {p.completedCount > 0 && (
                          <div
                            className="h-full bg-[#10B981]"
                            style={{ width: `${completedSegPct}%` }}
                          />
                        )}
                        {chartSortMode === 'count' && p.backlogCount > 0 && (
                          <div
                            className="h-full bg-[#CBD5E1] border-l border-white/70"
                            style={{ width: `${backlogSegPct}%` }}
                          />
                        )}
                      </div>

                      <div className="relative z-10 ml-2 px-1 rounded bg-white/95 flex items-baseline gap-1.5 shrink-0 font-mono-num whitespace-nowrap">
                        <span className="text-xs sm:text-sm font-bold text-[#047857]">
                          {p.completedCount}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          / {p.totalTrackedCount} ({p.completionRate.toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Top 5 Achievers */}
        <div className="lg:col-span-5 flex flex-col rounded-xl bg-white border border-slate-200 p-5 print-avoid-break">
          <div className="flex items-center justify-between gap-2 pb-4">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-5 w-5 text-emerald-600 shrink-0" strokeWidth={2} />
              <h3 className="text-base sm:text-lg font-bold text-[#0F213E]">
                Top 5 ผู้ปิดงานเสร็จสิ้นสูงสุด
              </h3>
            </div>
            <span className="text-[11px] text-slate-500 font-mono-num">
              COL AC: {completion.completedFromAc} · AB: {completion.completedFromAb}
            </span>
          </div>

          {top5Achievers.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-10 text-sm text-slate-500">
              ยังไม่มีรายการงานสถานะเสร็จสิ้น
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200 flex-1">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-[#064E3B] text-white text-xs font-semibold">
                    <th className="py-2.5 px-3 text-center w-12">อันดับ</th>
                    <th className="py-2.5 px-3 text-left">ผู้รับผิดชอบ</th>
                    <th className="py-2.5 px-3 text-right">เสร็จสิ้น</th>
                    <th className="py-2.5 px-3 text-right">คงค้าง</th>
                    <th className="py-2.5 px-3 text-right w-24">สำเร็จ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {top5Achievers.map((person, idx) => (
                    <tr
                      key={person.name}
                      onClick={() => handleRowClick(person)}
                      className="hover:bg-emerald-50/50 transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-3 text-center font-bold text-emerald-800 font-mono-num">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900">
                        <span className="hover:underline">{person.name}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#059669] font-mono-num">
                        {person.completedCount.toLocaleString('en-US')}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-500 font-mono-num">
                        {person.backlogCount.toLocaleString('en-US')}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num">
                        <span className="inline-block rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-xs font-bold text-emerald-800">
                          {person.completionRate.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Full Individual Achievement Table */}
      <div className="rounded-xl bg-white border border-slate-200 p-5 print-avoid-break">
        <div className="flex flex-col gap-3 pb-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#0F213E]">
              ตารางสรุปความสำเร็จรายบุคคล (งานเสร็จสิ้น vs งานคงค้าง)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              คลิกที่รายชื่อเพื่อเจาะดูรายการงานที่เสร็จสิ้นและงานคงค้างของแต่ละคน
            </p>
          </div>

          <div className="no-print relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อผู้รับผิดชอบ..."
              className="w-56 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {filteredAndSortedTable.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            ไม่พบข้อมูลผู้รับผิดชอบที่ตรงกับเงื่อนไข
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-[#064E3B] text-white text-xs font-semibold">
                  <th className="py-3 px-3 text-center w-12">ลำดับ</th>
                  <th className="py-3 px-3 text-left min-w-[180px]">ผู้รับผิดชอบ</th>
                  <th className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('completedCount')}
                      className="inline-flex items-center gap-1 hover:text-emerald-200 cursor-pointer whitespace-nowrap"
                    >
                      <span>เสร็จสิ้น</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('backlogCount')}
                      className="inline-flex items-center gap-1 hover:text-amber-200 cursor-pointer whitespace-nowrap"
                    >
                      <span>คงค้าง</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('totalTrackedCount')}
                      className="inline-flex items-center gap-1 hover:text-sky-200 cursor-pointer whitespace-nowrap"
                    >
                      <span>รวมทั้งหมด</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('completionRate')}
                      className="inline-flex items-center gap-1 hover:text-emerald-200 cursor-pointer whitespace-nowrap"
                    >
                      <span>อัตราความสำเร็จ</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="py-3 px-3 text-left min-w-[140px]">แถบความคืบหน้า</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">
                    ช่าง COL:{mapping.operatorCol}
                  </th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">
                    มอบหมาย COL:{mapping.assigneeCol}
                  </th>
                  <th className="no-print py-3 px-3 text-center w-16">ดูงาน</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200 bg-white">
                {filteredAndSortedTable.map((p, idx) => (
                  <tr
                    key={p.name}
                    onClick={() => handleRowClick(p)}
                    className="hover:bg-emerald-50/50 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 px-3 text-center font-medium text-slate-500 font-mono-num">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      <span className="hover:underline">{p.name}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num">
                      {p.completedCount > 0 ? (
                        <span className="inline-block min-w-[2.5rem] rounded bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-center text-xs font-bold text-[#047857]">
                          {p.completedCount.toLocaleString('en-US')}
                        </span>
                      ) : (
                        <span className="text-slate-300">0</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-700 font-medium">
                      {p.backlogCount.toLocaleString('en-US')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#0F213E] font-mono-num">
                      {p.totalTrackedCount.toLocaleString('en-US')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#047857] font-mono-num">
                      {p.completionRate.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#10B981]"
                          style={{ width: `${Math.min(100, Math.max(0, p.completionRate))}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-600">
                      {p.completedFromAc.toLocaleString('en-US')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-600">
                      {p.completedFromAb.toLocaleString('en-US')}
                    </td>
                    <td className="no-print py-2.5 px-3 text-center">
                      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-700 hover:text-emerald-900 whitespace-nowrap">
                        <span>ดู</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>

              <tfoot>
                <tr className="bg-emerald-50/70 border-t-2 border-emerald-200 text-xs font-bold text-[#064E3B]">
                  <td className="py-2.5 px-3" />
                  <td className="py-2.5 px-3">
                    รวมทั้งหมด ({completion.personSummaries.length} คน)
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num">
                    {completion.completedInstances.toLocaleString('en-US')}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num">
                    {completion.backlogInstances.toLocaleString('en-US')}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num">
                    {completion.totalTrackedInstances.toLocaleString('en-US')}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num">
                    {completion.overallCompletionRate.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3" />
                  <td className="py-2.5 px-3 text-right font-mono-num">
                    {completion.completedFromAc.toLocaleString('en-US')}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num">
                    {completion.completedFromAb.toLocaleString('en-US')}
                  </td>
                  <td className="no-print py-2.5 px-3" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
