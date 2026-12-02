import { useMemo, useState } from 'react';
import { ArrowUpDown, ChevronRight, Layers, Search } from 'lucide-react';
import type { PersonSummary, ThresholdKey } from '../types/backlog';
import { SEVERITY_TIERS } from '../utils/excelParser';

interface AgingMatrixTableProps {
  persons: PersonSummary[];
  threshold: ThresholdKey;
  onSelectPerson: (person: PersonSummary) => void;
}

type SortKey =
  | 'totalTasks'
  | 'assignedCount'
  | 'inProgressCount'
  | 'completedCount'
  | 'tier30'
  | 'tier60'
  | 'tier90'
  | 'tier120'
  | 'maxDays'
  | 'avgDays';

export function AgingMatrixTable({
  persons,
  threshold,
  onSelectPerson,
}: AgingMatrixTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('totalTasks');
  const [sortDesc, setSortDesc] = useState(true);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDesc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortDesc(true);
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? persons.filter((p) => p.name.toLowerCase().includes(q))
      : persons;

    return [...list].sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      if (diff !== 0) return sortDesc ? -diff : diff;
      return a.name.localeCompare(b.name, 'th');
    });
  }, [persons, searchQuery, sortKey, sortDesc]);

  const hasCompleted = useMemo(
    () => persons.some((p) => p.completedCount > 0),
    [persons]
  );

  const totals = useMemo(() => {
    return persons.reduce(
      (acc, p) => ({
        total: acc.total + p.totalTasks,
        assignedCount: acc.assignedCount + p.assignedCount,
        inProgressCount: acc.inProgressCount + p.inProgressCount,
        completedCount: acc.completedCount + p.completedCount,
        tier30: acc.tier30 + p.tier30,
        tier60: acc.tier60 + p.tier60,
        tier90: acc.tier90 + p.tier90,
        tier120: acc.tier120 + p.tier120,
        tierUnder30: acc.tierUnder30 + p.tierUnder30,
      }),
      {
        total: 0,
        assignedCount: 0,
        inProgressCount: 0,
        completedCount: 0,
        tier30: 0,
        tier60: 0,
        tier90: 0,
        tier120: 0,
        tierUnder30: 0,
      }
    );
  }, [persons]);

  return (
    <section
      aria-label="ตารางสรุปช่วงความล่าช้า 30-60-90-120 วัน รายบุคคล"
      className="rounded-xl bg-white border border-slate-200 p-5 print-avoid-break"
    >
      <div className="flex flex-col gap-3 pb-4 border-b border-slate-100 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start sm:items-center gap-2.5">
          <Layers className="h-5 w-5 text-[#0F213E] shrink-0 mt-0.5 sm:mt-0" strokeWidth={2} />
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F213E]">
              สรุปงานคงค้างรายบุคคล แยกประเภทและช่วงความล่าช้า (30 – 60 – 90 – 120+ วัน)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              แยกนับระหว่าง มอบหมายงาน (COL: AB เมื่อ AC ว่าง) และ กำลังดำเนินการ (นับ COL: AC เป็นหลัก) · คลิกที่รายชื่อเพื่อดูงานทั้งหมด
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Severity Color Legend */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#F59E0B]" />
              <span>31–60 วัน</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#F97316]" />
              <span>61–90 วัน</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#EF4444]" />
              <span>91–120 วัน</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#991B1B]" />
              <span>&gt; 120 วัน</span>
            </span>
          </div>

          {/* Search box */}
          <div className="no-print relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อผู้รับผิดชอบ..."
              className="w-52 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {filteredAndSorted.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">
          ไม่พบรายชื่อผู้รับผิดชอบที่ตรงกับเงื่อนไขการค้นหา
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-[#1B3152] text-white text-xs font-semibold">
                <th className="py-3 px-3 text-center w-12">ลำดับ</th>
                <th className="py-3 px-3 text-left min-w-[170px]">ผู้รับผิดชอบ</th>
                <th className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('totalTasks')}
                    className="inline-flex items-center gap-1 hover:text-sky-200 cursor-pointer whitespace-nowrap"
                  >
                    <span>รวม</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('assignedCount')}
                    className="inline-flex items-center gap-1 hover:text-rose-200 cursor-pointer whitespace-nowrap"
                  >
                    <span>มอบหมายงาน</span>
                  </button>
                </th>
                <th className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('inProgressCount')}
                    className="inline-flex items-center gap-1 hover:text-sky-200 cursor-pointer whitespace-nowrap"
                  >
                    <span>กำลังดำเนินการ</span>
                  </button>
                </th>
                {hasCompleted && (
                  <th className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('completedCount')}
                      className="inline-flex items-center gap-1 hover:text-emerald-200 cursor-pointer whitespace-nowrap"
                    >
                      <span>เสร็จสิ้น</span>
                    </button>
                  </th>
                )}
                {threshold === 'all' && (
                  <th className="py-3 px-3 text-right whitespace-nowrap text-slate-200">
                    ≤ 30 วัน
                  </th>
                )}
                <th className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('tier30')}
                    className="inline-flex items-center gap-1 hover:text-amber-200 cursor-pointer whitespace-nowrap"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                    <span>31–60 วัน</span>
                  </button>
                </th>
                <th className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('tier60')}
                    className="inline-flex items-center gap-1 hover:text-orange-200 cursor-pointer whitespace-nowrap"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#F97316]" />
                    <span>61–90 วัน</span>
                  </button>
                </th>
                <th className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('tier90')}
                    className="inline-flex items-center gap-1 hover:text-red-200 cursor-pointer whitespace-nowrap"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
                    <span>91–120 วัน</span>
                  </button>
                </th>
                <th className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('tier120')}
                    className="inline-flex items-center gap-1 hover:text-rose-200 cursor-pointer whitespace-nowrap"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#991B1B] ring-1 ring-white/50" />
                    <span>&gt; 120 วัน</span>
                  </button>
                </th>
                <th className="py-3 px-3 text-left min-w-[130px]">
                  สัดส่วนความล่าช้า
                </th>
                <th className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('avgDays')}
                    className="inline-flex items-center gap-1 hover:text-sky-200 cursor-pointer whitespace-nowrap"
                  >
                    <span>เฉลี่ย</span>
                  </button>
                </th>
                <th className="py-3 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('maxDays')}
                    className="inline-flex items-center gap-1 hover:text-sky-200 cursor-pointer whitespace-nowrap"
                  >
                    <span>สูงสุด</span>
                  </button>
                </th>
                <th className="no-print py-3 px-3 text-center w-16">ดูงาน</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredAndSorted.map((person, index) => {
                const denom = Math.max(person.totalTasks, 1);
                const wUnder = (person.tierUnder30 / denom) * 100;
                const w30 = (person.tier30 / denom) * 100;
                const w60 = (person.tier60 / denom) * 100;
                const w90 = (person.tier90 / denom) * 100;
                const w120 = (person.tier120 / denom) * 100;

                return (
                  <tr
                    key={person.name}
                    onClick={() => onSelectPerson(person)}
                    className="hover:bg-sky-50/60 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 px-3 text-center font-medium text-slate-500 font-mono-num">
                      {index + 1}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: person.color }}
                        />
                        <span className="hover:underline">{person.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#0F213E] font-mono-num">
                      {person.totalTasks.toLocaleString('en-US')}
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono-num">
                      {person.assignedCount > 0 ? (
                        <span className="font-semibold text-[#BE123C]">
                          {person.assignedCount}
                        </span>
                      ) : (
                        <span className="text-slate-300">0</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono-num">
                      {person.inProgressCount > 0 ? (
                        <span className="font-semibold text-[#0369A1]">
                          {person.inProgressCount}
                        </span>
                      ) : (
                        <span className="text-slate-300">0</span>
                      )}
                    </td>

                    {hasCompleted && (
                      <td className="py-2.5 px-3 text-right font-mono-num">
                        {person.completedCount > 0 ? (
                          <span className="font-semibold text-[#059669]">
                            {person.completedCount}
                          </span>
                        ) : (
                          <span className="text-slate-300">0</span>
                        )}
                      </td>
                    )}

                    {threshold === 'all' && (
                      <td className="py-2.5 px-3 text-right font-mono-num text-slate-500">
                        {person.tierUnder30 > 0 ? person.tierUnder30 : '–'}
                      </td>
                    )}

                    <td className="py-2.5 px-3 text-right font-mono-num">
                      {person.tier30 > 0 ? (
                        <span
                          className={`inline-block min-w-[2.25rem] rounded px-1.5 py-0.5 text-center text-xs font-bold ${SEVERITY_TIERS['30-59'].bgClass} ${SEVERITY_TIERS['30-59'].textClass}`}
                        >
                          {person.tier30}
                        </span>
                      ) : (
                        <span className="text-slate-300">0</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono-num">
                      {person.tier60 > 0 ? (
                        <span
                          className={`inline-block min-w-[2.25rem] rounded px-1.5 py-0.5 text-center text-xs font-bold ${SEVERITY_TIERS['60-89'].bgClass} ${SEVERITY_TIERS['60-89'].textClass}`}
                        >
                          {person.tier60}
                        </span>
                      ) : (
                        <span className="text-slate-300">0</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono-num">
                      {person.tier90 > 0 ? (
                        <span
                          className={`inline-block min-w-[2.25rem] rounded px-1.5 py-0.5 text-center text-xs font-bold ${SEVERITY_TIERS['90-119'].bgClass} ${SEVERITY_TIERS['90-119'].textClass}`}
                        >
                          {person.tier90}
                        </span>
                      ) : (
                        <span className="text-slate-300">0</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right font-mono-num">
                      {person.tier120 > 0 ? (
                        <span
                          className={`inline-block min-w-[2.25rem] rounded px-1.5 py-0.5 text-center text-xs font-bold ${SEVERITY_TIERS['120+'].bgClass} ${SEVERITY_TIERS['120+'].textClass}`}
                        >
                          {person.tier120}
                        </span>
                      ) : (
                        <span className="text-slate-300">0</span>
                      )}
                    </td>

                    {/* Stacked Severity Bar */}
                    <td className="py-2.5 px-3">
                      <div className="flex h-3.5 w-full overflow-hidden rounded bg-slate-100">
                        {wUnder > 0 && (
                          <div
                            style={{ width: `${wUnder}%`, backgroundColor: '#94A3B8' }}
                            title={`≤ 30 วัน: ${person.tierUnder30}`}
                          />
                        )}
                        {w30 > 0 && (
                          <div
                            style={{ width: `${w30}%`, backgroundColor: '#F59E0B' }}
                            title={`31–60 วัน: ${person.tier30}`}
                          />
                        )}
                        {w60 > 0 && (
                          <div
                            style={{ width: `${w60}%`, backgroundColor: '#F97316' }}
                            title={`61–90 วัน: ${person.tier60}`}
                          />
                        )}
                        {w90 > 0 && (
                          <div
                            style={{ width: `${w90}%`, backgroundColor: '#EF4444' }}
                            title={`91–120 วัน: ${person.tier90}`}
                          />
                        )}
                        {w120 > 0 && (
                          <div
                            style={{ width: `${w120}%`, backgroundColor: '#991B1B' }}
                            title={`> 120 วัน: ${person.tier120}`}
                          />
                        )}
                      </div>
                    </td>

                    <td className="py-2.5 px-3 text-right font-medium text-slate-700 font-mono-num whitespace-nowrap">
                      {person.avgDays} วัน
                    </td>

                    <td className="py-2.5 px-3 text-right font-bold text-rose-700 font-mono-num whitespace-nowrap">
                      {person.maxDays} วัน
                    </td>

                    <td className="no-print py-2.5 px-3 text-center">
                      <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap">
                        <span>ดู</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>

            <tfoot>
              <tr className="bg-slate-50 border-t-2 border-slate-200 text-xs font-bold text-[#0F213E]">
                <td className="py-2.5 px-3 text-center" />
                <td className="py-2.5 px-3">รวมทั้งหมด ({persons.length} คน)</td>
                <td className="py-2.5 px-3 text-right font-mono-num">
                  {totals.total.toLocaleString('en-US')}
                </td>
                <td className="py-2.5 px-3 text-right font-mono-num text-[#BE123C]">
                  {totals.assignedCount.toLocaleString('en-US')}
                </td>
                <td className="py-2.5 px-3 text-right font-mono-num text-[#0369A1]">
                  {totals.inProgressCount.toLocaleString('en-US')}
                </td>
                {hasCompleted && (
                  <td className="py-2.5 px-3 text-right font-mono-num text-[#059669]">
                    {totals.completedCount.toLocaleString('en-US')}
                  </td>
                )}
                {threshold === 'all' && (
                  <td className="py-2.5 px-3 text-right font-mono-num">
                    {totals.tierUnder30.toLocaleString('en-US')}
                  </td>
                )}
                <td className="py-2.5 px-3 text-right font-mono-num text-amber-800">
                  {totals.tier30.toLocaleString('en-US')}
                </td>
                <td className="py-2.5 px-3 text-right font-mono-num text-orange-800">
                  {totals.tier60.toLocaleString('en-US')}
                </td>
                <td className="py-2.5 px-3 text-right font-mono-num text-red-800">
                  {totals.tier90.toLocaleString('en-US')}
                </td>
                <td className="py-2.5 px-3 text-right font-mono-num text-rose-900">
                  {totals.tier120.toLocaleString('en-US')}
                </td>
                <td className="py-2.5 px-3" colSpan={4} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
