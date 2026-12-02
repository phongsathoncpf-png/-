import type { ExcelWorkbookData, HeaderInfo, RawTaskRow } from '../types/backlog';

export const SAMPLE_REFERENCE_DATE = new Date(2026, 9, 15); // 15 ต.ค. 2026

function subtractDaysStr(base: Date, daysAgo: number): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - daysAgo);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

const SAMPLE_DEPARTMENTS = [
  'ฝ่ายวิศวกรรมและซ่อมบำรุง',
  'ฝ่ายปฏิบัติการระบบ',
  'ฝ่ายควบคุมคุณภาพ',
  'ฝ่ายจัดซื้อและพัสดุ',
  'ฝ่ายพัฒนาโครงการ',
];

const SAMPLE_TASK_PREFIXES = [
  'ตรวจสอบและส่งมอบรายงานความคืบหน้าโครงการ',
  'อนุมัติเอกสารตรวจรับงานงวดที่',
  'แก้ไขข้อบกพร่องระบบติดตามงานจุดที่',
  'ประสานงานผู้รับเหมาเข้าตรวจสอบพื้นที่',
  'สรุปแผนจัดซื้ออุปกรณ์ทดแทนรอบ',
  'อัปเดตสถานะใบขออนุมัติซ่อมบำรุงเลขที่',
  'ติดตามผลทดสอบมาตรฐานความปลอดภัยชุดที่',
];

/**
 * Generates deterministic sample rows demonstrating:
 * 1) "มอบหมายงาน": COL: AC is empty -> counts people from COL: AB
 * 2) "กำลังดำเนินการ": COL: AC has technician(s) -> counts COL: AC and ignores COL: AB
 * When filtered to "มอบหมายงาน" (>30 days), totals match the 192 original / 219 instances reference.
 */
export function buildSampleWorkbook(): ExcelWorkbookData {
  const headers: HeaderInfo[] = [
    { index: 0, colLetter: 'A', label: 'รหัสงาน' },
    { index: 1, colLetter: 'B', label: 'เลขที่ใบงาน' },
    { index: 2, colLetter: 'C', label: 'หน่วยงาน' },
    { index: 12, colLetter: 'M', label: 'ชื่อแผน' },
    { index: 21, colLetter: 'V', label: 'วันที่กำหนดการดำเนินงาน' },
    { index: 27, colLetter: 'AB', label: 'ผู้ที่ได้รับมอบหมายงาน' },
    { index: 28, colLetter: 'AC', label: 'ผู้ดำเนินการ / ช่าง' },
    { index: 31, colLetter: 'AF', label: 'สถานะ' },
  ];

  const rows: RawTaskRow[] = [];
  let rowCounter = 2;
  let taskSeq = 1001;

  const addRow = (
    abText: string,
    acText: string,
    daysOverdue: number,
    status = 'มอบหมายงาน'
  ) => {
    const id = `TASK-${taskSeq}`;
    const prefix = SAMPLE_TASK_PREFIXES[taskSeq % SAMPLE_TASK_PREFIXES.length];
    const dept = SAMPLE_DEPARTMENTS[taskSeq % SAMPLE_DEPARTMENTS.length];
    rows.push({
      rowNumber: rowCounter++,
      cellsByCol: {
        A: id,
        B: `PM2600${taskSeq - 1000}`,
        C: dept,
        M: `${prefix} #${taskSeq - 1000}`,
        V: subtractDaysStr(SAMPLE_REFERENCE_DATE, daysOverdue),
        AB: abText,
        AC: acText,
        AF: status,
      },
    });
    taskSeq++;
  };

  // --- 1. "มอบหมายงาน" rows (COL: AC empty -> counted from COL: AB) ---
  // 3 shared 3-person rows
  addRow('กรณ์ดนัย ฑีฆาวงค์,ภราดร ซ่อนกลิ่น,วรพงศ์ จันทร์เปา', '', 45, 'มอบหมายงาน');
  addRow('กรณ์ดนัย ฑีฆาวงค์,ภราดร ซ่อนกลิ่น,วรพงศ์ จันทร์เปา', '', 78, 'มอบหมายงาน');
  addRow('กรณ์ดนัย ฑีฆาวงค์,ภราดร ซ่อนกลิ่น,วรพงศ์ จันทร์เปา', '', 112, 'มอบหมายงาน');

  // 21 paired rows (อภิวัฒน์ คงดี,นรินทร์ ไชยเอม)
  const pairedAges = [
    31, 34, 38, 42, 47, 52, 58, 63, 68, 74, 81, 86, 92, 98, 105, 114, 125, 138, 152, 168, 447,
  ];
  for (const age of pairedAges) {
    addRow('อภิวัฒน์ คงดี,นรินทร์ ไชยเอม', '', age, 'มอบหมายงาน');
  }

  const singleBuckets: { name: string; ages: number[] }[] = [
    {
      name: 'นรินทร์ ไชยเอม',
      ages: [33, 39, 44, 49, 53, 59, 64, 71, 77, 83, 89, 95, 102, 110, 118, 126, 134, 145, 162],
    },
    { name: 'ภูวดล เจริญภาพ', ages: [35, 54, 67, 84, 96, 115, 132] },
    { name: 'สมโชค ธูปคำ', ages: [32, 48, 62, 79, 91, 108, 129] },
    { name: 'อนุพงษ์ บุญทา', ages: [36, 51, 69, 82, 101, 122, 141] },
    { name: 'ณัฐพงษ์ ดอนเขียวไพร', ages: [37, 46, 65, 76, 94, 111, 136] },
    { name: 'พัฒน์พงษ์ อินกองงาม', ages: [33, 56, 72, 88, 99, 124, 148] },
    { name: 'ธนวิทย์ อินทนาชัย', ages: [34, 57, 73, 93, 116, 139] },
  ];

  let usedSum = 0;
  for (const group of singleBuckets) {
    for (const age of group.ages) {
      addRow(group.name, '', age, 'มอบหมายงาน');
      usedSum += age;
    }
  }

  const remainingNeeded = 13408 - usedSum;
  const apivatPattern = [
    31, 35, 39, 43, 47, 51, 55, 59, 63, 67, 71, 75, 80, 85, 92, 98, 106, 115, 124, 135, 148, 165,
  ];
  let apivatSum = 0;
  for (let i = 0; i < 107; i++) {
    const age = apivatPattern[i % apivatPattern.length];
    addRow('อภิวัฒน์ คงดี', '', age, 'มอบหมายงาน');
    apivatSum += age;
  }
  const finalAge = Math.max(31, Math.min(400, remainingNeeded - apivatSum));
  addRow('อภิวัฒน์ คงดี', '', finalAge, 'มอบหมายงาน');

  // --- 2. "กำลังดำเนินการ" rows (COL: AC has technician -> counts AC, ignores AB) ---
  const inProgressSamples: [string, string, number][] = [
    ['อภิวัฒน์ คงดี', 'ภูวดล เจริญภาพ', 38],
    ['อภิวัฒน์ คงดี', 'ภูวดล เจริญภาพ,สมโชค ธูปคำ', 52],
    ['อภิวัฒน์ คงดี', 'อนุพงษ์ บุญทา', 67],
    ['อภิวัฒน์ คงดี', 'นรินทร์ ไชยเอม', 74],
    ['นรินทร์ ไชยเอม', 'ณัฐพงษ์ ดอนเขียวไพร', 88],
    ['นรินทร์ ไชยเอม', 'พัฒน์พงษ์ อินกองงาม', 95],
    ['ภูวดล เจริญภาพ', 'ธนวิทย์ อินทนาชัย', 44],
    ['สมโชค ธูปคำ', 'กรณ์ดนัย ฑีฆาวงค์,ภราดร ซ่อนกลิ่น', 109],
    ['อนุพงษ์ บุญทา', 'วรพงศ์ จันทร์เปา', 128],
    ['อภิวัฒน์ คงดี', 'ภูวดล เจริญภาพ', 61],
    ['นรินทร์ ไชยเอม', 'สมโชค ธูปคำ', 83],
    ['อภิวัฒน์ คงดี', 'อนุพงษ์ บุญทา,ณัฐพงษ์ ดอนเขียวไพร', 142],
    // A couple of กำลังดำเนินการ rows where COL: AC is still blank -> falls back to COL: AB
    ['ธนวิทย์ อินทนาชัย', '', 49],
    ['พัฒน์พงษ์ อินกองงาม', '', 71],
  ];
  for (const [ab, ac, age] of inProgressSamples) {
    addRow(ab, ac, age, 'กำลังดำเนินการ');
  }

  // Non-overdue (<= 30 days) rows
  addRow('อภิวัฒน์ คงดี', '', 12, 'มอบหมายงาน');
  addRow('นรินทร์ ไชยเอม', 'ภูวดล เจริญภาพ', 18, 'กำลังดำเนินการ');
  addRow('ภูวดล เจริญภาพ', '', 25, 'มอบหมายงาน');
  addRow('กรณ์ดนัย ฑีฆาวงค์,ภราดร ซ่อนกลิ่น', '', 8, 'มอบหมายงาน');

  // Completed statuses in COL: AF ("เสร็จสิ้น" & "เสร็จสิน")
  const completedSamples: [string, string, number, string][] = [
    ['อภิวัฒน์ คงดี', 'อภิวัฒน์ คงดี', 5, 'เสร็จสิ้น'],
    ['อภิวัฒน์ คงดี', 'ภูวดล เจริญภาพ', 12, 'เสร็จสิ้น'],
    ['นรินทร์ ไชยเอม', 'ภูวดล เจริญภาพ', 18, 'เสร็จสิ้น'],
    ['นรินทร์ ไชยเอม', 'นรินทร์ ไชยเอม', 9, 'เสร็จสิ้น'],
    ['พัฒน์พงษ์ อินกองงาม', 'พัฒน์พงษ์ อินกองงาม', 14, 'เสร็จสิ้น'],
    ['พัฒน์พงษ์ อินกองงาม', 'พัฒน์พงษ์ อินกองงาม', 22, 'เสร็จสิน'],
    ['สมโชค ธูปคำ', 'สมโชค ธูปคำ', 7, 'เสร็จสิ้น'],
    ['อนุพงษ์ บุญทา', 'อนุพงษ์ บุญทา', 15, 'เสร็จสิ้น'],
    ['ณัฐพงษ์ ดอนเขียวไพร', 'ณัฐพงษ์ ดอนเขียวไพร', 27, 'เสร็จสิ้น'],
    ['ธนวิทย์ อินทนาชัย', 'ธนวิทย์ อินทนาชัย', 19, 'เสร็จสิ้น'],
    ['กรณ์ดนัย ฑีฆาวงค์', 'กรณ์ดนัย ฑีฆาวงค์,ภราดร ซ่อนกลิ่น', 11, 'เสร็จสิ้น'],
    ['ภราดร ซ่อนกลิ่น', 'ภราดร ซ่อนกลิ่น', 6, 'เสร็จสิ้น'],
    ['วรพงศ์ จันทร์เปา', 'วรพงศ์ จันทร์เปา', 16, 'เสร็จสิน'],
    ['ภูวดล เจริญภาพ', 'ภูวดล เจริญภาพ', 4, 'เสร็จสิ้น'],
    ['อภิวัฒน์ คงดี', '', 29, 'เสร็จสิ้น'],
    ['นรินทร์ ไชยเอม', '', 33, 'เสร็จสิ้น'],
    ['สมโชค ธูปคำ', 'ภูวดล เจริญภาพ', 8, 'เสร็จสิ้น'],
    ['พัฒน์พงษ์ อินกองงาม', 'อนุพงษ์ บุญทา', 13, 'เสร็จสิ้น'],
    ['ธนวิทย์ อินทนาชัย', 'ธนวิทย์ อินทนาชัย', 3, 'เสร็จสิ้น'],
    ['ณัฐพงษ์ ดอนเขียวไพร', 'ณัฐพงษ์ ดอนเขียวไพร', 20, 'เสร็จสิ้น'],
  ];
  for (const [ab, ac, age, st] of completedSamples) {
    addRow(ab, ac, age, st);
  }

  return {
    fileName: 'ข้อมูลตัวอย่าง_งานคงค้าง_ตค2026.xlsx',
    sheetNames: ['Backlog_Tasks'],
    sheets: {
      Backlog_Tasks: {
        headerRowNumber: 1,
        rawMatrix: [],
        headers,
        rows,
      },
    },
  };
}
