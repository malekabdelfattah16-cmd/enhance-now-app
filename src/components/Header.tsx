import React from 'react';
import { Cpu, ShieldCheck, Zap, Sparkles, Download, History } from 'lucide-react';
import { CpuConfig, PhotoItem } from '../types';
import { detectAppPlatform, getPlatformLabel } from '../utils/platform';

interface HeaderProps {
  cpuConfig: CpuConfig;
  onOpenCpuModal: () => void;
  onOpenWindowsTips: () => void;
  onOpenHistory: () => void;
  historyCount: number;
  isInstallable: boolean;
  isInstalled: boolean;
  onInstallPWA: () => void;
  photos: PhotoItem[];
  isProcessing: boolean;
  isPaused: boolean;
  onStartBatch: () => void;
  onResumeBatch: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  cpuConfig,
  onOpenCpuModal,
  onOpenWindowsTips,
  onOpenHistory,
  historyCount,
  isInstallable,
  isInstalled,
  onInstallPWA,
  photos,
  isProcessing,
  isPaused,
  onStartBatch,
  onResumeBatch,
}) => {
  const queuedCount = photos.filter((p) => p.status === 'queued').length;
  const platformLabel = getPlatformLabel(detectAppPlatform());

  return (
    <header className="flex items-center justify-between gap-3 lg:gap-6 px-4 sm:px-6 py-3.5 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md sticky top-0 z-40">
      {/* Zone 1: Brand Wordmark (Single text element) */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
          <Sparkles className="w-4 h-4" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm sm:text-base font-bold tracking-tight text-slate-100 whitespace-nowrap">
            Enhance Now
          </span>
          <span className="text-[11px] text-slate-400 font-normal leading-none whitespace-nowrap">
            Eco Batch Photo Studio
          </span>
        </div>
      </div>

      {/* Zone 2: Concise single-line navigation links / modes */}
      <nav className="hidden md:flex items-center gap-3 lg:gap-5 text-xs font-medium text-slate-400 min-w-0">
        <button
          type="button"
          onClick={onOpenCpuModal}
          className="hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer py-1"
        >
          <Cpu className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden lg:inline">CPU Engine:</span>
          <span className="text-slate-200 capitalize font-mono font-medium">
            {cpuConfig.mode} ({cpuConfig.concurrency} job{cpuConfig.concurrency === 1 ? '' : 's'} · {cpuConfig.throttleYieldMs}ms)
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenWindowsTips}
          className="hover:text-slate-200 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer py-1"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>
            {platformLabel} <span className="hidden lg:inline">Optimization</span>
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenHistory}
          className="hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer py-1"
        >
          <History className="w-3.5 h-3.5 text-cyan-400" />
          <span>
            <span className="hidden lg:inline">Batch </span>History
            {historyCount > 0 ? (
              <span className="ml-1 font-mono tabular-nums text-slate-200">({historyCount})</span>
            ) : null}
          </span>
        </button>

        <div className="hidden xl:flex items-center gap-2 text-slate-500 font-mono text-[11px] whitespace-nowrap shrink-0">
          <span>Quality: <span className="text-cyan-400 font-semibold uppercase">{cpuConfig.qualityPreset}</span></span>
          <span aria-hidden="true">·</span>
          <span>Fast LUT O(1)</span>
        </div>
      </nav>

      {/* Zone 3: Primary Action (+ compact mobile History + Install button if installable) */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={onOpenHistory}
          aria-label="Open Batch History"
          className="md:hidden px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-200 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <History className="w-3.5 h-3.5 text-cyan-400" />
          {historyCount > 0 && (
            <span className="font-mono tabular-nums text-slate-200">{historyCount}</span>
          )}
        </button>

        {isInstallable && !isInstalled && (
          <button
            type="button"
            onClick={onInstallPWA}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Install App</span>
          </button>
        )}

        <button
          type="button"
          onClick={isProcessing && isPaused ? onResumeBatch : onStartBatch}
          disabled={(queuedCount === 0 && !isPaused) || (isProcessing && !isPaused)}
          className={`px-3 sm:px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 ${
            isProcessing && isPaused
              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-sm cursor-pointer'
              : queuedCount === 0 || isProcessing
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50'
              : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-sm shadow-cyan-500/20 active:scale-[0.98] cursor-pointer'
          }`}
        >
          <Zap className="w-3.5 h-3.5 fill-current" />
          <span>
            {isProcessing && isPaused
              ? 'Resume Batch'
              : isProcessing
              ? 'Processing...'
              : `Enhance Batch (${queuedCount})`}
          </span>
        </button>
      </div>
    </header>
  );
};
