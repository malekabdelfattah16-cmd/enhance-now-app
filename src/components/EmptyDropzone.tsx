import React, { useRef, useState } from 'react';
import {
  FolderUp,
  ImagePlus,
  Sparkles,
  Cpu,
  Layers,
  Archive,
} from 'lucide-react';
import { detectAppPlatform, getPlatformLabel, isMobilePlatform } from '../utils/platform';

interface EmptyDropzoneProps {
  onFilesSelected: (files: FileList | File[]) => void;
  onLoadDemo: () => void;
  onOpenWindowsTips: () => void;
  historyCount: number;
  onOpenHistory: () => void;
}

export const EmptyDropzone: React.FC<EmptyDropzoneProps> = ({
  onFilesSelected,
  onLoadDemo,
  onOpenWindowsTips,
  historyCount,
  onOpenHistory,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const platform = detectAppPlatform();
  const platformLabel = getPlatformLabel(platform);
  const mobile = isMobilePlatform(platform);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOver(false);
    }
  };

  const readEntryFiles = async (entry: FileSystemEntry): Promise<File[]> => {
    if (entry.isFile) {
      return new Promise((resolve) => {
        (entry as FileSystemFileEntry).file(
          (file) => resolve([file]),
          () => resolve([])
        );
      });
    }
    if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      const allEntries: FileSystemEntry[] = [];
      let batch: FileSystemEntry[] = [];
      do {
        batch = await new Promise<FileSystemEntry[]>((resolve) => {
          reader.readEntries(
            (entries) => resolve(entries),
            () => resolve([])
          );
        });
        allEntries.push(...batch);
      } while (batch.length > 0);

      const nested = await Promise.all(allEntries.map((child) => readEntryFiles(child)));
      return nested.flat();
    }
    return [];
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const items = e.dataTransfer.items;
    if (items && items.length > 0 && typeof items[0].webkitGetAsEntry === 'function') {
      const entries: FileSystemEntry[] = [];
      for (let i = 0; i < items.length; i++) {
        const entry = items[i].webkitGetAsEntry();
        if (entry) entries.push(entry);
      }
      if (entries.some((entry) => entry.isDirectory)) {
        const collected = (await Promise.all(entries.map((entry) => readEntryFiles(entry)))).flat();
        if (collected.length > 0) {
          onFilesSelected(collected);
        }
        return;
      }
    }

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(e.target.files);
      e.target.value = '';
    }
  };

  return (
    <div className="w-full">
      {/* Hidden File / Folder Inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={folderInputRef}
        type="file"
        webkitdirectory="true"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Main Drag & Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-2xl p-10 md:p-14 text-center transition-all duration-200 ${
          isDragOver
            ? 'border-cyan-400 bg-cyan-950/20 scale-[0.99]'
            : 'border-slate-800 bg-slate-900/40 hover:border-slate-700/80 hover:bg-slate-900/60'
        }`}
      >
        <div className="max-w-xl mx-auto flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-6 shadow-sm shadow-cyan-950">
            <FolderUp className="w-8 h-8" />
          </div>

          <h2 className="text-xl md:text-2xl font-bold text-slate-100 tracking-tight mb-2">
            Enhance Hundreds of Photos in One Go
          </h2>
          <p className="text-sm text-slate-400 mb-8 leading-relaxed max-w-md">
            {mobile
              ? 'Select multiple photos from your gallery or files. Processing stays on your device; choose a lower resolution and fewer photo jobs to reduce workload.'
              : 'Drag and drop an entire folder or multiple images here. Processing stays on your device; choose a lower resolution and fewer photo jobs to reduce workload.'}
          </p>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full mb-6">
            {/* Select Folder (Desktop only — mobile OS pickers don't support webkitdirectory) */}
            {!mobile && (
              <button
                type="button"
                onClick={() => folderInputRef.current?.click()}
                className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-xl flex items-center gap-2 transition-all shadow-md shadow-cyan-500/20 active:scale-[0.98] cursor-pointer"
              >
                <FolderUp className="w-4 h-4" />
                <span>Upload Entire Folder</span>
              </button>
            )}

            {/* Select Photos */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`px-5 py-2.5 text-xs font-semibold rounded-xl flex items-center gap-2 transition-all cursor-pointer ${
                mobile
                  ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-md shadow-cyan-500/20 active:scale-[0.98]'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700/80'
              }`}
            >
              <ImagePlus className={`w-4 h-4 ${mobile ? 'text-slate-950' : 'text-cyan-400'}`} />
              <span>Select Multiple Photos</span>
            </button>

            {/* Instant Demo */}
            <button
              type="button"
              onClick={onLoadDemo}
              className="px-4 py-2.5 bg-cyan-950/40 hover:bg-cyan-900/50 border border-cyan-800/60 text-cyan-300 text-xs font-semibold rounded-xl flex items-center gap-2 transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Load Demo Batch (5 Photos)</span>
            </button>
          </div>

          {/* Low-CPU Assurance Note */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 font-mono">
            <span>Supports JPG, PNG, WEBP, AVIF</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenWindowsTips}
              className="text-cyan-400 hover:underline cursor-pointer"
            >
              Why {platformLabel} CPU stays low
            </button>
            {historyCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenHistory}
                  className="text-emerald-400 hover:underline cursor-pointer"
                >
                  Open Batch History ({historyCount})
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Feature Pillar Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-3">
            <Cpu className="w-4 h-4" />
          </div>
          <h4 className="text-sm font-semibold text-slate-100 mb-1">
            Engineered for Low {platformLabel} CPU
          </h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Tone curves use pre-computed lookup tables. Configurable photo job count and pauses help balance processing speed with responsiveness.
          </p>
        </div>

        <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5">
          <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-3">
            <Layers className="w-4 h-4" />
          </div>
          <h4 className="text-sm font-semibold text-slate-100 mb-1">
            True Batch Processing
          </h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            No more uploading one photo at a time. Ingest an entire SD card or photo shoot folder with one drag & drop, apply professional formulas, and walk away.
          </p>
        </div>

        <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5">
          <div className="w-9 h-9 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 mb-3">
            <Archive className="w-4 h-4" />
          </div>
          <h4 className="text-sm font-semibold text-slate-100 mb-1">
            Single-Click ZIP Export
          </h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            Download all enhanced photos bundled inside a single clean ZIP archive with custom filename rules and format conversion (JPEG, WebP, PNG).
          </p>
        </div>
      </div>
    </div>
  );
};
