import { BarChart3 } from 'lucide-react';
import type { PersonSummary, ThresholdKey } from '../types/backlog';
import { getThresholdDisplay } from './HeaderBanner';

interface HorizontalBarChartProps {
  persons: PersonSummary[];
  threshold: ThresholdKey;
  onSelectPerson: (person: PersonSummary) => void;
}

export function HorizontalBarChart({
  persons,
  threshold,
  onSelectPerson,
}: HorizontalBarChartProps) {
  const { shortLabel } = getThresholdDisplay(threshold);
  const displayPersons = persons.slice(0, 14);
  const maxVal = Math.max(...displayPersons.map((p) => p.totalTasks), 10);

  // Compute nice X-axis step
  const rawStep = maxVal / 7;
  const magnitude = Math.pow(10, Math.floor(Math.log10(Math.max(rawStep, 1))));
  const niceMultipliers = [1, 2, 2.5, 5, 10];
  const step =
    niceMultipliers.find((m) => m * magnitude >= rawStep)! * magnitude || 1;
  const axisMax = Math.ceil(maxVal / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= axisMax; v += step) {
    ticks.push(Math.round(v));
  }

  const hasAssigned = displayPersons.some((p) => p.assignedCount > 0);
  const hasInProgress = displayPersons.some((p) => p.inProgressCount > 0);
  const hasCompleted = displayPersons.some((p) => p.completedCount > 0);
  const hasOtherStatuses = displayPersons.some((p) => p.otherStatusCount > 0);

  return (
    <div className="flex flex-col rounded-xl bg-white border border-slate-200 p-5 h-full print-avoid-break">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5 min-w-0">
          <BarChart3 className="h-5 w-5 text-[#0F213E] shrink-0" strokeWidth={2} />
          <h2 className="text-base sm:text-lg font-bold text-[#0F213E] truncate">
            จำนวนงาน{shortLabel} รายบุคคล
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {(hasAssigned || !hasCompleted) && (
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#EF4444]" />
              <span>มอบหมายงาน</span>
            </span>
          )}
          {(hasInProgress || !hasCompleted) && (
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#0284C7]" />
              <span>กำลังดำเนินการ</span>
            </span>
          )}
          {hasCompleted && (
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#10B981]" />
              <span>เสร็จสิ้น</span>
            </span>
          )}
          {hasOtherStatuses && (
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#94A3B8]" />
              <span>อื่นๆ</span>
            </span>
          )}
          <span className="text-slate-400">|</span>
          <span className="font-medium text-slate-500 whitespace-nowrap">
            หน่วย: รายการ
          </span>
        </div>
      </div>

      {displayPersons.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-12 text-sm text-slate-500">
          ไม่พบข้อมูลงานที่ตรงตามเงื่อนไข
        </div>
      ) : (
        <div className="mt-4 flex-1 flex flex-col justify-between">
          <div className="relative space-y-2.5">
            {displayPersons.map((person) => {
              const totalWidthPct =
                axisMax > 0 ? Math.max((person.totalTasks / axisMax) * 100, 1.5) : 0;
              const denom = Math.max(person.totalTasks, 1);
              const assignedPctOfBar = (person.assignedCount / denom) * 100;
              const inProgressPctOfBar = (person.inProgressCount / denom) * 100;
              const completedPctOfBar = (person.completedCount / denom) * 100;
              const otherPctOfBar = (person.otherStatusCount / denom) * 100;

              return (
                <button
                  key={person.name}
                  type="button"
                  onClick={() => onSelectPerson(person)}
                  title={`${person.name}: รวม ${person.totalTasks} รายการ (มอบหมายงาน ${person.assignedCount} · กำลังดำเนินการ ${person.inProgressCount}${person.completedCount > 0 ? ` · เสร็จสิ้น ${person.completedCount}` : ''}${person.otherStatusCount > 0 ? ` · อื่นๆ ${person.otherStatusCount}` : ''})`}
                  className="group w-full flex items-center gap-3 text-left rounded-md py-0.5 hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                >
                  <span className="w-36 sm:w-40 shrink-0 text-right text-xs sm:text-sm font-medium text-slate-700 group-hover:text-[#0F213E] truncate">
                    {person.name}
                  </span>

                  <div className="relative flex-1 flex items-center h-6 min-w-0 pr-32">
                    {/* Subtle vertical grid lines aligned to bar scale */}
                    <div className="absolute inset-y-0 left-0 right-32 pointer-events-none flex justify-between">
                      {ticks.map((t) => (
                        <div
                          key={t}
                          className="h-full border-l border-slate-100 first:border-slate-200"
                        />
                      ))}
                    </div>

                    {/* Multi-Part Stacked Bar (มอบหมายงาน + กำลังดำเนินการ + เสร็จสิ้น) */}
                    <div
                      className="relative flex h-5.5 rounded-r-md overflow-hidden shrink-0 transition-all duration-150 group-hover:brightness-95"
                      style={{ width: `${totalWidthPct}%` }}
                    >
                      {person.assignedCount > 0 && (
                        <div
                          className="h-full bg-[#EF4444]"
                          style={{ width: `${assignedPctOfBar}%` }}
                        />
                      )}

                      {person.inProgressCount > 0 && (
                        <div
                          className={`h-full bg-[#0284C7] ${
                            person.assignedCount > 0 ? 'border-l border-white/70' : ''
                          }`}
                          style={{ width: `${inProgressPctOfBar}%` }}
                        />
                      )}

                      {person.completedCount > 0 && (
                        <div
                          className={`h-full bg-[#10B981] ${
                            person.assignedCount > 0 || person.inProgressCount > 0
                              ? 'border-l border-white/70'
                              : ''
                          }`}
                          style={{ width: `${completedPctOfBar}%` }}
                        />
                      )}

                      {person.otherStatusCount > 0 && (
                        <div
                          className={`h-full bg-[#94A3B8] ${
                            person.assignedCount > 0 ||
                            person.inProgressCount > 0 ||
                            person.completedCount > 0
                              ? 'border-l border-white/70'
                              : ''
                          }`}
                          style={{ width: `${otherPctOfBar}%` }}
                        />
                      )}
                    </div>

                    {/* Right-side Total + Breakdown numbers */}
                    <div className="relative z-10 ml-1.5 px-1 rounded bg-white/95 flex items-baseline gap-1 shrink-0 font-mono-num whitespace-nowrap">
                      <span className="text-xs sm:text-sm font-bold text-[#0F213E]">
                        {person.totalTasks}
                      </span>
                      <span className="text-[11px] font-semibold">
                        <span className="text-slate-400">(</span>
                        <span className="text-[#DC2626]">{person.assignedCount}</span>
                        <span className="text-slate-400">/</span>
                        <span className="text-[#0284C7]">{person.inProgressCount}</span>
                        {hasCompleted && (
                          <>
                            <span className="text-slate-400">/</span>
                            <span className="text-[#059669]">{person.completedCount}</span>
                          </>
                        )}
                        {person.otherStatusCount > 0 && (
                          <>
                            <span className="text-slate-400">/</span>
                            <span className="text-slate-500">{person.otherStatusCount}</span>
                          </>
                        )}
                        <span className="text-slate-400">)</span>
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* X-Axis Ticks */}
          <div className="mt-3 flex items-center gap-3">
            <div className="w-36 sm:w-40 shrink-0" />
            <div className="flex-1 pr-32">
              <div className="flex justify-between border-t border-slate-200 pt-1.5 text-[11px] font-medium text-slate-500 font-mono-num">
                {ticks.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            </div>
          </div>

          {persons.length > 14 && (
            <p className="mt-2 text-[11px] text-slate-400 text-right">
              แสดง 14 อันดับแรกจากทั้งหมด {persons.length} คน (ดูทั้งหมดได้ในตารางด้านล่าง)
            </p>
          )}
        </div>
      )}
    </div>
  );
}
