import { EnhancementPresetId, ExportConfig, QualityPreset } from '../types';

export const DEFAULT_ZIP_TEMPLATE = 'enhance_now_[date]_[preset]';

export interface ZipTemplateOption {
  id: string;
  label: string;
  template: string;
}

export const ZIP_TEMPLATE_PRESETS: ZipTemplateOption[] = [
  { id: 'date_preset', label: 'Date + Preset', template: 'enhance_now_[date]_[preset]' },
  { id: 'date_time', label: 'Date + Time', template: 'enhance_now_[datetime]' },
  { id: 'prefix_count', label: 'Count + Quality', template: 'batch_[count]photos_[quality]_[date]' },
  { id: 'timestamp', label: 'Timestamp', template: 'enhance_now_[timestamp]' },
];

export const ZIP_TEMPLATE_TOKENS: { token: string; description: string }[] = [
  { token: '[date]', description: 'Current date (YYYY-MM-DD)' },
  { token: '[time]', description: 'Current time (HH-MM-SS)' },
  { token: '[preset]', description: 'Active enhancement preset' },
  { token: '[quality]', description: 'Resolution preset (720p, 1080p, 4k)' },
  { token: '[count]', description: 'Number of photos in ZIP' },
];

const WINDOWS_RESERVED_NAMES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getFormatTokenValue(format: ExportConfig['format']): string {
  if (format === 'image/jpeg') return 'jpg';
  if (format === 'image/webp') return 'webp';
  if (format === 'image/png') return 'png';
  return 'original';
}

export function sanitizeZipFilenameStem(rawStem: string, fallbackStem: string): string {
  const withoutZipExt = rawStem.trim().replace(/\.zip$/i, '');
  const sanitized = withoutZipExt
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^[\s._-]+|[\s._-]+$/g, '');

  let stem = sanitized || fallbackStem;
  if (WINDOWS_RESERVED_NAMES.test(stem)) {
    stem = `${stem}_batch`;
  }
  if (stem.length > 120) {
    stem = stem.slice(0, 120).replace(/[\s._-]+$/g, '') || fallbackStem;
  }
  return stem;
}

export interface FormatZipFilenameOptions {
  template: string;
  preset: EnhancementPresetId;
  customPresetName?: string;
  qualityPreset: QualityPreset;
  format: ExportConfig['format'];
  photoCount: number;
  now?: Date;
}

export function formatZipFilename({
  template,
  preset,
  customPresetName,
  qualityPreset,
  format,
  photoCount,
  now = new Date(),
}: FormatZipFilenameOptions): string {
  const year = now.getFullYear();
  const month = pad2(now.getMonth() + 1);
  const day = pad2(now.getDate());
  const hours = pad2(now.getHours());
  const minutes = pad2(now.getMinutes());
  const seconds = pad2(now.getSeconds());

  const dateStr = `${year}-${month}-${day}`;
  const timeStr = `${hours}-${minutes}-${seconds}`;
  const datetimeStr = `${dateStr}_${hours}-${minutes}`;
  const timestampStr = String(now.getTime());
  const cleanedCustomPreset = customPresetName
    ?.trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const presetStr = cleanedCustomPreset || preset.toLowerCase();
  const qualityStr = qualityPreset.toLowerCase();
  const countStr = String(Math.max(0, photoCount));
  const formatStr = getFormatTokenValue(format);

  const sourceTemplate = template.trim() || DEFAULT_ZIP_TEMPLATE;

  const replaced = sourceTemplate
    .replace(/\[date\]/gi, dateStr)
    .replace(/\[time\]/gi, timeStr)
    .replace(/\[datetime\]/gi, datetimeStr)
    .replace(/\[timestamp\]/gi, timestampStr)
    .replace(/\[preset\]/gi, presetStr)
    .replace(/\[quality\]/gi, qualityStr)
    .replace(/\[count\]/gi, countStr)
    .replace(/\[format\]/gi, formatStr);

  const stem = sanitizeZipFilenameStem(replaced, `enhance_now_${dateStr}`);
  return `${stem}.zip`;
}
