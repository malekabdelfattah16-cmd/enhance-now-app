import React, { useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Download,
  FolderPlus,
  ImagePlus,
  Trash2,
  Clock,
  Sparkles,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Shield,
  Crop,
  Stamp,
  FileText,
} from 'lucide-react';
import {
  PhotoItem,
  ExportConfig,
  BatchStats,
  QualityPreset,
  QUALITY_PRESETS,
  EnhancementPresetId,
  AspectRatioOption,
  WatermarkPosition,
} from '../types';
import { detectAppPlatform, isMobilePlatform } from '../utils/platform';
import {
  DEFAULT_ZIP_TEMPLATE,
  ZIP_TEMPLATE_PRESETS,
  ZIP_TEMPLATE_TOKENS,
  formatZipFilename,
} from '../utils/zipNaming';

interface BatchControlsProps {
  photos: PhotoItem[];
  isProcessing: boolean;
  isPaused: boolean;
  batchStats: BatchStats;
  exportConfig: ExportConfig;
  activePreset: EnhancementPresetId;
  customPresetName?: string;
  qualityPreset: QualityPreset;
  onQualityPresetChange: (q: QualityPreset) => void;
  onExportConfigChange: (cfg: ExportConfig) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
  onClearCompleted: () => void;
  onClearAll: () => void;
  onReapplyCompleted: () => void;
  onExportZip: () => void;
  isZipping: boolean;
  zipProgress: number;
  onFilesSelected: (files: FileList | File[]) => void;
  onLoadDemo: () => void;
}

export const BatchControls: React.FC<BatchControlsProps> = ({
  photos,
  isProcessing,
  isPaused,
  batchStats,
  exportConfig,
  activePreset,
  customPresetName,
  qualityPreset,
  onQualityPresetChange,
  onExportConfigChange,
  onStart,
  onPause,
  onResume,
  onCancel,
  onClearCompleted,
  onClearAll,
  onReapplyCompleted,
  onExportZip,
  isZipping,
  zipProgress,
  onFilesSelected,
  onLoadDemo,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const zipTemplateInputRef = useRef<HTMLInputElement>(null);
  const [showAdvancedExport, setShowAdvancedExport] = useState(false);
  const mobile = isMobilePlatform(detectAppPlatform());

  const completedCount = photos.filter((p) => p.status === 'completed').length;
  const queuedCount = photos.filter((p) => p.status === 'queued').length;
  const totalCount = photos.length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(e.target.files);
      e.target.value = '';
    }
  };

  const formatTime = (ms: number) => {
    if (ms <= 0 || !isFinite(ms)) return '0s';
    const seconds = Math.floor(ms / 1000);
    const mins = Math.floor(seconds / 60);
    const remSecs = seconds % 60;
    if (mins > 0) return `${mins}m ${remSecs}s`;
    return `${remSecs}s`;
  };

  const previewPhotoCount = completedCount > 0 ? completedCount : totalCount;
  const resolvedZipPreview = formatZipFilename({
    template: exportConfig.zipTemplate,
    preset: activePreset,
    customPresetName,
    qualityPreset,
    format: exportConfig.format,
    photoCount: previewPhotoCount,
  });
  const isCustomZipTemplate = exportConfig.zipTemplate !== DEFAULT_ZIP_TEMPLATE;

  const updateZipTemplate = (nextTemplate: string) => {
    onExportConfigChange({
      ...exportConfig,
      zipTemplate: nextTemplate,
    });
  };

  const handleInsertZipToken = (token: string) => {
    const input = zipTemplateInputRef.current;
    const current = exportConfig.zipTemplate;
    if (input && typeof input.selectionStart === 'number' && typeof input.selectionEnd === 'number') {
      const start = input.selectionStart;
      const end = input.selectionEnd;
      const before = current.slice(0, start);
      const after = current.slice(end);
      const needsLeadingSep = before.length > 0 && !/[_\-. \s]$/.test(before);
      const needsTrailingSep = after.length > 0 && !/^[_\-. \s]/.test(after);
      const inserted = `${needsLeadingSep ? '_' : ''}${token}${needsTrailingSep ? '_' : ''}`;
      const next = `${before}${inserted}${after}`;
      updateZipTemplate(next);
      const nextCursor = start + inserted.length;
      requestAnimationFrame(() => {
        input.focus();
        input.setSelectionRange(nextCursor, nextCursor);
      });
      return;
    }

    const trimmed = current.trimEnd();
    const sep = trimmed.length > 0 && !/[_\-.]$/.test(trimmed) ? '_' : '';
    updateZipTemplate(`${trimmed}${sep}${token}`);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 text-slate-200">
      {/* Hidden File / Folder Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={handleFilesChange}
        className="hidden"
      />
      <input
        ref={folderInputRef}
        type="file"
        webkitdirectory="true"
        multiple
        onChange={handleFilesChange}
        className="hidden"
      />

      {/* Top Row: Add Images & Demo Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
        <div className="flex flex-wrap items-center gap-2">
          {/* Add Folder (Desktop only — mobile pickers don't support folder selection) */}
          {!mobile && (
            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              className="px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700/60"
            >
              <FolderPlus className="w-4 h-4 text-cyan-400" />
              <span>Add Entire Folder</span>
            </button>
          )}

          {/* Add Photos */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700/60"
          >
            <ImagePlus className="w-4 h-4 text-cyan-400" />
            <span>Select Photos</span>
          </button>

          {/* Load Demo Batch */}
          <button
            type="button"
            onClick={onLoadDemo}
            className="px-3 py-2 text-xs font-medium text-cyan-300 bg-cyan-950/40 hover:bg-cyan-900/50 border border-cyan-800/60 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>Load Demo Batch (5 Photos)</span>
          </button>
        </div>

        {/* Clear Actions */}
        <div className="flex items-center gap-2">
          {completedCount > 0 && (
            <button
              type="button"
              onClick={onClearCompleted}
              className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-200 border border-slate-800 hover:border-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              Clear Completed
            </button>
          )}
          {totalCount > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              disabled={isProcessing}
              className="px-2.5 py-1.5 text-xs text-rose-400 hover:text-rose-300 disabled:opacity-50 border border-rose-950/40 hover:border-rose-900/60 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All</span>
            </button>
          )}
        </div>
      </div>

      {/* Middle Row: Progress Bar & Execution State */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs mb-2">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-100">
              Batch Progress: <span className="font-mono text-cyan-400">{percent}%</span>
            </span>
            <span className="text-slate-400">
              <span className="font-mono text-slate-200">{completedCount}</span> of{' '}
              <span className="font-mono text-slate-200">{totalCount}</span> complete
            </span>
            {queuedCount > 0 && (
              <span className="text-slate-500 font-mono text-[11px]">
                ({queuedCount} queued)
              </span>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs font-mono text-slate-400">
            {isProcessing && batchStats.estimatedRemainingMs > 0 && (
              <span className="flex items-center gap-1 text-cyan-400">
                <Clock className="w-3.5 h-3.5" />
                <span>ETA: {formatTime(batchStats.estimatedRemainingMs)}</span>
              </span>
            )}
            {batchStats.averageTimeMs > 0 && (
              <span className="hidden sm:inline">
                Avg: {Math.round(batchStats.averageTimeMs)}ms/img
              </span>
            )}
          </div>
        </div>

        {/* Progress Track */}
        <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400 transition-all duration-300 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      {/* Bottom Controls Row: Play/Pause and Export */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mt-5 pt-4 border-t border-slate-800/60">
        {/* Playback Controls & Simple Quality Selector */}
        <div className="flex flex-wrap items-center gap-3">
          {!isProcessing ? (
            <button
              type="button"
              onClick={onStart}
              disabled={queuedCount === 0}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:bg-slate-800 disabled:text-slate-500 rounded-lg flex items-center gap-2 transition-colors cursor-pointer shadow-sm shadow-cyan-500/20"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Batch ({queuedCount})</span>
            </button>
          ) : isPaused ? (
            <button
              type="button"
              onClick={onResume}
              className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Resume Batch</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onPause}
              className="px-4 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Pause className="w-4 h-4" />
              <span>Pause</span>
            </button>
          )}

          {isProcessing && (
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-2 text-xs text-rose-400 hover:text-rose-300 border border-rose-900/50 hover:bg-rose-950/30 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>
          )}

          {/* Simple Quality Choice (720p / 1080p / 4K / Original) */}
          <div className="flex flex-wrap items-center gap-2 sm:pl-2 sm:border-l border-slate-800">
            <span className="text-xs text-slate-300 font-medium whitespace-nowrap">Quality:</span>
            <div className="flex flex-wrap items-center p-0.5 bg-slate-950 border border-slate-800 rounded-lg text-xs">
              {(['720p', '1080p', '4k', 'original'] as QualityPreset[]).map((q) => {
                const isSelected = qualityPreset === q;
                const info = QUALITY_PRESETS[q];
                return (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onQualityPresetChange(q)}
                    title={info.hint}
                    className={`px-2.5 py-1 rounded-md font-semibold font-mono text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-cyan-500 text-slate-950 shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {info.label}
                  </button>
                );
              })}
            </div>
            <span className="hidden xl:inline text-[11px] text-slate-500 font-mono">
              ({QUALITY_PRESETS[qualityPreset].hint})
            </span>
          </div>
        </div>

        {/* Export & ZIP Settings */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {/* Format selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">Format:</span>
            <select
              value={exportConfig.format}
              aria-label="Export image format"
              onChange={(e) =>
                onExportConfigChange({
                  ...exportConfig,
                  format: e.target.value as ExportConfig['format'],
                })
              }
              className="bg-slate-950 border border-slate-700/80 rounded-lg px-2 py-1 text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="original">Original Format</option>
              <option value="image/jpeg">JPEG (.jpg)</option>
              <option value="image/webp">WebP (.webp)</option>
              <option value="image/png">PNG (.png)</option>
            </select>
          </div>

          {/* Quality slider */}
          {exportConfig.format !== 'image/png' && (
            <div className="flex items-center gap-2">
              <label htmlFor="export-quality-range" className="text-slate-400 whitespace-nowrap">
                Quality:
              </label>
              <input
                id="export-quality-range"
                type="range"
                min={60}
                max={100}
                step={5}
                value={Math.round(exportConfig.quality * 100)}
                onChange={(e) =>
                  onExportConfigChange({
                    ...exportConfig,
                    quality: Number(e.target.value) / 100,
                  })
                }
                aria-label="Export compression quality"
                className="w-20 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <span className="font-mono tabular-nums text-cyan-400 font-medium w-9">
                {Math.round(exportConfig.quality * 100)}%
              </span>
            </div>
          )}

          {/* Download All as ZIP */}
          <button
            type="button"
            onClick={onExportZip}
            disabled={completedCount === 0 || isZipping}
            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 rounded-lg flex items-center gap-2 transition-colors cursor-pointer shadow-sm shadow-emerald-600/20"
          >
            {isZipping ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Packing ZIP ({zipProgress}%)...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Download All as ZIP ({completedCount})</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Custom ZIP Filename Template Row */}
      <div className="mt-4 pt-4 border-t border-slate-800/60 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <label htmlFor="zip-template-input" className="font-medium text-slate-300">
              ZIP File Name Template
            </label>
            {isCustomZipTemplate && (
              <button
                type="button"
                onClick={() => updateZipTemplate(DEFAULT_ZIP_TEMPLATE)}
                className="text-[11px] text-slate-400 hover:text-cyan-300 underline underline-offset-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Reset default
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 min-w-0 max-w-full text-slate-400">
            <span className="shrink-0">Preview:</span>
            <span
              className="font-mono tabular-nums text-emerald-400 truncate"
              title={resolvedZipPreview}
            >
              {resolvedZipPreview}
            </span>
          </div>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <input
              ref={zipTemplateInputRef}
              id="zip-template-input"
              type="text"
              value={exportConfig.zipTemplate}
              onChange={(e) => updateZipTemplate(e.target.value)}
              placeholder={DEFAULT_ZIP_TEMPLATE}
              spellCheck={false}
              autoComplete="off"
              className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-lg px-3 py-1.5 pr-12 text-xs font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none transition-colors"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-slate-500">
              .zip
            </span>
          </div>

          {/* Preset Templates & Dynamic Tokens */}
          <div className="flex flex-wrap items-center gap-1.5">
            {ZIP_TEMPLATE_PRESETS.map((option) => {
              const active = exportConfig.zipTemplate === option.template;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => updateZipTemplate(option.template)}
                  className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}

            <span className="hidden sm:inline text-slate-700 px-0.5" aria-hidden="true">
              |
            </span>

            {ZIP_TEMPLATE_TOKENS.map((item) => (
              <button
                key={item.token}
                type="button"
                onClick={() => handleInsertZipToken(item.token)}
                title={`Insert ${item.description}`}
                className="px-2 py-1.5 text-[11px] font-mono rounded-md bg-slate-800/70 hover:bg-slate-700/80 border border-slate-700/60 text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                +{item.token}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Expandable Crop, Watermark, Privacy & Batch Notes Row */}
      <div className="mt-4 pt-3 border-t border-slate-800/60">
        <button
          type="button"
          onClick={() => setShowAdvancedExport((prev) => !prev)}
          className="w-full flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 hover:text-white transition-colors cursor-pointer py-1"
        >
          <span className="flex items-center gap-2 font-medium">
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
            <span>Crop, Watermark, Metadata Privacy &amp; Batch Notes</span>
          </span>

          <span className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
            <span>
              Crop: {exportConfig.aspectRatio === 'original' ? 'Original' : exportConfig.aspectRatio}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {exportConfig.watermark.enabled && exportConfig.watermark.text.trim()
                ? 'Watermark: On'
                : 'Watermark: Off'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{exportConfig.stripMetadata ? 'EXIF: Stripped' : 'EXIF: Preserved'}</span>
            {showAdvancedExport ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400 ml-1" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-1" />
            )}
          </span>
        </button>

        {showAdvancedExport && (
          <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
            {/* Aspect Ratio Crop + Privacy Metadata */}
            <div className="p-3.5 bg-slate-950/60 border border-slate-800 rounded-lg space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 font-medium text-slate-200">
                  <Crop className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Social Aspect Ratio Crop</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'original', label: 'Original' },
                      { id: '1:1', label: '1:1 Square' },
                      { id: '4:5', label: '4:5 Portrait' },
                      { id: '16:9', label: '16:9 Wide' },
                      { id: '9:16', label: '9:16 Story' },
                    ] as { id: AspectRatioOption; label: string }[]
                  ).map((opt) => {
                    const active = exportConfig.aspectRatio === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onExportConfigChange({ ...exportConfig, aspectRatio: opt.id })
                        }
                        className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 pt-2.5 border-t border-slate-800/80 cursor-pointer">
                <div className="flex items-start gap-2">
                  <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-medium text-slate-200 block">
                      Strip GPS &amp; Camera Metadata
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Removes location &amp; camera EXIF tags on export (uncheck to preserve JPEG EXIF)
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={exportConfig.stripMetadata}
                  onChange={(e) =>
                    onExportConfigChange({
                      ...exportConfig,
                      stripMetadata: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-cyan-500 rounded cursor-pointer shrink-0"
                />
              </label>
            </div>

            {/* Watermark Overlay + Batch History Note */}
            <div className="p-3.5 bg-slate-950/60 border border-slate-800 rounded-lg space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 font-medium text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={exportConfig.watermark.enabled}
                      onChange={(e) =>
                        onExportConfigChange({
                          ...exportConfig,
                          watermark: {
                            ...exportConfig.watermark,
                            enabled: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-cyan-500 rounded cursor-pointer"
                    />
                    <Stamp className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Watermark Overlay</span>
                  </label>

                  {exportConfig.watermark.enabled && (
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      Opacity {Math.round(exportConfig.watermark.opacity * 100)}%
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={exportConfig.watermark.text}
                    aria-label="Watermark text"
                    onChange={(e) =>
                      onExportConfigChange({
                        ...exportConfig,
                        watermark: {
                          ...exportConfig.watermark,
                          text: e.target.value,
                        },
                      })
                    }
                    placeholder="Watermark text (e.g. © Studio Name)"
                    className="flex-1 min-w-[160px] bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none"
                  />

                  <select
                    value={exportConfig.watermark.position}
                    aria-label="Watermark position"
                    onChange={(e) =>
                      onExportConfigChange({
                        ...exportConfig,
                        watermark: {
                          ...exportConfig.watermark,
                          position: e.target.value as WatermarkPosition,
                        },
                      })
                    }
                    className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                    <option value="center">Center</option>
                  </select>
                </div>

                {!exportConfig.watermark.enabled && exportConfig.watermark.text.trim() && (
                  <p className="text-[11px] text-amber-300/90">
                    Check &ldquo;Watermark Overlay&rdquo; above to stamp this text onto photos.
                  </p>
                )}

                {exportConfig.watermark.enabled && (
                  <input
                    type="range"
                    min={15}
                    max={90}
                    aria-label="Watermark opacity"
                    value={Math.round(exportConfig.watermark.opacity * 100)}
                    onChange={(e) =>
                      onExportConfigChange({
                        ...exportConfig,
                        watermark: {
                          ...exportConfig.watermark,
                          opacity: Number(e.target.value) / 100,
                        },
                      })
                    }
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                  />
                )}
              </div>

              <div className="pt-2.5 border-t border-slate-800/80 space-y-1.5">
                <label
                  htmlFor="batch-notes-input"
                  className="flex items-center gap-1.5 font-medium text-slate-200"
                >
                  <FileText className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Batch Note (Saved to Batch History)</span>
                </label>
                <input
                  id="batch-notes-input"
                  type="text"
                  value={exportConfig.batchNotes}
                  onChange={(e) =>
                    onExportConfigChange({
                      ...exportConfig,
                      batchNotes: e.target.value,
                    })
                  }
                  placeholder="Optional note (e.g. Client wedding gallery, Instagram set)..."
                  className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none"
                />
              </div>
            </div>
            <div className="lg:col-span-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>
                Note: Crop, watermark, format, quality, and EXIF privacy settings apply to newly enhanced or re-run photos. Batch Note attaches to saved Batch History entries.
              </span>
              {completedCount > 0 && !isProcessing && (
                <button
                  type="button"
                  onClick={onReapplyCompleted}
                  className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2 font-medium cursor-pointer whitespace-nowrap shrink-0"
                >
                  Re-queue {completedCount} completed photo{completedCount === 1 ? '' : 's'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
