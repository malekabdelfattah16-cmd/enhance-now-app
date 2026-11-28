import React, { useEffect } from 'react';
import {
  X,
  ShieldCheck,
  Cpu,
  BatteryCharging,
  Zap,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { detectAppPlatform, getPlatformLabel, isMobilePlatform } from '../utils/platform';
import { UpdateStatus, VersionManifest } from '../hooks/useAutoUpdate';

interface WindowsOptimizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentVersion: string;
  currentBuildId: string;
  isWebRuntime: boolean;
  autoUpdateEnabled: boolean;
  onToggleAutoUpdate: (enabled: boolean) => void;
  updateStatus: UpdateStatus;
  remoteInfo: VersionManifest | null;
  lastCheckedAt: number | null;
  onCheckForUpdates: () => void;
  onApplyWebUpdate: () => void;
}

export const WindowsOptimizationModal: React.FC<WindowsOptimizationModalProps> = ({
  isOpen,
  onClose,
  currentVersion,
  currentBuildId,
  isWebRuntime,
  autoUpdateEnabled,
  onToggleAutoUpdate,
  updateStatus,
  remoteInfo,
  lastCheckedAt,
  onCheckForUpdates,
  onApplyWebUpdate,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const platform = detectAppPlatform();
  const platformLabel = getPlatformLabel(platform);
  const mobile = isMobilePlatform(platform);

  const getStatusLabel = () => {
    switch (updateStatus) {
      case 'checking':
        return 'Checking for updates...';
      case 'applying':
        return 'Applying update & reloading...';
      case 'available':
        return remoteInfo
          ? `New build ready (v${remoteInfo.version} · ${remoteInfo.buildId})`
          : 'New update ready';
      case 'up_to_date':
        return 'You are on the latest version';
      case 'offline':
        return 'Offline — will check automatically when online';
      case 'error':
        return 'Could not reach update server right now';
      default:
        return lastCheckedAt
          ? `Last checked at ${new Date(lastCheckedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}`
          : 'Automatic check enabled on launch';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                {platformLabel} Performance &amp; Auto-Update
              </h3>
              <p className="text-xs text-slate-400">
                {mobile
                  ? `How Enhance Now processes photos on ${platformLabel}`
                  : 'How Enhance Now processes photos and checks for updates'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-300">
          {/* Section 1: Built-in Engine Architecture */}
          <div>
            <h4 className="text-sm font-semibold text-slate-100 mb-3 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>1. How Enhance Now Manages CPU Use</span>
            </h4>
            <div className="space-y-2.5 bg-slate-950/60 p-4 rounded-xl border border-slate-800">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-100">Look-Up Table (LUT) Processing:</strong> Tone curves are computed once for 256 values, then applied through table lookups instead of recalculating the curve for every pixel.
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-100">Pause Between Photos:</strong> Eco Mode waits between image jobs to reduce continuous workload. Pixel adjustments run on the browser's main thread, so very large originals may temporarily make the interface less responsive.
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-100">Temporary Image Cleanup:</strong> Temporary image URLs are released when their photos are removed or replaced. The browser manages when memory is reclaimed.
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: System Tweaks */}
          <div>
            <h4 className="text-sm font-semibold text-slate-100 mb-3 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>2. Recommended {platformLabel} Tips</span>
            </h4>
            {mobile ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                  <span className="font-semibold text-slate-200 block mb-1">
                    Choose 1080p or 720p for Large Batches
                  </span>
                  <p className="text-slate-400 leading-relaxed">
                    Choosing 1080p or 720p uses less working memory than Original Dimensions, especially for large batches.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                  <span className="font-semibold text-slate-200 block mb-1">
                    Keep App Open During ZIP Export
                  </span>
                  <p className="text-slate-400 leading-relaxed">
                    {platformLabel} may pause background tasks if you switch apps mid-batch. Keep Enhance Now open until your ZIP save sheet appears.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                  <span className="font-semibold text-slate-200 block mb-1">
                    Enable Hardware Acceleration
                  </span>
                  <p className="text-slate-400 leading-relaxed">
                    In Chrome / Edge, go to <code>Settings &gt; System</code> and make sure <em>&quot;Use graphics acceleration when available&quot;</em> is enabled. Browser canvas drawing may benefit; pixel adjustments still use the CPU.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                  <span className="font-semibold text-slate-200 block mb-1">
                    {platform === 'windows' ? 'Windows 11 Efficiency Mode' : 'OS Power Efficiency'}
                  </span>
                  <p className="text-slate-400 leading-relaxed">
                    {platform === 'windows'
                      ? <>If you open Windows Task Manager (<code>Ctrl + Shift + Esc</code>), you can right-click the process and toggle <em>Efficiency Mode</em> to limit background power consumption.</>
                      : 'Keep Eco Mode selected when running on battery to minimize fan noise and maximize runtime.'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Battery Advice */}
          <div>
            <h4 className="text-sm font-semibold text-slate-100 mb-3 flex items-center gap-2">
              <BatteryCharging className="w-4 h-4 text-emerald-400" />
              <span>3. Battery &amp; Thermal Advice</span>
            </h4>
            <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2">
              <p className="text-slate-300">
                • If running on battery power, use <strong>Eco Mode</strong> (1 photo job) to reduce simultaneous workload.
              </p>
              <p className="text-slate-300">
                • Use <strong>Turbo Mode</strong> for larger batches when responsiveness is less important.
              </p>
            </div>
          </div>

          {/* Section 4: Automatic Self-Updates */}
          <div>
            <h4 className="text-sm font-semibold text-slate-100 mb-3 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-cyan-400" />
              <span>4. Automatic Updates</span>
            </h4>
            <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-slate-100 font-medium">
                    Version <span className="font-mono tabular-nums text-cyan-400">v{currentVersion}</span>
                    <span className="text-slate-600 mx-1.5">·</span>
                    <span className="font-mono tabular-nums text-slate-400">Build {currentBuildId}</span>
                  </div>
                  <p className="text-slate-400 mt-0.5">{getStatusLabel()}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onCheckForUpdates}
                    disabled={updateStatus === 'checking' || updateStatus === 'applying'}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 rounded-lg border border-slate-700 font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-cyan-400 ${
                        updateStatus === 'checking' ? 'animate-spin' : ''
                      }`}
                    />
                    <span>Check Now</span>
                  </button>

                  {updateStatus === 'available' && remoteInfo && (
                    isWebRuntime ? (
                      <button
                        type="button"
                        onClick={onApplyWebUpdate}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Update &amp; Reload
                      </button>
                    ) : (
                      <>
                        {platform === 'android' && remoteInfo.androidDownloadUrl && (
                          <a
                            href={remoteInfo.androidDownloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                          >
                            <span>Download APK</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {platform === 'windows' && remoteInfo.windowsDownloadUrl && (
                          <a
                            href={remoteInfo.windowsDownloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                          >
                            <span>Download EXE</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <a
                          href={remoteInfo.webUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                        >
                          <span>Open Latest Web App</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </>
                    )
                  )}
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800/80 cursor-pointer">
                <div>
                  <span className="font-medium text-slate-200 block">
                    Background Auto-Update
                  </span>
                  <span className="text-slate-400">
                    {isWebRuntime
                      ? 'Automatically checks every 15m and applies updates cleanly when your queue is empty.'
                      : 'Automatically checks online for newer releases while preserving offline work.'}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={autoUpdateEnabled}
                  onChange={(e) => onToggleAutoUpdate(e.target.checked)}
                  className="w-4 h-4 accent-cyan-500 rounded cursor-pointer shrink-0"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-950/60 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
