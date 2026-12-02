import { Clock } from 'lucide-react';
import type { PersonSummary, ThresholdKey } from '../types/backlog';
import { getThresholdDisplay } from './HeaderBanner';

interface TopFiveTableProps {
  persons: PersonSummary[];
  threshold: ThresholdKey;
  onSelectPerson: (person: PersonSummary) => void;
}

export function TopFiveTable({
  persons,
  threshold,
  onSelectPerson,
}: TopFiveTableProps) {
  const { shortLabel } = getThresholdDisplay(threshold);
  const top5 = persons.slice(0, 5);
  const maxCount = top5[0]?.totalTasks || 1;

  return (
    <div className="flex flex-col rounded-xl bg-white border border-slate-200 p-5 h-full print-avoid-break">
      <div className="flex items-center gap-2.5 pb-4">
        <Clock className="h-5 w-5 text-[#0F213E] shrink-0" strokeWidth={2} />
        <h2 className="text-base sm:text-lg font-bold text-[#0F213E]">
          Top 5 ผู้รับผิดชอบที่มีงาน{shortLabel} มากที่สุด
        </h2>
      </div>

      {top5.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-10 text-sm text-slate-500">
          ไม่มีข้อมูลผู้รับผิดชอบสำหรับเงื่อนไขนี้
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-[#1B3152] text-white text-xs font-semibold">
                <th className="py-2.5 px-3 text-center w-14">อันดับ</th>
                <th className="py-2.5 px-3 text-left">ผู้รับผิดชอบ</th>
                <th className="py-2.5 px-3 text-right w-24">จำนวนงาน</th>
                <th className="py-2.5 px-3 text-right w-20">สัดส่วน</th>
                <th className="py-2.5 px-3 text-left min-w-[120px]">
                  <span className="sr-only">แถบสัดส่วน</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {top5.map((person, index) => {
                const barWidth = Math.max((person.totalTasks / maxCount) * 100, 4);
                return (
                  <tr
                    key={person.name}
                    onClick={() => onSelectPerson(person)}
                    className="hover:bg-sky-50/60 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 px-3 text-center font-semibold text-slate-700 font-mono-num">
                      {index + 1}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">
                      <span className="hover:underline">{person.name}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-900 font-mono-num">
                      {person.totalTasks.toLocaleString('en-US')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-medium text-slate-700 font-mono-num">
                      {person.sharePercent.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="h-4 w-full rounded bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded transition-all duration-200"
                          style={{
                            width: `${barWidth}%`,
                            backgroundColor: person.color,
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
