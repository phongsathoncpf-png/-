import * as XLSX from 'xlsx';
import {
  STATUS_FILTER_ALL,
  STATUS_FILTER_COMBINED,
  STATUS_FILTER_COMPLETED,
  type AgingBucketKey,
  type AssigneeSource,
  type ColumnMapping,
  type CompletionPersonSummary,
  type CompletionSummary,
  type ExcelWorkbookData,
  type FormulaDirection,
  type HeaderInfo,
  type PersonSummary,
  type ProcessedTask,
  type RawTaskRow,
  type ReportSummary,
  type SheetData,
  type StatusBreakdownItem,
  type ThresholdKey,
} from '../types/backlog';

export const PERSON_PALETTE = [
  '#EF4444', // Red
  '#F97316', // Orange
  '#F59E0B', // Amber / Yellow
  '#84CC16', // Lime
  '#10B981', // Emerald
  '#14B8A6', // Teal
  '#38BDF8', // Sky
  '#3B82F6', // Blue
  '#8B5CF6', // Violet
  '#A855F7', // Purple
  '#EC4899', // Pink
  '#6366F1', // Indigo
  '#06B6D4', // Cyan
  '#D97706', // Dark Amber
];

export const SEVERITY_TIERS = {
  '30-59': {
    key: '30-59' as AgingBucketKey,
    label: '31–60 วัน',
    shortLabel: 'เกิน 30 วัน',
    color: '#F59E0B',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-800',
    borderClass: 'border-amber-200',
    barColor: '#F59E0B',
  },
  '60-89': {
    key: '60-89' as AgingBucketKey,
    label: '61–90 วัน',
    shortLabel: 'เกิน 60 วัน',
    color: '#F97316',
    bgClass: 'bg-orange-50',
    textClass: 'text-orange-800',
    borderClass: 'border-orange-200',
    barColor: '#F97316',
  },
  '90-119': {
    key: '90-119' as AgingBucketKey,
    label: '91–120 วัน',
    shortLabel: 'เกิน 90 วัน',
    color: '#EF4444',
    bgClass: 'bg-red-50',
    textClass: 'text-red-800',
    borderClass: 'border-red-200',
    barColor: '#EF4444',
  },
  '120+': {
    key: '120+' as AgingBucketKey,
    label: '> 120 วัน',
    shortLabel: 'เกิน 120 วัน',
    color: '#991B1B',
    bgClass: 'bg-rose-100',
    textClass: 'text-rose-900',
    borderClass: 'border-rose-300',
    barColor: '#991B1B',
  },
  under30: {
    key: 'under30' as AgingBucketKey,
    label: '≤ 30 วัน',
    shortLabel: 'ไม่เกิน 30 วัน',
    color: '#64748B',
    bgClass: 'bg-slate-100',
    textClass: 'text-slate-700',
    borderClass: 'border-slate-200',
    barColor: '#94A3B8',
  },
};

export function normalizeText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\s\u00A0]+/g, ' ')
    .trim();
}

export function indexToColLetter(index: number): string {
  let col = '';
  let n = index;
  while (n >= 0) {
    col = String.fromCharCode((n % 26) + 65) + col;
    n = Math.floor(n / 26) - 1;
  }
  return col;
}

export function colLetterToIndex(letter: string): number {
  const clean = letter.trim().toUpperCase().replace(/[^A-Z]/g, '');
  let result = 0;
  for (let i = 0; i < clean.length; i++) {
    result = result * 26 + (clean.charCodeAt(i) - 64);
  }
  return result - 1;
}

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

const THAI_MONTH_MAP: Record<string, number> = {
  'ม.ค.': 0,
  'มกราคม': 0,
  'ก.พ.': 1,
  'กุมภาพันธ์': 1,
  'มี.ค.': 2,
  'มีนาคม': 2,
  'เม.ย.': 3,
  'เมษายน': 3,
  'พ.ค.': 4,
  'พฤษภาคม': 4,
  'มิ.ย.': 5,
  'มิถุนายน': 5,
  'ก.ค.': 6,
  'กรกฎาคม': 6,
  'ส.ค.': 7,
  'สิงหาคม': 7,
  'ก.ย.': 8,
  'กันยายน': 8,
  'ต.ค.': 9,
  'ตุลาคม': 9,
  'พ.ย.': 10,
  'พฤศจิกายน': 10,
  'ธ.ค.': 11,
  'ธันวาคม': 11,
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

function normalizeYear(year: number): number {
  if (year > 2400) {
    return year - 543; // Buddhist Era 4-digit (e.g. 2569 -> 2026)
  }
  if (year >= 50 && year <= 99) {
    // 2-digit Thai BE year (e.g. 68 -> 2568 -> 2025, 69 -> 2569 -> 2026)
    return 2500 + year - 543;
  }
  if (year >= 0 && year < 50) {
    return 2000 + year;
  }
  return year;
}

export function parseFlexibleDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null;

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    const y = normalizeYear(value.getFullYear());
    return new Date(y, value.getMonth(), value.getDate());
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    // Use SheetJS SSF date decoder to avoid timezone offset shifts
    if (value > 1000 && value < 300000) {
      const parsed = XLSX.SSF.parse_date_code(value);
      if (parsed && parsed.y && parsed.m && parsed.d) {
        const y = normalizeYear(parsed.y);
        return new Date(y, parsed.m - 1, parsed.d);
      }
    }
    return null;
  }

  const raw = normalizeText(value);
  if (!raw || raw === '-' || raw === '–') return null;

  const datePart = raw.split(/[T ]+/)[0];

  // Pattern 1: YYYY-MM-DD or YYYY/MM/DD
  const isoMatch = datePart.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (isoMatch) {
    const year = normalizeYear(parseInt(isoMatch[1], 10));
    const month = parseInt(isoMatch[2], 10) - 1;
    const day = parseInt(isoMatch[3], 10);
    const d = new Date(year, month, day);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // Pattern 2: DD/MM/YYYY or D/M/YYYY or DD-MM-YYYY
  const dmyMatch = datePart.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (dmyMatch) {
    const first = parseInt(dmyMatch[1], 10);
    const second = parseInt(dmyMatch[2], 10);
    const year = normalizeYear(parseInt(dmyMatch[3], 10));
    let day = first;
    let month = second - 1;
    if (second > 12 && first <= 12) {
      month = first - 1;
      day = second;
    }
    const d = new Date(year, month, day);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // Pattern 3: Text month e.g. "15 ต.ค. 2569" or "15-Oct-2026"
  const textMatch = raw.match(/^(\d{1,2})[\s-]+([^\s\d-]+)[\s-]+(\d{2,4})/);
  if (textMatch) {
    const day = parseInt(textMatch[1], 10);
    const mKey = textMatch[2].toLowerCase();
    const monthIdx = THAI_MONTH_MAP[textMatch[2]] ?? THAI_MONTH_MAP[mKey];
    const year = normalizeYear(parseInt(textMatch[3], 10));
    if (monthIdx !== undefined) {
      const d = new Date(year, monthIdx, day);
      return Number.isNaN(d.getTime()) ? null : d;
    }
  }

  const fallback = new Date(raw);
  if (!Number.isNaN(fallback.getTime())) {
    const y = normalizeYear(fallback.getFullYear());
    return new Date(y, fallback.getMonth(), fallback.getDate());
  }

  return null;
}

export function formatThaiShortDate(date: Date): string {
  const day = date.getDate();
  const month = THAI_MONTHS_SHORT[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatSlashDate(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function toIsoInputDate(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

const PLACEHOLDER_ASSIGNEE_VALUES = new Set([
  '-',
  '--',
  '---',
  '–',
  '—',
  'null',
  'none',
  'n/a',
  'na',
  '0',
  'ไม่มี',
  'ยังไม่มี',
  'ยังไม่ระบุ',
  'ไม่ระบุ',
  'รอช่าง',
  'รอมอบหมาย',
]);

export function splitAssignees(rawValue: unknown): string[] {
  if (rawValue === null || rawValue === undefined) return [];
  const rawText = String(rawValue).replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  if (!rawText) return [];

  const parts = rawText
    .split(/[,،、;\n]+/)
    .map((s) => normalizeText(s))
    .filter((s) => {
      if (!s) return false;
      return !PLACEHOLDER_ASSIGNEE_VALUES.has(s.toLowerCase());
    });
  return Array.from(new Set(parts));
}

export function resolveEffectiveAssignees(
  abValue: unknown,
  acValue: unknown
): {
  assignees: string[];
  source: AssigneeSource;
  abAssignees: string[];
  acAssignees: string[];
} {
  const abAssignees = splitAssignees(abValue);
  const acAssignees = splitAssignees(acValue);

  if (acAssignees.length > 0) {
    return {
      assignees: acAssignees,
      source: 'AC',
      abAssignees,
      acAssignees,
    };
  }
  return {
    assignees: abAssignees,
    source: 'AB',
    abAssignees,
    acAssignees,
  };
}

export function getAgingBucket(days: number | null): AgingBucketKey {
  if (days === null) return 'under30';
  if (days > 120) return '120+';
  if (days > 90) return '90-119';
  if (days > 60) return '60-89';
  if (days > 30) return '30-59';
  return 'under30';
}

export function getThresholdMinDays(threshold: ThresholdKey): number | null {
  switch (threshold) {
    case '30':
      return 30;
    case '60':
      return 60;
    case '90':
      return 90;
    case '120':
      return 120;
    case 'all':
      return null;
  }
}

export function buildSheetDataFromMatrix(
  rawMatrix: unknown[][],
  headerRowNumber: number
): SheetData {
  const headerIdx = Math.max(0, Math.min(headerRowNumber - 1, rawMatrix.length - 1));
  const headerRow = rawMatrix[headerIdx] || [];
  const maxCols = rawMatrix.reduce(
    (max, row) => Math.max(max, row.length),
    headerRow.length
  );

  const headers: HeaderInfo[] = [];
  for (let c = 0; c < maxCols; c++) {
    const colLetter = indexToColLetter(c);
    const label = normalizeText(headerRow[c]) || `คอลัมน์ ${colLetter}`;
    headers.push({ index: c, colLetter, label });
  }

  const rows: RawTaskRow[] = [];
  for (let r = headerIdx + 1; r < rawMatrix.length; r++) {
    const rowArr = rawMatrix[r] || [];
    const hasAnyValue = rowArr.some((v) => normalizeText(v) !== '');
    if (!hasAnyValue) continue;

    const cellsByCol: Record<string, unknown> = {};
    for (let c = 0; c < maxCols; c++) {
      cellsByCol[indexToColLetter(c)] = rowArr[c] ?? '';
    }
    rows.push({
      rowNumber: r + 1, // 1-indexed Excel row number
      cellsByCol,
    });
  }

  return {
    headerRowNumber: headerIdx + 1,
    rawMatrix,
    headers,
    rows,
  };
}

function detectHeaderRowNumber(rawMatrix: unknown[][]): number {
  const limit = Math.min(rawMatrix.length, 12);
  let bestRowIdx = 0;
  let bestScore = -1;

  const keywords = [
    'สถานะ',
    'มอบหมาย',
    'ดำเนินการ',
    'ผู้รับผิดชอบ',
    'ช่าง',
    'กำหนด',
    'วันที่',
    'รหัส',
    'ลำดับ',
  ];

  for (let r = 0; r < limit; r++) {
    const row = rawMatrix[r] || [];
    let nonEmptyCount = 0;
    let keywordHits = 0;
    for (const cell of row) {
      const text = normalizeText(cell).toLowerCase();
      if (text) {
        nonEmptyCount++;
        if (keywords.some((kw) => text.includes(kw))) {
          keywordHits += 3;
        }
      }
    }
    const score = nonEmptyCount + keywordHits;
    if (score > bestScore && nonEmptyCount >= 2) {
      bestScore = score;
      bestRowIdx = r;
    }
  }

  return bestRowIdx + 1;
}

export async function parseExcelFile(file: File): Promise<ExcelWorkbookData> {
  const buffer = await file.arrayBuffer();
  // Read with cellDates: false so Excel serial numbers stay exact without timezone shift
  const workbook = XLSX.read(buffer, {
    type: 'array',
    cellDates: false,
    cellNF: false,
    cellText: false,
  });

  const sheets: ExcelWorkbookData['sheets'] = {};

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    const ref = worksheet['!ref'];
    if (!ref) {
      sheets[sheetName] = {
        headerRowNumber: 1,
        rawMatrix: [],
        headers: [],
        rows: [],
      };
      continue;
    }

    const range = XLSX.utils.decode_range(ref);
    const totalCols = range.e.c + 1; // Always anchor column 0 -> 'A'
    const totalRows = range.e.r + 1; // Always anchor row 0 -> Row 1

    const rawMatrix: unknown[][] = [];
    for (let r = 0; r < totalRows; r++) {
      const rowArr: unknown[] = new Array(totalCols).fill('');
      for (let c = 0; c < totalCols; c++) {
        const addr = XLSX.utils.encode_cell({ r, c });
        const cell = worksheet[addr];
        if (!cell) continue;
        // Prefer raw value (cell.v) for dates/numbers, fallback to formatted text (cell.w)
        if (cell.v !== undefined && cell.v !== null) {
          rowArr[c] = cell.v;
        } else if (cell.w !== undefined) {
          rowArr[c] = cell.w;
        }
      }
      rawMatrix.push(rowArr);
    }

    const headerRowNumber = detectHeaderRowNumber(rawMatrix);
    sheets[sheetName] = buildSheetDataFromMatrix(rawMatrix, headerRowNumber);
  }

  return {
    fileName: file.name,
    sheetNames: workbook.SheetNames,
    sheets,
  };
}

export function detectBestTitleAndIdCols(headers: HeaderInfo[]): {
  titleCol: string;
  idCol: string;
} {
  let titleCol = 'B';
  let idCol = 'A';

  for (const h of headers) {
    const lower = h.label.toLowerCase();
    if (
      lower.includes('ชื่องาน') ||
      lower.includes('รายละเอียด') ||
      lower.includes('เรื่อง') ||
      lower.includes('อาการ') ||
      lower.includes('task') ||
      lower.includes('subject') ||
      lower.includes('title')
    ) {
      titleCol = h.colLetter;
    }
    if (
      lower.includes('รหัส') ||
      lower.includes('เลขที่') ||
      lower === 'id' ||
      lower.includes('no')
    ) {
      idCol = h.colLetter;
    }
  }

  return { titleCol, idCol };
}

export function detectBestWorkOrderCol(
  headers: HeaderInfo[],
  rows: RawTaskRow[]
): string {
  // 1. Strong header matches first (prefer non-SAP exact "เลขที่ใบงาน" / "เลขที่แผน" if both exist)
  const exactWorkOrder = headers.find((h) => {
    const l = h.label.toLowerCase();
    return (
      (l.includes('เลขที่ใบงาน') || l === 'ใบงาน' || l.includes('เลขที่แผน')) &&
      !l.includes('sap')
    );
  });
  if (exactWorkOrder) return exactWorkOrder.colLetter;

  // 2. Scan sample values for PM26002450-style work order codes
  const sampleRows = rows.slice(0, 25);
  let bestPatternCol = '';
  let bestPatternHits = 0;
  for (const h of headers) {
    let hits = 0;
    for (const r of sampleRows) {
      const val = normalizeText(r.cellsByCol[h.colLetter]);
      if (/^[A-Za-z]{2,5}\d{5,}$/.test(val)) {
        hits++;
      }
    }
    if (hits > bestPatternHits) {
      bestPatternHits = hits;
      bestPatternCol = h.colLetter;
    }
  }
  if (bestPatternCol && bestPatternHits >= 1) {
    return bestPatternCol;
  }

  // 3. Fallback keyword matches
  const fallbackHeader = headers.find((h) => {
    const l = h.label.toLowerCase();
    return (
      l.includes('ใบงาน') ||
      l.includes('work order') ||
      l.includes('job') ||
      l.includes('รหัสงาน') ||
      l.includes('เลขที่')
    );
  });
  if (fallbackHeader) return fallbackHeader.colLetter;

  return headers[1]?.colLetter ?? headers[0]?.colLetter ?? 'B';
}

function getWorkOrderKey(row: RawTaskRow, workOrderCol: string): string {
  return normalizeText(row.cellsByCol[workOrderCol.toUpperCase()]).toUpperCase();
}

function getFallbackRowFingerprint(row: RawTaskRow): string {
  const keys = Object.keys(row.cellsByCol).sort();
  return keys
    .map((k) => `${k}:${normalizeText(row.cellsByCol[k])}`)
    .join('|');
}

export function mergeRowsByWorkOrderKey(params: {
  existingRows: RawTaskRow[];
  incomingRows: RawTaskRow[];
  workOrderCol: string;
  sourceFileName: string;
}): {
  mergedRows: RawTaskRow[];
  addedRows: number;
  skippedDuplicates: number;
} {
  const { existingRows, incomingRows, workOrderCol, sourceFileName } = params;
  const col = workOrderCol.toUpperCase();

  const existingKeys = new Set<string>();
  const existingFingerprints = new Set<string>();

  for (const r of existingRows) {
    const key = getWorkOrderKey(r, col);
    if (key) {
      existingKeys.add(key);
    } else {
      existingFingerprints.add(getFallbackRowFingerprint(r));
    }
  }

  const appended: RawTaskRow[] = [];
  let addedRows = 0;
  let skippedDuplicates = 0;

  for (const r of incomingRows) {
    const key = getWorkOrderKey(r, col);
    if (key) {
      if (existingKeys.has(key)) {
        skippedDuplicates++;
        continue;
      }
      existingKeys.add(key);
    } else {
      const fp = getFallbackRowFingerprint(r);
      if (existingFingerprints.has(fp)) {
        skippedDuplicates++;
        continue;
      }
      existingFingerprints.add(fp);
    }

    appended.push({
      ...r,
      sourceFileName,
    });
    addedRows++;
  }

  return {
    mergedRows: [...existingRows, ...appended],
    addedRows,
    skippedDuplicates,
  };
}

export function isCompletedStatus(rawStatus: string): boolean {
  const s = normalizeText(rawStatus);
  return s === 'เสร็จสิ้น' || s === 'เสร็จสิน';
}

function matchesStatusFilter(rawStatus: string, statusFilter: string): boolean {
  if (statusFilter === STATUS_FILTER_ALL) return true;
  if (statusFilter === STATUS_FILTER_COMBINED) {
    return rawStatus === 'มอบหมายงาน' || rawStatus === 'กำลังดำเนินการ';
  }
  if (statusFilter === STATUS_FILTER_COMPLETED || isCompletedStatus(statusFilter)) {
    return isCompletedStatus(rawStatus);
  }
  return rawStatus === statusFilter;
}

export function aggregateBacklog(params: {
  rows: RawTaskRow[];
  headers: HeaderInfo[];
  mapping: ColumnMapping;
  referenceDate: Date;
  statusFilter: string;
  threshold: ThresholdKey;
  formulaDirection: FormulaDirection;
}): ReportSummary {
  const { rows, headers, mapping, referenceDate, statusFilter, threshold, formulaDirection } =
    params;

  const refMidnight = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  const statusSet = new Set<string>();
  let skippedInvalidDates = 0;
  let skippedEmptyAssignees = 0;
  let statusMatchingTotal = 0;

  const matchingTasks: ProcessedTask[] = [];
  const dueCol = mapping.dueDateCol.toUpperCase();
  const assigneeCol = mapping.assigneeCol.toUpperCase();
  const operatorCol = mapping.operatorCol.toUpperCase();
  const statusCol = mapping.statusCol.toUpperCase();
  const planNameCol = (mapping.planNameCol || 'M').toUpperCase();
  const workOrderCol = (mapping.workOrderCol || mapping.titleCol || 'B').toUpperCase();
  const titleCol = mapping.titleCol.toUpperCase();
  const idCol = mapping.idCol.toUpperCase();

  const thresholdMin = getThresholdMinDays(threshold);

  const statusBreakdownMap = new Map<string, StatusBreakdownItem>();
  let totalFromAb = 0;
  let totalFromAc = 0;

  for (const row of rows) {
    const rawStatus = normalizeText(row.cellsByCol[statusCol]);
    if (rawStatus) {
      statusSet.add(rawStatus);
    }

    if (!matchesStatusFilter(rawStatus, statusFilter)) {
      continue;
    }

    statusMatchingTotal++;

    const rawDue = row.cellsByCol[dueCol];
    const dueDate = parseFlexibleDate(rawDue);

    let overdueDays: number | null = null;
    if (dueDate) {
      const diffMs =
        formulaDirection === 'refMinusDue'
          ? refMidnight.getTime() - dueDate.getTime()
          : dueDate.getTime() - refMidnight.getTime();
      overdueDays = Math.round(diffMs / 86400000);
    }

    // If a day threshold (>30, >60, >90, >120) is active, require a valid date & > threshold
    if (thresholdMin !== null) {
      if (overdueDays === null) {
        skippedInvalidDates++;
        continue;
      }
      if (overdueDays <= thresholdMin) {
        continue;
      }
    } else if (overdueDays === null) {
      skippedInvalidDates++;
    }

    const resolved = resolveEffectiveAssignees(
      row.cellsByCol[assigneeCol],
      row.cellsByCol[operatorCol]
    );
    if (resolved.assignees.length === 0) {
      skippedEmptyAssignees++;
      continue;
    }

    const rawId = normalizeText(row.cellsByCol[idCol]);
    const rawWorkOrder = normalizeText(row.cellsByCol[workOrderCol]);
    const rawTitle = normalizeText(row.cellsByCol[titleCol]);
    const rawPlanName = normalizeText(row.cellsByCol[planNameCol]);

    const extraColumns: { label: string; colLetter: string; value: string }[] = [];
    for (const h of headers) {
      if (
        h.colLetter === dueCol ||
        h.colLetter === assigneeCol ||
        h.colLetter === operatorCol ||
        h.colLetter === statusCol ||
        h.colLetter === planNameCol ||
        h.colLetter === workOrderCol ||
        h.colLetter === titleCol ||
        h.colLetter === idCol
      ) {
        continue;
      }
      const val = row.cellsByCol[h.colLetter];
      const valStr = normalizeText(val);
      if (valStr !== '') {
        extraColumns.push({
          label: h.label,
          colLetter: h.colLetter,
          value: val instanceof Date ? formatSlashDate(val) : valStr,
        });
      }
      if (extraColumns.length >= 6) break;
    }

    const statusLabel = rawStatus || 'ไม่ระบุสถานะ';
    const existingSb = statusBreakdownMap.get(statusLabel) ?? {
      status: statusLabel,
      originalCount: 0,
      instanceCount: 0,
      fromAb: 0,
      fromAc: 0,
    };
    existingSb.originalCount += 1;
    existingSb.instanceCount += resolved.assignees.length;
    if (resolved.source === 'AB') {
      existingSb.fromAb += resolved.assignees.length;
      totalFromAb += resolved.assignees.length;
    } else {
      existingSb.fromAc += resolved.assignees.length;
      totalFromAc += resolved.assignees.length;
    }
    statusBreakdownMap.set(statusLabel, existingSb);

    matchingTasks.push({
      rowNumber: row.rowNumber,
      sourceFileName: row.sourceFileName,
      taskId: rawId || `#${row.rowNumber}`,
      workOrderNo: rawWorkOrder || rawTitle || rawId || `#${row.rowNumber}`,
      title: rawTitle || rawWorkOrder || `รายการงานแถวที่ ${row.rowNumber}`,
      planName: rawPlanName,
      dueDate,
      dueDateText: dueDate ? formatSlashDate(dueDate) : 'ไม่ระบุวันที่',
      overdueDays,
      bucket: getAgingBucket(overdueDays),
      status: statusLabel,
      assignees: resolved.assignees,
      assigneeSource: resolved.source,
      abAssignees: resolved.abAssignees,
      acAssignees: resolved.acAssignees,
      rawAssigneeText: resolved.assignees.join(', '),
      extraColumns,
    });
  }

  // Group by individual person
  const personMap = new Map<string, ProcessedTask[]>();
  let totalAssigneeInstances = 0;

  for (const task of matchingTasks) {
    for (const person of task.assignees) {
      totalAssigneeInstances++;
      const list = personMap.get(person);
      if (list) {
        list.push(task);
      } else {
        personMap.set(person, [task]);
      }
    }
  }

  const rawSummaries: Omit<PersonSummary, 'color' | 'sharePercent'>[] = [];
  let sumAllInstanceDays = 0;
  let datedInstanceCount = 0;
  let globalMinDays = Number.POSITIVE_INFINITY;
  let globalMaxDays = Number.NEGATIVE_INFINITY;

  for (const [name, tasks] of personMap.entries()) {
    let assignedCount = 0;
    let inProgressCount = 0;
    let completedCount = 0;
    let otherStatusCount = 0;
    let fromAbCount = 0;
    let fromAcCount = 0;
    let tier30 = 0;
    let tier60 = 0;
    let tier90 = 0;
    let tier120 = 0;
    let tierUnder30 = 0;
    let minD = Number.POSITIVE_INFINITY;
    let maxD = Number.NEGATIVE_INFINITY;
    let sumD = 0;
    let personDatedCount = 0;

    for (const t of tasks) {
      if (t.status === 'มอบหมายงาน') assignedCount++;
      else if (t.status === 'กำลังดำเนินการ') inProgressCount++;
      else if (isCompletedStatus(t.status)) completedCount++;
      else otherStatusCount++;

      if (t.assigneeSource === 'AB') fromAbCount++;
      else fromAcCount++;

      if (t.bucket === '30-59') tier30++;
      else if (t.bucket === '60-89') tier60++;
      else if (t.bucket === '90-119') tier90++;
      else if (t.bucket === '120+') tier120++;
      else tierUnder30++;

      if (t.overdueDays !== null) {
        personDatedCount++;
        datedInstanceCount++;
        if (t.overdueDays < minD) minD = t.overdueDays;
        if (t.overdueDays > maxD) maxD = t.overdueDays;
        if (t.overdueDays < globalMinDays) globalMinDays = t.overdueDays;
        if (t.overdueDays > globalMaxDays) globalMaxDays = t.overdueDays;
        sumD += t.overdueDays;
        sumAllInstanceDays += t.overdueDays;
      }
    }

    const sortedTasks = [...tasks].sort(
      (a, b) => (b.overdueDays ?? -999999) - (a.overdueDays ?? -999999)
    );

    rawSummaries.push({
      name,
      totalTasks: tasks.length,
      assignedCount,
      inProgressCount,
      completedCount,
      otherStatusCount,
      fromAbCount,
      fromAcCount,
      tier30,
      tier60,
      tier90,
      tier120,
      tierUnder30,
      minDays: minD === Number.POSITIVE_INFINITY ? 0 : minD,
      avgDays: personDatedCount > 0 ? Math.round(sumD / personDatedCount) : 0,
      maxDays: maxD === Number.NEGATIVE_INFINITY ? 0 : maxD,
      tasks: sortedTasks,
    });
  }

  rawSummaries.sort((a, b) => {
    if (b.totalTasks !== a.totalTasks) return b.totalTasks - a.totalTasks;
    if (b.maxDays !== a.maxDays) return b.maxDays - a.maxDays;
    return a.name.localeCompare(b.name, 'th');
  });

  const personSummaries: PersonSummary[] = rawSummaries.map((p, idx) => ({
    ...p,
    color: PERSON_PALETTE[idx % PERSON_PALETTE.length],
    sharePercent:
      totalAssigneeInstances > 0
        ? Math.round((p.totalTasks / totalAssigneeInstances) * 1000) / 10
        : 0,
  }));

  const personCount = personSummaries.length;
  const avgPerPerson =
    personCount > 0 ? Math.round((totalAssigneeInstances / personCount) * 10) / 10 : 0;

  const statusBreakdown = Array.from(statusBreakdownMap.values()).sort((a, b) => {
    const order = (s: string) =>
      s === 'มอบหมายงาน'
        ? 0
        : s === 'กำลังดำเนินการ'
        ? 1
        : isCompletedStatus(s)
        ? 2
        : 3;
    const diff = order(a.status) - order(b.status);
    if (diff !== 0) return diff;
    return b.instanceCount - a.instanceCount;
  });

  return {
    originalTaskCount: matchingTasks.length,
    totalAssigneeInstances,
    avgPerPerson,
    personCount,
    minDays: globalMinDays === Number.POSITIVE_INFINITY ? 0 : globalMinDays,
    avgDays:
      datedInstanceCount > 0 ? Math.round(sumAllInstanceDays / datedInstanceCount) : 0,
    maxDays: globalMaxDays === Number.NEGATIVE_INFINITY ? 0 : globalMaxDays,
    availableStatuses: Array.from(statusSet).sort((a, b) => a.localeCompare(b, 'th')),
    personSummaries,
    statusBreakdown,
    totalFromAb,
    totalFromAc,
    totalRowsInSheet: rows.length,
    statusMatchingTotal,
    skippedInvalidDates,
    skippedEmptyAssignees,
  };
}

export function buildCompletionSummary(params: {
  rows: RawTaskRow[];
  headers: HeaderInfo[];
  mapping: ColumnMapping;
  referenceDate: Date;
  formulaDirection: FormulaDirection;
}): CompletionSummary {
  const allReport = aggregateBacklog({
    ...params,
    statusFilter: STATUS_FILTER_ALL,
    threshold: 'all',
  });

  let completedOriginalCount = 0;
  let completedInstances = 0;
  let completedFromAb = 0;
  let completedFromAc = 0;
  let backlogOriginalCount = 0;
  let backlogInstances = 0;

  for (const sb of allReport.statusBreakdown) {
    if (isCompletedStatus(sb.status)) {
      completedOriginalCount += sb.originalCount;
      completedInstances += sb.instanceCount;
      completedFromAb += sb.fromAb;
      completedFromAc += sb.fromAc;
    } else if (sb.status === 'มอบหมายงาน' || sb.status === 'กำลังดำเนินการ') {
      backlogOriginalCount += sb.originalCount;
      backlogInstances += sb.instanceCount;
    }
  }

  const totalTrackedOriginalCount = completedOriginalCount + backlogOriginalCount;
  const totalTrackedInstances = completedInstances + backlogInstances;

  const overallCompletionRate =
    totalTrackedInstances > 0
      ? Math.round((completedInstances / totalTrackedInstances) * 1000) / 10
      : 0;
  const originalCompletionRate =
    totalTrackedOriginalCount > 0
      ? Math.round((completedOriginalCount / totalTrackedOriginalCount) * 1000) / 10
      : 0;

  const rawPeople: Omit<CompletionPersonSummary, 'color' | 'completedSharePercent'>[] = [];
  let completedPersonCount = 0;

  for (const p of allReport.personSummaries) {
    const backlogCount = p.assignedCount + p.inProgressCount;
    const totalTrackedCount = p.completedCount + backlogCount;
    if (totalTrackedCount === 0 && p.completedCount === 0) continue;

    if (p.completedCount > 0) completedPersonCount++;

    let pCompletedFromAb = 0;
    let pCompletedFromAc = 0;
    for (const t of p.tasks) {
      if (isCompletedStatus(t.status)) {
        if (t.assigneeSource === 'AB') pCompletedFromAb++;
        else pCompletedFromAc++;
      }
    }

    const completionRate =
      totalTrackedCount > 0
        ? Math.round((p.completedCount / totalTrackedCount) * 1000) / 10
        : 0;

    rawPeople.push({
      name: p.name,
      completedCount: p.completedCount,
      assignedCount: p.assignedCount,
      inProgressCount: p.inProgressCount,
      backlogCount,
      otherStatusCount: p.otherStatusCount,
      totalTrackedCount,
      completionRate,
      completedFromAb: pCompletedFromAb,
      completedFromAc: pCompletedFromAc,
      personSummary: p,
    });
  }

  rawPeople.sort((a, b) => {
    if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
    if (b.completionRate !== a.completionRate) return b.completionRate - a.completionRate;
    if (a.backlogCount !== b.backlogCount) return a.backlogCount - b.backlogCount;
    return a.name.localeCompare(b.name, 'th');
  });

  const personSummaries: CompletionPersonSummary[] = rawPeople.map((p, idx) => ({
    ...p,
    color: PERSON_PALETTE[idx % PERSON_PALETTE.length],
    completedSharePercent:
      completedInstances > 0
        ? Math.round((p.completedCount / completedInstances) * 1000) / 10
        : 0,
  }));

  const avgCompletedPerPerson =
    completedPersonCount > 0
      ? Math.round((completedInstances / completedPersonCount) * 10) / 10
      : 0;

  return {
    completedOriginalCount,
    completedInstances,
    backlogOriginalCount,
    backlogInstances,
    totalTrackedOriginalCount,
    totalTrackedInstances,
    overallCompletionRate,
    originalCompletionRate,
    completedPersonCount,
    avgCompletedPerPerson,
    completedFromAb,
    completedFromAc,
    personSummaries,
  };
}

export function downloadSampleExcelTemplate(rows: RawTaskRow[]) {
  const headerRow = new Array(32).fill('');
  headerRow[0] = 'รหัสงาน'; // A
  headerRow[1] = 'ชื่องาน / รายละเอียด'; // B
  headerRow[2] = 'หน่วยงาน'; // C
  headerRow[12] = 'ชื่อแผน (COL: M)'; // M (index 12)
  headerRow[21] = 'วันที่กำหนดการดำเนินงาน (COL: V)'; // V (index 21)
  headerRow[27] = 'ผู้ที่ได้รับมอบหมายงาน (COL: AB)'; // AB (index 27)
  headerRow[28] = 'ผู้ดำเนินการ / ช่าง (COL: AC)'; // AC (index 28)
  headerRow[31] = 'สถานะ (COL: AF)'; // AF (index 31)

  const dataMatrix: unknown[][] = [headerRow];
  for (const r of rows) {
    const arr = new Array(32).fill('');
    arr[0] = r.cellsByCol['A'] ?? '';
    arr[1] = r.cellsByCol['B'] ?? '';
    arr[2] = r.cellsByCol['C'] ?? '';
    arr[12] = r.cellsByCol['M'] ?? '';
    arr[21] = r.cellsByCol['V'] ?? '';
    arr[27] = r.cellsByCol['AB'] ?? '';
    arr[28] = r.cellsByCol['AC'] ?? '';
    arr[31] = r.cellsByCol['AF'] ?? '';
    dataMatrix.push(arr);
  }

  const ws = XLSX.utils.aoa_to_sheet(dataMatrix);
  ws['!cols'] = headerRow.map((_, idx) => {
    if (idx === 0) return { wch: 14 };
    if (idx === 1) return { wch: 32 };
    if (idx === 2) return { wch: 20 };
    if (idx === 12) return { wch: 32 };
    if (idx === 21) return { wch: 24 };
    if (idx === 27) return { wch: 36 };
    if (idx === 28) return { wch: 36 };
    if (idx === 31) return { wch: 18 };
    return { wch: 6 };
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Backlog_Tasks');
  XLSX.writeFile(wb, 'sample_backlog_template.xlsx');
}
