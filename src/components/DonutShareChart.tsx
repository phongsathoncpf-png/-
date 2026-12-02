import { useState } from 'react';
import { PieChart } from 'lucide-react';
import type { PersonSummary, ThresholdKey } from '../types/backlog';
import { getThresholdDisplay } from './HeaderBanner';

interface DonutShareChartProps {
  persons: PersonSummary[];
  totalInstances: number;
  threshold: ThresholdKey;
  onSelectPerson: (person: PersonSummary) => void;
}

interface SliceItem {
  id: string;
  label: string;
  value: number;
  percent: number;
  color: string;
  person?: PersonSummary;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeDonutArc(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number
) {
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  const p1 = polarToCartesian(cx, cy, outerR, startAngle);
  const p2 = polarToCartesian(cx, cy, outerR, endAngle);
  const p3 = polarToCartesian(cx, cy, innerR, endAngle);
  const p4 = polarToCartesian(cx, cy, innerR, startAngle);

  return [
    `M ${p1.x} ${p1.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
    'Z',
  ].join(' ');
}

export function DonutShareChart({
  persons,
  totalInstances,
  threshold,
  onSelectPerson,
}: DonutShareChartProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const { shortLabel } = getThresholdDisplay(threshold);

  // Show all individuals directly up to 15 people so donut slices & legend match 1-to-1;
  // only group trailing people (13+) into "อื่นๆ (อีก X คน)" when > 15 people exist.
  const maxIndividualCount = persons.length <= 15 ? persons.length : 12;

  const chartItems: SliceItem[] = persons
    .slice(0, maxIndividualCount)
    .map((p) => ({
      id: p.name,
      label: p.name,
      value: p.totalTasks,
      percent: p.sharePercent,
      color: p.color,
      person: p,
    }));

  if (persons.length > maxIndividualCount) {
    const rest = persons.slice(maxIndividualCount);
    const restTotal = rest.reduce((acc, p) => acc + p.totalTasks, 0);
    const restPct =
      totalInstances > 0 ? Math.round((restTotal / totalInstances) * 1000) / 10 : 0;
    chartItems.push({
      id: '__others__',
      label: `อื่นๆ (อีก ${rest.length} คน)`,
      value: restTotal,
      percent: restPct,
      color: '#CBD5E1',
    });
  }

  const legendItems = chartItems;
  const donutSlices = chartItems;

  // Compute angles
  let currentAngle = 0;
  const renderedSlices = donutSlices.map((s) => {
    const sweep = totalInstances > 0 ? (s.value / totalInstances) * 360 : 0;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sweep;
    const midAngle = startAngle + sweep / 2;
    currentAngle = endAngle;
    return { ...s, startAngle, endAngle, midAngle, sweep };
  });

  const hoveredSlice =
    renderedSlices.find((s) => s.id === hoveredId) ??
    legendItems.find((s) => s.id === hoveredId);

  return (
    <div className="flex flex-col rounded-xl bg-white border border-slate-200 p-5 h-full print-avoid-break">
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5 min-w-0">
          <PieChart className="h-5 w-5 text-[#0F213E] shrink-0" strokeWidth={2} />
          <h2 className="text-base sm:text-lg font-bold text-[#0F213E] truncate">
            สัดส่วนงาน{shortLabel} ตามผู้รับผิดชอบ
          </h2>
        </div>
        {hoveredSlice && (
          <span className="text-xs font-medium text-slate-600 truncate max-w-[200px] font-mono-num">
            {hoveredSlice.label}: {hoveredSlice.value} ({hoveredSlice.percent.toFixed(1)}%)
          </span>
        )}
      </div>

      {totalInstances === 0 ? (
        <div className="flex flex-1 items-center justify-center py-12 text-sm text-slate-500">
          ไม่มีข้อมูลสัดส่วนสำหรับเงื่อนไขนี้
        </div>
      ) : (
        <div className="mt-4 flex-1 grid grid-cols-1 md:grid-cols-12 items-center gap-4">
          {/* Donut SVG */}
          <div className="md:col-span-6 flex items-center justify-center">
            <svg
              viewBox="0 0 280 280"
              className="w-full max-w-[270px] h-auto select-none"
              role="img"
              aria-label="แผนภูมิโดนัทสัดส่วนงานตามผู้รับผิดชอบ"
            >
              {renderedSlices.map((slice) => {
                // Full circle edge case (1 person = 100%)
                if (slice.sweep >= 359.99) {
                  return (
                    <g key={slice.id}>
                      <circle
                        cx={140}
                        cy={140}
                        r={98}
                        fill="none"
                        stroke={slice.color}
                        strokeWidth={54}
                        className="cursor-pointer transition-opacity"
                        onClick={() => slice.person && onSelectPerson(slice.person)}
                      />
                    </g>
                  );
                }

                const isHovered = hoveredId === slice.id;
                const pathD = describeDonutArc(
                  140,
                  140,
                  isHovered ? 130 : 125,
                  70,
                  slice.startAngle,
                  slice.endAngle
                );
                const labelPos = polarToCartesian(140, 140, 98, slice.midAngle);
                const showLabel = slice.percent >= 4.5;

                return (
                  <g
                    key={slice.id}
                    className={slice.person ? 'cursor-pointer' : 'cursor-default'}
                    onMouseEnter={() => setHoveredId(slice.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() => slice.person && onSelectPerson(slice.person)}
                  >
                    <path
                      d={pathD}
                      fill={slice.color}
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                      className="transition-all duration-150"
                    />
                    {showLabel && (
                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        style={{ fontFamily: "'IBM Plex Mono', monospace" }}
                        className="pointer-events-none text-[11px] font-bold font-mono-num"
                        fill={
                          slice.id === '__others__' || slice.color === '#F59E0B' || slice.color === '#84CC16'
                            ? '#0F172A'
                            : '#FFFFFF'
                        }
                      >
                        {slice.percent.toFixed(1)}%
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Center Total */}
              <circle cx={140} cy={140} r={68} fill="#FFFFFF" />
              <text
                x={140}
                y={117}
                textAnchor="middle"
                style={{ fontFamily: "'Plus Jakarta Sans', 'IBM Plex Sans Thai', sans-serif" }}
                className="text-[12px] font-semibold"
                fill="#475569"
              >
                รวมทั้งหมด
              </text>
              <text
                x={140}
                y={146}
                textAnchor="middle"
                style={{ fontFamily: "'IBM Plex Mono', monospace" }}
                className="text-[30px] font-bold font-mono-num"
                fill="#0F213E"
              >
                {totalInstances.toLocaleString('en-US')}
              </text>
              <text
                x={140}
                y={168}
                textAnchor="middle"
                style={{ fontFamily: "'Plus Jakarta Sans', 'IBM Plex Sans Thai', sans-serif" }}
                className="text-[12px] font-medium"
                fill="#475569"
              >
                รายการ
              </text>
            </svg>
          </div>

          {/* Right Legend */}
          <div className="md:col-span-6 space-y-1.5">
            {legendItems.map((item) => {
              const isHovered = hoveredId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!item.person}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => item.person && onSelectPerson(item.person)}
                  className={`w-full flex items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-xs transition-colors ${
                    item.person ? 'cursor-pointer hover:bg-slate-50' : 'cursor-default'
                  } ${isHovered ? 'bg-slate-50' : ''}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate font-medium text-slate-700">
                      {item.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0 font-mono-num text-slate-700">
                    <span className="font-semibold w-8 text-right">{item.value}</span>
                    <span className="text-slate-500 w-14 text-right">
                      ({item.percent.toFixed(1)}%)
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
