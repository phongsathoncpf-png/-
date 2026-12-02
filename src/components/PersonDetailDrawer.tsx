import { useEffect, useMemo, useState } from 'react';
import { Calendar, Search, Users, X } from 'lucide-react';
import type { AgingBucketKey, PersonSummary } from '../types/backlog';
import { isCompletedStatus, SEVERITY_TIERS } from '../utils/excelParser';

export type DrawerStatusTab = 'all' | 'มอบหมายงาน' | 'กำลังดำเนินการ' | 'เสร็จสิ้น';

interface PersonDetailDrawerProps {
  person: PersonSummary | null;
  initialStatusTab?: DrawerStatusTab;
  onClose: () => void;
}

export function PersonDetailDrawer({
  person,
  initialStatusTab = 'all',
  onClose,
}: PersonDetailDrawerProps) {
  const [search, setSearch] = useState('');
  const [bucketFilter, setBucketFilter] = useState<'all' | AgingBucketKey>('all');
  const [statusTab, setStatusTab] = useState<DrawerStatusTab>(initialStatusTab);

  useEffect(() => {
    setSearch('');
    setBucketFilter('all');
    setStatusTab(initialStatusTab);
  }, [person?.name, initialStatusTab]);

  useEffect(() => {
    if (!person) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [person, onClose]);

  const filteredTasks = useMemo(() => {
    if (!person) return [];
    const q = search.trim().toLowerCase();
    return person.tasks.filter((t) => {
      if (bucketFilter !== 'all' && t.bucket !== bucketFilter) return false;
      if (statusTab === 'เสร็จสิ้น') {
        if (!isCompletedStatus(t.status)) return false;
      } else if (statusTab !== 'all' && t.status !== statusTab) {
        return false;
      }
      if (!q) return true;
      return (
        t.taskId.toLowerCase().includes(q) ||
        t.workOrderNo.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.planName.toLowerCase().includes(q) ||
        t.rawAssigneeText.toLowerCase().includes(q) ||
        t.abAssignees.join(',').toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q) ||
        t.extraColumns.some((c) => c.value.toLowerCase().includes(q))
      );
    });
  }, [person, search, bucketFilter, statusTab]);

  if (!person) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`รายการงานคงค้างของ ${person.name}`}
    >
      <div
        className="flex h-full w-full max-w-3xl flex-col bg-white border-l border-slate-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 bg-[#0F213E] px-6 py-5 text-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span
                className="h-3.5 w-3.5 rounded-full shrink-0 ring-2 ring-white/30"
                style={{ backgroundColor: person.color }}
              />
              <h2 className="text-xl font-bold truncate">{person.name}</h2>
            </div>
            <p className="mt-1.5 text-xs text-slate-300 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span>ทั้งหมด {person.totalTasks} รายการ</span>
              <span aria-hidden="true">·</span>
              <span>มอบหมายงาน {person.assignedCount}</span>
              <span aria-hidden="true">·</span>
              <span>กำลังดำเนินการ {person.inProgressCount}</span>
              {person.completedCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-300 font-semibold">
                    เสร็จสิ้น {person.completedCount}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>เฉลี่ย {person.avgDays} วัน / สูงสุด {person.maxDays} วัน</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างรายละเอียด"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tier Breakdown Summary Strip */}
        <div className="grid grid-cols-4 gap-2.5 border-b border-slate-200 bg-slate-50 px-6 py-3">
          <button
            type="button"
            onClick={() =>
              setBucketFilter((prev) => (prev === '30-59' ? 'all' : '30-59'))
            }
            className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
              bucketFilter === '30-59'
                ? 'bg-amber-50 border-amber-400 ring-1 ring-amber-400'
                : 'bg-white border-slate-200 hover:border-amber-300'
            }`}
          >
            <div className="text-[11px] font-semibold text-amber-800">31–60 วัน</div>
            <div className="mt-0.5 text-lg font-bold text-amber-700 font-mono-num">
              {person.tier30}
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setBucketFilter((prev) => (prev === '60-89' ? 'all' : '60-89'))
            }
            className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
              bucketFilter === '60-89'
                ? 'bg-orange-50 border-orange-400 ring-1 ring-orange-400'
                : 'bg-white border-slate-200 hover:border-orange-300'
            }`}
          >
            <div className="text-[11px] font-semibold text-orange-800">61–90 วัน</div>
            <div className="mt-0.5 text-lg font-bold text-orange-700 font-mono-num">
              {person.tier60}
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setBucketFilter((prev) => (prev === '90-119' ? 'all' : '90-119'))
            }
            className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
              bucketFilter === '90-119'
                ? 'bg-red-50 border-red-400 ring-1 ring-red-400'
                : 'bg-white border-slate-200 hover:border-red-300'
            }`}
          >
            <div className="text-[11px] font-semibold text-red-800">91–120 วัน</div>
            <div className="mt-0.5 text-lg font-bold text-red-700 font-mono-num">
              {person.tier90}
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setBucketFilter((prev) => (prev === '120+' ? 'all' : '120+'))
            }
            className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
              bucketFilter === '120+'
                ? 'bg-rose-100 border-rose-500 ring-1 ring-rose-500'
                : 'bg-white border-slate-200 hover:border-rose-300'
            }`}
          >
            <div className="text-[11px] font-semibold text-rose-900">&gt; 120 วัน</div>
            <div className="mt-0.5 text-lg font-bold text-rose-900 font-mono-num">
              {person.tier120}
            </div>
          </button>
        </div>

        {/* Status Filter + Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 px-6 py-3">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {[
              { key: 'all' as const, label: `ทั้งหมด (${person.totalTasks})` },
              { key: 'มอบหมายงาน' as const, label: `มอบหมายงาน (${person.assignedCount})` },
              { key: 'กำลังดำเนินการ' as const, label: `กำลังดำเนินการ (${person.inProgressCount})` },
              { key: 'เสร็จสิ้น' as const, label: `เสร็จสิ้น (${person.completedCount})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusTab(tab.key)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  statusTab === tab.key
                    ? 'bg-white text-[#0F213E] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหารหัสงาน, ชื่องาน, ผู้รับผิดชอบร่วม..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          {bucketFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setBucketFilter('all')}
              className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              แสดงทุกช่วงวัน
            </button>
          )}
        </div>

        {/* Task List */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2.5">
          {filteredTasks.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              ไม่พบรายการงานที่ตรงกับเงื่อนไขการค้นหา
            </div>
          ) : (
            filteredTasks.map((task) => {
              const tier = SEVERITY_TIERS[task.bucket];
              const isShared = task.assignees.length > 1;
              const isFromAc = task.assigneeSource === 'AC';
              return (
                <div
                  key={`${task.rowNumber}-${task.taskId}`}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 hover:border-slate-300 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono-num font-bold text-[#0F213E]">
                          {task.taskId}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>แถวที่ {task.rowNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-semibold ${
                            isCompletedStatus(task.status)
                              ? 'text-[#059669]'
                              : task.status === 'กำลังดำเนินการ'
                              ? 'text-[#0369A1]'
                              : task.status === 'มอบหมายงาน'
                              ? 'text-[#BE123C]'
                              : 'text-slate-700'
                          }`}
                        >
                          {task.status}
                        </span>
                        {task.sourceFileName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[180px] text-slate-400">
                              {task.sourceFileName}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-slate-900 leading-snug flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <span className="shrink-0">{task.title}</span>
                        {task.planName && task.planName !== task.title && (
                          <span className="font-medium text-slate-700">
                            {task.planName}
                          </span>
                        )}
                      </h3>
                    </div>

                    <div
                      className={`shrink-0 rounded-lg border px-2.5 py-1 text-right ${tier.bgClass} ${tier.borderClass}`}
                    >
                      <div
                        className={`text-sm font-bold font-mono-num leading-tight ${tier.textClass}`}
                      >
                        {task.overdueDays !== null ? `${task.overdueDays} วัน` : 'ไม่ระบุ'}
                      </div>
                      <div className={`text-[10px] font-semibold ${tier.textClass}`}>
                        {task.overdueDays !== null ? tier.label : 'ไม่มีวันที่'}
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>กำหนด:</span>
                      <span className="font-mono-num font-medium text-slate-800">
                        {task.dueDateText}
                      </span>
                    </span>

                    {isShared && (
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        <span>ร่วมทีม ({task.assignees.length} คน):</span>
                        <span className="font-medium text-slate-800">
                          {task.assignees.join(', ')}
                        </span>
                      </span>
                    )}

                    {isFromAc && task.abAssignees.length > 0 && (
                      <span className="text-slate-400">
                        ผู้มอบหมายเดิม (COL: AB ไม่ถูกนับ): {task.abAssignees.join(', ')}
                      </span>
                    )}

                    {task.extraColumns.slice(0, 2).map((col) => (
                      <span key={col.colLetter} className="truncate max-w-[260px]">
                        <span className="text-slate-400">{col.label}: </span>
                        <span className="text-slate-700">{col.value}</span>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
