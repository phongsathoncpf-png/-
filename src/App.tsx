import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Info } from 'lucide-react';
import { exportReportAsPng } from './utils/exportPng';
import {
  clearLatestWorkbookState,
  loadLatestWorkbookState,
  saveLatestWorkbookState,
} from './utils/storage';
import { AgingMatrixTable } from './components/AgingMatrixTable';
import { ColumnMappingModal } from './components/ColumnMappingModal';
import { CompletionDashboard } from './components/CompletionDashboard';
import { ControlBar } from './components/ControlBar';
import { DonutShareChart } from './components/DonutShareChart';
import { HeaderBanner } from './components/HeaderBanner';
import { HorizontalBarChart } from './components/HorizontalBarChart';
import { KpiStrip } from './components/KpiStrip';
import { OverviewSummaryCard } from './components/OverviewSummaryCard';
import {
  PersonDetailDrawer,
  type DrawerStatusTab,
} from './components/PersonDetailDrawer';
import { TopFiveTable } from './components/TopFiveTable';
import { buildSampleWorkbook, SAMPLE_REFERENCE_DATE } from './data/sampleData';
import {
  STATUS_FILTER_ALL,
  STATUS_FILTER_COMBINED,
  STATUS_FILTER_COMPLETED,
  type ColumnMapping,
  type ExcelWorkbookData,
  type FormulaDirection,
  type ImportBatchReport,
  type ImportedFileRecord,
  type PersonSummary,
  type RawTaskRow,
  type ThresholdKey,
} from './types/backlog';
import {
  aggregateBacklog,
  buildCompletionSummary,
  buildSheetDataFromMatrix,
  detectBestTitleAndIdCols,
  detectBestWorkOrderCol,
  downloadSampleExcelTemplate,
  formatThaiShortDate,
  isCompletedStatus,
  mergeRowsByWorkOrderKey,
  normalizeText,
  parseExcelFile,
  toIsoInputDate,
} from './utils/excelParser';

const DEFAULT_MAPPING: ColumnMapping = {
  dueDateCol: 'V',
  assigneeCol: 'AB',
  operatorCol: 'AC',
  statusCol: 'AF',
  planNameCol: 'M',
  workOrderCol: 'B',
  titleCol: 'B',
  idCol: 'A',
};

export function App() {
  const initialSample = useMemo(() => buildSampleWorkbook(), []);

  const [workbook, setWorkbook] = useState<ExcelWorkbookData>(initialSample);
  const [activeSheet, setActiveSheet] = useState<string>(initialSample.sheetNames[0]);
  const [isSampleData, setIsSampleData] = useState<boolean>(true);
  const [mapping, setMapping] = useState<ColumnMapping>(DEFAULT_MAPPING);
  const [threshold, setThreshold] = useState<ThresholdKey>('30');
  const [statusFilter, setStatusFilter] = useState<string>(STATUS_FILTER_COMBINED);
  const [referenceDate, setReferenceDate] = useState<Date>(SAMPLE_REFERENCE_DATE);
  const [formulaDirection, setFormulaDirection] =
    useState<FormulaDirection>('refMinusDue');

  const [selectedPersonName, setSelectedPersonName] = useState<string | null>(null);
  const [selectedPersonSource, setSelectedPersonSource] = useState<
    'backlog' | 'completion'
  >('backlog');
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [importedFiles, setImportedFiles] = useState<ImportedFileRecord[]>([]);
  const [importBatchReport, setImportBatchReport] = useState<ImportBatchReport | null>(
    null
  );
  const [hasHydratedStorage, setHasHydratedStorage] = useState<boolean>(false);
  const [isMappingOpen, setIsMappingOpen] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isExportingPng, setIsExportingPng] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const reportCanvasRef = useRef<HTMLDivElement>(null);

  // Restore latest uploaded Excel database on startup
  useEffect(() => {
    let active = true;
    loadLatestWorkbookState()
      .then((saved) => {
        if (!active || !saved || !saved.workbook) return;
        const nextSheet = saved.activeSheet || saved.workbook.sheetNames[0];
        const loadedSheet = saved.workbook.sheets[nextSheet];
        const resolvedWorkOrderCol =
          saved.mapping?.workOrderCol ||
          (loadedSheet
            ? detectBestWorkOrderCol(loadedSheet.headers, loadedSheet.rows)
            : DEFAULT_MAPPING.workOrderCol);

        setWorkbook(saved.workbook);
        setActiveSheet(nextSheet);
        setIsSampleData(false);
        setMapping({
          ...DEFAULT_MAPPING,
          ...saved.mapping,
          workOrderCol: resolvedWorkOrderCol,
        });
        setThreshold(saved.threshold || '30');
        setStatusFilter(saved.statusFilter || STATUS_FILTER_COMBINED);
        if (saved.referenceDateIso) {
          const [y, m, d] = saved.referenceDateIso.split('-').map(Number);
          if (y && m && d) {
            setReferenceDate(new Date(y, m - 1, d));
          }
        }
        setFormulaDirection(saved.formulaDirection || 'refMinusDue');
        setSavedAt(saved.savedAt || null);
        setImportedFiles(
          saved.importedFiles && saved.importedFiles.length > 0
            ? saved.importedFiles
            : [
                {
                  fileName: saved.workbook.fileName,
                  importedAt: saved.savedAt || new Date().toISOString(),
                  totalRowsInFile: loadedSheet?.rows.length ?? 0,
                  addedRows: loadedSheet?.rows.length ?? 0,
                  skippedDuplicates: 0,
                },
              ]
        );
      })
      .finally(() => {
        if (active) setHasHydratedStorage(true);
      });

    return () => {
      active = false;
    };
  }, []);

  // Automatically save unified database and settings whenever they change
  useEffect(() => {
    if (!hasHydratedStorage || isSampleData) return;
    const nowIso = savedAt ?? new Date().toISOString();
    if (!savedAt) {
      setSavedAt(nowIso);
    }
    saveLatestWorkbookState({
      workbook,
      activeSheet,
      mapping,
      threshold,
      statusFilter,
      referenceDateIso: toIsoInputDate(referenceDate),
      formulaDirection,
      savedAt: nowIso,
      importedFiles,
    });
  }, [
    hasHydratedStorage,
    isSampleData,
    workbook,
    activeSheet,
    mapping,
    threshold,
    statusFilter,
    referenceDate,
    formulaDirection,
    savedAt,
    importedFiles,
  ]);

  const activeSheetData = workbook.sheets[activeSheet] ??
    workbook.sheets[workbook.sheetNames[0]] ?? {
      headerRowNumber: 1,
      rawMatrix: [],
      headers: [],
      rows: [],
    };

  const summary = useMemo(() => {
    return aggregateBacklog({
      rows: activeSheetData.rows,
      headers: activeSheetData.headers,
      mapping,
      referenceDate,
      statusFilter,
      threshold,
      formulaDirection,
    });
  }, [
    activeSheetData,
    mapping,
    referenceDate,
    statusFilter,
    threshold,
    formulaDirection,
  ]);

  const completionSummary = useMemo(() => {
    return buildCompletionSummary({
      rows: activeSheetData.rows,
      headers: activeSheetData.headers,
      mapping,
      referenceDate,
      formulaDirection,
    });
  }, [activeSheetData, mapping, referenceDate, formulaDirection]);

  const selectedPerson: PersonSummary | null = useMemo(() => {
    if (!selectedPersonName) return null;
    if (selectedPersonSource === 'completion') {
      return (
        completionSummary.personSummaries.find(
          (p) => p.name === selectedPersonName
        )?.personSummary ?? null
      );
    }
    return (
      summary.personSummaries.find((p) => p.name === selectedPersonName) ?? null
    );
  }, [
    selectedPersonName,
    selectedPersonSource,
    summary.personSummaries,
    completionSummary.personSummaries,
  ]);

  const drawerInitialTab: DrawerStatusTab = useMemo(() => {
    if (selectedPersonSource === 'completion') return 'เสร็จสิ้น';
    if (
      statusFilter === STATUS_FILTER_COMPLETED ||
      isCompletedStatus(statusFilter)
    ) {
      return 'เสร็จสิ้น';
    }
    return 'all';
  }, [selectedPersonSource, statusFilter]);

  const handleStatusFilterChange = useCallback((nextStatus: string) => {
    setStatusFilter(nextStatus);
    if (
      nextStatus === STATUS_FILTER_COMPLETED ||
      isCompletedStatus(nextStatus)
    ) {
      setThreshold('all');
    }
  }, []);

  const handleFilesUpload = useCallback(
    async (files: File[]) => {
      setErrorMessage(null);
      const validFiles = files.filter((f) => /\.(xlsx|xls|csv)$/i.test(f.name));
      if (validFiles.length === 0) {
        setErrorMessage(
          'กรุณาเลือกไฟล์ Excel ที่รองรับ (.xlsx, .xls หรือ .csv)'
        );
        return;
      }

      try {
        let runningWorkbook: ExcelWorkbookData | null = isSampleData
          ? null
          : workbook;
        let runningSheetName = isSampleData ? '' : activeSheet;
        let runningMapping: ColumnMapping = { ...mapping };
        let runningRows: RawTaskRow[] = isSampleData
          ? []
          : [...(activeSheetData.rows ?? [])];
        let runningImportedFiles: ImportedFileRecord[] = isSampleData
          ? []
          : [...importedFiles];
        let runningReferenceDate = isSampleData ? new Date() : referenceDate;
        let runningStatusFilter = statusFilter;
        let shouldOpenMapping = false;

        let totalAdded = 0;
        let totalSkippedDuplicates = 0;
        const batchDetails: ImportedFileRecord[] = [];
        const failedFiles: string[] = [];

        for (const file of validFiles) {
          let parsed: ExcelWorkbookData;
          try {
            parsed = await parseExcelFile(file);
          } catch {
            failedFiles.push(file.name);
            continue;
          }

          if (parsed.sheetNames.length === 0) {
            failedFiles.push(file.name);
            continue;
          }

          const targetSheetName =
            runningSheetName && parsed.sheets[runningSheetName]
              ? runningSheetName
              : parsed.sheetNames[0];
          const sheetObj = parsed.sheets[targetSheetName];
          if (!sheetObj || sheetObj.rows.length === 0) {
            failedFiles.push(file.name);
            continue;
          }

          if (!runningWorkbook) {
            const { titleCol, idCol } = detectBestTitleAndIdCols(sheetObj.headers);
            const workOrderCol = detectBestWorkOrderCol(
              sheetObj.headers,
              sheetObj.rows
            );
            const maxColCount = sheetObj.headers.length;

            const hasM = maxColCount > 12;
            const hasV = maxColCount > 21;
            const hasAB = maxColCount > 27;
            const hasAC = maxColCount > 28;
            const hasAF = maxColCount > 31;

            runningMapping = {
              dueDateCol: hasV ? 'V' : sheetObj.headers[0]?.colLetter ?? 'A',
              assigneeCol: hasAB
                ? 'AB'
                : sheetObj.headers[Math.min(1, maxColCount - 1)]?.colLetter ?? 'A',
              operatorCol: hasAC
                ? 'AC'
                : sheetObj.headers[Math.min(2, maxColCount - 1)]?.colLetter ?? 'A',
              statusCol: hasAF
                ? 'AF'
                : sheetObj.headers[Math.min(3, maxColCount - 1)]?.colLetter ?? 'A',
              planNameCol: hasM ? 'M' : titleCol,
              workOrderCol,
              titleCol,
              idCol,
            };

            const foundStatuses = new Set<string>();
            for (const r of sheetObj.rows) {
              const st = normalizeText(r.cellsByCol[runningMapping.statusCol]);
              if (st) foundStatuses.add(st);
            }

            runningStatusFilter =
              foundStatuses.has('มอบหมายงาน') &&
              foundStatuses.has('กำลังดำเนินการ')
                ? STATUS_FILTER_COMBINED
                : foundStatuses.has('มอบหมายงาน')
                ? 'มอบหมายงาน'
                : foundStatuses.has('กำลังดำเนินการ')
                ? 'กำลังดำเนินการ'
                : STATUS_FILTER_ALL;

            runningSheetName = targetSheetName;
            runningWorkbook = parsed;
            runningReferenceDate = new Date();
            if (!hasV || !hasAB || !hasAC || !hasAF) {
              shouldOpenMapping = true;
            }
          } else if (!runningMapping.workOrderCol) {
            runningMapping = {
              ...runningMapping,
              workOrderCol: detectBestWorkOrderCol(
                sheetObj.headers,
                sheetObj.rows
              ),
            };
          }

          const merged = mergeRowsByWorkOrderKey({
            existingRows: runningRows,
            incomingRows: sheetObj.rows,
            workOrderCol: runningMapping.workOrderCol,
            sourceFileName: file.name,
          });

          runningRows = merged.mergedRows;
          totalAdded += merged.addedRows;
          totalSkippedDuplicates += merged.skippedDuplicates;

          const fileRecord: ImportedFileRecord = {
            fileName: file.name,
            importedAt: new Date().toISOString(),
            totalRowsInFile: sheetObj.rows.length,
            addedRows: merged.addedRows,
            skippedDuplicates: merged.skippedDuplicates,
          };
          runningImportedFiles.push(fileRecord);
          batchDetails.push(fileRecord);
        }

        if (!runningWorkbook || batchDetails.length === 0) {
          setErrorMessage(
            'ไม่สามารถอ่านข้อมูลจากไฟล์ Excel ที่เลือกได้ กรุณาตรวจสอบว่าไฟล์มีแถวข้อมูลและเป็น .xlsx, .xls หรือ .csv ที่ถูกต้อง'
          );
          return;
        }

        const baseSheet =
          runningWorkbook.sheets[runningSheetName] ??
          runningWorkbook.sheets[runningWorkbook.sheetNames[0]];

        const uploadedAt = new Date().toISOString();
        const unifiedFileName =
          runningImportedFiles.length === 1
            ? runningImportedFiles[0].fileName
            : `ฐานข้อมูลรวม (${runningImportedFiles.length} ไฟล์)`;

        const finalWorkbook: ExcelWorkbookData = {
          fileName: unifiedFileName,
          sheetNames: runningWorkbook.sheetNames,
          sheets: {
            ...runningWorkbook.sheets,
            [runningSheetName]: {
              ...baseSheet,
              rawMatrix:
                runningImportedFiles.length > 1 ? [] : baseSheet.rawMatrix,
              rows: runningRows,
            },
          },
        };

        setWorkbook(finalWorkbook);
        setActiveSheet(runningSheetName);
        setIsSampleData(false);
        setMapping(runningMapping);
        setReferenceDate(runningReferenceDate);
        setStatusFilter(runningStatusFilter);
        setImportedFiles(runningImportedFiles);
        setSelectedPersonName(null);
        setSavedAt(uploadedAt);
        setImportBatchReport({
          fileCount: batchDetails.length,
          addedRows: totalAdded,
          skippedDuplicates: totalSkippedDuplicates,
          totalDatabaseRows: runningRows.length,
          workOrderCol: runningMapping.workOrderCol,
          fileDetails: batchDetails,
        });

        await saveLatestWorkbookState({
          workbook: finalWorkbook,
          activeSheet: runningSheetName,
          mapping: runningMapping,
          threshold,
          statusFilter: runningStatusFilter,
          referenceDateIso: toIsoInputDate(runningReferenceDate),
          formulaDirection,
          savedAt: uploadedAt,
          importedFiles: runningImportedFiles,
        });

        if (failedFiles.length > 0) {
          setErrorMessage(
            `บางไฟล์ไม่สามารถอ่านได้ (${failedFiles.join(', ')}) แต่ไฟล์ที่เหลือถูกนำเข้าเรียบร้อยแล้ว`
          );
        }

        if (shouldOpenMapping) {
          setIsMappingOpen(true);
        }
      } catch {
        setErrorMessage(
          'ไม่สามารถอ่านไฟล์ Excel ได้ กรุณาตรวจสอบว่าเป็นไฟล์ .xlsx, .xls หรือ .csv ที่ถูกต้อง'
        );
      }
    },
    [
      isSampleData,
      workbook,
      activeSheet,
      mapping,
      activeSheetData.rows,
      importedFiles,
      referenceDate,
      statusFilter,
      threshold,
      formulaDirection,
    ]
  );

  const handleResetSample = () => {
    setErrorMessage(null);
    clearLatestWorkbookState();
    setSavedAt(null);
    setImportedFiles([]);
    setImportBatchReport(null);
    setWorkbook(initialSample);
    setActiveSheet(initialSample.sheetNames[0]);
    setIsSampleData(true);
    setMapping(DEFAULT_MAPPING);
    setThreshold('30');
    setStatusFilter(STATUS_FILTER_COMBINED);
    setReferenceDate(SAMPLE_REFERENCE_DATE);
    setFormulaDirection('refMinusDue');
    setSelectedPersonName(null);
  };

  const handleApplyMapping = (
    nextSheet: string,
    nextHeaderRow: number,
    nextMapping: ColumnMapping,
    nextDirection: FormulaDirection
  ) => {
    const targetSheet = workbook.sheets[nextSheet];
    if (
      targetSheet &&
      targetSheet.rawMatrix.length > 0 &&
      targetSheet.headerRowNumber !== nextHeaderRow
    ) {
      const rebuilt = buildSheetDataFromMatrix(targetSheet.rawMatrix, nextHeaderRow);
      setWorkbook((prev) => ({
        ...prev,
        sheets: {
          ...prev.sheets,
          [nextSheet]: rebuilt,
        },
      }));
    }
    setActiveSheet(nextSheet);
    setMapping(nextMapping);
    setFormulaDirection(nextDirection);
    setSelectedPersonName(null);
  };

  const handleExportPng = async () => {
    if (!reportCanvasRef.current || isExportingPng) return;
    setIsExportingPng(true);
    setErrorMessage(null);
    try {
      await exportReportAsPng(
        reportCanvasRef.current,
        `backlog-report-${toIsoInputDate(referenceDate)}.png`
      );
    } catch {
      setErrorMessage('ไม่สามารถส่งออกภาพ PNG ได้ กรุณาลองใหม่อีกครั้ง หรือใช้ปุ่ม พิมพ์ / PDF');
    } finally {
      setIsExportingPng(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files ?? []);
    if (files.length > 0) {
      handleFilesUpload(files);
    }
  };

  const showDiagnosticBar =
    !isSampleData ||
    summary.skippedInvalidDates > 0 ||
    summary.skippedEmptyAssignees > 0;

  const savedAtText = useMemo(() => {
    if (!savedAt) return null;
    const d = new Date(savedAt);
    if (Number.isNaN(d.getTime())) return null;
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${formatThaiShortDate(d)} ${hh}:${min}`;
  }, [savedAt]);

  return (
    <div
      className="min-h-screen bg-[#F4F7FB] text-slate-900"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag-and-Drop Overlay */}
      {isDragging && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F213E]/70 backdrop-blur-xs p-6">
          <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-sky-300 bg-white/95 px-10 py-10 text-center shadow-2xl">
            <FileUp className="h-12 w-12 text-[#0F213E]" />
            <div className="text-lg font-bold text-[#0F213E]">
              วางไฟล์ Excel ได้หลายไฟล์เพื่อนำเข้าต่อท้ายฐานข้อมูล
            </div>
            <div className="text-xs text-slate-500">
              รองรับ .xlsx, .xls, .csv · ตรวจสอบข้อมูลซ้ำจากเลขที่ใบงานอัตโนมัติ (ไม่ลบข้อมูลเดิม)
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6 sm:py-5 space-y-4 print-full-width">
        {/* Interactive Control Bar */}
        <ControlBar
          fileName={workbook.fileName}
          isSampleData={isSampleData}
          savedAtText={savedAtText}
          importedFiles={importedFiles}
          totalDatabaseRows={activeSheetData.rows.length}
          threshold={threshold}
          onThresholdChange={setThreshold}
          statusFilter={statusFilter}
          availableStatuses={summary.availableStatuses}
          onStatusFilterChange={handleStatusFilterChange}
          referenceDate={referenceDate}
          onReferenceDateChange={setReferenceDate}
          onFilesUpload={handleFilesUpload}
          onDownloadSample={() =>
            downloadSampleExcelTemplate(initialSample.sheets.Backlog_Tasks.rows)
          }
          onResetSample={handleResetSample}
          onOpenSettings={() => setIsMappingOpen(true)}
          onExportPng={handleExportPng}
          onPrintPdf={handlePrintPdf}
          isExportingPng={isExportingPng}
        />

        {/* Multi-file Import & Deduplication Batch Summary */}
        {importBatchReport && (
          <div className="no-print rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs text-slate-700 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>
                    นำเข้าข้อมูลสำเร็จ {importBatchReport.fileCount} ไฟล์ (ต่อท้ายฐานข้อมูลเดิม)
                  </span>
                </span>
                <span className="font-mono-num">
                  เพิ่มใหม่{' '}
                  <strong className="text-emerald-700">
                    +{importBatchReport.addedRows.toLocaleString('en-US')}
                  </strong>{' '}
                  แถว
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  ข้ามข้อมูลซ้ำ{' '}
                  <strong className="text-amber-700">
                    {importBatchReport.skippedDuplicates.toLocaleString('en-US')}
                  </strong>{' '}
                  แถว
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  รวมฐานข้อมูล{' '}
                  <strong>
                    {importBatchReport.totalDatabaseRows.toLocaleString('en-US')}
                  </strong>{' '}
                  แถว (ตรวจซ้ำจาก COL:{importBatchReport.workOrderCol})
                </span>
              </div>

              <button
                type="button"
                onClick={() => setImportBatchReport(null)}
                className="text-xs font-semibold text-emerald-800 hover:underline cursor-pointer"
              >
                ปิด
              </button>
            </div>

            {importBatchReport.fileDetails.length > 1 && (
              <div className="flex flex-wrap gap-2 pt-1 border-t border-emerald-200/70">
                {importBatchReport.fileDetails.map((item, idx) => (
                  <div
                    key={`${item.fileName}-${idx}`}
                    className="rounded-md border border-emerald-200 bg-white/80 px-2.5 py-1 text-[11px] font-mono-num text-slate-700"
                  >
                    <span className="font-sans font-semibold text-slate-800">
                      {item.fileName}
                    </span>{' '}
                    (+{item.addedRows} ใหม่ / ข้ามซ้ำ {item.skippedDuplicates})
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Data Audit / Diagnostic Bar for uploaded Excel */}
        {showDiagnosticBar && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-2.5 text-xs text-slate-700">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F213E]">
                <Info className="h-4 w-4 text-sky-600 shrink-0" />
                <span>สรุปการอ่านชีต {activeSheet} (หัวตารางแถว {activeSheetData.headerRowNumber}):</span>
              </span>
              <span className="font-mono-num">
                ทั้งหมด <strong>{summary.totalRowsInSheet}</strong> แถว
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                ตรงสถานะ <strong>{summary.statusMatchingTotal}</strong> แถว
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                เข้าเกณฑ์รายงาน <strong>{summary.originalTaskCount}</strong> งาน
              </span>
              {summary.skippedInvalidDates > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-amber-800 font-semibold">
                    ไม่มีวันที่/อ่านวันที่ COL:{mapping.dueDateCol} ไม่ได้ {summary.skippedInvalidDates} แถว
                  </span>
                </>
              )}
              {summary.skippedEmptyAssignees > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-amber-800 font-semibold">
                    ไม่มีรายชื่อใน COL:{mapping.assigneeCol}/{mapping.operatorCol} {summary.skippedEmptyAssignees} แถว
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              {threshold !== 'all' && summary.statusMatchingTotal > summary.originalTaskCount && (
                <button
                  type="button"
                  onClick={() => setThreshold('all')}
                  className="rounded-md bg-white border border-sky-300 px-2.5 py-1 text-[11px] font-semibold text-sky-800 hover:bg-sky-100 cursor-pointer"
                >
                  ดูงานทั้งหมดโดยไม่กรองวันค้าง
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsMappingOpen(true)}
                className="rounded-md bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                ตรวจสอบคอลัมน์ / แถวหัวตาราง
              </button>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="no-print flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm text-rose-800"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
            >
              ปิด
            </button>
          </div>
        )}

        {/* Exportable Report Canvas */}
        <div ref={reportCanvasRef} className="space-y-4">
          <HeaderBanner
            threshold={threshold}
            statusFilter={statusFilter}
            referenceDate={referenceDate}
            mapping={mapping}
            formulaDirection={formulaDirection}
          />

          <KpiStrip summary={summary} threshold={threshold} />

          {/* Middle Row: Bar Chart + Donut Chart */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-6">
              <HorizontalBarChart
                persons={summary.personSummaries}
                threshold={threshold}
                onSelectPerson={(p) => {
                  setSelectedPersonSource('backlog');
                  setSelectedPersonName(p.name);
                }}
              />
            </div>
            <div className="lg:col-span-6">
              <DonutShareChart
                persons={summary.personSummaries}
                totalInstances={summary.totalAssigneeInstances}
                threshold={threshold}
                onSelectPerson={(p) => {
                  setSelectedPersonSource('backlog');
                  setSelectedPersonName(p.name);
                }}
              />
            </div>
          </section>

          {/* Bottom Row: Top 5 Table + Status & Overview */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-6">
              <TopFiveTable
                persons={summary.personSummaries}
                threshold={threshold}
                onSelectPerson={(p) => {
                  setSelectedPersonSource('backlog');
                  setSelectedPersonName(p.name);
                }}
              />
            </div>
            <div className="lg:col-span-6">
              <OverviewSummaryCard
                summary={summary}
                threshold={threshold}
                statusFilter={statusFilter}
                referenceDate={referenceDate}
                mapping={mapping}
                formulaDirection={formulaDirection}
              />
            </div>
          </section>

          {/* Full-Width Individual Aging Breakdown Matrix (30 / 60 / 90 / 120+ Days) */}
          <AgingMatrixTable
            persons={summary.personSummaries}
            threshold={threshold}
            onSelectPerson={(p) => {
              setSelectedPersonSource('backlog');
              setSelectedPersonName(p.name);
            }}
          />

          {/* Achievement / Completion Dashboard (COL:AF เสร็จสิ้น / เสร็จสิน) */}
          <CompletionDashboard
            completion={completionSummary}
            mapping={mapping}
            referenceDate={referenceDate}
            onSelectPerson={(p) => {
              setSelectedPersonSource('completion');
              setSelectedPersonName(p.name);
            }}
          />
        </div>
      </main>

      {/* Person Drill-Down Drawer */}
      <PersonDetailDrawer
        person={selectedPerson}
        initialStatusTab={drawerInitialTab}
        onClose={() => setSelectedPersonName(null)}
      />

      {/* Column Mapping & Formula Settings Modal */}
      <ColumnMappingModal
        key={`${workbook.fileName}-${activeSheet}-${activeSheetData.headerRowNumber}-${isMappingOpen}`}
        isOpen={isMappingOpen}
        onClose={() => setIsMappingOpen(false)}
        workbook={workbook}
        activeSheet={activeSheet}
        mapping={mapping}
        formulaDirection={formulaDirection}
        onApply={handleApplyMapping}
      />
    </div>
  );
}

export default App;
