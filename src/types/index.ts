export type EnhancementPresetId =
  | 'auto_smart'
  | 'vivid_landscape'
  | 'studio_portrait'
  | 'low_light_rescue'
  | 'clean_product'
  | 'vintage_film'
  | 'custom';

export interface EnhancementSettings {
  preset: EnhancementPresetId;
  autoBalance: boolean;
  exposure: number;       // -100 to +100 (0 default)
  contrast: number;       // -100 to +100 (0 default)
  highlights: number;     // -100 to +100 (0 default)
  shadows: number;        // -100 to +100 (0 default)
  vibrance: number;       // -100 to +100 (0 default)
  saturation: number;     // -100 to +100 (0 default)
  temperature: number;    // -100 to +100 (0 default, warm/cool)
  sharpness: number;      // 0 to 60 (0 default)
  clarity: number;        // -25 to +60 (0 default, midtone contrast)
  denoise: number;        // 0 to 60 (0 default)
}

export interface CustomPreset {
  id: string;
  name: string;
  settings: EnhancementSettings;
  createdAt: number;
}

export type ProcessingStatus = 'queued' | 'processing' | 'completed' | 'failed';

export interface PhotoItem {
  id: string;
  file?: File;
  name: string;
  size: number;
  type: string;
  dimensions?: { width: number; height: number };
  originalUrl: string;
  thumbnailUrl: string;
  enhancedUrl?: string;
  enhancedBlob?: Blob;
  status: ProcessingStatus;
  progress: number;
  processingTimeMs?: number;
  error?: string;
  customSettings?: EnhancementSettings;
}

export type QualityPreset = '720p' | '1080p' | '4k' | 'original';

export const QUALITY_PRESETS: Record<QualityPreset, { label: string; maxDim: number; hint: string }> = {
  '720p': { label: '720p', maxDim: 1280, hint: 'Fastest · Lowest CPU' },
  '1080p': { label: '1080p', maxDim: 1920, hint: 'Full HD · Balanced' },
  '4k': { label: '4K', maxDim: 3840, hint: 'Ultra HD · Sharp' },
  'original': { label: 'Original', maxDim: 0, hint: 'Keep Original Dimensions' },
};

export type CpuMode = 'eco' | 'balanced' | 'turbo';

export interface CpuConfig {
  mode: CpuMode;
  concurrency: number;       // 1 (eco), 2 (balanced), 4 (turbo)
  throttleYieldMs: number;   // 80ms (eco), 25ms (balanced), 0ms (turbo)
  maxDimension: number;      // 0 = Original, 3840 = 4K, 1920 = 1080p, 1280 = 720p
  qualityPreset: QualityPreset; // '720p' | '1080p' | '4k' | 'original'
}

export type OutputFormat = 'original' | 'image/jpeg' | 'image/webp' | 'image/png';

export type AspectRatioOption = 'original' | '1:1' | '4:5' | '16:9' | '9:16';

export type WatermarkPosition =
  | 'bottom-right'
  | 'bottom-left'
  | 'top-right'
  | 'top-left'
  | 'center';

export interface WatermarkConfig {
  enabled: boolean;
  text: string;
  opacity: number; // 0.15 to 0.9
  position: WatermarkPosition;
}

export interface ExportConfig {
  format: OutputFormat;
  quality: number; // 0.6 to 1.0 (default 0.9)
  zipTemplate: string; // e.g. "enhance_now_[date]_[preset]"
  aspectRatio: AspectRatioOption;
  stripMetadata: boolean; // true = strip EXIF/GPS tags (privacy safe)
  watermark: WatermarkConfig;
  batchNotes: string; // optional note saved with batch history
}

export interface BatchStats {
  total: number;
  completed: number;
  processing: number;
  queued: number;
  failed: number;
  totalTimeMs: number;
  averageTimeMs: number;
  estimatedRemainingMs: number;
}

export interface BatchHistoryEntry {
  id: string;
  createdAt: number;
  title: string;
  zipFilename: string;
  zipSize: number;
  photoCount: number;
  presetName: string;
  qualityLabel: string;
  formatLabel: string;
  sampleNames: string[];
  notes?: string;
}
