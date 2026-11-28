import React, { useState } from 'react';
import {
  Wand2,
  Sun,
  Contrast,
  Eye,
  Sparkles,
  Droplets,
  RotateCcw,
  BookmarkPlus,
  Trash2,
} from 'lucide-react';
import { EnhancementSettings, EnhancementPresetId, CustomPreset } from '../types';
import { PRESETS, DEFAULT_SETTINGS } from '../utils/imageEnhance';

interface EnhancementSettingsPanelProps {
  settings: EnhancementSettings;
  onChange: (newSettings: EnhancementSettings) => void;
  onApplyToAll: () => void;
  totalCount: number;
  isProcessing: boolean;
  customPresets: CustomPreset[];
  activeCustomPresetId: string | null;
  onSelectCustomPreset: (preset: CustomPreset) => void;
  onSaveCustomPreset: (name: string) => void;
  onDeleteCustomPreset: (id: string) => void;
}

export const EnhancementSettingsPanel: React.FC<EnhancementSettingsPanelProps> = ({
  settings,
  onChange,
  onApplyToAll,
  totalCount,
  isProcessing,
  customPresets,
  activeCustomPresetId,
  onSelectCustomPreset,
  onSaveCustomPreset,
  onDeleteCustomPreset,
}) => {
  const [isSavingPreset, setIsSavingPreset] = useState(false);
  const [presetNameDraft, setPresetNameDraft] = useState('');

  const handlePresetSelect = (presetId: EnhancementPresetId) => {
    if (presetId === 'custom') {
      onChange({
        ...settings,
        preset: 'custom',
      });
    } else {
      onChange({
        ...PRESETS[presetId].settings,
      });
    }
  };

  const updateSetting = <K extends keyof EnhancementSettings>(
    key: K,
    val: EnhancementSettings[K]
  ) => {
    onChange({
      ...settings,
      preset: 'custom',
      [key]: val,
    });
  };

  const handleReset = () => {
    onChange({ ...DEFAULT_SETTINGS });
  };

  const handleConfirmSavePreset = () => {
    const trimmed = presetNameDraft.trim();
    if (!trimmed) return;
    onSaveCustomPreset(trimmed);
    setPresetNameDraft('');
    setIsSavingPreset(false);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 text-slate-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <Wand2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Enhancement Formula &amp; Presets
            </h3>
            <p className="text-xs text-slate-400">
              Applies hardware-accelerated LUT tone curves and spatial sharpening
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsSavingPreset((prev) => !prev)}
            className="px-2.5 py-1.5 text-xs text-cyan-300 hover:text-cyan-200 bg-cyan-950/30 hover:bg-cyan-950/50 border border-cyan-800/50 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Save Preset</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-200 border border-slate-800 hover:border-slate-700 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={onApplyToAll}
            disabled={totalCount === 0 || isProcessing}
            className="px-3 py-1.5 text-xs font-medium text-slate-950 bg-cyan-400 hover:bg-cyan-300 disabled:bg-slate-800 disabled:text-slate-500 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Apply Formula to All ({totalCount})
          </button>
        </div>
      </div>

      {/* Inline Save Custom Preset Form */}
      {isSavingPreset && (
        <div className="mt-4 p-3 bg-slate-950/80 border border-cyan-500/40 rounded-lg flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={presetNameDraft}
            onChange={(e) => setPresetNameDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleConfirmSavePreset();
              if (e.key === 'Escape') setIsSavingPreset(false);
            }}
            placeholder="Name your preset (e.g. Golden Hour Outdoor)..."
            autoFocus
            className="flex-1 min-w-[200px] bg-slate-900 border border-slate-700 focus:border-cyan-500 rounded-lg px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleConfirmSavePreset}
            disabled={!presetNameDraft.trim()}
            className="px-3 py-1.5 text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Save to Device
          </button>
          <button
            type="button"
            onClick={() => {
              setIsSavingPreset(false);
              setPresetNameDraft('');
            }}
            className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-200 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Preset Profiles */}
      <div className="mt-4">
        <span className="text-xs font-medium text-slate-400 mb-2 block">
          Preset Profiles
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {(Object.keys(PRESETS) as EnhancementPresetId[]).map((presetKey) => {
            const isSelected = !activeCustomPresetId && settings.preset === presetKey;
            const p = PRESETS[presetKey];
            return (
              <button
                key={presetKey}
                type="button"
                onClick={() => handlePresetSelect(presetKey)}
                className={`px-3 py-2 text-xs rounded-lg border text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-cyan-950/40 border-cyan-500/60 text-cyan-300 font-semibold'
                    : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="truncate">{p.name}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Saved Custom Presets (IndexedDB) */}
      {customPresets.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-800/60">
          <span className="text-[11px] font-medium text-slate-400 mb-2 block">
            My Saved Presets
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {customPresets.map((cp) => {
              const isSelected = activeCustomPresetId === cp.id;
              return (
                <div
                  key={cp.id}
                  className={`inline-flex items-center rounded-lg border text-xs transition-colors ${
                    isSelected
                      ? 'bg-cyan-950/40 border-cyan-500/60 text-cyan-300 font-semibold'
                      : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectCustomPreset(cp)}
                    className="px-3 py-1.5 text-left cursor-pointer whitespace-nowrap"
                  >
                    {cp.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomPreset(cp.id)}
                    aria-label={`Delete preset ${cp.name}`}
                    title="Delete saved preset"
                    className="pr-2.5 pl-1 py-1.5 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Auto Balance Switch */}
      <div className="mt-4 p-3 bg-slate-950/60 border border-slate-800 rounded-lg flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <div>
            <span className="text-xs font-medium text-slate-200">
              Smart Dynamic Range Auto-Balance
            </span>
            <span className="text-[11px] text-slate-400 block">
              Analyzes histogram percentiles to stretch crushed contrast without clipping
            </span>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={settings.autoBalance}
          aria-label="Toggle Smart Dynamic Range Auto-Balance"
          onClick={() => updateSetting('autoBalance', !settings.autoBalance)}
          className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
            settings.autoBalance ? 'bg-cyan-500' : 'bg-slate-700'
          }`}
        >
          <span
            className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${
              settings.autoBalance ? 'left-6' : 'left-1'
            }`}
          />
        </button>
      </div>

      {/* Sliders Grid (Balanced 3x3) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-5 text-xs">
        {/* Exposure */}
        <div className="p-3 bg-slate-950/40 rounded-lg border border-slate-800/60">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-slate-300 font-medium flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span>Exposure</span>
            </span>
            <span className="font-mono text-slate-400 font-medium">
              {settings.exposure > 0 ? `+${settings.exposure}` : settings.exposure}
            </span>
          </div>
          <input
            type="range"
            min={-50}
            max={50}
            value={settings.exposure}
            aria-label="Exposure adjustment"
            onChange={(e) => updateSetting('exposure', Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Contrast */}
        <div className="p-3 bg-slate-950/40 rounded-lg border border-slate-800/60">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-slate-300 font-medium flex items-center gap-1.5">
              <Contrast className="w-3.5 h-3.5 text-slate-300" />
              <span>Contrast (S-Curve)</span>
            </span>
            <span className="font-mono text-slate-400 font-medium">
              {settings.contrast > 0 ? `+${settings.contrast}` : settings.contrast}
            </span>
          </div>
          <input
            type="range"
            min={-50}
            max={50}
            value={settings.contrast}
            aria-label="Contrast S-Curve adjustment"
            onChange={(e) => updateSetting('contrast', Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Clarity (Local Contrast) */}
        <div className="p-3 bg-slate-950/40 rounded-lg border border-slate-800/60">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-slate-300 font-medium flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Clarity (Local Punch)</span>
            </span>
            <span className="font-mono text-slate-400 font-medium">
              {settings.clarity > 0 ? `+${settings.clarity}` : settings.clarity}
            </span>
          </div>
          <input
            type="range"
            min={-25}
            max={60}
            value={settings.clarity}
            aria-label="Clarity local contrast adjustment"
            onChange={(e) => updateSetting('clarity', Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Shadows */}
        <div className="p-3 bg-slate-950/40 rounded-lg border border-slate-800/60">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-slate-300 font-medium">Shadows Fill</span>
            <span className="font-mono text-slate-400 font-medium">
              {settings.shadows > 0 ? `+${settings.shadows}` : settings.shadows}
            </span>
          </div>
          <input
            type="range"
            min={-50}
            max={80}
            value={settings.shadows}
            aria-label="Shadows fill adjustment"
            onChange={(e) => updateSetting('shadows', Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Highlights */}
        <div className="p-3 bg-slate-950/40 rounded-lg border border-slate-800/60">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-slate-300 font-medium">Highlights Recovery</span>
            <span className="font-mono text-slate-400 font-medium">
              {settings.highlights > 0 ? `+${settings.highlights}` : settings.highlights}
            </span>
          </div>
          <input
            type="range"
            min={-60}
            max={40}
            value={settings.highlights}
            aria-label="Highlights recovery adjustment"
            onChange={(e) => updateSetting('highlights', Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Vibrance */}
        <div className="p-3 bg-slate-950/40 rounded-lg border border-slate-800/60">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-slate-300 font-medium flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-cyan-400" />
              <span>Smart Vibrance</span>
            </span>
            <span className="font-mono text-slate-400 font-medium">
              {settings.vibrance > 0 ? `+${settings.vibrance}` : settings.vibrance}
            </span>
          </div>
          <input
            type="range"
            min={-50}
            max={60}
            value={settings.vibrance}
            aria-label="Smart vibrance adjustment"
            onChange={(e) => updateSetting('vibrance', Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Temperature */}
        <div className="p-3 bg-slate-950/40 rounded-lg border border-slate-800/60">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-slate-300 font-medium">White Balance (Temp)</span>
            <span className="font-mono text-slate-400 font-medium">
              {settings.temperature > 0
                ? `+${settings.temperature}K`
                : `${settings.temperature}K`}
            </span>
          </div>
          <input
            type="range"
            min={-40}
            max={40}
            value={settings.temperature}
            aria-label="White balance temperature adjustment"
            onChange={(e) => updateSetting('temperature', Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
          />
        </div>

        {/* Sharpness */}
        <div className="p-3 bg-slate-950/40 rounded-lg border border-slate-800/60">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-slate-300 font-medium flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-emerald-400" />
              <span>Sharpen (Unsharp Mask)</span>
            </span>
            <span className="font-mono text-slate-400 font-medium">{settings.sharpness}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={60}
            value={settings.sharpness}
            aria-label="Sharpen amount"
            onChange={(e) => updateSetting('sharpness', Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>

        {/* Denoise */}
        <div className="p-3 bg-slate-950/40 rounded-lg border border-slate-800/60">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-slate-300 font-medium">Noise Reduction</span>
            <span className="font-mono text-slate-400 font-medium">{settings.denoise}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={60}
            value={settings.denoise}
            aria-label="Noise reduction amount"
            onChange={(e) => updateSetting('denoise', Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
        </div>
      </div>
    </div>
  );
};
