import type {
  ColumnMapping,
  ExcelWorkbookData,
  FormulaDirection,
  ImportedFileRecord,
  ThresholdKey,
} from '../types/backlog';

export interface SavedWorkbookState {
  workbook: ExcelWorkbookData;
  activeSheet: string;
  mapping: ColumnMapping;
  threshold: ThresholdKey;
  statusFilter: string;
  referenceDateIso: string;
  formulaDirection: FormulaDirection;
  savedAt: string; // ISO string
  importedFiles?: ImportedFileRecord[];
}

const DB_NAME = 'backlog_analytics_storage';
const DB_VERSION = 1;
const STORE_NAME = 'workbooks';
const LATEST_KEY = 'latest_uploaded_workbook';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveLatestWorkbookState(
  state: SavedWorkbookState
): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(state, LATEST_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Silently ignore storage restrictions
  }
}

export async function loadLatestWorkbookState(): Promise<SavedWorkbookState | null> {
  try {
    const db = await openDatabase();
    const result = await new Promise<SavedWorkbookState | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(LATEST_KEY);
      req.onsuccess = () => resolve((req.result as SavedWorkbookState) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function clearLatestWorkbookState(): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(LATEST_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore cleanup errors
  }
}
