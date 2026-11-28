import { BatchHistoryEntry } from '../types';

const DB_NAME = 'enhance_now_history_db';
const DB_VERSION = 1;
const META_STORE = 'batches';
const ARCHIVE_STORE = 'archives';
const MAX_HISTORY_ENTRIES = 20;

interface StoredArchiveRecord {
  id: string;
  buffer: ArrayBuffer;
  mimeType: string;
}

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && 'indexedDB' in window;
}

function openHistoryDb(): Promise<IDBDatabase> {
  if (!isIndexedDbAvailable()) {
    return Promise.reject(new Error('Local storage (IndexedDB) is not available in this browser.'));
  }

  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(META_STORE)) {
        const metaStore = db.createObjectStore(META_STORE, { keyPath: 'id' });
        metaStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(ARCHIVE_STORE)) {
        db.createObjectStore(ARCHIVE_STORE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error('Failed to open local batch history database.'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed.'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted.'));
  });
}

export async function listBatchHistory(): Promise<BatchHistoryEntry[]> {
  if (!isIndexedDbAvailable()) return [];
  const db = await openHistoryDb();
  try {
    const tx = db.transaction(META_STORE, 'readonly');
    const store = tx.objectStore(META_STORE);
    const items = await new Promise<BatchHistoryEntry[]>((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as BatchHistoryEntry[]) || []);
      req.onerror = () => reject(req.error || new Error('Failed to read batch history.'));
    });
    await txDone(tx);
    return items.sort((a, b) => b.createdAt - a.createdAt);
  } finally {
    db.close();
  }
}

async function pruneExcessEntries(db: IDBDatabase, keepCount: number): Promise<void> {
  const tx = db.transaction([META_STORE, ARCHIVE_STORE], 'readwrite');
  const metaStore = tx.objectStore(META_STORE);
  const archiveStore = tx.objectStore(ARCHIVE_STORE);

  const allItems = await new Promise<BatchHistoryEntry[]>((resolve, reject) => {
    const req = metaStore.getAll();
    req.onsuccess = () => resolve((req.result as BatchHistoryEntry[]) || []);
    req.onerror = () => reject(req.error || new Error('Failed to list entries for pruning.'));
  });

  const sortedOldestFirst = allItems.sort((a, b) => a.createdAt - b.createdAt);
  const excess = sortedOldestFirst.length - keepCount;
  for (let i = 0; i < excess; i++) {
    const id = sortedOldestFirst[i].id;
    metaStore.delete(id);
    archiveStore.delete(id);
  }

  await txDone(tx);
}

async function countHistoryEntries(db: IDBDatabase): Promise<number> {
  const tx = db.transaction(META_STORE, 'readonly');
  const store = tx.objectStore(META_STORE);
  const count = await new Promise<number>((resolve, reject) => {
    const req = store.count();
    req.onsuccess = () => resolve(req.result || 0);
    req.onerror = () => reject(req.error || new Error('Failed to count batch history entries.'));
  });
  await txDone(tx);
  return count;
}

export async function saveBatchHistory(
  entry: BatchHistoryEntry,
  zipBlob: Blob
): Promise<void> {
  if (!isIndexedDbAvailable()) {
    throw new Error('IndexedDB is unavailable in this environment.');
  }

  const buffer = await zipBlob.arrayBuffer();
  const archiveRecord: StoredArchiveRecord = {
    id: entry.id,
    buffer,
    mimeType: zipBlob.type || 'application/zip',
  };

  const writeAttempt = async (db: IDBDatabase) => {
    const tx = db.transaction([META_STORE, ARCHIVE_STORE], 'readwrite');
    tx.objectStore(META_STORE).put(entry);
    tx.objectStore(ARCHIVE_STORE).put(archiveRecord);
    await txDone(tx);
  };

  const db = await openHistoryDb();
  try {
    try {
      await writeAttempt(db);
    } catch (err: unknown) {
      const isQuota =
        err instanceof DOMException &&
        (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
      if (!isQuota) throw err;

      // Free space by dropping half of oldest entries and retry once
      const existingCount = await countHistoryEntries(db);
      if (existingCount === 0) throw err;
      await pruneExcessEntries(db, Math.max(0, Math.floor(existingCount / 2) - 1));
      await writeAttempt(db);
    }

    await pruneExcessEntries(db, MAX_HISTORY_ENTRIES);
  } finally {
    db.close();
  }
}

export async function getBatchArchiveBlob(id: string): Promise<Blob | null> {
  if (!isIndexedDbAvailable()) return null;
  const db = await openHistoryDb();
  try {
    const tx = db.transaction(ARCHIVE_STORE, 'readonly');
    const store = tx.objectStore(ARCHIVE_STORE);
    const record = await new Promise<StoredArchiveRecord | undefined>((resolve, reject) => {
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result as StoredArchiveRecord | undefined);
      req.onerror = () => reject(req.error || new Error('Failed to load saved ZIP archive.'));
    });
    await txDone(tx);
    if (!record) return null;
    return new Blob([record.buffer], { type: record.mimeType || 'application/zip' });
  } finally {
    db.close();
  }
}

export async function deleteBatchHistory(id: string): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openHistoryDb();
  try {
    const tx = db.transaction([META_STORE, ARCHIVE_STORE], 'readwrite');
    tx.objectStore(META_STORE).delete(id);
    tx.objectStore(ARCHIVE_STORE).delete(id);
    await txDone(tx);
  } finally {
    db.close();
  }
}

export async function updateBatchHistoryNotes(id: string, notes: string): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openHistoryDb();
  try {
    const tx = db.transaction(META_STORE, 'readwrite');
    const store = tx.objectStore(META_STORE);
    const existing = await new Promise<BatchHistoryEntry | undefined>((resolve, reject) => {
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result as BatchHistoryEntry | undefined);
      req.onerror = () => reject(req.error || new Error('Failed to load batch entry for note update.'));
    });
    if (existing) {
      const trimmed = notes.trim();
      store.put({
        ...existing,
        notes: trimmed || undefined,
      });
    }
    await txDone(tx);
  } finally {
    db.close();
  }
}

export async function clearAllBatchHistory(): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openHistoryDb();
  try {
    const tx = db.transaction([META_STORE, ARCHIVE_STORE], 'readwrite');
    tx.objectStore(META_STORE).clear();
    tx.objectStore(ARCHIVE_STORE).clear();
    await txDone(tx);
  } finally {
    db.close();
  }
}
