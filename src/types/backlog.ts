export type ThresholdKey = '30' | '60' | '90' | '120' | 'all';

export type AgingBucketKey = 'under30' | '30-59' | '60-89' | '90-119' | '120+';

export type FormulaDirection = 'refMinusDue' | 'dueMinusRef';

export type AssigneeSource = 'AB' | 'AC';

export const STATUS_FILTER_COMBINED = '__ASSIGNED_AND_IN_PROGRESS__';
export const STATUS_FILTER_COMPLETED = '__COMPLETED__';
export const STATUS_FILTER_ALL = '__ALL__';

export interface ColumnMapping {
  dueDateCol: string; // Default: V
  assigneeCol: string; // Default: AB (ผู้ที่ได้รับมอบหมายงาน)
  operatorCol: string; // Default: AC (ผู้ดำเนินการ / ช่าง)
  statusCol: string; // Default: AF (สถานะงาน)
  planNameCol: string; // Default: M (ชื่อแผน)
  workOrderCol: string; // Default: auto-detected (เลขที่ใบงาน เช่น PM26002450)
  titleCol: string; // Optional descriptive task title column
  idCol: string; // Optional task ID column
}

export interface HeaderInfo {
  index: number;
  colLetter: string;
  label: string;
}

export interface RawTaskRow {
  rowNumber: number;
  sourceFileName?: string;
  cellsByCol: Record<string, unknown>; // Keyed by column letter e.g. "A", "M", "V", "AB", "AC", "AF"
}

export interface ImportedFileRecord {
  fileName: string;
  importedAt: string;
  totalRowsInFile: number;
  addedRows: number;
  skippedDuplicates: number;
}

export interface ImportBatchReport {
  fileCount: number;
  addedRows: number;
  skippedDuplicates: number;
  totalDatabaseRows: number;
  workOrderCol: string;
  fileDetails: ImportedFileRecord[];
}

export interface SheetData {
  headerRowNumber: number; // 1-indexed
  rawMatrix: unknown[][]; // Preserved for single-sheet header-row re-parse when available
  headers: HeaderInfo[];
  rows: RawTaskRow[];
}

export interface ExcelWorkbookData {
  fileName: string;
  sheetNames: string[];
  sheets: Record<string, SheetData>;
}

export interface ProcessedTask {
  rowNumber: number;
  sourceFileName?: string;
  taskId: string;
  workOrderNo: string;
  title: string;
  planName: string;
  dueDate: Date | null;
  dueDateText: string;
  overdueDays: number | null;
  bucket: AgingBucketKey;
  status: string;
  assignees: string[]; // Effective assignees (AC if present, otherwise AB)
  assigneeSource: AssigneeSource;
  abAssignees: string[];
  acAssignees: string[];
  rawAssigneeText: string;
  extraColumns: { label: string; colLetter: string; value: string }[];
}

export interface PersonSummary {
  name: string;
  color: string;
  totalTasks: number;
  sharePercent: number;
  assignedCount: number; // สถานะ = มอบหมายงาน
  inProgressCount: number; // สถานะ = กำลังดำเนินการ
  completedCount: number; // สถานะ = เสร็จสิ้น / เสร็จสิน
  otherStatusCount: number;
  fromAbCount: number; // นับจาก COL: AB
  fromAcCount: number; // นับจาก COL: AC
  tier30: number; // 31 - 60 days
  tier60: number; // 61 - 90 days
  tier90: number; // 91 - 120 days
  tier120: number; // > 120 days
  tierUnder30: number; // <= 30 days or undated
  minDays: number;
  avgDays: number;
  maxDays: number;
  tasks: ProcessedTask[];
}

export interface StatusBreakdownItem {
  status: string;
  originalCount: number;
  instanceCount: number;
  fromAb: number;
  fromAc: number;
}

export interface ReportSummary {
  originalTaskCount: number;
  totalAssigneeInstances: number;
  avgPerPerson: number;
  personCount: number;
  minDays: number;
  avgDays: number;
  maxDays: number;
  availableStatuses: string[];
  personSummaries: PersonSummary[];
  statusBreakdown: StatusBreakdownItem[];
  totalFromAb: number;
  totalFromAc: number;
  totalRowsInSheet: number;
  statusMatchingTotal: number;
  skippedInvalidDates: number;
  skippedEmptyAssignees: number;
}

export interface CompletionPersonSummary {
  name: string;
  color: string;
  completedCount: number;
  assignedCount: number;
  inProgressCount: number;
  backlogCount: number;
  otherStatusCount: number;
  totalTrackedCount: number; // completedCount + backlogCount
  completionRate: number; // 0-100
  completedSharePercent: number; // share of total completed instances
  completedFromAb: number;
  completedFromAc: number;
  personSummary: PersonSummary;
}

export interface CompletionSummary {
  completedOriginalCount: number;
  completedInstances: number;
  backlogOriginalCount: number;
  backlogInstances: number;
  totalTrackedOriginalCount: number;
  totalTrackedInstances: number;
  overallCompletionRate: number; // 0-100 based on instances
  originalCompletionRate: number; // 0-100 based on original work orders
  completedPersonCount: number;
  avgCompletedPerPerson: number;
  completedFromAb: number;
  completedFromAc: number;
  personSummaries: CompletionPersonSummary[];
}
