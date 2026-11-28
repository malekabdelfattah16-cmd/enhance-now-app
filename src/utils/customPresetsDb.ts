import { CustomPreset } from '../types';

const DB_NAME = 'enhance_now_presets_db';
const DB_VERSION = 1;
const STORE_NAME = 'presets';

function isIndexedDbAvailable(): boolean {
  return typeof window !== 'undefined' && 'indexedDB' in window;
}

function openPresetsDb(): Promise<IDBDatabase> {
  if (!isIndexedDbAvailable()) {
    return Promise.reject(new Error('IndexedDB is unavailable in this browser.'));
  }

  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open custom presets database.'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed.'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted.'));
  });
}

export async function listCustomPresets(): Promise<CustomPreset[]> {
  if (!isIndexedDbAvailable()) return [];
  const db = await openPresetsDb();
  try {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const items = await new Promise<CustomPreset[]>((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as CustomPreset[]) || []);
      req.onerror = () => reject(req.error || new Error('Failed to read custom presets.'));
    });
    await txDone(tx);
    return items.sort((a, b) => b.createdAt - a.createdAt);
  } finally {
    db.close();
  }
}

export async function saveCustomPreset(preset: CustomPreset): Promise<void> {
  const db = await openPresetsDb();
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(preset);
    await txDone(tx);
  } finally {
    db.close();
  }
}

export async function deleteCustomPreset(id: string): Promise<void> {
  if (!isIndexedDbAvailable()) return;
  const db = await openPresetsDb();
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    await txDone(tx);
  } finally {
    db.close();
  }
}
