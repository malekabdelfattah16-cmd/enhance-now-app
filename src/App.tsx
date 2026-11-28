import { useState, useRef, useEffect } from 'react';
import JSZip from 'jszip';
import {
  PhotoItem,
  EnhancementSettings,
  CustomPreset,
  CpuConfig,
  ExportConfig,
  BatchStats,
  BatchHistoryEntry,
  QualityPreset,
  QUALITY_PRESETS,
} from './types';
import { DEFAULT_SETTINGS, PRESETS, enhanceImageSource, createThumbnail } from './utils/imageEnhance';
import { generateDemoBatch } from './utils/demoImages';
import { saveBlobFile } from './utils/saveFile';
import { DEFAULT_ZIP_TEMPLATE, formatZipFilename } from './utils/zipNaming';
import { detectAppPlatform } from './utils/platform';
import {
  listCustomPresets,
  saveCustomPreset,
  deleteCustomPreset,
} from './utils/customPresetsDb';
import {
  listBatchHistory,
  saveBatchHistory,
  getBatchArchiveBlob,
  deleteBatchHistory,
  updateBatchHistoryNotes,
  clearAllBatchHistory,
} from './utils/batchHistoryDb';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useAutoUpdate } from './hooks/useAutoUpdate';
import { RefreshCw, ExternalLink } from 'lucide-react';
import { Header } from './components/Header';
import { CpuControlPanel } from './components/CpuControlPanel';
import { EnhancementSettingsPanel } from './components/EnhancementSettingsPanel';
import { BatchControls } from './components/BatchControls';
import { PhotoQueueGrid } from './components/PhotoQueueGrid';
import { BeforeAfterModal } from './components/BeforeAfterModal';
import { EmptyDropzone } from './components/EmptyDropzone';
import { WindowsOptimizationModal } from './components/WindowsOptimizationModal';
import { BatchHistorySidebar } from './components/BatchHistorySidebar';

export default function App() {
  // Photos State
  const [photos, setPhotos] = useState<PhotoItem[]>([]);

  // Enhancement Formula Settings
  const [activeSettings, setActiveSettings] = useState<EnhancementSettings>({ ...DEFAULT_SETTINGS });

  // CPU / Windows Low Resource Config & Simple Quality Preset
  const [cpuConfig, setCpuConfig] = useState<CpuConfig>({
    mode: 'eco',
    concurrency: 1, // Process one photo job at a time by default
    throttleYieldMs: 80, // 80ms cooling yield
    maxDimension: 1920, // 1080p balanced default
    qualityPreset: '1080p',
  });

  // Global Grid Before / After Toggle (Feature #4)
  const [showOriginalGlobal, setShowOriginalGlobal] = useState(false);

  // Export Settings
  const [exportConfig, setExportConfig] = useState<ExportConfig>({
    format: 'image/jpeg',
    quality: 0.9,
    zipTemplate: DEFAULT_ZIP_TEMPLATE,
    aspectRatio: 'original',
    stripMetadata: true,
    watermark: {
      enabled: false,
      text: '',
      opacity: 0.45,
      position: 'bottom-right',
    },
    batchNotes: '',
  });

  // Custom Saved Presets (IndexedDB)
  const [customPresets, setCustomPresets] = useState<CustomPreset[]>([]);
  const [activeCustomPresetId, setActiveCustomPresetId] = useState<string | null>(null);

  // Batch Runner State
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);

  // Modals & Inspection
  const [inspectedPhotoId, setInspectedPhotoId] = useState<string | null>(null);
  const inspectedPhoto = inspectedPhotoId
    ? photos.find((p) => p.id === inspectedPhotoId) || null
    : null;
  const [isWindowsTipsOpen, setIsWindowsTipsOpen] = useState(false);
  const [showCpuPanel, setShowCpuPanel] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Batch History Sidebar (IndexedDB persistence)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyEntries, setHistoryEntries] = useState<BatchHistoryEntry[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [downloadingHistoryId, setDownloadingHistoryId] = useState<string | null>(null);

  // PWA Desktop Installation Hook
  const { isInstallable, isInstalled, install: installPWA } = usePWAInstall();

  // Automatic Watchtower-style Self-Update Hook
  const autoUpdate = useAutoUpdate({
    hasUnsavedWork: photos.length > 0 || isProcessing,
  });

  // Batch execution references keep asynchronous queue tasks on current state.
  const isCancelledRef = useRef(false);
  const isPausedRef = useRef(false);
  const processingRef = useRef(false);
  const batchRunIdRef = useRef(0);
  const ingestEpochRef = useRef(0);
  const lastSavedSignatureRef = useRef('');
  const photosRef = useRef<PhotoItem[]>(photos);
  const activeSettingsRef = useRef<EnhancementSettings>(activeSettings);
  const cpuConfigRef = useRef<CpuConfig>(cpuConfig);
  const exportConfigRef = useRef<ExportConfig>(exportConfig);
  const customPresetsRef = useRef<CustomPreset[]>(customPresets);
  const activeCustomPresetIdRef = useRef<string | null>(activeCustomPresetId);

  // Sync state to refs for asynchronous loops
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    activeSettingsRef.current = activeSettings;
  }, [activeSettings]);

  useEffect(() => {
    cpuConfigRef.current = cpuConfig;
  }, [cpuConfig]);

  useEffect(() => {
    exportConfigRef.current = exportConfig;
  }, [exportConfig]);

  useEffect(() => {
    customPresetsRef.current = customPresets;
  }, [customPresets]);

  useEffect(() => {
    activeCustomPresetIdRef.current = activeCustomPresetId;
  }, [activeCustomPresetId]);

  // Prevent accidental file drop outside dropzone from navigating away from the app
  useEffect(() => {
    const preventNav = (e: DragEvent) => {
      e.preventDefault();
    };
    window.addEventListener('dragover', preventNav);
    window.addEventListener('drop', preventNav);
    return () => {
      window.removeEventListener('dragover', preventNav);
      window.removeEventListener('drop', preventNav);
    };
  }, []);

  // Load saved batch history metadata and custom presets from IndexedDB on startup
  useEffect(() => {
    let active = true;
    listBatchHistory()
      .then((items) => {
        if (active) {
          setHistoryEntries(items);
          setHistoryError(null);
        }
      })
      .catch((err: unknown) => {
        console.warn('Could not load batch history from IndexedDB:', err);
        if (active) {
          setHistoryError(
            err instanceof Error ? err.message : 'Unable to read local batch history.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsHistoryLoading(false);
        }
      });

    listCustomPresets()
      .then((presets) => {
        if (active) {
          setCustomPresets(presets);
        }
      })
      .catch((err: unknown) => {
        console.warn('Could not load custom presets from IndexedDB:', err);
      });

    return () => {
      active = false;
    };
  }, []);

  const resolveOutputMime = (format: ExportConfig['format'], sourceType: string): string => {
    if (format !== 'original') return format;
    if (sourceType === 'image/png' || sourceType === 'image/webp' || sourceType === 'image/jpeg') {
      return sourceType;
    }
    return 'image/jpeg';
  };

  const getExtensionFromMime = (mime: string): string => {
    if (mime === 'image/webp') return 'webp';
    if (mime === 'image/png') return 'png';
    return 'jpg';
  };

  // Compute Batch Stats
  const completedCount = photos.filter((p) => p.status === 'completed').length;
  const queuedCount = photos.filter((p) => p.status === 'queued').length;
  const processingCount = photos.filter((p) => p.status === 'processing').length;
  const failedCount = photos.filter((p) => p.status === 'failed').length;

  const completedPhotosWithTime = photos.filter((p) => p.status === 'completed' && p.processingTimeMs);
  const totalCompletedTimeMs = completedPhotosWithTime.reduce(
    (sum, p) => sum + (p.processingTimeMs || 0),
    0
  );
  const averageTimeMs = completedPhotosWithTime.length > 0
    ? totalCompletedTimeMs / completedPhotosWithTime.length
    : 0;

  const estimatedRemainingMs = queuedCount * (averageTimeMs || 120);

  const batchStats: BatchStats = {
    total: photos.length,
    completed: completedCount,
    processing: processingCount,
    queued: queuedCount,
    failed: failedCount,
    totalTimeMs: totalCompletedTimeMs,
    averageTimeMs,
    estimatedRemainingMs,
  };

  /**
   * Ingestion: Adds multiple files or directory contents to queue
   */
  const handleFilesSelected = async (fileList: FileList | File[]) => {
    setErrorBanner(null);
    const imageExtRegex = /\.(jpe?g|png|webp|avif|bmp|gif|jfif)$/i;
    const allFiles = Array.from(fileList);
    if (allFiles.length === 0) return;

    const rawFiles = allFiles.filter(
      (f) =>
        f.size > 0 &&
        ((f.type.startsWith('image/') && f.type !== 'image/svg+xml') ||
          imageExtRegex.test(f.name))
    );
    if (rawFiles.length === 0) {
      setErrorBanner(
        'No supported images found. Supported formats: JPG, PNG, WebP, AVIF, BMP, GIF (convert HEIC/RAW photos to JPG or PNG first).'
      );
      return;
    }

    const epoch = ingestEpochRef.current;
    const batchSize = 12;
    for (let start = 0; start < rawFiles.length; start += batchSize) {
      if (ingestEpochRef.current !== epoch) return;
      const slice = rawFiles.slice(start, start + batchSize);
      const newItems: PhotoItem[] = [];

      for (let i = 0; i < slice.length; i++) {
        if (ingestEpochRef.current !== epoch) {
          newItems.forEach((item) => {
            if (item.originalUrl.startsWith('blob:')) URL.revokeObjectURL(item.originalUrl);
          });
          return;
        }
        const file = slice[i];
        const originalUrl = URL.createObjectURL(file);
        let thumbnailUrl = originalUrl;

        try {
          thumbnailUrl = await createThumbnail(file, 300);
        } catch {
          // Fallback to original object URL if downscaling fails
        }

        if (ingestEpochRef.current !== epoch) {
          if (originalUrl.startsWith('blob:')) URL.revokeObjectURL(originalUrl);
          newItems.forEach((item) => {
            if (item.originalUrl.startsWith('blob:')) URL.revokeObjectURL(item.originalUrl);
          });
          return;
        }

        newItems.push({
          id: `photo-${Date.now()}-${start + i}-${Math.random().toString(36).substring(2, 9)}`,
          file,
          name: file.name,
          size: file.size,
          type: file.type || 'image/jpeg',
          originalUrl,
          thumbnailUrl,
          status: 'queued',
          progress: 0,
        });
      }

      setPhotos((prev) => {
        const next = [...prev, ...newItems];
        photosRef.current = next;
        return next;
      });
    }
  };

  /**
   * Load Demo Batch
   */
  const handleLoadDemo = async () => {
    setErrorBanner(null);
    try {
      const demoItems = await generateDemoBatch();
      setPhotos((prev) => {
        const next = [...prev, ...demoItems];
        photosRef.current = next;
        return next;
      });
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not load demo photos.');
    }
  };

  /**
   * Apply current slider formula to all photos in the batch
   */
  const handleApplyToAll = () => {
    if (processingRef.current) return;
    setPhotos((prev) => {
      const next = prev.map((p) => {
        if (p.status === 'completed' && p.enhancedUrl?.startsWith('blob:')) {
          URL.revokeObjectURL(p.enhancedUrl);
        }
        return {
          ...p,
          customSettings: { ...activeSettings },
          enhancedUrl: p.status === 'completed' ? undefined : p.enhancedUrl,
          enhancedBlob: p.status === 'completed' ? undefined : p.enhancedBlob,
          // Reset completed/failed to queued so they re-run with the updated formula
          status: p.status === 'completed' || p.status === 'failed' ? ('queued' as const) : p.status,
          progress: p.status === 'completed' || p.status === 'failed' ? 0 : p.progress,
          error: undefined,
        };
      });
      photosRef.current = next;
      return next;
    });
  };

  /**
   * Process a single photo item
   */
  const processSinglePhoto = async (photo: PhotoItem): Promise<PhotoItem> => {
    const formula = photo.customSettings || activeSettingsRef.current;
    const currentCpu = cpuConfigRef.current;
    const currentExport = exportConfigRef.current;
    const startTime = performance.now();

    try {
      const img = new Image();
      img.src = photo.originalUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load image source'));
      });

      const targetMime = resolveOutputMime(currentExport.format, photo.type);
      const res = await enhanceImageSource(
        img,
        formula,
        currentCpu.maxDimension,
        targetMime,
        currentExport.quality,
        {
          aspectRatio: currentExport.aspectRatio,
          watermark: currentExport.watermark,
          stripMetadata: currentExport.stripMetadata,
          originalFile: photo.file,
        }
      );

      if (photo.enhancedUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(photo.enhancedUrl);
      }

      const processingTimeMs = performance.now() - startTime;

      return {
        ...photo,
        enhancedUrl: res.url,
        enhancedBlob: res.blob,
        status: 'completed',
        progress: 100,
        processingTimeMs,
        dimensions: { width: res.width, height: res.height },
      };
    } catch (err: unknown) {
      return {
        ...photo,
        status: 'failed',
        error: err instanceof Error ? err.message : 'Enhancement failed',
      };
    }
  };

  /**
   * Main Batch Engine
   * Concurrency-controlled with Windows low-CPU yielding
   */
  const startBatch = () => {
    if (processingRef.current) return;
    const queuedIds = photosRef.current
      .filter((p) => p.status === 'queued')
      .map((p) => p.id);

    if (queuedIds.length === 0) return;

    const runId = ++batchRunIdRef.current;
    processingRef.current = true;
    setIsProcessing(true);
    setIsPaused(false);
    isCancelledRef.current = false;

    void runPool(queuedIds, runId);
  };

  const runPool = async (pendingIds: string[], runId: number) => {
    const concurrency = Math.max(1, cpuConfigRef.current.concurrency);
    let queueIdx = 0;

    const worker = async () => {
      while (
        queueIdx < pendingIds.length &&
        !isCancelledRef.current &&
        batchRunIdRef.current === runId
      ) {
        // Handle pause
        while (
          isPausedRef.current &&
          !isCancelledRef.current &&
          batchRunIdRef.current === runId
        ) {
          await new Promise((r) => setTimeout(r, 200));
        }

        if (isCancelledRef.current || batchRunIdRef.current !== runId) break;

        const currentId = pendingIds[queueIdx++];
        if (!currentId) break;

        // Mark as processing
        setPhotos((prev) => {
          const next = prev.map((p) =>
            p.id === currentId ? { ...p, status: 'processing' as const, progress: 30 } : p
          );
          photosRef.current = next;
          return next;
        });

        // Read freshest item from ref so customSettings and metadata are never stale
        const targetPhoto = photosRef.current.find((p) => p.id === currentId);
        if (targetPhoto) {
          const updated = await processSinglePhoto(targetPhoto);
          // Discard result and free blob URL if run was cancelled/superseded or item was deleted mid-flight
          const stillExists = photosRef.current.some((p) => p.id === currentId);
          if (isCancelledRef.current || batchRunIdRef.current !== runId || !stillExists) {
            if (updated.enhancedUrl?.startsWith('blob:')) {
              URL.revokeObjectURL(updated.enhancedUrl);
            }
          } else {
            setPhotos((prev) => {
              const next = prev.map((p) => (p.id === currentId ? updated : p));
              photosRef.current = next;
              return next;
            });
          }
        }

        // Low-CPU Cooling Yield to Windows OS scheduler
        const yieldMs = cpuConfigRef.current.throttleYieldMs;
        if (yieldMs > 0 && !isCancelledRef.current && batchRunIdRef.current === runId) {
          await new Promise((resolve) => setTimeout(resolve, yieldMs));
        }
      }
    };

    try {
      const workers = Array.from({ length: concurrency }, () => worker());
      await Promise.all(workers);

      if (batchRunIdRef.current === runId && !isCancelledRef.current) {
        const completedItems = photosRef.current.filter(
          (p) => p.status === 'completed' && p.enhancedBlob
        );
        if (completedItems.length > 0) {
          void persistBatchToHistory(completedItems);
        }
      }
    } finally {
      if (batchRunIdRef.current === runId) {
        setIsProcessing(false);
        setIsPaused(false);
        processingRef.current = false;
      }
    }
  };

  const pauseBatch = () => {
    setIsPaused(true);
    isPausedRef.current = true;
  };

  const resumeBatch = () => {
    setIsPaused(false);
    isPausedRef.current = false;
  };

  const cancelBatch = () => {
    batchRunIdRef.current += 1;
    isCancelledRef.current = true;
    setIsProcessing(false);
    setIsPaused(false);
    processingRef.current = false;
    // Reset any currently processing back to queued
    setPhotos((prev) => {
      const next = prev.map((p) =>
        p.status === 'processing' ? { ...p, status: 'queued' as const, progress: 0 } : p
      );
      photosRef.current = next;
      return next;
    });
  };

  const clearCompleted = () => {
    const inspectedWasCompleted =
      inspectedPhotoId !== null &&
      photosRef.current.some((p) => p.id === inspectedPhotoId && p.status === 'completed');
    setPhotos((prev) => {
      prev.forEach((p) => {
        if (p.status === 'completed') {
          if (p.originalUrl.startsWith('blob:')) URL.revokeObjectURL(p.originalUrl);
          if (p.enhancedUrl?.startsWith('blob:')) URL.revokeObjectURL(p.enhancedUrl);
        }
      });
      const next = prev.filter((p) => p.status !== 'completed');
      photosRef.current = next;
      return next;
    });
    if (inspectedWasCompleted) {
      setInspectedPhotoId(null);
    }
  };

  const clearAll = () => {
    if (processingRef.current) return;
    ingestEpochRef.current += 1;
    // Revoke object URLs to clean memory
    photosRef.current.forEach((p) => {
      if (p.originalUrl.startsWith('blob:')) URL.revokeObjectURL(p.originalUrl);
      if (p.enhancedUrl?.startsWith('blob:')) URL.revokeObjectURL(p.enhancedUrl);
    });
    photosRef.current = [];
    setPhotos([]);
    setInspectedPhotoId(null);
  };

  const removeSinglePhoto = (id: string) => {
    const item = photosRef.current.find((p) => p.id === id);
    if (item) {
      if (item.originalUrl.startsWith('blob:')) URL.revokeObjectURL(item.originalUrl);
      if (item.enhancedUrl?.startsWith('blob:')) URL.revokeObjectURL(item.enhancedUrl);
    }
    setPhotos((prev) => {
      const next = prev.filter((p) => p.id !== id);
      photosRef.current = next;
      return next;
    });
    setInspectedPhotoId((curr) => (curr === id ? null : curr));
  };

  const requeueSinglePhoto = (id: string) => {
    setPhotos((prev) => {
      const next = prev.map((p) => {
        if (p.id !== id || p.status === 'processing') return p;
        if (p.enhancedUrl?.startsWith('blob:')) URL.revokeObjectURL(p.enhancedUrl);
        return {
          ...p,
          enhancedUrl: undefined,
          enhancedBlob: undefined,
          status: 'queued' as const,
          progress: 0,
          customSettings: { ...activeSettings },
        };
      });
      photosRef.current = next;
      return next;
    });
  };

  const downloadSinglePhoto = async (photo: PhotoItem) => {
    if (!photo.enhancedUrl && !photo.enhancedBlob) return;
    setErrorBanner(null);
    const actualMime = photo.enhancedBlob?.type || resolveOutputMime(exportConfig.format, photo.type);
    const ext = getExtensionFromMime(actualMime);
    const rawBase = photo.name.replace(/\.[^/.]+$/, '');
    const safeBase = rawBase.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() || 'photo';
    const filename = `${safeBase}_enhanced.${ext}`;

    try {
      let blob = photo.enhancedBlob;
      if (!blob && photo.enhancedUrl) {
        const res = await fetch(photo.enhancedUrl);
        blob = await res.blob();
      }
      if (blob) {
        await saveBlobFile(blob, filename, photo.enhancedUrl);
      }
    } catch (err: unknown) {
      console.error('Failed to save enhanced photo', err);
      setErrorBanner(err instanceof Error ? err.message : 'Failed to save enhanced photo.');
    }
  };

  const getCompletedSignature = (items: PhotoItem[]): string => {
    const cfg = exportConfigRef.current;
    const zipTemplateKey = cfg.zipTemplate.trim() || DEFAULT_ZIP_TEMPLATE;
    const notesKey = cfg.batchNotes.trim();
    const policyKey = `${cfg.format}:${Math.round(cfg.quality * 100)}:${cfg.aspectRatio}:${cfg.stripMetadata ? '1' : '0'}:${cfg.watermark.enabled ? cfg.watermark.text.trim() : ''}`;
    const itemKey = items
      .map((p) => `${p.id}:${p.enhancedBlob?.size || 0}:${Math.round(p.processingTimeMs || 0)}`)
      .sort()
      .join('|');
    return `${zipTemplateKey}::${notesKey}::${policyKey}::${itemKey}`;
  };

  const getFormatLabel = (format: ExportConfig['format']): string => {
    if (format === 'image/jpeg') return 'JPEG';
    if (format === 'image/webp') return 'WebP';
    if (format === 'image/png') return 'PNG';
    return 'Original';
  };

  const buildZipFromItems = async (
    completedItems: PhotoItem[],
    onProgress?: (percent: number) => void
  ): Promise<{ blob: Blob; zipFilename: string; sampleNames: string[] }> => {
    const zip = new JSZip();
    const folder = zip.folder('enhance_now_photos');
    const usedNames = new Set<string>();
    const currentFormat = exportConfigRef.current.format;

    for (let i = 0; i < completedItems.length; i++) {
      const item = completedItems[i];
      const actualMime = item.enhancedBlob?.type || resolveOutputMime(currentFormat, item.type);
      const ext = getExtensionFromMime(actualMime);
      const rawBase = item.name.replace(/\.[^/.]+$/, '');
      const baseName = rawBase.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() || 'photo';
      let filename = `${baseName}_enhanced.${ext}`;
      let suffix = 2;
      while (usedNames.has(filename.toLowerCase())) {
        filename = `${baseName}_enhanced (${suffix++}).${ext}`;
      }
      usedNames.add(filename.toLowerCase());

      if (item.enhancedBlob && folder) {
        folder.file(filename, item.enhancedBlob);
      }
    }

    const blob = await zip.generateAsync({ type: 'blob' }, (metadata) => {
      onProgress?.(Math.round(metadata.percent));
    });

    const activeCustomPreset = customPresetsRef.current.find(
      (cp) => cp.id === activeCustomPresetIdRef.current
    );
    const zipFilename = formatZipFilename({
      template: exportConfigRef.current.zipTemplate,
      preset: activeSettingsRef.current.preset,
      customPresetName: activeCustomPreset?.name,
      qualityPreset: cpuConfigRef.current.qualityPreset,
      format: currentFormat,
      photoCount: completedItems.length,
    });

    return {
      blob,
      zipFilename,
      sampleNames: completedItems.slice(0, 3).map((item) => item.name),
    };
  };

  const persistBatchToHistory = async (
    completedItems: PhotoItem[],
    precomputed?: { blob: Blob; zipFilename: string; sampleNames: string[] }
  ) => {
    if (completedItems.length === 0) return;
    const signature = getCompletedSignature(completedItems);
    if (lastSavedSignatureRef.current === signature) return;

    try {
      const archive = precomputed || (await buildZipFromItems(completedItems));
      // Re-check signature in case a concurrent save finished while building ZIP
      if (lastSavedSignatureRef.current === signature) return;

      const currentSettings = activeSettingsRef.current;
      const customPresetMatch = customPresetsRef.current.find(
        (cp) => cp.id === activeCustomPresetIdRef.current
      );
      const presetInfo = PRESETS[currentSettings.preset];
      const presetName = customPresetMatch
        ? customPresetMatch.name
        : presetInfo
          ? presetInfo.name
          : 'Custom Formula';
      const qualityLabel = QUALITY_PRESETS[cpuConfigRef.current.qualityPreset].label;
      const formatLabel = getFormatLabel(exportConfigRef.current.format);
      const trimmedNotes = exportConfigRef.current.batchNotes.trim();

      const entry: BatchHistoryEntry = {
        id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: Date.now(),
        title: `${completedItems.length} Photo${completedItems.length === 1 ? '' : 's'} · ${presetName}`,
        zipFilename: archive.zipFilename,
        zipSize: archive.blob.size,
        photoCount: completedItems.length,
        presetName,
        qualityLabel,
        formatLabel,
        sampleNames: archive.sampleNames,
        notes: trimmedNotes || undefined,
      };

      await saveBatchHistory(entry, archive.blob);
      lastSavedSignatureRef.current = signature;
      setHistoryError(null);
      const updatedList = await listBatchHistory();
      setHistoryEntries(updatedList);
    } catch (err: unknown) {
      console.warn('Failed to persist batch history to IndexedDB:', err);
      setHistoryError(
        err instanceof Error ? err.message : 'Could not save batch ZIP to local history.'
      );
    }
  };

  /**
   * Download All Completed Photos bundled in a single ZIP
   */
  const exportAllAsZip = async () => {
    const completedItems = photosRef.current.filter((p) => p.status === 'completed' && p.enhancedBlob);
    if (completedItems.length === 0) return;

    setIsZipping(true);
    setZipProgress(0);
    setErrorBanner(null);

    try {
      const archive = await buildZipFromItems(completedItems, (pct) => {
        setZipProgress(pct);
      });
      await persistBatchToHistory(completedItems, archive);
      await saveBlobFile(archive.blob, archive.zipFilename);
    } catch (err: unknown) {
      console.error('Failed to generate ZIP archive', err);
      setErrorBanner(err instanceof Error ? err.message : 'Failed to export ZIP archive.');
    } finally {
      setIsZipping(false);
      setZipProgress(0);
    }
  };

  const handleDownloadHistoryEntry = async (entry: BatchHistoryEntry) => {
    setDownloadingHistoryId(entry.id);
    setHistoryError(null);
    setErrorBanner(null);
    try {
      const blob = await getBatchArchiveBlob(entry.id);
      if (!blob) {
        setHistoryError('Saved ZIP file could not be found in local storage.');
        return;
      }
      await saveBlobFile(blob, entry.zipFilename);
    } catch (err: unknown) {
      console.error('Failed to download ZIP from batch history', err);
      setHistoryError(
        err instanceof Error ? err.message : 'Failed to download archived ZIP file.'
      );
    } finally {
      setDownloadingHistoryId(null);
    }
  };

  const handleDeleteHistoryEntry = async (id: string) => {
    setHistoryError(null);
    try {
      await deleteBatchHistory(id);
      setHistoryEntries((prev) => prev.filter((item) => item.id !== id));
      lastSavedSignatureRef.current = '';
    } catch (err: unknown) {
      setHistoryError(err instanceof Error ? err.message : 'Failed to delete batch entry.');
    }
  };

  const handleUpdateHistoryNotes = async (id: string, notes: string) => {
    setHistoryError(null);
    try {
      await updateBatchHistoryNotes(id, notes);
      const trimmed = notes.trim() || undefined;
      setHistoryEntries((prev) =>
        prev.map((item) => (item.id === id ? { ...item, notes: trimmed } : item))
      );
    } catch (err: unknown) {
      setHistoryError(err instanceof Error ? err.message : 'Failed to update batch notes.');
    }
  };

  const handleSaveCustomPreset = async (name: string) => {
    const entry: CustomPreset = {
      id: `preset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      settings: { ...activeSettings, preset: 'custom' },
      createdAt: Date.now(),
    };
    try {
      await saveCustomPreset(entry);
      setCustomPresets((prev) => [entry, ...prev]);
      setActiveCustomPresetId(entry.id);
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to save custom preset.');
    }
  };

  const handleSelectCustomPreset = (preset: CustomPreset) => {
    setActiveSettings({ ...preset.settings });
    setActiveCustomPresetId(preset.id);
  };

  const handleDeleteCustomPreset = async (id: string) => {
    try {
      await deleteCustomPreset(id);
      setCustomPresets((prev) => prev.filter((item) => item.id !== id));
      if (activeCustomPresetId === id) {
        setActiveCustomPresetId(null);
      }
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to delete custom preset.');
    }
  };

  const handleClearHistory = async () => {
    setHistoryError(null);
    try {
      await clearAllBatchHistory();
      setHistoryEntries([]);
      lastSavedSignatureRef.current = '';
    } catch (err: unknown) {
      setHistoryError(err instanceof Error ? err.message : 'Failed to clear batch history.');
    }
  };

  const handleQualityPresetChange = (q: QualityPreset) => {
    const maxDim = QUALITY_PRESETS[q].maxDim;
    setCpuConfig((prev) => ({
      ...prev,
      qualityPreset: q,
      maxDimension: maxDim,
    }));
  };

  const platform = detectAppPlatform();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-cyan-500/20 selection:text-cyan-300">
      {/* Strict 3-Zone Top Bar */}
      <Header
        cpuConfig={cpuConfig}
        onOpenCpuModal={() => setShowCpuPanel((prev) => !prev)}
        onOpenWindowsTips={() => setIsWindowsTipsOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        historyCount={historyEntries.length}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        onInstallPWA={installPWA}
        photos={photos}
        isProcessing={isProcessing}
        isPaused={isPaused}
        onStartBatch={startBatch}
        onResumeBatch={resumeBatch}
      />

      {/* Main Viewport Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {errorBanner && (
          <div className="bg-rose-950/60 border border-rose-800/80 text-rose-200 px-4 py-2.5 rounded-xl text-xs flex items-center justify-between gap-3">
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-rose-300 hover:text-white font-medium cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {autoUpdate.isBannerVisible && autoUpdate.remoteInfo && (
          <div className="bg-slate-900 border border-cyan-500/40 text-slate-100 px-4 py-2.5 rounded-xl text-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <RefreshCw
                className={`w-4 h-4 text-cyan-400 shrink-0 ${
                  autoUpdate.updateStatus === 'applying' ? 'animate-spin' : ''
                }`}
              />
              <span className="text-slate-200">
                {autoUpdate.updateStatus === 'applying' ? (
                  'Applying latest Enhance Now update...'
                ) : autoUpdate.autoReloadSeconds !== null ? (
                  <>
                    New update (<span className="font-mono text-cyan-300">v{autoUpdate.remoteInfo.version}</span>) ready — restarting in{' '}
                    <span className="font-mono tabular-nums text-cyan-300">{autoUpdate.autoReloadSeconds}s</span>
                  </>
                ) : autoUpdate.isWebRuntime ? (
                  <>
                    New version (<span className="font-mono text-cyan-300">v{autoUpdate.remoteInfo.version}</span>) is ready. Apply when convenient without interrupting your current batch.
                  </>
                ) : (
                  <>
                    A newer Enhance Now build (<span className="font-mono text-cyan-300">v{autoUpdate.remoteInfo.version} · {autoUpdate.remoteInfo.buildId}</span>) is live online.
                  </>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {autoUpdate.isWebRuntime ? (
                <button
                  type="button"
                  onClick={() => void autoUpdate.applyWebUpdate()}
                  disabled={autoUpdate.updateStatus === 'applying'}
                  className="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Update Now
                </button>
              ) : (
                <>
                  {platform === 'android' && autoUpdate.remoteInfo.androidDownloadUrl && (
                    <a
                      href={autoUpdate.remoteInfo.androidDownloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <span>Download APK</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {platform === 'windows' && autoUpdate.remoteInfo.windowsDownloadUrl && (
                    <a
                      href={autoUpdate.remoteInfo.windowsDownloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <span>Download EXE</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <a
                    href={autoUpdate.remoteInfo.webUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <span>Open Latest Web App</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </>
              )}

              {autoUpdate.updateStatus !== 'applying' && (
                <button
                  type="button"
                  onClick={autoUpdate.dismissBanner}
                  className="px-2.5 py-1.5 text-slate-400 hover:text-slate-200 border border-slate-800 hover:border-slate-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Later
                </button>
              )}
            </div>
          </div>
        )}

        {/* Toggleable / Expandable CPU Engine Control Panel */}
        {showCpuPanel && (
          <CpuControlPanel
            config={cpuConfig}
            onChange={setCpuConfig}
            onOpenWindowsTips={() => setIsWindowsTipsOpen(true)}
          />
        )}

        {/* If Queue is Empty, show full dropzone */}
        {photos.length === 0 ? (
          <EmptyDropzone
            onFilesSelected={handleFilesSelected}
            onLoadDemo={handleLoadDemo}
            onOpenWindowsTips={() => setIsWindowsTipsOpen(true)}
            historyCount={historyEntries.length}
            onOpenHistory={() => setIsHistoryOpen(true)}
          />
        ) : (
          <>
            {/* Enhancement Settings & Presets */}
            <EnhancementSettingsPanel
              settings={activeSettings}
              onChange={(next) => {
                setActiveCustomPresetId(null);
                setActiveSettings(next);
              }}
              onApplyToAll={handleApplyToAll}
              totalCount={photos.length}
              isProcessing={isProcessing}
              customPresets={customPresets}
              activeCustomPresetId={activeCustomPresetId}
              onSelectCustomPreset={handleSelectCustomPreset}
              onSaveCustomPreset={handleSaveCustomPreset}
              onDeleteCustomPreset={handleDeleteCustomPreset}
            />

            {/* Batch Controls (Progress, Play/Pause, ZIP export, Simple 720p/1080p/4K Quality) */}
            <BatchControls
              photos={photos}
              isProcessing={isProcessing}
              isPaused={isPaused}
              batchStats={batchStats}
              exportConfig={exportConfig}
              activePreset={activeSettings.preset}
              customPresetName={
                customPresets.find((cp) => cp.id === activeCustomPresetId)?.name
              }
              qualityPreset={cpuConfig.qualityPreset}
              onQualityPresetChange={handleQualityPresetChange}
              onExportConfigChange={setExportConfig}
              onStart={startBatch}
              onPause={pauseBatch}
              onResume={resumeBatch}
              onCancel={cancelBatch}
              onClearCompleted={clearCompleted}
              onClearAll={clearAll}
              onReapplyCompleted={handleApplyToAll}
              onExportZip={exportAllAsZip}
              isZipping={isZipping}
              zipProgress={zipProgress}
              onFilesSelected={handleFilesSelected}
              onLoadDemo={handleLoadDemo}
            />

            {/* Photo Cards Grid with Global Before / After Compare Toggle */}
            <PhotoQueueGrid
              photos={photos}
              showOriginalGlobal={showOriginalGlobal}
              onToggleShowOriginal={setShowOriginalGlobal}
              onInspect={(p) => setInspectedPhotoId(p.id)}
              onRemove={removeSinglePhoto}
              onRequeue={requeueSinglePhoto}
              onDownloadSingle={downloadSinglePhoto}
            />
          </>
        )}
      </main>

      {/* Interactive Before/After Split Comparison Modal */}
      {inspectedPhoto && (
        <BeforeAfterModal
          photo={inspectedPhoto}
          onClose={() => setInspectedPhotoId(null)}
          onDownload={downloadSinglePhoto}
          onUpdatePhoto={(updated) => {
            const exists = photosRef.current.some((p) => p.id === updated.id);
            if (!exists) {
              if (updated.enhancedUrl?.startsWith('blob:')) {
                URL.revokeObjectURL(updated.enhancedUrl);
              }
              return;
            }
            setPhotos((prev) => {
              const next = prev.map((p) => (p.id === updated.id ? updated : p));
              photosRef.current = next;
              return next;
            });
          }}
          activeBatchSettings={activeSettings}
          maxDimension={cpuConfig.maxDimension}
          outputFormat={exportConfig.format}
          outputQuality={exportConfig.quality}
          aspectRatio={exportConfig.aspectRatio}
          watermark={exportConfig.watermark}
          stripMetadata={exportConfig.stripMetadata}
        />
      )}

      {/* Windows Low-CPU Optimization & Auto-Update Guide Modal */}
      <WindowsOptimizationModal
        isOpen={isWindowsTipsOpen}
        onClose={() => setIsWindowsTipsOpen(false)}
        currentVersion={autoUpdate.currentVersion}
        currentBuildId={autoUpdate.currentBuildId}
        isWebRuntime={autoUpdate.isWebRuntime}
        autoUpdateEnabled={autoUpdate.autoUpdateEnabled}
        onToggleAutoUpdate={autoUpdate.setAutoUpdateEnabled}
        updateStatus={autoUpdate.updateStatus}
        remoteInfo={autoUpdate.remoteInfo}
        lastCheckedAt={autoUpdate.lastCheckedAt}
        onCheckForUpdates={() => void autoUpdate.checkForUpdates(true)}
        onApplyWebUpdate={() => void autoUpdate.applyWebUpdate()}
      />

      {/* IndexedDB Batch History Sidebar */}
      <BatchHistorySidebar
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        entries={historyEntries}
        isLoading={isHistoryLoading}
        errorMessage={historyError}
        downloadingId={downloadingHistoryId}
        onDownloadEntry={handleDownloadHistoryEntry}
        onDeleteEntry={handleDeleteHistoryEntry}
        onUpdateNotes={handleUpdateHistoryNotes}
        onClearAll={handleClearHistory}
      />
    </div>
  );
}
