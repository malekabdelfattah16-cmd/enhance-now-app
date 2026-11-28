import React from 'react';
import { Cpu, Leaf, Gauge, Zap, Check, AlertCircle, HelpCircle, ShieldCheck } from 'lucide-react';
import { CpuConfig, CpuMode } from '../types';
import { detectAppPlatform, getPlatformLabel, isMobilePlatform } from '../utils/platform';

interface CpuControlPanelProps {
  config: CpuConfig;
  onChange: (newConfig: CpuConfig) => void;
  onOpenWindowsTips: () => void;
}

export const CpuControlPanel: React.FC<CpuControlPanelProps> = ({
  config,
  onChange,
  onOpenWindowsTips,
}) => {
  const platform = detectAppPlatform();
  const platformLabel = getPlatformLabel(platform);
  const mobile = isMobilePlatform(platform);
  const handleModeSelect = (mode: CpuMode) => {
    if (mode === 'eco') {
      onChange({
        ...config,
        mode: 'eco',
        concurrency: 1,
        throttleYieldMs: 80,
      });
    } else if (mode === 'balanced') {
      onChange({
        ...config,
        mode: 'balanced',
        concurrency: 2,
        throttleYieldMs: 25,
      });
    } else {
      onChange({
        ...config,
        mode: 'turbo',
        concurrency: 4,
        throttleYieldMs: 0,
      });
    }
  };

  const cpuImpactLevel =
    config.concurrency === 1 && config.throttleYieldMs >= 60
      ? { label: 'Lowest workload', color: 'text-emerald-400', desc: 'One image job at a time with a pause between photos.' }
      : config.concurrency <= 2
      ? { label: 'Moderate workload', color: 'text-cyan-400', desc: 'A balanced number of image jobs with a short pause.' }
      : { label: 'Highest workload', color: 'text-amber-400', desc: mobile ? 'More image jobs at once; the device may warm up.' : 'More image jobs at once; the device may become less responsive.' };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 text-slate-200">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              {platformLabel} CPU &amp; Memory Engine
            </h3>
            <p className="text-xs text-slate-400">
              Balance photo job count and pauses for speed and responsiveness
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenWindowsTips}
          className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>{platformLabel} Tips</span>
        </button>
      </div>

      {/* Preset Profiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
        {/* Eco Mode */}
        <button
          type="button"
          onClick={() => handleModeSelect('eco')}
          className={`p-3.5 rounded-lg border text-left transition-all cursor-pointer ${
            config.mode === 'eco'
              ? 'bg-emerald-950/40 border-emerald-500/50 shadow-sm shadow-emerald-950'
              : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-xs text-slate-200">
              <Leaf className="w-3.5 h-3.5 text-emerald-400" />
              <span>Eco Mode</span>
            </div>
            {config.mode === 'eco' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            1 photo job · 80ms pause between photos. Best for lighter system load.
          </p>
        </button>

        {/* Balanced Mode */}
        <button
          type="button"
          onClick={() => handleModeSelect('balanced')}
          className={`p-3.5 rounded-lg border text-left transition-all cursor-pointer ${
            config.mode === 'balanced'
              ? 'bg-cyan-950/40 border-cyan-500/50 shadow-sm shadow-cyan-950'
              : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-xs text-slate-200">
              <Gauge className="w-3.5 h-3.5 text-cyan-400" />
              <span>Balanced</span>
            </div>
            {config.mode === 'balanced' && <Check className="w-3.5 h-3.5 text-cyan-400" />}
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            2 photo jobs · 25ms pause between photos. A balance of speed and responsiveness.
          </p>
        </button>

        {/* Turbo Mode */}
        <button
          type="button"
          onClick={() => handleModeSelect('turbo')}
          className={`p-3.5 rounded-lg border text-left transition-all cursor-pointer ${
            config.mode === 'turbo'
              ? 'bg-amber-950/40 border-amber-500/50 shadow-sm shadow-amber-950'
              : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-xs text-slate-200">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Turbo</span>
            </div>
            {config.mode === 'turbo' && <Check className="w-3.5 h-3.5 text-amber-400" />}
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            4 photo jobs · No pause between photos. Highest workload; may reduce responsiveness.
          </p>
        </button>
      </div>

      {/* Advanced Settings & Sliders */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-5 pt-4 border-t border-slate-800/60 text-xs">
        {/* Concurrency */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-slate-300 font-medium">Concurrent Photo Jobs</span>
            <span className="font-mono text-cyan-400 font-semibold">{config.concurrency} job{config.concurrency > 1 ? 's' : ''}</span>
          </div>
          <input
            type="range"
            min={1}
            max={3}
            step={1}
            value={config.concurrency === 4 ? 3 : config.concurrency}
            aria-label="Concurrent photo job count"
            onChange={(e) => {
              const sliderValue = Number(e.target.value);
              const concurrency = sliderValue === 3 ? 4 : sliderValue;
              onChange({
                ...config,
                concurrency,
                mode: concurrency === 1 ? 'eco' : concurrency === 2 ? 'balanced' : 'turbo',
              });
            }}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
          <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
            <span>1 (Eco)</span>
            <span>2 (Balanced)</span>
            <span>4 (Turbo)</span>
          </div>
        </div>

        {/* Throttle / Cooling Yield */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-slate-300 font-medium">Cooling Yield Delay</span>
            <span className="font-mono text-cyan-400 font-semibold">{config.throttleYieldMs}ms</span>
          </div>
          <input
            type="range"
            min={0}
            max={150}
            step={10}
            value={config.throttleYieldMs}
            aria-label="Cooling yield delay in milliseconds"
            onChange={(e) =>
              onChange({
                ...config,
                throttleYieldMs: Number(e.target.value),
              })
            }
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
          <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
            <span>0ms (Continuous)</span>
            <span>50ms</span>
            <span>150ms (Cool)</span>
          </div>
        </div>

        {/* Resolution Cap */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-slate-300 font-medium">Max Resolution</span>
            <span className="font-mono text-cyan-400 font-semibold">
              {config.maxDimension === 0 ? 'Original Dimensions' : config.maxDimension === 3840 ? '4K Max' : config.maxDimension === 1920 ? '1080p' : '720p'}
            </span>
          </div>
          <select
            value={config.maxDimension}
            aria-label="Maximum output resolution"
            onChange={(e) => {
              const val = Number(e.target.value);
              const qPreset = val === 1280 ? '720p' : val === 1920 ? '1080p' : val === 3840 ? '4k' : 'original';
              onChange({
                ...config,
                maxDimension: val,
                qualityPreset: qPreset,
              });
            }}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer"
          >
            <option value={1280}>720p HD (1280px · Fastest · Lowest CPU)</option>
            <option value={1920}>1080p Full HD (1920px · Balanced)</option>
            <option value={3840}>4K Ultra HD (3840px · Sharp)</option>
            <option value={0}>Original Resolution (No Resize)</option>
          </select>
          <span className="text-[10px] text-slate-500 block mt-1">
            A smaller maximum dimension reduces processing time and working memory.
          </span>
        </div>
      </div>

      {/* Resource Meter Banner */}
      <div className="mt-4 p-3 bg-slate-950/70 border border-slate-800/80 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" />
          <div>
            <span className="text-slate-400">{platformLabel} Processing Profile: </span>
            <span className={`font-semibold ${cpuImpactLevel.color}`}>{cpuImpactLevel.label}</span>
            <span className="text-slate-400 block sm:inline sm:ml-2">· {cpuImpactLevel.desc}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-slate-400 font-mono text-[11px] shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Object URL cleanup</span>
          <span aria-hidden="true">·</span>
          <span>LUT Acceleration</span>
        </div>
      </div>
    </div>
  );
};
